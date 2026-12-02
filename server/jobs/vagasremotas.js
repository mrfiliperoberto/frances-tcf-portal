/**
 * Vagas Remotas (https://vagasremotas.net): Brazilian remote jobs. Each post lists a few vacancies,
 * usually of one company, in a fixed layout read through the public WordPress REST API:
 *   <h2>Vagas Remotas na Empresa</h2>   (sometimes just "Vagas Remotas")
 *   <h3>Cargo</h3> description, <h4>Requisitos:</h4> list …   (one h3 per vacancy)
 *   <h2>Como se Candidatar na Empresa?</h2> … link to the company's job board
 *   <h2>Então, gostou de “…”? Compartilhe!</h2>   (end of the vacancies)
 * Each vacancy becomes one job, linked to the post (anchor-free) and to the company's job board.
 */
import { capText, decodeEntities, htmlToText, safeHttpUrl, toIsoUtc } from './common.js';
import { AREA_TRACK, areaFor, contractFrom } from './querohome.js';
import { daysAgoIso, fetchWpPosts, rendered } from './wordpress.js';

export const VAGASREMOTAS_SITE = 'https://vagasremotas.net';
const RETENTION_DAYS = 21; // ~10 posts a day: three weeks keep the payload small
const MAX_PAGES = 3;
const DESCRIPTION_LENGTH = 900;

/** Links that are never the application page (photo credits, ads, the site's own channels). */
const NOT_APPLY_HOST = /(^|\.)(vagasremotas\.net|pexels\.com|unsplash\.com|amzn\.to|amazon\.com(\.br)?|linkedin\.com|whatsapp\.com|instagram\.com|facebook\.com|t\.me|twitter\.com|x\.com)$/i;

const clean = (text) => decodeEntities(String(text || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

/** Company named in a heading: "Vagas Remotas na Contabilizei", "Como se Candidatar no Sicoob?". */
export function companyFromHeading(heading) {
  const text = clean(heading).replace(/[?!.:]+$/, '');
  const m = text.match(/\b(?:na|no|nas|nos|da|do)\s+(.+)$/i) || text.match(/^como se candidatar\s+(?!na\b|no\b)(.+)$/i);
  if (!m) return '';
  const company = m[1].trim();
  return /^(vagas?|home office|empresa)$/i.test(company) ? '' : company;
}

/** Job-board hosts whose first label is the company ("contabilizei.inhire.app", "softplan.gupy.io"). */
const ATS_HOST = /\.(gupy\.io|inhire\.app|vagas\.solides\.com\.br|zohorecruit\.com|empregare\.com|recrutei\.com\.br|kenoby\.com|abler\.com\.br)$/i;
const BOARD_PREFIX = /^(vemsera?|vempraa?|vemprao|venhapara|carreiras?|trabalhena|sejaum|seja|jobs?|talentos?)(?=[a-z]{3,})/i;

/** Company guessed from the application link, for posts that list several companies. */
export function companyFromApplyUrl(applyUrl) {
  try {
    const host = new URL(applyUrl).hostname.replace(/^www\./, '');
    const labels = host.split('.');
    const label = ATS_HOST.test(host) ? labels[0] : labels.length >= 3 && !/^(com|net|org|gov)$/.test(labels[labels.length - 2]) ? labels[labels.length - 2] : labels[0];
    const name = label.replace(BOARD_PREFIX, '');
    return name.length >= 2 ? name.charAt(0).toUpperCase() + name.slice(1) : '';
  } catch {
    return '';
  }
}

function applyLinkIn(html) {
  for (const m of String(html || '').matchAll(/<a\s[^>]*href="([^"]+)"/gi)) {
    const url = safeHttpUrl(decodeEntities(m[1]));
    if (url && !NOT_APPLY_HOST.test(new URL(url).hostname)) return url;
  }
  return null;
}

/** [{ title, company, applyUrl, html }] for the vacancies of one post. */
export function splitVacancies(contentHtml) {
  const parts = String(contentHtml || '').split(/(<h[23][^>]*>[\s\S]*?<\/h[23]>)/i);
  const vacancies = [];
  let company = '';
  let pending = []; // vacancies waiting for their "Como se candidatar" section
  let current = null;
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    const heading = part.match(/^<h([23])[^>]*>([\s\S]*?)<\/h\1>$/i);
    if (!heading) {
      if (current) current.html += part;
      continue;
    }
    const level = heading[1];
    const text = clean(heading[2]);
    if (level === '2') {
      current = null;
      if (/gostou|compartilhe/i.test(text)) break;
      if (/como se candidatar/i.test(text)) {
        const named = companyFromHeading(text);
        const sectionApplyUrl = applyLinkIn(parts[i + 1]);
        pending.forEach((v) => {
          if (!v.company) v.company = named || company;
          v.sectionApplyUrl = sectionApplyUrl;
        });
        pending = [];
        continue;
      }
      company = companyFromHeading(text) || company;
      continue;
    }
    // h3: one vacancy
    if (!text || /requisitos|benef[ií]cios|sobre a/i.test(text)) {
      if (current) current.html += part;
      continue;
    }
    current = { title: text, company, html: '', sectionApplyUrl: null };
    vacancies.push(current);
    pending.push(current);
  }
  // A link inside the vacancy beats the post's "Como se candidatar" link (posts with several companies).
  return vacancies.map(({ sectionApplyUrl, ...vacancy }) => {
    const applyUrl = applyLinkIn(vacancy.html) || sectionApplyUrl || null;
    return { ...vacancy, applyUrl, company: vacancy.company || (applyUrl ? companyFromApplyUrl(applyUrl) : '') };
  });
}

export function normalizeVagasRemotasPost(post) {
  const url = safeHttpUrl(post?.link);
  if (!url) return [];
  const postedAt = toIsoUtc(post.date_gmt); // GMT without zone → read as UTC
  return splitVacancies(rendered(post.content)).map((vacancy, index) => {
    const text = htmlToText(vacancy.html);
    const area = areaFor(vacancy.title);
    const contract = contractFrom(`${vacancy.title} ${text}`);
    return {
      id: `vagasremotas:${post.id}:${index}`,
      source: 'vagasremotas',
      sourceName: 'Vagas Remotas',
      country: 'BR',
      area,
      track: AREA_TRACK[area] || null,
      title: vacancy.title,
      company: vacancy.company,
      url,
      applyUrl: vacancy.applyUrl,
      postedAt,
      jobType: contract,
      contract,
      location: 'Brasil',
      locations: ['Brazil'],
      seniority: [],
      salary: '',
      tags: [area, contract].filter(Boolean),
      description: capText(text, DESCRIPTION_LENGTH),
      remote: true
    };
  });
}

export async function fetchVagasRemotasJobs({ fetchImpl = fetch, now = Date.now() } = {}) {
  const posts = await fetchWpPosts(VAGASREMOTAS_SITE, { fetchImpl, after: daysAgoIso(RETENTION_DAYS, now), perPage: 100, maxPages: MAX_PAGES });
  // The site reposts the same vacancies every few days: keep the newest copy of each.
  const seen = new Set();
  const jobs = posts.flatMap(normalizeVagasRemotasPost).filter((job) => {
    const key = `${job.company}|${job.title}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { jobs, errors: [] };
}
