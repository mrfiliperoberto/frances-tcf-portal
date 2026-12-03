/**
 * GET /api/jobs — job postings for the "Alerta de Vagas" tab.
 * GET /api/jobs?region=br — remote jobs for working from Brazil (the tab's "Brasil" view). They are
 * a separate response because a Vercel function answer must stay under 4.5 MB.
 *
 * Same handler on Vercel (this file), in the Vite dev server (vite.config.js) and in the desktop
 * server (server-local.cjs). It takes no parameters: nothing personal (resume, profile) is ever
 * sent here; filtering and matching happen on the device.
 *
 * Sources:
 * - Himalayas, Jobicy, Remotive: remote-job APIs (free, no key);
 * - career pages of ~100 Canadian companies (public ATS job boards, server/jobs/companies.js);
 * - target companies for Mobilité francophone (Workday / ATS boards, server/jobs/targets.js);
 * - Job Bank Canada official feed (5 s between requests, per its robots.txt), incl. NB/ON/MB;
 * - We Work Remotely, Working Nomads, Remote OK: remote boards, kept when open to Canada/world;
 * - Google Jobs via SerpApi, only when SERPAPI_KEY is set (skipped otherwise).
 * Brazil (?region=br): Coluna Tech Vagas and Vagas Remotas (public WordPress APIs) and Quero Home
 * (public RSS); the same vacancy listed by two boards is kept once.
 * Each post links to the original posting and names its source. Results are cached in memory
 * and on the CDN for 12 hours.
 */
import { fetchHimalayasJobs } from '../server/jobs/himalayas.js';
import { fetchJobicyJobs } from '../server/jobs/jobicy.js';
import { fetchRemotiveJobs } from '../server/jobs/remotive.js';
import { fetchAllCompanyJobs } from '../server/jobs/companies.js';
import { CANADIAN_COMPANIES } from '../server/jobs/companyList.js';
import { fetchJobBankJobs } from '../server/jobs/jobbank.js';
import { fetchGoogleJobs } from '../server/jobs/googleJobs.js';
import { fetchTargetJobs, monitoredTargets } from '../server/jobs/targets.js';
import { fetchQueroHomeJobs } from '../server/jobs/querohome.js';
import { fetchVagasRemotasJobs } from '../server/jobs/vagasremotas.js';
import { fetchColunaTechJobs } from '../server/jobs/colunatech.js';
import { requireSessionIfConfigured, isAuthConfigured } from '../server/auth/session.js';
import { fetchWeWorkRemotelyJobs, fetchWorkingNomadsJobs, fetchRemoteOkJobs } from '../server/jobs/remoteBoards.js';

export const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

export const JOB_SOURCES = Object.freeze([
  { id: 'himalayas', name: 'Himalayas', url: 'https://himalayas.app', fetch: fetchHimalayasJobs },
  { id: 'jobicy', name: 'Jobicy', url: 'https://jobicy.com', fetch: fetchJobicyJobs },
  { id: 'remotive', name: 'Remotive', url: 'https://remotive.com', fetch: fetchRemotiveJobs },
  { id: 'companies', name: `Páginas de carreira (${CANADIAN_COMPANIES.length} empresas canadenses)`, url: null, fetch: fetchAllCompanyJobs },
  { id: 'targets', name: `Empresas-alvo (${monitoredTargets().length} quadros Workday/ATS)`, url: null, fetch: fetchTargetJobs },
  { id: 'jobbank', name: 'Job Bank Canada', url: 'https://www.jobbank.gc.ca', fetch: fetchJobBankJobs },
  { id: 'wwr', name: 'We Work Remotely', url: 'https://weworkremotely.com', fetch: fetchWeWorkRemotelyJobs },
  { id: 'workingnomads', name: 'Working Nomads', url: 'https://www.workingnomads.com', fetch: fetchWorkingNomadsJobs },
  { id: 'remoteok', name: 'Remote OK', url: 'https://remoteok.com', fetch: fetchRemoteOkJobs },
  { id: 'google', name: 'Google Jobs (via SerpApi)', url: 'https://serpapi.com/google-jobs-api', fetch: fetchGoogleJobs }
]);

