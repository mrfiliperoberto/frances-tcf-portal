/**
 * Remote-job boards with free public feeds, kept only when the posting is open to Canada (or to
 * the whole world / Brazil):
 * - We Work Remotely: public RSS per category (link back to the WWR posting);
 * - Working Nomads: public JSON feed (link back to the Working Nomads posting);
 * - Remote OK: public JSON API (its terms ask for a link back to Remote OK and to name it).
 */
import { capText, decodeEntities, htmlToText, safeHttpUrl, toIsoUtc } from './common.js';
import { collect } from './himalayas.js';
import { trackForTitle } from './companies.js';

const HEADERS = { 'User-Agent': 'Mozilla/5.0 (compatible; study-portal-job-alerts/1.0)' };

/** Locations list in the classifier's shape: [] = worldwide; null = not open to Canada/Brazil. */
export function remoteLocations(text) {
  const value = String(text || '').toLowerCase();
  if (!value.trim()) return null;
  if (/anywhere|worldwide|global|\bworld\b/.test(value)) return [];
  const list = [];
  if (/brazil|brasil/.test(value)) list.push('Brazil');
  else if (/latam|latin america|south america|americas/.test(value)) list.push('LATAM');
  if (/canada|north america|toronto|vancouver|montr[eé]al|ottawa/.test(value)) list.push('Canada');
  if (/\b(us|usa|united states|u\.s\.)\b|north america/.test(value)) list.push('United States');
  return list.some((l) => l !== 'United States') ? list : null;
}

/* ---------------- We Work Remotely ---------------- */

export const WWR_FEEDS = Object.freeze([
  { track: 'support', url: 'https://weworkremotely.com/categories/remote-customer-support-jobs.rss' },
  { track: 'dev', url: 'https://weworkremotely.com/categories/remote-back-end-programming-jobs.rss' },
  { track: 'dev', url: 'https://weworkremotely.com/categories/remote-full-stack-programming-jobs.rss' },
  { track: 'marketing', url: 'https://weworkremotely.com/categories/remote-sales-and-marketing-jobs.rss' }
]);

const tag = (item, name) => {
  const match = item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return match ? decodeEntities(match[1].replace(/^<!\[CDATA\[|\]\]>$/g, '')).trim() : '';
};

export function parseWwrFeed(xml, track) {
  const items = String(xml || '').match(/<item>[\s\S]*?<\/item>/g) || [];
  return items
    .map((item) => {
      const url = safeHttpUrl(tag(item, 'link') || tag(item, 'guid'));
      const fullTitle = tag(item, 'title');
      const [company, ...rest] = fullTitle.split(': ');
      const title = rest.length ? rest.join(': ') : fullTitle;
      const region = tag(item, 'region');
      const locations = remoteLocations(region || 'Anywhere in the World');
      if (!url || !title || !locations) return null;
      const titleTrack = trackForTitle(title);
      if (!titleTrack) return null; // title must fit a track and not be senior (WWR lists many senior roles)
      return {
        id: `wwr:${url}`,
        source: 'wwr',
        sourceName: 'We Work Remotely',
        track: titleTrack,
        title,
        company: rest.length ? company.trim() : '',
        url,
        postedAt: toIsoUtc(new Date(tag(item, 'pubDate')).getTime() || null),
        jobType: tag(item, 'type'),
        location: region || 'Anywhere in the World',
        locations,
        seniority: [],
        salary: '',
        tags: [],
        description: capText(htmlToText(tag(item, 'description'))),
        remote: true
      };
    })
    .filter(Boolean);
}

export async function fetchWeWorkRemotelyJobs({ fetchImpl = fetch, timeoutMs = 30000, feeds = WWR_FEEDS } = {}) {
  const results = await Promise.allSettled(
    feeds.map(async ({ track, url }) => {
      const res = await fetchImpl(url, { headers: { ...HEADERS, Accept: 'application/rss+xml' }, signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return parseWwrFeed(await res.text(), track);
    })
  );
  return collect(results, feeds.map((f) => `wwr ${f.track}`));
}

/* ---------------- Working Nomads ---------------- */

export const WORKING_NOMADS_API = 'https://www.workingnomads.com/api/exposed_jobs/';

const NOMADS_CATEGORY = [
  [/customer|support/i, 'support'],
  [/development|programming|devops|qa/i, 'dev'],
  [/marketing|writing|content/i, 'marketing']
];

export function normalizeWorkingNomadsJob(raw) {
  const url = safeHttpUrl(raw?.url);
  if (!url || !raw.title) return null;
  const locations = remoteLocations(raw.location);
  if (!locations) return null;
  // The title decides (drops senior roles); the category only has to agree it is a track we follow.
  const track = trackForTitle(raw.title);
  if (!track || !NOMADS_CATEGORY.some(([re]) => re.test(String(raw.category_name || '')))) return null;
  return {
    id: `workingnomads:${url}`,
    source: 'workingnomads',
    sourceName: 'Working Nomads',
    track,
    title: String(raw.title).trim(),
    company: String(raw.company_name || '').trim(),
    url,
    postedAt: toIsoUtc(raw.pub_date),
    jobType: '',
    location: String(raw.location || ''),
    locations,
    seniority: [],
    salary: '',
    tags: String(raw.tags || '').split(',').map((t) => t.trim()).filter(Boolean).slice(0, 10),
    description: capText(htmlToText(raw.description || '')),
    remote: true
  };
}

export async function fetchWorkingNomadsJobs({ fetchImpl = fetch, timeoutMs = 15000 } = {}) {
  const results = await Promise.allSettled([
    (async () => {
      const res = await fetchImpl(WORKING_NOMADS_API, { headers: { ...HEADERS, Accept: 'application/json' }, signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return (Array.isArray(data) ? data : []).map(normalizeWorkingNomadsJob);
    })()
  ]);
  return collect(results, ['workingnomads']);
}

/* ---------------- Remote OK ---------------- */

export const REMOTEOK_API = 'https://remoteok.com/api';

export function normalizeRemoteOkJob(raw) {
  const url = safeHttpUrl(raw?.url);
  if (!url || !raw.position || raw.id === undefined) return null;
  const locations = remoteLocations(raw.location);
  if (!locations) return null;
  const track = trackForTitle(raw.position);
  if (!track) return null;
  return {
    id: `remoteok:${raw.id}`,
    source: 'remoteok',
    sourceName: 'Remote OK',
    track,
    title: decodeEntities(String(raw.position)).trim(),
    company: decodeEntities(String(raw.company || '')).trim(),
    url,
    postedAt: toIsoUtc(raw.date || raw.epoch),
    jobType: '',
    location: String(raw.location || ''),
    locations,
    seniority: [],
    salary: '',
    tags: Array.isArray(raw.tags) ? raw.tags.slice(0, 10).map(String) : [],
    description: capText(htmlToText(raw.description || '')),
    remote: true
  };
}

export async function fetchRemoteOkJobs({ fetchImpl = fetch, timeoutMs = 15000 } = {}) {
  const results = await Promise.allSettled([
    (async () => {
      const res = await fetchImpl(REMOTEOK_API, { headers: { ...HEADERS, Accept: 'application/json' }, signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      // The first item is the API notice (legal / attribution), not a job.
      return (Array.isArray(data) ? data : []).filter((j) => j && j.position).map(normalizeRemoteOkJob);
    })()
  ]);
  return collect(results, ['remoteok']);
}
