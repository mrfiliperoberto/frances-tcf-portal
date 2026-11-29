import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SHADOWING_SENTENCES, SHADOWING_CATEGORIES } from '../src/data/shadowingSentences.js';
import {
  SHADOWING_STEPS,
  MASTERY_SCORE,
  MASTERY_DAYS,
  emptyProgress,
  deriveStatus,
  pickSentenceOfTheDay,
  summarizeProgress,
  shadowingWordId
} from '../src/services/shadowingProgress.js';
import { buildVault } from '../src/services/progressVault.js';

const TODAY = '2026-11-29';

describe('sentences data', () => {
  it('has 60 sentences with unique ids, from A1 to B2, in known categories', () => {
    expect(SHADOWING_SENTENCES).toHaveLength(60);
    expect(new Set(SHADOWING_SENTENCES.map((s) => s.id)).size).toBe(60);
    const levels = new Set(SHADOWING_SENTENCES.map((s) => s.level));
    expect([...levels].sort()).toEqual(['A1', 'A2', 'B1', 'B2']);
    for (const s of SHADOWING_SENTENCES) expect(SHADOWING_CATEGORIES).toContain(s.category);
  });

  it('keeps the original ids 1-10 (progress is stored by id)', () => {
    expect(SHADOWING_SENTENCES.find((s) => s.id === 1).french).toBe('Mes amis habitent dans un bel appartement à Montréal.');
    expect(SHADOWING_SENTENCES.find((s) => s.id === 10).level).toBe('B2');
  });

  it('every sentence has translation, phonetic guide, focus points and chunks that rebuild the sentence', () => {
    for (const s of SHADOWING_SENTENCES) {
      expect(s.portuguese, `#${s.id}`).toBeTruthy();
      expect(s.phoneticGuide, `#${s.id}`).toBeTruthy();
      expect(s.focusPoints.length, `#${s.id}`).toBeGreaterThanOrEqual(2);
      expect(s.chunks.length, `#${s.id}`).toBeGreaterThanOrEqual(2);
      expect(s.chunks.join(' '), `#${s.id}`).toBe(s.french);
    }
  });
});

describe('progress rules', () => {
  it('the method has 4 steps in order', () => {
    expect(SHADOWING_STEPS.map((s) => s.id)).toEqual(['listen', 'chunks', 'shadow', 'solo']);
  });

  it('deriveStatus: new → practicing → mastered by AI score or by days without AI', () => {
    expect(deriveStatus(undefined)).toBe('new');
    expect(deriveStatus(emptyProgress(1))).toBe('new');
    expect(deriveStatus({ ...emptyProgress(1), stepsDone: { listen: true } })).toBe('practicing');
    expect(deriveStatus({ ...emptyProgress(1), attempts: 2, bestScore: MASTERY_SCORE - 1 })).toBe('practicing');
    expect(deriveStatus({ ...emptyProgress(1), attempts: 1, bestScore: MASTERY_SCORE })).toBe('mastered');
    const days = Array.from({ length: MASTERY_DAYS }, (_, i) => `2026-11-${10 + i}`);
    expect(deriveStatus({ ...emptyProgress(1), attempts: MASTERY_DAYS, soloDays: days })).toBe('mastered');
  });

  it('sentence of the day: practicing (not today) first, then new, skipping mastered', () => {
    const list = SHADOWING_SENTENCES.slice(0, 4);
    const [a, b, c, d] = list;
    const progress = {
      [a.id]: { ...emptyProgress(a.id), bestScore: 95, attempts: 1 },
      [b.id]: { ...emptyProgress(b.id), stepsDone: { listen: true }, lastPracticedAt: `${TODAY}T08:00:00Z` },
      [c.id]: { ...emptyProgress(c.id), stepsDone: { listen: true }, lastPracticedAt: '2026-11-27T08:00:00Z' }
    };
    expect(pickSentenceOfTheDay(list, progress, { today: TODAY }).id).toBe(c.id);
    delete progress[c.id];
    expect(pickSentenceOfTheDay(list, progress, { today: TODAY }).id).toBe(c.id); // c agora é nova
    progress[c.id] = { ...emptyProgress(c.id), bestScore: 90 };
    progress[d.id] = { ...emptyProgress(d.id), bestScore: 90 };
    expect(pickSentenceOfTheDay(list, progress, { today: TODAY }).id).toBe(b.id); // só b não está dominada
  });

  it('summarizeProgress counts each state', () => {
    const list = SHADOWING_SENTENCES.slice(0, 3);
    const progress = { [list[0].id]: { ...emptyProgress(list[0].id), bestScore: 90 }, [list[1].id]: { ...emptyProgress(list[1].id), attempts: 1 } };
    expect(summarizeProgress(list, progress)).toEqual({ new: 1, practicing: 1, mastered: 1, total: 3 });
  });
});

