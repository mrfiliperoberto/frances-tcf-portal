import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { LIBRARY_BOOKS, countSentences, getBook } from '../src/data/library/index.js';
import {
  emptyReading,
  bookStatus,
  bookProgressPercent,
  resumePosition,
  shelf
} from '../src/services/readingProgress.js';
import { toParagraphs } from '../src/features/literature/BookReader.jsx';

describe('library data', () => {
  it('has the 4 books with unique, stable ids and unique chapter/sentence ids', () => {
    expect(LIBRARY_BOOKS.map((b) => b.id)).toEqual(['le-petit-prince', 'petit-chaperon-rouge', 'fables-la-fontaine', 'maria-chapdelaine']);
    for (const book of LIBRARY_BOOKS) {
      expect(new Set(book.chapters.map((c) => c.id)).size, book.id).toBe(book.chapters.length);
      for (const ch of book.chapters) {
        expect(ch.sentences.length, `${book.id}/${ch.id}`).toBeGreaterThan(0);
        expect(new Set(ch.sentences.map((s) => s.id)).size, `${book.id}/${ch.id}`).toBe(ch.sentences.length);
        for (const s of ch.sentences) {
          expect(s.fr, `${book.id}/${ch.id}#${s.id}`).toBeTruthy();
          expect(s.pt, `${book.id}/${ch.id}#${s.id}`).toBeTruthy();
        }
      }
      expect(book.cover?.from && book.cover?.to && book.cover?.ink, book.id).toBeTruthy();
    }
  });

  it('public-domain books cite their Wikisource source', () => {
    for (const id of ['petit-chaperon-rouge', 'fables-la-fontaine', 'maria-chapdelaine']) {
      expect(getBook(id).source.url).toMatch(/^https:\/\/fr\.wikisource\.org\//);
    }
  });

  it('keeps the texts as fetched (spot checks)', () => {
    const fables = getBook('fables-la-fontaine');
    expect(fables.chapters.map((c) => c.title)).toEqual(['La Cigale et la Fourmi', 'Le Corbeau et le Renard', 'Le Lièvre et la Tortue']);
    expect(fables.chapters[1].sentences[0].fr).toBe('Maître Corbeau, sur un arbre perché,\nTenait en son bec un fromage.');
    expect(fables.chapters[2].sentences[0].fr).toBe('Rien ne sert de courir ; il faut partir à point.');
    expect(getBook('petit-chaperon-rouge').chapters[0].sentences.at(-1).fr).toBe('Et, en disant ces mots, ce méchant Loup se jeta sur le petit Chaperon rouge, et la mangea.');
    expect(getBook('maria-chapdelaine').chapters[0].sentences[1].fr).toBe('La porte de l’église de Péribonka s’ouvrit et les hommes commencèrent à sortir.');
  });
});

describe('reading progress rules', () => {
  const fables = getBook('fables-la-fontaine');
  const total = countSentences(fables); // 8 + 8 + 14 = 30

  it('status: unread → reading → finished', () => {
    expect(bookStatus(fables, undefined)).toBe('unread');
    expect(bookStatus(fables, { ...emptyReading(fables.id), openedAt: 'x' })).toBe('reading');
    expect(bookStatus(fables, { ...emptyReading(fables.id), openedAt: 'x', completedChapters: ['cigale', 'corbeau', 'lievre'] })).toBe('finished');
  });

  it('percent counts completed chapters plus the bookmark in the current chapter', () => {
    expect(total).toBe(30);
    expect(bookProgressPercent(fables, undefined)).toBe(0);
    expect(bookProgressPercent(fables, { ...emptyReading(fables.id), chapterId: 'cigale', sentenceIndex: 2 })).toBe(10); // 3/30
    expect(bookProgressPercent(fables, { ...emptyReading(fables.id), completedChapters: ['cigale'], chapterId: 'corbeau', sentenceIndex: 3 })).toBe(40); // 12/30
    expect(bookProgressPercent(fables, { ...emptyReading(fables.id), completedChapters: ['cigale', 'corbeau', 'lievre'] })).toBe(100);
  });

  it('resumePosition opens on the bookmark, or on the first unfinished chapter', () => {
    expect(resumePosition(fables, undefined)).toEqual({ chapterId: 'cigale', sentenceIndex: 0 });
    expect(resumePosition(fables, { ...emptyReading(fables.id), chapterId: 'corbeau', sentenceIndex: 5 })).toEqual({ chapterId: 'corbeau', sentenceIndex: 5 });
    expect(resumePosition(fables, { ...emptyReading(fables.id), completedChapters: ['cigale'], chapterId: 'cigale', sentenceIndex: 7 })).toEqual({ chapterId: 'corbeau', sentenceIndex: 0 });
  });

  it('shelf filters, searches and puts recently read first', () => {
    const progress = {
      'fables-la-fontaine': { ...emptyReading('fables-la-fontaine'), openedAt: 'a', lastReadAt: '2026-11-28T10:00:00Z', chapterId: 'cigale', sentenceIndex: 1 },
      'maria-chapdelaine': { ...emptyReading('maria-chapdelaine'), openedAt: 'a', lastReadAt: '2026-11-29T10:00:00Z', completedChapters: ['chapitre-1'] }
    };
    expect(shelf(LIBRARY_BOOKS, progress).map((i) => i.book.id).slice(0, 2)).toEqual(['maria-chapdelaine', 'fables-la-fontaine']);
    expect(shelf(LIBRARY_BOOKS, progress, { filter: 'reading' }).map((i) => i.book.id)).toEqual(['fables-la-fontaine']);
    expect(shelf(LIBRARY_BOOKS, progress, { filter: 'finished' }).map((i) => i.book.id)).toEqual(['maria-chapdelaine']);
    expect(shelf(LIBRARY_BOOKS, progress, { filter: 'unread' })).toHaveLength(2);
    expect(shelf(LIBRARY_BOOKS, progress, { query: 'perrault' }).map((i) => i.book.id)).toEqual(['petit-chaperon-rouge']);
  });

  it('toParagraphs groups sentences by the p flag and keeps their index', () => {
    const paragraphs = toParagraphs([{ id: 1, p: true, fr: 'a' }, { id: 2, fr: 'b' }, { id: 3, p: true, fr: 'c' }]);
    expect(paragraphs.map((p) => p.map((s) => s.index))).toEqual([[0, 1], [2]]);
  });
});

describe('with the database', () => {
  it('opens a book, saves the bookmark and completes chapters', async () => {
    const dbMod = await import('../src/services/db.js');
    await dbMod.initDatabase();
    const rp = await import('../src/services/readingProgress.js');

    let rec = await rp.openBook('fables-la-fontaine');
    expect(rec.openedAt).toBeTruthy();
    rec = await rp.saveBookmark('fables-la-fontaine', 'corbeau', 4);
    expect(rec).toMatchObject({ chapterId: 'corbeau', sentenceIndex: 4, finishedAt: null });
    await rp.setChapterCompleted('fables-la-fontaine', 'cigale');
    await rp.setChapterCompleted('fables-la-fontaine', 'corbeau');
    rec = await rp.setChapterCompleted('fables-la-fontaine', 'lievre');
    expect(rec.finishedAt).toBeTruthy();
    rec = await rp.setChapterCompleted('fables-la-fontaine', 'lievre', false);
    expect(rec.finishedAt).toBeNull();
    expect((await rp.getAllReadingProgress())['fables-la-fontaine'].completedChapters.sort()).toEqual(['cigale', 'corbeau']);
    dbMod.db.close();
  });
});

describe('UI (SSR)', () => {
  it('the library shows covers, filters and the progress of each book', async () => {
    const { GuidedReadingTab } = await import('../src/features/literature/GuidedReadingTab.jsx');
    const progress = {
      'fables-la-fontaine': { ...emptyReading('fables-la-fontaine'), openedAt: 'a', lastReadAt: '2026-11-28T10:00:00Z', chapterId: 'cigale', sentenceIndex: 2 }
    };
    const html = renderToString(<GuidedReadingTab initialProgress={progress} />);
    expect(html).toContain('Biblioteca');
    for (const label of ['Todos', 'Lendo', 'Não lidos', 'Lidos']) expect(html).toContain(label);
    expect(html).toContain('Continuar lendo');
    expect(html).toContain('10<!-- -->%');
    expect(html).toContain('NOVO');
    expect(html).toContain('Maria Chapdelaine');
    expect(html).toContain('4<!-- --> <!-- -->livros');
  });

  it('an open book renders the paper page, the drop cap and the source', async () => {
    const { GuidedReadingTab } = await import('../src/features/literature/GuidedReadingTab.jsx');
    const html = renderToString(<GuidedReadingTab initialProgress={{}} initialBookId="fables-la-fontaine" />);
    expect(html).toContain('paper-page');
    expect(html).toContain('drop-cap');
    expect(html).toContain('La Cigale et la Fourmi');
    expect(html).toContain('Ler para mim');
    expect(html).toContain('Concluir capítulo');
    expect(html).toContain('Próximo: <!-- -->Le Corbeau et le Renard');
    expect(html).toContain('fr.wikisource.org');
  });
});
