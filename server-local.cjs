const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { parseAllowedTtsUrl } = require('./tts-proxy-guard.cjs');
const { parseRemoteBase, handleRemoteProxy } = require('./remote-proxy.cjs');

/** Sobe quando o servidor ganha rotas novas: um servidor antigo ainda rodando é substituído. */
const SERVER_VERSION = 2;

/**
 * Carrega de .env.local / .env, sem imprimir nada, só estas variáveis:
 * - SERPAPI_KEY (opcional, Google Jobs no Alerta de Vagas);
 * - PORTAL_REMOTE_URL (endereço do site na Vercel: login, sincronização e Gemini passam por ele).
 * O arquivo nunca é servido (não está em dist/).
 */
const SERVER_ENV_NAMES = ['SERPAPI_KEY', 'PORTAL_REMOTE_URL'];
function loadServerEnv() {
  for (const file of ['.env.local', '.env']) {
    try {
      const text = fs.readFileSync(path.join(__dirname, file), 'utf-8');
      SERVER_ENV_NAMES.forEach((name) => {
        const match = text.match(new RegExp(`^\\s*${name}\\s*=\\s*["']?([^"'\\r\\n]+)["']?\\s*$`, 'm'));
        if (match && !process.env[name]) process.env[name] = match[1].trim();
      });
    } catch {
      // arquivo ausente: tudo bem
    }
  }
}
loadServerEnv();
const REMOTE_BASE = parseRemoteBase(process.env.PORTAL_REMOTE_URL);

const PORT = Number(process.env.PORT || 5173);
const DIST_DIR = path.join(__dirname, 'dist');
const PID_FILE = path.join(__dirname, '.server.pid');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp'
};

const server = http.createServer((req, res) => {
  try {
    const parsedUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    let pathname = decodeURIComponent(parsedUrl.pathname);

    if (pathname === '/__health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', pid: process.pid, version: SERVER_VERSION }));
      return;
    }

    // Login, sincronização e Gemini: encaminhados ao site na Vercel (mesma conta do celular)
    if (handleRemoteProxy(req, res, pathname, REMOTE_BASE)) return;

    // Alerta de Vagas: mesmo handler da função do Vercel (api/jobs.js, módulo ES)
    if (pathname === '/api/jobs') {
      const { pathToFileURL } = require('url');
      import(pathToFileURL(path.join(__dirname, 'api', 'jobs.js')).href)
        .then(({ default: handler }) => handler(req, res))
        .catch(() => {
          if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'jobs-unavailable' }));
        });
      return;
    }

    // Proxy local para evitar bloqueio CORS/ORB do Chrome em URLs translate.google.com/translate_tts
    if (pathname === '/__tts') {
      const allowedUrl = parseAllowedTtsUrl(parsedUrl.searchParams.get('url'));
      if (!allowedUrl) {
        res.writeHead(400);
        res.end('Invalid TTS URL');
        return;
      }

      https
        .get(
          allowedUrl.toString(),
          {
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
              Accept: '*/*'
            }
          },
          (proxyRes) => {
            if (proxyRes.statusCode !== 200) {
              res.writeHead(proxyRes.statusCode || 502);
              res.end('Upstream error');
              return;
            }
            res.writeHead(200, {
              'Content-Type': proxyRes.headers['content-type'] || 'audio/mpeg',
              'Cache-Control': 'public, max-age=86400',
              'Access-Control-Allow-Origin': '*'
            });
            proxyRes.pipe(res);
          }
        )
        .on('error', () => {
          res.writeHead(502);
          res.end('Proxy network error');
        });
      return;
    }

    if (pathname === '/') {
      pathname = '/index.html';
    }

    let filePath = path.join(DIST_DIR, pathname);

    // Prevenir Path Traversal
    if (!filePath.startsWith(DIST_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    // Se o arquivo não existir ou for diretório, faz fallback para index.html (SPA)
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    // Service worker e HTML não devem ficar presos em cache HTTP agressivo
    const isNoCache = ext === '.html' || pathname.endsWith('sw.js') || pathname.endsWith('.webmanifest');
    const cacheControl = isNoCache ? 'no-cache' : 'public, max-age=31536000, immutable';

    const content = fs.readFileSync(filePath);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': cacheControl
    });
    res.end(content);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Erro interno ao servir o portal: ' + err.message);
  }
});

let retriedBind = false;

function startListening() {
  server.listen(PORT, '127.0.0.1', () => {
    try {
      fs.writeFileSync(PID_FILE, String(process.pid), 'utf-8');
    } catch (_) {}
    console.log(`Portal Do Zero ao Canadá ativo em http://localhost:${PORT} (PID: ${process.pid})`);
  });
}

function killOldPidAndRetry() {
  if (retriedBind) {
    process.exit(0);
    return;
  }
  retriedBind = true;
  try {
    if (fs.existsSync(PID_FILE)) {
      const oldPid = Number(fs.readFileSync(PID_FILE, 'utf-8').trim());
      if (oldPid && oldPid !== process.pid) {
        try {
          process.kill(oldPid);
        } catch (_) {}
      }
    }
  } catch (_) {}
  setTimeout(startListening, 400);
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    if (process.argv.includes('--restart')) {
      killOldPidAndRetry();
      return;
    }
    // Mantém o servidor que já está rodando só se for desta mesma versão; senão, substitui
    const probe = http.get(`http://127.0.0.1:${PORT}/__health`, (res) => {
      let raw = '';
      res.on('data', (chunk) => (raw += chunk));
      res.on('end', () => {
        let version = 0;
        try {
          version = Number(JSON.parse(raw).version) || 0;
        } catch (_) {}
        if (version !== SERVER_VERSION) killOldPidAndRetry();
        else process.exit(0);
      });
    });
    probe.on('error', () => {
      killOldPidAndRetry();
    });
    return;
  }
  process.exit(1);
});

startListening();

function cleanup() {
  try {
    if (fs.existsSync(PID_FILE)) {
      const currentPid = fs.readFileSync(PID_FILE, 'utf-8').trim();
      if (currentPid === String(process.pid)) {
        fs.unlinkSync(PID_FILE);
      }
    }
  } catch (_) {}
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

