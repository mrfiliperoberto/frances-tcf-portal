import { formatDateYYYYMMDD } from '../sm2Algorithm';
import { getJobProfile, listJobPostings, saveJobProfile, upsertJobPostings } from '../jobsStore';

export const JOBS_ENDPOINT = '/api/jobs';
/** Remote jobs for working from Brazil ("Brasil" view), a separate response to keep each one small. */
export const BRAZIL_JOBS_ENDPOINT = '/api/jobs?region=br';

/** True when the last successful fetch was not today (local date) — one automatic fetch a day. */
export function shouldAutoRefresh(profile, now = new Date()) {
  if (!profile?.lastFetchAt) return true;
  return formatDateYYYYMMDD(new Date(profile.lastFetchAt)) !== formatDateYYYYMMDD(now);
}

/** True when the posting was first seen today (local date): shown with 🆕. */
export function isNewToday(posting, now = new Date()) {
  return Boolean(posting?.firstSeenAt) && formatDateYYYYMMDD(new Date(posting.firstSeenAt)) === formatDateYYYYMMDD(now);
}

/** "agora", "há 5 min", "há 3 h", "há 2 dias", or "" for invalid dates. */
export function timeAgo(iso, now = new Date()) {
  const time = new Date(iso).getTime();
  if (!iso || Number.isNaN(time)) return '';
  const minutes = Math.max(0, Math.floor((now.getTime() - time) / 60000));
  if (minutes < 1) return 'agora';
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'há 1 dia' : `há ${days} dias`;
}

let inFlight = null;

/**
 * Fetches /api/jobs and /api/jobs?region=br in parallel, merges the postings into IndexedDB and
 * records the fetch time. Returns { added, addedIds, total, errors }. Throws only when both fail
 * (one failing is recorded in lastFetchError). Calls made while a fetch is running share it (the
 * app start and the tab can both ask for one).
 */
export function refreshJobs(options = {}) {
  if (!inFlight) {
    inFlight = runRefresh(options).finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}

async function fetchPayload(fetchImpl, endpoint) {
  const res = await fetchImpl(endpoint, { headers: { Accept: 'application/json' } });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('O servidor de vagas não respondeu (endpoint /api/jobs indisponível).');
  }
  const payload = await res.json();
  if (!res.ok && !(payload?.jobs?.length > 0)) {
    throw new Error(payload?.message || `HTTP ${res.status}`);
  }
  return payload;
}

async function runRefresh({ fetchImpl = fetch, now = new Date() } = {}) {
  const [main, brazil] = await Promise.allSettled([fetchPayload(fetchImpl, JOBS_ENDPOINT), fetchPayload(fetchImpl, BRAZIL_JOBS_ENDPOINT)]);
  if (main.status === 'rejected' && brazil.status === 'rejected') {
    const err = main.reason instanceof Error ? main.reason : new Error('Falha ao buscar vagas.');
    await saveJobProfile({ lastFetchError: err.message || 'Falha ao buscar vagas.' });
    throw err;
  }

  const payloads = [main, brazil].filter((r) => r.status === 'fulfilled').map((r) => r.value);
  const jobs = payloads.flatMap((payload) => (Array.isArray(payload.jobs) ? payload.jobs : []));
  const errors = payloads.flatMap((payload) => (Array.isArray(payload.errors) ? payload.errors : []));
  const partialError =
    main.status === 'rejected'
      ? `Feed principal: ${main.reason?.message || 'falhou'}`
      : brazil.status === 'rejected'
        ? `Vagas do Brasil: ${brazil.reason?.message || 'falhou'}`
        : null;
  const { added, addedIds } = await upsertJobPostings(jobs, { now });
  await saveJobProfile({ lastFetchAt: now.toISOString(), lastFetchError: partialError });
  return { added, addedIds, total: jobs.length, errors: partialError ? [...errors, partialError] : errors };
}

/** Loads profile + stored postings in one call (used when the tab opens). */
export async function loadJobAlertsState() {
  const [profile, postings] = await Promise.all([getJobProfile(), listJobPostings()]);
  return { profile, postings };
}
