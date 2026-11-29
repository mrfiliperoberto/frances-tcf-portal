import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { TranscriptPanel } from '../src/features/video/TranscriptPanel.jsx';

const VIDEO = 'https://www.youtube.com/watch?v=zUz8D7EDa7I';
const transcript = {
  videoId: 'zUz8D7EDa7I',
  segments: [
    { start: 0, end: 4, fr: 'Bonjour, Caillou !', pt: 'Olá, Caillou!' },
    { start: 4, end: 9, fr: 'On va au parc ?', pt: 'Vamos ao parque?' },
    { start: 65, end: 70, fr: 'Quelle belle journée.', pt: 'Que dia lindo.' }
  ]
};

describe('TranscriptPanel (SSR)', () => {
  it('offers to generate the transcript when there is none, and mentions YouTube captions', () => {
    const html = renderToString(<TranscriptPanel videoUrl={VIDEO} />);
    expect(html).toContain('Gerar transcrição');
    expect(html).toContain('legendas automáticas do YouTube');
  });

  it('lists French segments with timestamps, hides Portuguese by default and highlights the current one', () => {
    const html = renderToString(<TranscriptPanel videoUrl={VIDEO} currentTime={5} initialTranscript={transcript} onAddCard={() => {}} />);
    expect(html).toContain('Bonjour, Caillou !');
    expect(html).toContain('On va au parc ?');
    expect(html).toContain('1:05');
    expect(html).not.toContain('Vamos ao parque?'); // PT só ao revelar
    const active = html.indexOf('aria-current="true"');
    expect(active).toBeGreaterThan(-1);
    expect(html.indexOf('On va au parc ?')).toBeGreaterThan(active);
    expect(html.indexOf('Bonjour, Caillou !')).toBeLessThan(active);
    expect(html).toContain('Salvar no Deck SM-2');
    expect(html).toContain('Gerada pelo Gemini');
  });

  it('renders third-party text as text (no HTML injection)', () => {
    const evil = { segments: [{ start: 0, end: 2, fr: '<img src=x onerror=alert(1)>', pt: '<script>x</script>' }] };
    const html = renderToString(<TranscriptPanel videoUrl={VIDEO} initialTranscript={evil} />);
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });
});

describe('Video tabs include the transcript panel', () => {
  it.each(['src/features/lessons/VideoLessonTab.jsx', 'src/features/cartoon/DailyCartoonTab.jsx'])('%s', async (path) => {
    const { readFileSync } = await import('node:fs');
    const { fileURLToPath } = await import('node:url');
    const src = readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf-8');
    expect(src).toContain('<TranscriptPanel');
    expect(src).toContain('onTimeUpdate={handleTimeUpdate}');
    expect(src).toContain('ref={playerRef}');
  });
});
