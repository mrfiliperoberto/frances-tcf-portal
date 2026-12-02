/**
 * Coluna Tech Vagas (https://vagas.colunatech.com.br): Brazilian home-office jobs, one vacancy per
 * post ("Vaga Home Office: Cargo na Empresa – salário R$ …"). Read through the public WordPress
 * REST API; each post has a direct link to the company's application page ("Enviar Currículo").
 */
import { capText, decodeEntities, htmlToText, safeHttpUrl, toIsoUtc } from './common.js';
import { AREA_TRACK, areaFor, contractFrom } from './querohome.js';
import { daysAgoIso, fetchWpPosts, rendered } from './wordpress.js';

export const COLUNATECH_SITE = 'https://vagas.colunatech.com.br';
const RETENTION_DAYS = 30;
const DESCRIPTION_LENGTH = 1500;

const clean = (text) => decodeEntities(String(text || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

/** "Vaga Home Office: Desenvolvedor Full Stack na SIMWORX – Salário R$ 6.879,00" → parts. */
export function parseColunaTechTitle(rawTitle) {
  const text = clean(rawTitle);
  const m = text.match(/^Vaga home office:\s*(.+?)\s+n[ao]\s+(.+?)(?:\s+[–-]\s+(.*))?$/i);
  if (!m) return null;
  const salary = m[3] && /R\$/.test(m[3]) ? m[3].replace(/^sal[aá]rio\s*(?:de\s*)?/i, '').trim() : '';
  return { title: m[1].trim(), company: m[2].trim(), salary };
}

/** The application link: the "Enviar Currículo"/"Candidatar" anchor that leaves the site. */
export function applyLinkFrom(html, site = COLUNATECH_SITE) {
  const host = new URL(site).host;
  for (const m of String(html || '').matchAll(/<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const url = safeHttpUrl(decodeEntities(m[1]));
    if (!url || new URL(url).host === host) continue;
    if (/enviar curr[ií]culo|candidat|inscrev|aplicar|acessar vaga/i.test(clean(m[2]))) return url;
  }
  return null;
}

export function normalizeColunaTechPost(post) {
  const parsed = parseColunaTechTitle(rendered(post?.title));
  const url = safeHttpUrl(post?.link);
  if (!parsed || !url) return null;
  const content = rendered(post.content);
  const text = htmlToText(content);
  const area = areaFor(parsed.title);
  const contract = contractFrom(`${parsed.title} ${text.slice(0, 3000)}`);
  return {
    id: `colunatech:${post.id}`,
    source: 'colunatech',
    sourceName: 'Coluna Tech Vagas',
    country: 'BR',
    area,
    track: AREA_TRACK[area] || null,
    title: parsed.title,
    company: parsed.company,
    url,
    applyUrl: applyLinkFrom(content),
    postedAt: toIsoUtc(post.date_gmt), // GMT without zone → read as UTC
    jobType: contract,
    contract,
    location: 'Brasil',
    locations: ['Brazil'],
    seniority: [],
    salary: parsed.salary,
    tags: [area, contract].filter(Boolean),
    description: capText(text, DESCRIPTION_LENGTH),
    remote: true
  };
}

export async function fetchColunaTechJobs({ fetchImpl = fetch, now = Date.now() } = {}) {
  const posts = await fetchWpPosts(COLUNATECH_SITE, { fetchImpl, after: daysAgoIso(RETENTION_DAYS, now), perPage: 50 });
  return { jobs: posts.map(normalizeColunaTechPost).filter(Boolean), errors: [] };
}