/** Boards with an application link per vacancy come first: their copy wins when two boards list the same job. */
export const BRAZIL_JOB_SOURCES = Object.freeze([
  { id: 'colunatech', name: 'Coluna Tech Vagas', url: 'https://vagas.colunatech.com.br', fetch: fetchColunaTechJobs },
  { id: 'vagasremotas', name: 'Vagas Remotas', url: 'https://vagasremotas.net', fetch: fetchVagasRemotasJobs },
  { id: 'querohome', name: 'Quero Home', url: 'https://www.querohome.com.br', fetch: fetchQueroHomeJobs }
]);

const REGION_SOURCES = { all: JOB_SOURCES, br: BRAZIL_JOB_SOURCES };

const caches = new Map(); // region → { at: number, payload: object }

export function clearJobsCache() {
  caches.clear();
}

const fold = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** "company|title" for Brazilian jobs (the same vacancy on two boards); the id otherwise. */
const dedupeKey = (job) => (job.country === 'BR' && job.company ? `br:${fold(job.company)}|${fold(job.title)}` : job.id);

export function regionFromUrl(url) {
  try {
    return new URL(String(url || '/'), 'http://localhost').searchParams.get('region') === 'br' ? 'br' : 'all';
  } catch {
    return 'all';
  }
}

export async function getJobsPayload({ fetchImpl = fetch, now = Date.now(), region = 'all', sources = REGION_SOURCES[region] || JOB_SOURCES } = {}) {
  const cache = caches.get(region);
  if (cache && now - cache.at < CACHE_TTL_MS) return { ...cache.payload, cached: true };

  const results = await Promise.all(
    sources.map((source) =>
      source.fetch({ fetchImpl }).catch((err) => ({ jobs: [], errors: [`${source.id}: ${err?.message || 'erro'}`] }))
    )
  );
  const seen = new Set();
  const jobs = [];
  results.forEach((result) =>
    result.jobs.forEach((job) => {
      const key = dedupeKey(job);
      if (!seen.has(job.id) && !seen.has(key)) {
        seen.add(job.id);
        seen.add(key);
        jobs.push(job);
      }
    })
  );
  const payload = {
    region,
    fetchedAt: new Date(now).toISOString(),
    jobs,
    errors: results.flatMap((r) => r.errors),
    sources: sources.map(({ id, name, url }, i) => ({
      id,
      name,
      url,
      count: results[i].jobs.length,
      skipped: Boolean(results[i].skipped)
    }))
  };
  // Only cache when at least one source answered, so a transient failure is retried soon.
  if (jobs.length > 0) caches.set(region, { at: now, payload });
  return { ...payload, cached: false };
}

/** Builds the request handler (options let tests inject fake sources). */
export function createJobsHandler(options = {}) {
  return (req, res) => handleJobsRequest(req, res, options);
}

export default async function handler(req, res) {
  return handleJobsRequest(req, res);
}

async function handleJobsRequest(req, res, options = {}) {
  if (!requireSessionIfConfigured(req, res)) return;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET, HEAD');
    res.end('Method not allowed');
    return;
  }
  try {
    const payload = await getJobsPayload({ region: regionFromUrl(req.url), ...options });
    const ok = payload.jobs.length > 0 || payload.errors.length === 0;
    res.statusCode = ok ? 200 : 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    // With a password the answer must not sit in the shared CDN cache (anyone could read it there).
    const cacheable = isAuthConfigured() ? 'private, max-age=3600' : 'public, max-age=3600, s-maxage=43200, stale-while-revalidate=3600';
    res.setHeader('Cache-Control', ok ? cacheable : 'no-store');
    res.end(req.method === 'HEAD' ? undefined : JSON.stringify(payload));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ error: 'jobs-unavailable', message: err?.message || 'erro' }));
  }
}
