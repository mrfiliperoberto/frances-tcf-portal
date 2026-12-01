/**
 * Target companies (server/jobs/targetCompanies.js) that are not already read with the Canadian
 * career pages: Workday boards and other public ATS boards. Postings carry `targetId`, so the
 * client can raise the "empresa-alvo contratando" alert. Canada only.
 */
import { fetchBoardPostings, makeJob } from './companies.js';
import { TARGET_COMPANIES } from './targetCompanies.js';
import { fetchWorkdayTargetJobs, provinceFrom } from './workday.js';

export const MAX_JOBS_PER_TARGET = 25;

/** Targets this source reads (the 'company-list' ones come with the career pages). */
export function monitoredTargets(targets = TARGET_COMPANIES) {
  return targets.filter((t) => t.monitor && typeof t.monitor === 'object');
}

async function fetchAtsTargetJobs(target, options) {
  const [city, province] = String(target.hq).split(',').map((s) => s.trim());
  const company = { name: target.name, city, province: province || '', ats: target.monitor.ats, token: target.monitor.token };
  const raws = await fetchBoardPostings(company, options);
  return raws
    .filter((raw) => provinceFrom(raw.location)) // Canada only
    .map((raw) => makeJob(company, raw))
    .filter(Boolean)
    .map((job) => ({ ...job, source: 'target', targetId: target.id, sourceName: `${target.name} (página de carreiras)` }));
}

/**
 * All boards in parallel; each Workday board runs its searches one after another
 * (WORKDAY_DELAY_MS apart). One failing board does not stop the rest.
 */
export async function fetchTargetJobs({ fetchImpl = fetch, targets = TARGET_COMPANIES, delayMs } = {}) {
  const jobs = [];
  const errors = [];
  await Promise.all(
    monitoredTargets(targets).map(async (target) => {
      try {
        const list =
          target.monitor.ats === 'workday'
            ? await fetchWorkdayTargetJobs(target, { fetchImpl, ...(delayMs !== undefined ? { delayMs } : {}) })
            : await fetchAtsTargetJobs(target, { fetchImpl });
        jobs.push(...list.slice(0, MAX_JOBS_PER_TARGET));
      } catch (err) {
        const message = err?.message || 'erro';
        errors.push(message.startsWith(target.name) ? message : `${target.name}: ${message}`);
      }
    })
  );
  return { jobs, errors };
}
