import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { WRITING_UNITS, WRITING_STAGES, WRITING_FINAL_DAY } from '../src/data/writingCourse.js';
import {
  TOTAL_WRITING_DAYS,
  dayPlan,
  stageRanges,
  normalizeAnswer,
  checkAnswer,
  checkDictation,
  isOpenExercise,
  countWords,
  wordStatus,
  minWordsToComplete,
  nextWritingDay,
  writingStats,
  clampDay
} from '../src/services/writingCourse.js';
import { normalizeWritingCorrection } from '../src/services/geminiValidation.js';
import { ExerciseItem, FeedbackPanel, CourseMap } from '../src/features/writing/WritingTab.jsx';
import { NAVIGATION_GROUPS } from '../src/components/layout/Sidebar.jsx';

describe('writing course data', () => {
  it('covers exactly 365 days: 52 units of 7 days + the final simulation', () => {
    expect(WRITING_UNITS).toHaveLength(52);
    expect(WRITING_UNITS.length * 7 + 1).toBe(TOTAL_WRITING_DAYS);
    expect(WRITING_FINAL_DAY.day).toBe(365);
    expect(new Set(WRITING_UNITS.map((u) => u.id)).size).toBe(52);
    expect(WRITING_STAGES.map((s) => s.level)).toEqual(['A1', 'A2', 'B1', 'B2']);
  });

  it('every unit is complete and stages only move forward', () => {
    let lastStage = 1;
    WRITING_UNITS.forEach((u) => {
      expect(u.stage, u.id).toBeGreaterThanOrEqual(lastStage);
      lastStage = u.stage;
      expect(u.rule.length, u.id).toBeGreaterThan(40);
      expect(u.examples.length, u.id).toBeGreaterThanOrEqual(3);
      expect(u.exercises, u.id).toHaveLength(6);
      expect(u.prompts, u.id).toHaveLength(4);
      expect(u.weekly?.fr, u.id).toBeTruthy();
      u.exercises.forEach((e) => expect(e.answers.length, `${u.id}: ${e.prompt}`).toBeGreaterThan(0));
    });
  });

  it('the first accepted answer of every closed exercise is graded correct', () => {
    WRITING_UNITS.forEach((u) =>
      u.exercises.filter((e) => !isOpenExercise(e)).forEach((e) => expect(checkAnswer(e, e.answers[0]), `${u.id}: ${e.prompt}`).toBe('correct'))
    );
  });

  it('stage ranges follow the units', () => {
    expect(stageRanges().map((s) => [s.firstDay, s.lastDay])).toEqual([
      [1, 63],
      [64, 154],
      [155, 273],
      [274, 365]
    ]);
  });
});

describe('day plan', () => {
  it('runs the 7-day week: learn, practice, dictation, rewrite, weekly', () => {
    expect(dayPlan(1)).toMatchObject({ kind: 'learn', unitNumber: 1, dayInUnit: 1, words: [15, 40] });
    expect(dayPlan(1).exercises.map((e) => e.key)).toEqual(['u01-0', 'u01-1']);
    expect(dayPlan(3).exercises.map((e) => e.key)).toEqual(['u01-4', 'u01-5']);
    expect(dayPlan(4)).toMatchObject({ kind: 'dictation', exercises: [] });
    expect(dayPlan(4).dictation).toHaveLength(3);
    expect(dayPlan(5)).toMatchObject({ kind: 'rewrite', rewriteOf: 1 });
    expect(dayPlan(6)).toMatchObject({ kind: 'rewrite', rewriteOf: 2 });
    expect(dayPlan(7)).toMatchObject({ kind: 'weekly', words: [23, 60] });
    expect(dayPlan(8)).toMatchObject({ unitNumber: 2, kind: 'learn' });
  });

  it('uses TCF task lengths and the final simulation', () => {
    expect(dayPlan(323).unit.id).toBe('u47');
    expect(dayPlan(323).words).toEqual([60, 120]);
    expect(dayPlan(329).words).toEqual([60, 120]); // weekly of a TCF unit keeps the task length
    expect(dayPlan(337).words).toEqual([120, 180]);
    expect(dayPlan(365)).toMatchObject({ kind: 'final', unit: null, words: [300, 450] });
    expect(clampDay(0)).toBe(1);
    expect(clampDay(999)).toBe(365);
  });
});

describe('answer checking', () => {
  it('ignores case, spacing, final punctuation and apostrophe style', () => {
    expect(normalizeAnswer('  J’ai  25 ans . ')).toBe("j'ai 25 ans");
    expect(normalizeAnswer('Tu viens ?')).toBe('tu viens');
    const ex = { prompt: 'Je ___ étudiant.', answers: ['suis', 'Je suis étudiant.'] };
    expect(checkAnswer(ex, 'suis')).toBe('correct');
    expect(checkAnswer(ex, 'je suis étudiant')).toBe('correct');
    expect(checkAnswer(ex, 'es')).toBe('wrong');
    expect(checkAnswer(ex, '')).toBe('empty');
  });

  it('flags missing accents separately and checks dictation', () => {
    const ex = { prompt: 'Traduza', answers: ['Elle est fatiguée.'] };
    expect(checkAnswer(ex, 'elle est fatiguee')).toBe('accents');
    expect(checkDictation('Il fait très froid en janvier.', 'il fait très froid en janvier')).toBe('correct');
    expect(checkDictation('Il fait très froid en janvier.', 'il fait tres froid en janvier')).toBe('accents');
  });

  it('recognizes open exercises', () => {
    expect(isOpenExercise({ prompt: '(abertura informal)' })).toBe(true);
    expect(isOpenExercise({ prompt: 'Je ___ étudiant.' })).toBe(false);
  });
});

