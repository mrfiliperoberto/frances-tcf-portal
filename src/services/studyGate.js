/**
 * Daily study sequence ("trilha diária"): which tabs are open today.
 *
 * Order: Dicionário Diário -> Daily Cartoon -> Leitura Guiada -> Teoria em Vídeo. Each step opens
 * after the previous one is proven (notebook photo). Everything else opens after the 4 steps, or
 * for the whole day with an emergency pass. Some tabs are always open (dashboard, the dictionary
 * itself and the SM-2 review deck, so spaced-repetition reviews never pile up).
 */
import { useCallback, useEffect, useState } from 'react';
import { getDailyProgress, EMPTY_PILLARS } from './db';
import { formatDateYYYYMMDD } from './sm2Algorithm';

export const STUDY_STEPS = Object.freeze([
  { pillar: 'dictionary', tab: 'dicionario', label: 'Dicionário Diário' },
  { pillar: 'cartoon', tab: 'cartoon', label: 'Daily Cartoon' },
  { pillar: 'reading', tab: 'leitura', label: 'Leitura Guiada' },
  { pillar: 'videoLesson', tab: 'videoaula', label: 'Teoria em Vídeo' }
]);

/** Always reachable: dashboard, the first step and the SM-2 review deck ('prova-visto' is an alias of 'hoje'). */
export const ALWAYS_OPEN_TABS = Object.freeze(['dashboard', 'dicionario', 'hoje', 'prova-visto']);

export function allStepsDone(pillars) {
  return STUDY_STEPS.every((step) => Boolean(pillars?.[step.pillar]));
}

/** First step not done yet, or null. */
export function nextStep(pillars) {
  return STUDY_STEPS.find((step) => !pillars?.[step.pillar]) || null;
}

/**
 * { locked, reason, requiredStep } for a tab given today's state.
 * state = { pillars, emergencyPassActive }
 */
export function getTabLock(tabId, { pillars = EMPTY_PILLARS, emergencyPassActive = false } = {}) {
  const open = { locked: false, reason: '', requiredStep: null };
  if (ALWAYS_OPEN_TABS.includes(tabId) || emergencyPassActive) return open;

  const stepIndex = STUDY_STEPS.findIndex((step) => step.tab === tabId);
  if (stepIndex !== -1) {
    const missing = STUDY_STEPS.slice(0, stepIndex).find((step) => !pillars?.[step.pillar]);
    return missing
      ? { locked: true, reason: `Conclua e comprove o ${missing.label} para desbloquear.`, requiredStep: missing }
      : open;
  }

  const missing = nextStep(pillars);
  return missing
    ? { locked: true, reason: `Conclua a trilha do dia (próxima etapa: ${missing.label}) para desbloquear.`, requiredStep: missing }
    : open;
}

/* ---------- change notifications (dashboard -> sidebar/app) ---------- */

const listeners = new Set();

export function notifyStudyGateChanged() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // a failing listener must not break the others
    }
  });
}

export function subscribeStudyGate(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * React hook with today's gate state. Reloads when notified and when the local date changes
 * (checked every minute), so locks reset at midnight.
 */
export function useStudyGate() {
  const [state, setState] = useState({ ready: false, date: formatDateYYYYMMDD(new Date()), pillars: { ...EMPTY_PILLARS }, emergencyPassActive: false });

  const reload = useCallback(async () => {
    const date = formatDateYYYYMMDD(new Date());
    try {
      const progress = await getDailyProgress(date);
      setState({
        ready: true,
        date,
        pillars: { ...EMPTY_PILLARS, ...(progress?.pillars || {}) },
        emergencyPassActive: Boolean(progress?.emergencyPass)
      });
    } catch {
      // database unavailable: keep everything open rather than locking the user out
      setState({ ready: true, date, pillars: { ...EMPTY_PILLARS }, emergencyPassActive: true });
    }
  }, []);

  useEffect(() => {
    reload();
    const unsubscribe = subscribeStudyGate(reload);
    const timer = setInterval(() => {
      if (formatDateYYYYMMDD(new Date()) !== state.date) reload();
    }, 60_000);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [reload, state.date]);

  return { ...state, reload };
}
