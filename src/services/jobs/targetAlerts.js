/**
 * Target-company alerts: classification with the target attached, the daily check when the app
 * opens (so the alert shows up even before the Alerta de Vagas tab is opened) and the optional
 * system notification.
 */
import { classifyJob } from './jobClassifier';
import { loadJobAlertsState, refreshJobs, shouldAutoRefresh } from './jobsService';
import { matchTarget, pendingTargetAlerts, summarizeAlertCompanies } from './targets';

/** Classified postings with `target` (the target company or null). */
export function classifyWithTargets(postings, profile) {
  return postings.map((posting) => ({ ...classifyJob(posting, profile), target: matchTarget(posting) }));
}

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/** System notification for new target postings (only when enabled and allowed). */
export function notifyTargetJobs(jobs, profile) {
  if (!jobs.length || !profile?.notifyTargets || !notificationsSupported() || Notification.permission !== 'granted') return false;
  try {
    const body = jobs.length === 1 ? `${jobs[0].target.name}: ${jobs[0].title}` : summarizeAlertCompanies(jobs);
    new Notification(`🎯 Empresa-alvo contratando (${jobs.length})`, { body, tag: 'target-companies', icon: '/icons/icon-192x192.png' });
    return true;
  } catch {
    return false; // some browsers only allow notifications from a service worker
  }
}

/** New alert postings among the ids a refresh just added. */
export function newAlertsFromRefresh(classified, profile, addedIds = []) {
  const added = new Set(addedIds);
  return pendingTargetAlerts(classified, profile, null).filter((job) => added.has(job.id));
}

/**
 * Runs when the app opens: refreshes the jobs once a day, notifies new target postings and
 * returns how many target alerts are waiting. Never throws (the app keeps working offline).
 */
export async function checkTargetAlerts({ refresh = true } = {}) {
  try {
    let state = await loadJobAlertsState();
    let fresh = [];
    if (refresh && shouldAutoRefresh(state.profile)) {
      const result = await refreshJobs().catch(() => null);
      if (result) {
        state = await loadJobAlertsState();
        fresh = newAlertsFromRefresh(classifyWithTargets(state.postings, state.profile), state.profile, result.addedIds);
        notifyTargetJobs(fresh, state.profile);
      }
    }
    const pending = pendingTargetAlerts(classifyWithTargets(state.postings, state.profile), state.profile);
    return { pending: pending.length, fresh: fresh.length };
  } catch {
    return { pending: 0, fresh: 0 };
  }
}