describe('text and progress', () => {
  it('counts words and grades the length', () => {
    expect(countWords("Je m'appelle Ana. J'ai 30 ans !")).toBe(6);
    expect(countWords('   ')).toBe(0);
    expect(wordStatus(10, [15, 40])).toBe('short');
    expect(wordStatus(20, [15, 40])).toBe('ok');
    expect(wordStatus(50, [15, 40])).toBe('long');
    expect(minWordsToComplete([15, 40])).toBe(9);
  });

  it('finds the next day and sums the stats', () => {
    const entries = [
      { day: 1, completedAt: '2026-12-01T10:00:00Z', wordCount: 20, feedback: { corrections: [{}, {}] } },
      { day: 2, completedAt: '2026-12-02T10:00:00Z', wordCount: 30, feedback: { corrections: [] } },
      { day: 3, completedAt: null, wordCount: 5 }
    ];
    expect(nextWritingDay(entries)).toBe(3);
    expect(nextWritingDay([])).toBe(1);
    const stats = writingStats(entries);
    expect(stats).toMatchObject({ daysDone: 2, words: 50, avgErrorsRecent: 1, avgErrorsPrevious: null });
    expect(stats.byStage[0]).toEqual({ id: 1, done: 2, total: 63 });
  });

  it('normalizes the AI correction', () => {
    const out = normalizeWritingCorrection({ score: '8.4', summary: 'Bom texto.', corrections: [{ original: 'je suis 30 ans', corrected: "j'ai 30 ans", explanation: 'Idade usa avoir.' }, null], correctedText: "J'ai 30 ans.", tip: 'Revise avoir.' });
    expect(out).toEqual({ score: 8, summary: 'Bom texto.', corrections: [{ original: 'je suis 30 ans', corrected: "j'ai 30 ans", explanation: 'Idade usa avoir.' }], correctedText: "J'ai 30 ans.", tip: 'Revise avoir.' });
    expect(normalizeWritingCorrection({ score: 99 }).score).toBe(10);
  });

  it('saves drafts and completes days in IndexedDB', async () => {
    const dbMod = await import('../src/services/db.js');
    await dbMod.initDatabase();
    const store = await import('../src/services/writingProgress.js');
    const draft = await store.saveWritingEntry(1, { text: 'Je suis brésilien.' });
    expect(draft).toMatchObject({ day: 1, wordCount: 3, completedAt: null });
    const done = await store.completeWritingDay(1, { text: 'Je suis brésilien et développeur.' });
    expect(done.completedAt).toBeTruthy();
    const again = await store.completeWritingDay(1, {});
    expect(again.completedAt).toBe(done.completedAt);
    expect((await store.listWritingEntries()).map((e) => e.day)).toEqual([1]);
    dbMod.db.close();
  });
});

describe('writing UI', () => {
  it('is in the menu next to the reading', () => {
    const items = NAVIGATION_GROUPS.find((g) => g.items.some((i) => i.id === 'escrita')).items.map((i) => i.id);
    expect(items.indexOf('escrita')).toBe(items.indexOf('leitura') + 1);
  });

  it('renders an exercise with its saved result', () => {
    const exercise = { key: 'u01-0', instruction: 'Complete com o verbo être.', prompt: 'Je ___ étudiant.', answers: ['suis'] };
    const html = renderToString(<ExerciseItem index={0} exercise={exercise} saved={{ answer: 'es', result: 'wrong' }} onSave={() => {}} />);
    expect(html).toContain('Complete com o verbo être.');
    expect(html).toContain('Resposta esperada');
    expect(html).toContain('Minha resposta também está certa');
  });

  it('renders the AI feedback and the course map', () => {
    const feedback = { score: 7, summary: 'Bom começo.', corrections: [{ original: 'je suis 30 ans', corrected: "j'ai 30 ans", explanation: 'Idade usa avoir.' }], correctedText: "J'ai 30 ans.", tip: 'Revise avoir.' };
    const html = renderToString(<FeedbackPanel feedback={feedback} onSpeak={() => {}} onSaveError={() => {}} />);
    expect(html).toContain('7/10');
    expect(html).toContain('Salvar no Deck SM-2');
    const map = renderToString(<CourseMap doneDays={new Set([1, 2])} currentDay={3} selectedDay={3} onPick={() => {}} />);
    expect(map).toMatch(/Etapa (<!-- -->)?4/);
    expect(map).toContain('Simulado das 3 tarefas do TCF');
    expect((map.match(/aria-label="Dia /g) || []).length).toBe(365);
  });
});
