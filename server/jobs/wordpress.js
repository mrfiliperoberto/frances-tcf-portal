/**
 * Public WordPress REST API (/wp-json/wp/v2/posts), used by Brazilian job boards that publish each
 * vacancy as a post. Only public, published posts are read; no login, no personal data.
 */
export const WP_HEADERS = Object.freeze({ 'User-Agent': 'Mozilla/5.0 (compatible; study-portal-job-alerts/1.0)', Accept: 'application/json' });
const FIELDS = 'id,date_gmt,link,title,excerpt,content';

export function wpPostsUrl(site, { after, perPage = 100, page = 1, categories } = {}) {
  const params = new URLSearchParams({ per_page: String(perPage), page: String(page), _fields: FIELDS, orderby: 'date', order: 'desc' });
  if (after) params.set('after', after);
  if (categories) params.set('categories', String(categories));
  return `${site.replace(/\/$/, '')}/wp-json/wp/v2/posts?${params}`;
}

/** Posts published after `after` (ISO), newest first, up to `maxPages` pages. */
export async function fetchWpPosts(site, { fetchImpl = fetch, after, perPage = 100, maxPages = 1, categories, timeoutMs = 30000 } = {}) {
  const posts = [];
  for (let page = 1; page <= maxPages; page += 1) {
    const res = await fetchImpl(wpPostsUrl(site, { after, perPage, page, categories }), { headers: WP_HEADERS, signal: AbortSignal.timeout(timeoutMs) });
    if (res.status === 400 && page > 1) break; // past the last page
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const batch = await res.json();
    if (!Array.isArray(batch)) throw new Error('resposta inesperada');
    posts.push(...batch);
    const totalPages = Number(res.headers?.get?.('x-wp-totalpages')) || 1;
    if (batch.length < perPage || page >= totalPages) break;
  }
  return posts;
}

export const rendered = (field) => (typeof field === 'string' ? field : field?.rendered || '');

/** ISO date `days` before `now` (WordPress `after` filter, site time zone ≈ fine for a 30-day window). */
export function daysAgoIso(days, now = Date.now()) {
  return new Date(now - days * 86_400_000).toISOString().slice(0, 19);
}
