import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  normalizeTerm,
  flashcardSource,
  buildVault,
  vaultStats,
  filterVault
} from '../src/services/progressVault.js';

const TODAY = '2026-11-29';
const dict = [
  { id: 'p1', word: 'abandonner', translation: 'abandonar', ipa: '/a.bɑ̃.dɔ.ne/', level: 'B1' },
  { id: 'p2', word: 'bonjour', translation: 'bom dia', ipa: '/bɔ̃.ʒuʁ/', level: 'A1' }
];
const rec = (id, wordId, word, recordedAt, score = null, source = 'pronunciationLibrary') => ({ id, wordId, word, recordedAt, score, source, durationSec: 1.5 });

describe('helpers', () => {
  it('normalizeTerm unites the same word written differently and keeps accents', () => {
    expect(normalizeTerm('  « Abandonner » ')).toBe('abandonner');
    expect(normalizeTerm('Bonjour !')).toBe('bonjour');
    expect(normalizeTerm('été')).not.toBe(normalizeTerm('ete'));
  });

  it('flashcardSource reads where a card came from', () => {
    expect(flashcardSource({ category: 'Dicionário Diário • A1' })).toBe('dictionary');
    expect(flashcardSource({ category: 'Caderno de Erros • Shadowing Studio (A1 • Liaisons)' })).toBe('shadowing');
    expect(flashcardSource({ category: 'Caderno de Erros • TCF Oral T1' })).toBe('tcf');
    expect(flashcardSource({ category: 'Caderno de Erros • Prof. Camille (Etapa 2)' })).toBe('ai');
    expect(flashcardSource({ category: 'Leitura Guiada • Le Petit Prince' })).toBe('reading');
    expect(flashcardSource({ category: 'Personalizado' })).toBe('deck');
  });
});

describe('buildVault', () => {
  it('a word recorded in the Pronunciation library becomes a card with its recordings (newest first)', () => {
    const vault = buildVault({
      recordings: [rec(1, 'p1', 'abandonner', '2026-10-01T10:00:00Z', 55), rec(2, 'p1', 'abandonner', '2026-11-20T10:00:00Z', 82)],
      pronunciationDict: dict,
      today: TODAY
    });
    expect(vault).toHaveLength(1);
    expect(vault[0]).toMatchObject({
      term: 'abandonner',
      translation: 'abandonar',
      ipa: '/a.bɑ̃.dɔ.ne/',
      sources: ['pronunciation'],
      recordingIds: [2, 1],
      recordingCount: 2,
      firstScore: 55,
      lastScore: 82,
      bestScore: 82,
      status: 'reviewing'
    });
  });

  it('merges the same word from the dictionary, a flashcard and recordings into one card', () => {
    const vault = buildVault({
      dailyWords: [
        { id: 10, word: 'Bonjour', translation: 'bom dia', studiedAt: '2026-11-01', reviewDates: ['2026-11-16', '2026-12-01'] },
        { id: 11, word: 'merci', translation: 'obrigado' } // não estudada: não entra
      ],
      flashcards: [{ id: 5, front: 'bonjour', back: 'bom dia', category: 'Dicionário Diário • A1', repetition: 0, reviewDates: ['2026-12-14'] }],
      recordings: [rec(3, 'p2', 'bonjour', '2026-11-02T08:00:00Z')],
      pronunciationDict: dict,
      today: TODAY
    });
    expect(vault).toHaveLength(1);
    const [entry] = vault;
    expect(entry.sources.sort()).toEqual(['dictionary', 'pronunciation']);
    expect(entry).toMatchObject({ dailyWordId: 10, flashcardId: 5, due: true, dueFrom: ['dictionary'], nextReview: '2026-11-16' });
  });

  it('mastered wins over reviewing and is never due', () => {
    const vault = buildVault({
      dailyWords: [{ id: 1, word: 'chat', studiedAt: '2026-09-01', isMastered: true, reviewDates: [] }],
      flashcards: [{ id: 2, front: 'chat', back: 'gato', repetition: 1, reviewDates: ['2026-09-16', '2026-10-01', '2026-10-16'] }],
      pronunciationDict: [],
      today: TODAY
    });
    expect(vault[0].status).toBe('mastered');
    expect(vault[0].due).toBe(false);
  });

  it('a never-reviewed flashcard is "new"; due cards come first', () => {
    const vault = buildVault({
      flashcards: [
        { id: 1, front: 'rendez-vous', back: 'compromisso', repetition: 0, reviewDates: ['2026-12-20'], createdAt: '2026-11-28T00:00:00Z' },
        { id: 2, front: 'pourtant', back: 'no entanto', repetition: 0, reviewDates: ['2026-11-20'], createdAt: '2026-11-01T00:00:00Z' }
      ],
      pronunciationDict: [],
      today: TODAY
    });
    expect(vault.map((e) => e.term)).toEqual(['pourtant', 'rendez-vous']);
    expect(vault[1].status).toBe('new');
    expect(vault[0].dueFrom).toEqual(['flashcard']);
  });
});

