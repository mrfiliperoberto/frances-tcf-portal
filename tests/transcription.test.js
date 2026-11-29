import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  normalizeTranscript,
  parseTimestamp,
  salvageTranscriptSegments,
  GeminiResponseError
} from '../src/services/geminiValidation.js';

const FAKE_KEY = 'test-key-not-real';
const VIDEO = 'https://www.youtube.com/watch?v=zUz8D7EDa7I';

const geminiAnswer = (text, finishReason = 'STOP') => ({
  ok: true,
  status: 200,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] }, finishReason }] })
});

afterEach(() => vi.unstubAllGlobals());

describe('normalizeTranscript', () => {
  it('parses numeric and "m:ss" timestamps, sorts, dedupes and computes end times', () => {
    const rows = normalizeTranscript({
      segments: [
        { start: '0:05', fr: ' Ça   va ? ', pt: 'Tudo bem?' },
        { start: 0, fr: 'Bonjour !', pt: 'Olá!' },
        { start: 0, fr: 'Bonjour !', pt: 'Olá!' },
        { start: 'x', fr: 'inválido' },
        { start: 8, fr: '' }
      ]
    });
    expect(rows).toEqual([
      { start: 0, end: 5, fr: 'Bonjour !', pt: 'Olá!' },
      { start: 5, end: 11, fr: 'Ça va ?', pt: 'Tudo bem?' }
    ]);
  });

  it('accepts bare arrays and alternative keys', () => {
    const rows = normalizeTranscript([{ time: '1:02:03', text: 'Salut', translation: 'Oi' }]);
    expect(rows[0]).toMatchObject({ start: 3723, fr: 'Salut', pt: 'Oi' });
  });

  it('rejects empty or malformed transcripts', () => {
    expect(() => normalizeTranscript({ segments: [] })).toThrow(GeminiResponseError);
    expect(() => normalizeTranscript({ foo: 1 })).toThrow(/segments/);
  });

  it('parseTimestamp handles the supported formats', () => {
    expect(parseTimestamp(12.5)).toBe(12.5);
    expect(parseTimestamp('75')).toBe(75);
    expect(parseTimestamp('1:15')).toBe(75);
    expect(parseTimestamp('nope')).toBeNaN();
  });

  it('salvages complete segments from a truncated answer', () => {
    const truncated = '{"segments":[{"start":0,"fr":"Bonjour","pt":"Olá"},{"start":4,"fr":"Ça va ?","pt":"Tudo bem?"},{"start":9,"fr":"Très bi';
    expect(salvageTranscriptSegments(truncated)).toHaveLength(2);
    expect(salvageTranscriptSegments('nada aqui')).toEqual([]);
  });
});

describe('transcribeYouTubeVideo', () => {
  it('sends the YouTube URL with low fps / low resolution and returns normalized segments', async () => {
    const svc = await import('../src/services/geminiService.js');
    svc.setGeminiApiKey(FAKE_KEY);
    const fetchMock = vi.fn().mockResolvedValue(
      geminiAnswer(JSON.stringify({ segments: [{ start: 0, fr: 'Bonjour', pt: 'Olá' }, { start: 3, fr: 'Merci', pt: 'Obrigado' }] }))
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await svc.transcribeYouTubeVideo({ videoUrl: VIDEO });
    expect(result.truncated).toBe(false);
    expect(result.segments.map((s) => s.fr)).toEqual(['Bonjour', 'Merci']);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).not.toContain(FAKE_KEY);
    const body = JSON.parse(init.body);
    const [videoPart] = body.contents[0].parts;
    expect(videoPart.fileData.fileUri).toBe(VIDEO);
    expect(videoPart.videoMetadata.fps).toBe(svc.TRANSCRIPT_FPS);
    expect(body.generationConfig.mediaResolution).toBe('MEDIA_RESOLUTION_LOW');
    expect(body.generationConfig.responseMimeType).toBe('application/json');
  });

  it('keeps the complete segments when the answer is cut by the output limit', async () => {
    const svc = await import('../src/services/geminiService.js');
    svc.setGeminiApiKey(FAKE_KEY);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(geminiAnswer('{"segments":[{"start":0,"fr":"Bonjour","pt":"Olá"},{"start":4,"fr":"Ça', 'MAX_TOKENS'))
    );
    const result = await svc.transcribeYouTubeVideo({ videoUrl: VIDEO });
    expect(result.truncated).toBe(true);
    expect(result.segments).toHaveLength(1);
  });

  it('requires an API key and a valid YouTube URL', async () => {
    const svc = await import('../src/services/geminiService.js');
    svc.setGeminiApiKey('');
    await expect(svc.transcribeYouTubeVideo({ videoUrl: VIDEO })).rejects.toThrow(/chave do Gemini/);
    svc.setGeminiApiKey(FAKE_KEY);
    await expect(svc.transcribeYouTubeVideo({ videoUrl: 'https://evil.example/v' })).rejects.toThrow(/inválida/);
  });
});
