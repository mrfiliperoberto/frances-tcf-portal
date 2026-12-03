/**
 * /api/gemini — calls Google Gemini with the key kept on the server (GEMINI_API_KEY in the
 * Vercel project settings). Needs a session, so only the owner can spend the key's quota.
 *
 * POST { model, payload } → Gemini's generateContent answer, with Gemini's status code.
 * The client (geminiService) keeps its model fallback logic; this only forwards one call.
 */
import { requirePrivateSession, readJsonBody, sendJson } from '../server/auth/session.js';

export const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODEL_PATTERN = /^gemini-[a-z0-9.-]{1,40}$/;

const redact = (text, key) => {
  let out = String(text || '');
  if (key) out = out.split(key).join('[chave-oculta]');
  return out.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[chave-oculta]');
};

export function createGeminiHandler({ env = process.env, fetchImpl = fetch } = {}) {
  return async function geminiHandler(req, res) {
    if (!requirePrivateSession(req, res, env)) return;
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      sendJson(res, 405, { error: 'method-not-allowed' });
      return;
    }
    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) {
      sendJson(res, 503, { error: { status: 'NOT_CONFIGURED', message: 'GEMINI_API_KEY não está definida no servidor.' } });
      return;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(res, err?.status === 413 ? 413 : 400, { error: { status: 'INVALID_ARGUMENT', message: 'Requisição inválida.' } });
      return;
    }
    const model = String(body?.model || '');
    if (!MODEL_PATTERN.test(model) || !body?.payload || typeof body.payload !== 'object') {
      sendJson(res, 400, { error: { status: 'INVALID_ARGUMENT', message: 'Modelo ou conteúdo inválido.' } });
      return;
    }

    try {
      const upstream = await fetchImpl(`${GEMINI_API_BASE}/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body.payload)
      });
      const text = await upstream.text();
      res.statusCode = upstream.status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(upstream.ok ? text : redact(text, apiKey));
    } catch (err) {
      sendJson(res, 502, { error: { status: 'UNAVAILABLE', message: redact(err?.message || 'Falha de rede.', apiKey) } });
    }
  };
}

const handler = createGeminiHandler();
export default handler;