describe('stats and filters', () => {
  const vault = buildVault({
    dailyWords: [{ id: 1, word: 'chat', studiedAt: '2026-09-01', isMastered: true, reviewDates: [] }],
    flashcards: [{ id: 2, front: 'pourtant', back: 'no entanto', repetition: 0, reviewDates: ['2026-11-20'] }],
    recordings: [rec(1, 'p1', 'abandonner', '2026-11-03T10:00:00Z', 60), rec(2, 'p1', 'abandonner', '2026-11-25T10:00:00Z', 80), rec(3, 'p2', 'bonjour', '2026-10-10T10:00:00Z', 50)],
    pronunciationDict: dict,
    today: TODAY
  });

  it('vaultStats counts the queue, statuses, recordings this month and the monthly average', () => {
    const stats = vaultStats(vault, { now: new Date(2026, 10, 29), months: 3 });
    expect(stats).toMatchObject({ dueToday: 1, mastered: 1, total: 4, recordingsThisMonth: 2 });
    expect(stats.monthly.map((m) => m.key)).toEqual(['2026-09', '2026-10', '2026-11']);
    expect(stats.monthly.map((m) => m.avgScore)).toEqual([null, 50, 70]);
  });

  it('filterVault by status, recordings, source and search (word or translation)', () => {
    expect(filterVault(vault, { status: 'due' }).map((e) => e.term)).toEqual(['pourtant']);
    expect(filterVault(vault, { status: 'recorded' })).toHaveLength(2);
    expect(filterVault(vault, { source: 'dictionary' }).map((e) => e.term)).toEqual(['chat']);
    expect(filterVault(vault, { query: 'abandonar' }).map((e) => e.term)).toEqual(['abandonner']);
  });
});

describe('with the database', () => {
  it('loadVault reads flashcards, studied words and recordings (without audio); reviewVaultEntry updates both systems', async () => {
    const dbMod = await import('../src/services/db.js');
    await dbMod.initDatabase();
    const vr = await import('../src/services/voiceRecordings.js');
    const vault = await import('../src/services/progressVault.js');

    const blob = new Blob([new Uint8Array(800)], { type: 'audio/webm' });
    const saved = await vr.saveVoiceRecording({ wordId: 'p-x', word: 'abandonner', blob, durationSec: 1.2 });
    const card = await dbMod.addFlashcard({ front: 'pourtant', back: 'no entanto' });
    await dbMod.db.flashcards.update(card.id, { reviewDates: ['2026-11-01', '2026-11-16', '2026-12-01'], repetition: 0 });

    const entries = await vault.loadVault({ today: TODAY });
    const recorded = entries.find((e) => e.term === 'abandonner');
    expect(recorded.recordingIds).toEqual([saved.id]);
    expect(recorded.recordings[0].audio).toBeUndefined();

    const fetched = await vr.getRecordingsByIds([saved.id, 999]);
    expect(fetched).toHaveLength(1);
    expect(fetched[0].audio.byteLength).toBe(800);

    const due = entries.find((e) => e.term === 'pourtant');
    expect(due.due).toBe(true);
    expect(await vault.reviewVaultEntry(due, 4, { today: TODAY })).toEqual(['flashcard']);
    expect((await dbMod.db.flashcards.get(card.id)).repetition).toBe(1);
    dbMod.db.close();
  });
});

describe('DeckTab (SSR)', () => {
  it('shows stats, the review queue and the cards', async () => {
    const { DeckTab } = await import('../src/features/deck/DeckTab.jsx');
    const entries = buildVault({
      flashcards: [{ id: 2, front: 'pourtant', back: 'no entanto', repetition: 0, reviewDates: ['2026-11-20'] }],
      recordings: [rec(1, 'p1', 'abandonner', '2026-11-03T10:00:00Z', 60)],
      pronunciationDict: dict,
      today: TODAY
    });
    const html = renderToString(<DeckTab initialEntries={entries} />);
    expect(html).toContain('O cofre do seu progresso');
    expect(html).toContain('Revisão do dia');
    expect(html).toContain('Mostrar tradução');
    expect(html).toContain('abandonner');
    expect(html).toContain('Suas fichas (<!-- -->2<!-- -->)');
    expect(html).not.toContain('Sua Rotina Guiada');
  });

  it('empty vault explains how to fill it', async () => {
    const { DeckTab } = await import('../src/features/deck/DeckTab.jsx');
    const html = renderToString(<DeckTab initialEntries={[]} />);
    expect(html).toContain('Nada para revisar hoje');
    expect(html).toContain('Seu cofre ainda está vazio');
  });
});
