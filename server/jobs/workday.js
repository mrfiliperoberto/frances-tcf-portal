/**
 * Workday public job search (the JSON API behind every *.myworkdayjobs.com careers site).
 * Used for the large target employers (banks, insurers...). One POST per search; Workday returns
 * at most 20 postings per page, newest first. Only the list is read (no descriptions), so French
 * is detected from the title and the posting links to the original page.
 */
import { safeHttpUrl } from './common.js';
import { SENIOR_TITLE, trackForTitle } from './companies.js';

/** Searches run on each Workday board: bilingual / French roles are the point of a target. */
export const WORKDAY_SEARCHES = Object.freeze(['bilingual', 'French']);
/** Pause between Workday requests: the boards answer HTTP 429 to bursts. */
export const WORKDAY_DELAY_MS = 400;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const WORKDAY_PAGE_SIZE = 20;

/** Province code from Workday location text or URL slug ("Dieppe-New-Brunswick", "NB Moncton", "Toronto, ON, CAN"). */
// [code, names/cities (any case), abbreviation (exact case, so "Skåne" or "on" don't match)]
const PROVINCES = [
  ['QC', /qu[eé]?bec|qubec|montr[eé]?al|laval|gatineau|brossard|longueuil|sherbrooke|saguenay|l[eé]vis|pointe[- ]claire/i, /\bQC\b/],
  ['NB', /new[- ]brunswick|nouveau[- ]brunswick|moncton|dieppe|fredericton|saint[- ]john\b|caraquet|edmundston/i, /\bNB\b/],
  ['NS', /nova[- ]scotia|nouvelle[- ][eé]cosse|halifax|dartmouth/i, /\bNS\b/],
  ['PE', /prince[- ]edward|charlottetown/i, /\bPEI?\b/],
  ['NL', /newfoundland|labrador|st\.? john'?s/i, /\bNL\b/],
  ['ON', /ontario|toronto|ottawa|mississauga|markham|waterloo|kitchener|kanata|oakville|sudbury|london,? on\b/i, /\bON\b/],
  ['MB', /manitoba|winnipeg/i, /\bMB\b/],
  ['SK', /saskatchewan|regina|saskatoon/i, /\bSK\b/],
  ['AB', /alberta|calgary|edmonton/i, /\bAB\b/],
  ['BC', /british[- ]columbia|colombie[- ]britannique|vancouver|burnaby|kelowna|victoria,? bc/i, /\bBC\b/]
];

export function provinceFrom(text) {
  const value = String(text || '');
  for (const [code, names, abbr] of PROVINCES) {
    if (names.test(value) || abbr.test(value)) return code;
  }
  return /\bcanada\b/i.test(value) || /\bCAN\b|,\s*ca$/.test(value) ? 'CA' : null;
}

const FRENCH_TITLE = /bilingu|french|fran[cç]ais|francophone|[àâçéèêëîïôûùüÿœ]/i;
const OTHER_LANGUAGE_BILINGUAL = /bilingu\w*\s*\(?\s*(spanish|mandarin|cantonese|punjabi|arabic|portuguese|italian)/i;

/** Bilingual roles without a track word in the title that still serve clients (agent, advisor...). */
const CLIENT_FACING = /\b(agent|agente|advis|conseill|repr[eé]sentant|representative|associate|associ[eé]|clerk|commis|administrat|coordinat|specialist|sp[eé]cialiste|teller|caissier)/i;
const NOT_CLIENT_FACING = /jurid|legal|actuar|underwrit|souscript|comptab|accounting|audit|risk|risque|research|recherche|technicien|tarification|paramedic|nurse|infirm|invest|portefeuille|portfolio|analyste?\b/i;

/** "Posted Today", "Posted Yesterday", "Posted 6 Days Ago", "Posted 30+ Days Ago" → ISO date. */
export function postedAtFromWorkday(text, now = Date.now()) {
  const value = String(text || '').toLowerCase();
  if (/today|aujourd/.test(value)) return new Date(now).toISOString();
  if (/yesterday|\bhier\b/.test(value)) return new Date(now - 86400e3).toISOString();
  const match = value.match(/(\d+)\+?\s*(?:day|jour)/);
  return match ? new Date(now - Number(match[1]) * 86400e3).toISOString() : null;
}

/** Location label: the text Workday shows, or the city from the URL slug when it says "3 Locations". */
const slugCity = (raw) => (String(raw.externalPath || '').split('/')[2] || '').replace(/-/g, ' ').trim();

function locationLabel(raw) {
  const text = String(raw.locationsText || '').trim();
  if (text && !/^\d+\s+(?:locations?|emplacements?)$/i.test(text)) return text;
  return slugCity(raw) || text;
}

export function normalizeWorkdayPosting(raw, target, { now = Date.now() } = {}) {
  const { tenant, wd, site } = target.monitor;
  const title = String(raw?.title || '').trim();
  if (!title || !raw.externalPath) return null;
  if (SENIOR_TITLE.test(title.normalize('NFD').replace(/[̀-ͯ]/g, ''))) return null;
  const location = locationLabel(raw);
  const province = provinceFrom(`${location} ${slugCity(raw)}`);
  if (!province) return null; // outside Canada
  const french = FRENCH_TITLE.test(title) && !OTHER_LANGUAGE_BILINGUAL.test(title);
  const track = trackForTitle(title) || (french && CLIENT_FACING.test(title) && !NOT_CLIENT_FACING.test(title) ? 'support' : null);
  if (!track) return null;
  const url = safeHttpUrl(`https://${tenant}.${wd}.myworkdayjobs.com/en-US/${site}${raw.externalPath}`);
  if (!url) return null;
  const where = province === 'CA' || provinceFrom(raw.locationsText) ? location : `${location}, ${province}`;
  return {
    id: `workday:${tenant}:${(raw.bulletFields || [])[0] || raw.externalPath}`,
    source: 'target',
    sourceName: `${target.name} (Workday)`,
    targetId: target.id,
    track,
    title,
    company: target.name,
    companyHq: target.hq,
    url,
    postedAt: postedAtFromWorkday(raw.postedOn, now),
    jobType: '',
    location: where,
    locations: ['Canada'],
    province: province === 'CA' ? '' : province,
    seniority: [],
    salary: '',
    tags: [],
    frenchHint: french,
    description: `Vaga em ${target.name}, empresa-alvo para a Mobilidade Francófona. ${french ? 'O título pede francês ou bilinguismo. ' : ''}Abra o anúncio para ver requisitos e quem pode se candidatar.`,
    remote: /remote|t[eé]l[eé]travail/i.test(location)
  };
}

export async function fetchWorkdayTargetJobs(target, { fetchImpl = fetch, timeoutMs = 12000, searches, now = Date.now(), delayMs = WORKDAY_DELAY_MS } = {}) {
  const { tenant, wd, site } = target.monitor;
  const endpoint = `https://${tenant}.${wd}.myworkdayjobs.com/wday/cxs/${tenant}/${site}/jobs`;
  const list = searches || target.monitor.searches || WORKDAY_SEARCHES;
  const seen = new Set();
  const jobs = [];
  let answered = 0;
  let lastError = null;
  const post = (searchText) =>
    fetchImpl(endpoint, {
      method: 'POST',
      // Without a browser-like User-Agent, Workday's CDN answers HTTP 429 to server requests.
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (compatible; study-portal-job-alerts/1.0)' },
      body: JSON.stringify({ appliedFacets: {}, limit: WORKDAY_PAGE_SIZE, offset: 0, searchText }),
      signal: AbortSignal.timeout(timeoutMs)
    });
  for (let i = 0; i < list.length; i += 1) {
    if (i > 0 && delayMs > 0) await sleep(delayMs);
    try {
      let res = await post(list[i]);
      if (res.status === 429 && delayMs > 0) {
        await sleep(delayMs * 4); // one retry after a longer pause
        res = await post(list[i]);
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      answered += 1;
      for (const raw of data?.jobPostings || []) {
        const job = normalizeWorkdayPosting(raw, target, { now });
        if (job && !seen.has(job.id)) {
          seen.add(job.id);
          jobs.push(job);
        }
      }
    } catch (err) {
      lastError = err;
    }
  }
  if (!answered && lastError) throw new Error(`${target.name}: ${lastError.message || 'erro'}`);
  return jobs;
}