describe('with the database', () => {
  it('saves steps, attempts per day and AI scores; never invents a score', async () => {
    const dbMod = await import('../src/services/db.js');
    await dbMod.initDatabase();
    const sp = await import('../src/services/shadowingProgress.js');

    await sp.markShadowingStep(7, 'listen');
    await sp.markShadowingStep(7, 'chunks');
    let rec = await sp.recordSoloAttempt(7, { today: '2026-11-28' });
    rec = await sp.recordSoloAttempt(7, { today: '2026-11-28' });
    expect(rec).toMatchObject({ attempts: 2, soloDays: ['2026-11-28'], bestScore: null, status: 'practicing' });
    expect(rec.stepsDone).toMatchObject({ listen: true, chunks: true, solo: true, shadow: false });

    rec = await sp.recordSoloScore(7, 72);
    rec = await sp.recordSoloScore(7, 88);
    rec = await sp.recordSoloScore(7, 60);
    expect(rec).toMatchObject({ lastScore: 60, bestScore: 88, status: 'mastered' });
    expect(rec.masteredAt).toBeTruthy();

    const all = await sp.getAllShadowingProgress();
    expect(all[7].bestScore).toBe(88);
    await expect(sp.markShadowingStep(7, 'dance')).rejects.toThrow();
    await expect(sp.recordSoloScore(7, 'abc')).rejects.toThrow();
    dbMod.db.close();
  });
});

describe('Deck integration', () => {
  it('a shadowing recording shows up in the Deck with the sentence translation', () => {
    const sentence = SHADOWING_SENTENCES.find((s) => s.id === 12);
    const vault = buildVault({
      recordings: [{ id: 1, wordId: shadowingWordId(12), word: sentence.french, source: 'shadowing', recordedAt: '2026-11-29T10:00:00Z', score: 77 }],
      pronunciationDict: [],
      today: TODAY
    });
    expect(vault[0]).toMatchObject({ term: sentence.french, translation: sentence.portuguese, sources: ['shadowing'], bestScore: 77 });
  });
});

describe('ShadowingStudio (SSR)', () => {
  it('shows the method, the trail with the sentence of the day and honest audio naming', async () => {
    const { ShadowingStudio } = await import('../src/features/shadowing/ShadowingStudio.jsx');
    const html = renderToString(<ShadowingStudio initialProgress={{}} />);
    expect(html).toContain('Fale junto, como uma sombra');
    expect(html).toContain('Sua trilha');
    expect(html).toContain('Frase do dia');
    expect(html).toContain('voz sintética');
    for (const label of ['Ouvir', 'Blocos', 'Sombra', 'Sozinho']) expect(html).toContain(label);
    expect(html).toContain('0<!-- --> dominadas');
    expect(html).not.toContain('Player Nativo');
  });

  it('never calls the AI evaluation without a key (the service returns a fake score offline)', () => {
    const src = readFileSync(fileURLToPath(new URL('../src/features/shadowing/ShadowingStudio.jsx', import.meta.url)), 'utf-8');
    expect(src).toMatch(/if \(!soloTake \|\| !hasApiKey \|\| busy\) return;/);
  });
});
