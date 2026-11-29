import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getTabLock, nextStep, allStepsDone, STUDY_STEPS, ALWAYS_OPEN_TABS, subscribeStudyGate, notifyStudyGateChanged } from '../src/services/studyGate.js';
import { NAVIGATION_GROUPS } from '../src/components/layout/Sidebar.jsx';

const none = { dictionary: false, cartoon: false, reading: false, videoLesson: false };
const upTo = (n) => Object.fromEntries(STUDY_STEPS.map((s, i) => [s.pillar, i < n]));

describe('daily study sequence', () => {
  it('follows Dicionário -> Cartoon -> Leitura -> Teoria', () => {
    expect(STUDY_STEPS.map((s) => s.tab)).toEqual(['dicionario', 'cartoon', 'leitura', 'videoaula']);
    expect(nextStep(none).tab).toBe('dicionario');
    expect(nextStep(upTo(2)).tab).toBe('leitura');
    expect(nextStep(upTo(4))).toBeNull();
    expect(allStepsDone(upTo(3))).toBe(false);
    expect(allStepsDone(upTo(4))).toBe(true);
  });

  it('opens each step only after the previous ones', () => {
    expect(getTabLock('dicionario', { pillars: none }).locked).toBe(false);
    expect(getTabLock('cartoon', { pillars: none })).toMatchObject({ locked: true, requiredStep: { tab: 'dicionario' } });
    expect(getTabLock('cartoon', { pillars: upTo(1) }).locked).toBe(false);
    expect(getTabLock('leitura', { pillars: upTo(1) }).reason).toMatch(/Daily Cartoon/);
    expect(getTabLock('videoaula', { pillars: upTo(3) }).locked).toBe(false);
  });

  it('keeps dashboard, dictionary and the SM-2 review deck always open', () => {
    ALWAYS_OPEN_TABS.forEach((tab) => expect(getTabLock(tab, { pillars: none }).locked).toBe(false));
    expect(ALWAYS_OPEN_TABS).toEqual(expect.arrayContaining(['dashboard', 'dicionario', 'hoje']));
  });

  it('locks every other menu tab until the 4 steps are done (or an emergency pass is active)', () => {
    const others = NAVIGATION_GROUPS.flatMap((g) => g.items.map((i) => i.id))
      .filter((id) => !ALWAYS_OPEN_TABS.includes(id) && !STUDY_STEPS.some((s) => s.tab === id));
    expect(others).toEqual(expect.arrayContaining(['tcf', 'ia', 'pronuncia', 'shadowing', 'newsletter', 'vagas', 'cinema', 'aulas']));
    others.forEach((id) => {
      expect(getTabLock(id, { pillars: upTo(3) }).locked, id).toBe(true);
      expect(getTabLock(id, { pillars: upTo(4) }).locked, id).toBe(false);
      expect(getTabLock(id, { pillars: none, emergencyPassActive: true }).locked, id).toBe(false);
    });
    expect(getTabLock('tcf', { pillars: upTo(2) }).reason).toMatch(/Leitura Guiada/);
  });

  it('notifies subscribers when the gate changes', () => {
    const fn = vi.fn();
    const unsubscribe = subscribeStudyGate(fn);
    notifyStudyGateChanged();
    unsubscribe();
    notifyStudyGateChanged();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('App routes every navigation through the gate and the sidebar shows locks', () => {
    const app = readFileSync(fileURLToPath(new URL('../src/App.jsx', import.meta.url)), 'utf-8');
    expect(app).toContain('setActiveTab={navigateTab}');
    expect(app).toContain('getTabLock={lockOf}');
    expect(app).not.toContain('onNavigateTab={setActiveTab}');
  });
});
