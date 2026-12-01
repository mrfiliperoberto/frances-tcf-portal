/**
 * Target companies on the device: which postings belong to a target, per-company status
 * ("contratando") and the alert list (new postings at followed targets that fit the profile).
 */
import { TARGET_COMPANIES } from '../../../server/jobs/targetCompanies.js';

const fold = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const BY_ID = new Map(TARGET_COMPANIES.map((t) => [t.id, t]));
const BY_NAME = new Map(TARGET_COMPANIES.flatMap((t) => [t.name, ...(t.aliases || [])].map((n) => [fold(n), t])));

/** The target a posting belongs to (server tag first, then the company name / aliases), or null. */
export function matchTarget(job) {
  if (job?.targetId && BY_ID.has(job.targetId)) return BY_ID.get(job.targetId);
  return BY_NAME.get(fold(job?.company)) || null;
}

/** Ids the user follows: `profile.followedTargets` (null = every target). */
export function followedTargetIds(profile, targets = TARGET_COMPANIES) {
  const list = profile?.followedTargets;
  return new Set(Array.isArray(list) ? list : targets.map((t) => t.id));
}

const QUEBEC_RE = /\b(quebec|qubec|montreal|montral|laval|gatineau|sherbrooke|saguenay|levis|brossard|longueuil|pointe claire|qc)\b/;

/** True when the posting is in Québec (it does not count for Mobilité francophone). */
export function isInQuebec(job) {
  return job?.province === 'QC' || QUEBEC_RE.test(fold(`${job?.location || ''}`));
}

/**
 * A posting that should raise the target alert: followed target, a track of the profile, not
 * mid/senior, not dismissed and outside Québec.
 */
export function isTargetAlertJob(job, profile, followed = followedTargetIds(profile)) {
  if (!job?.target || !followed.has(job.target.id)) return false;
  if (profile?.tracks?.length && !profile.tracks.includes(job.track)) return false;
  if (job.level === 'senior' || job.level === 'mid') return false;
  if (job.status === 'dismissed') return false;
  return !isInQuebec(job);
}

/** Alert postings first seen after `since` (ISO; null = all), newest first. */
export function pendingTargetAlerts(classified, profile, since = profile?.targetsSeenAt ?? null) {
  const followed = followedTargetIds(profile);
  return classified
    .filter((job) => isTargetAlertJob(job, profile, followed))
    .filter((job) => !since || String(job.firstSeenAt || '') > since)
    .sort((a, b) => String(b.firstSeenAt || '').localeCompare(String(a.firstSeenAt || '')));
}

/** "TD Bank (2), Medavie (1)" for a list of alert postings. */
export function summarizeAlertCompanies(jobs, max = 3) {
  const counts = new Map();
  jobs.forEach((job) => counts.set(job.target.name, (counts.get(job.target.name) || 0) + 1));
  const parts = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => `${name} (${n})`);
  return parts.length > max ? `${parts.slice(0, max).join(', ')} e mais ${parts.length - max}` : parts.join(', ');
}

/**
 * Per-target status: { total, outsideQuebec, alerts, latestAt } from the classified postings.
 * `total` counts every stored posting (any track); `alerts` the ones that fit the profile.
 */
export function targetStats(classified, profile, targets = TARGET_COMPANIES) {
  const followed = followedTargetIds(profile, targets);
  const stats = new Map(targets.map((t) => [t.id, { total: 0, outsideQuebec: 0, alerts: 0, latestAt: null }]));
  classified.forEach((job) => {
    if (!job.target || !stats.has(job.target.id) || job.status === 'dismissed') return;
    const s = stats.get(job.target.id);
    s.total += 1;
    if (!isInQuebec(job)) s.outsideQuebec += 1;
    if (isTargetAlertJob(job, profile, followed)) s.alerts += 1;
    const at = job.postedAt || job.firstSeenAt;
    if (at && (!s.latestAt || at > s.latestAt)) s.latestAt = at;
  });
  return stats;
}

export { TARGET_COMPANIES };
