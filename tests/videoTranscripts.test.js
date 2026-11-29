import { describe, it, expect } from 'vitest';
import { findActiveSegment, formatTimestamp } from '../src/services/videoTranscripts.js';

const segments = [
  { start: 0, end: 4, fr: 'Bonjour.', pt: 'Olá.' },
  { start: 4, end: 9, fr: 'Ça va ?', pt: 'Tudo bem?' },
  { start: 9, end: 15, fr: 'Très bien.', pt: 'Muito bem.' }
];

describe('videoTranscripts store', () => {
  it('saves, reads, replaces and deletes a transcript', async () => {
    const dbMod = await import('../src/services/db.js');
    await dbMod.initDatabase();
    const store = await import('../src/services/videoTranscripts.js');
    expect(await store.getTranscript('abcdefghijk')).toBeNull();
    const saved = await store.saveTranscript('abcdefghijk', { segments, model: 'gemini-x' });
    expect(saved.createdAt).toBeTruthy();
    expect((await store.getTranscript('abcdefghijk')).segments).toHaveLength(3);
    await store.saveTranscript('abcdefghijk', { segments: segments.slice(0, 1) });
    expect((await store.getTranscript('abcdefghijk')).segments).toHaveLength(1);
    await store.deleteTranscript('abcdefghijk');
    expect(await store.getTranscript('abcdefghijk')).toBeNull();
    dbMod.db.close();
  });

  it('rejects empty transcripts and missing ids', async () => {
    const dbMod = await import('../src/services/db.js');
    await dbMod.initDatabase();
    const store = await import('../src/services/videoTranscripts.js');
    await expect(store.saveTranscript('', { segments })).rejects.toThrow(/videoId/);
    await expect(store.saveTranscript('abcdefghijk', { segments: [] })).rejects.toThrow(/vazia/);
    dbMod.db.close();
  });
});

describe('transcript helpers', () => {
  it('finds the segment being spoken', () => {
    expect(findActiveSegment(segments, -1)).toBe(-1);
    expect(findActiveSegment(segments, 0)).toBe(0);
    expect(findActiveSegment(segments, 5.2)).toBe(1);
    expect(findActiveSegment(segments, 99)).toBe(2);
    expect(findActiveSegment(null, 3)).toBe(-1);
  });

  it('formats timestamps', () => {
    expect(formatTimestamp(65)).toBe('1:05');
    expect(formatTimestamp(3723)).toBe('1:02:03');
    expect(formatTimestamp(-5)).toBe('0:00');
  });
});
