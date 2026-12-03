/**
 * Minimal Upstash Redis client over its REST API (no extra dependency).
 *
 * Credentials come from the Vercel ↔ Upstash integration, which sets KV_REST_API_URL and
 * KV_REST_API_TOKEN (older integrations: UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).
 * With PORTAL_MEMORY_STORE=1 (local dev and tests only) an in-memory store is used instead.
 */

export function getRedisConfig(env = process.env) {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL || '';
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN || '';
  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
}

export function isStoreConfigured(env = process.env) {
  return Boolean(getRedisConfig(env)) || env.PORTAL_MEMORY_STORE === '1';
}

/** Runs several commands in one HTTP call. Returns each command's result, in order. */
export function createUpstashClient({ url, token }, fetchImpl = fetch) {
  return {
    async pipeline(commands) {
      if (commands.length === 0) return [];
      const res = await fetchImpl(`${url}/pipeline`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(commands.map((command) => command.map(String)))
      });
      if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
      const results = await res.json();
      return results.map((entry) => {
        if (entry?.error) throw new Error(`Upstash: ${entry.error}`);
        return entry?.result ?? null;
      });
    }
  };
}

/**
 * In-memory stand-in with the few commands the app uses: GET, SET (EX), MGET, DEL, INCR, INCRBY,
 * EXPIRE, ZADD, ZRANGEBYSCORE (WITHSCORES, LIMIT), ZCARD.
 */
export function createMemoryClient() {
  const strings = new Map();
  const zsets = new Map();
  const run = ([rawName, ...args]) => {
    const name = String(rawName).toUpperCase();
    switch (name) {
      case 'GET':
        return strings.has(args[0]) ? strings.get(args[0]) : null;
      case 'SET':
        strings.set(args[0], String(args[1]));
        return 'OK';
      case 'MGET':
        return args.map((key) => (strings.has(key) ? strings.get(key) : null));
      case 'DEL':
        return args.reduce((n, key) => n + (strings.delete(key) || zsets.delete(key) ? 1 : 0), 0);
      case 'INCR':
      case 'INCRBY': {
        const next = Number(strings.get(args[0]) || 0) + (name === 'INCR' ? 1 : Number(args[1]));
        strings.set(args[0], String(next));
        return next;
      }
      case 'EXPIRE':
        return 1;
      case 'ZADD': {
        const set = zsets.get(args[0]) || new Map();
        zsets.set(args[0], set);
        let added = 0;
        for (let i = 1; i < args.length; i += 2) {
          if (!set.has(args[i + 1])) added += 1;
          set.set(args[i + 1], Number(args[i]));
        }
        return added;
      }
      case 'ZCARD':
        return zsets.get(args[0])?.size || 0;
      case 'ZRANGEBYSCORE': {
        const [key, rawMin, rawMax, ...rest] = args;
        const exclusive = String(rawMin).startsWith('(');
        const min = Number(String(rawMin).replace('(', ''));
        const max = rawMax === '+inf' ? Infinity : Number(rawMax);
        const withScores = rest.map((r) => String(r).toUpperCase()).includes('WITHSCORES');
        const limitAt = rest.findIndex((r) => String(r).toUpperCase() === 'LIMIT');
        const offset = limitAt >= 0 ? Number(rest[limitAt + 1]) : 0;
        const count = limitAt >= 0 ? Number(rest[limitAt + 2]) : Infinity;
        const rows = [...(zsets.get(key) || new Map()).entries()]
          .filter(([, score]) => (exclusive ? score > min : score >= min) && score <= max)
          .sort((a, b) => a[1] - b[1])
          .slice(offset, offset + count);
        return withScores ? rows.flatMap(([member, score]) => [member, String(score)]) : rows.map(([member]) => member);
      }
      default:
        throw new Error(`Comando não suportado no armazenamento em memória: ${name}`);
    }
  };
  return {
    async pipeline(commands) {
      return commands.map(run);
    }
  };
}

let memoryClient = null;

/** The store for this deployment, or null when none is configured. */
export function getStoreClient(env = process.env, fetchImpl = fetch) {
  const config = getRedisConfig(env);
  if (config) return createUpstashClient(config, fetchImpl);
  if (env.PORTAL_MEMORY_STORE === '1') {
    if (!memoryClient) memoryClient = createMemoryClient();
    return memoryClient;
  }
  return null;
}
