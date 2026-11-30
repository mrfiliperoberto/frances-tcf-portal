import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { SHADOWING_INTERVIEWS, INTERVIEW_ACCENTS } from '../src/data/shadowingInterviews.js';
import { InterviewShadowing, filterInterviews, formatClock, INTERVIEW_STEPS } from '../src/features/shadowing/InterviewShadowing.jsx';

describe('player interviews for shadowing', () => {
  it('has unique ids and valid YouTube ids, levels and accents', () => {
    const ids = SHADOWING_INTERVIEWS.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
    const yt = SHADOWING_INTERVIEWS.map((v) => v.youtubeId);
    expect(new Set(yt).size).toBe(yt.length);
    for (const v of SHADOWING_INTERVIEWS) {
      expect(v.youtubeId).toMatch(/^[A-Za-z0-9_-]{11}$/);
      expect(['A2', 'B1', 'B2']).toContain(v.level);
      expect(['france', 'quebec']).toContain(v.accent);
      expect(v.player && v.context && v.tip && v.duration).toBeTruthy();
    }
    expect(INTERVIEW_ACCENTS.map((a) => a.id)).toEqual(['all', 'quebec', 'france']);
  });

  it('covers both accents and goes from easy to hard', () => {
    expect(SHADOWING_INTERVIEWS.some((v) => v.accent === 'quebec')).toBe(true);
    expect(SHADOWING_INTERVIEWS.some((v) => v.accent === 'france')).toBe(true);
    const order = { A2: 0, B1: 1, B2: 2 };
    const levels = SHADOWING_INTERVIEWS.map((v) => order[v.level]);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
  });

  it('filters by accent and level', () => {
    expect(filterInterviews(SHADOWING_INTERVIEWS, 'all', 'Todos')).toHaveLength(SHADOWING_INTERVIEWS.length);
    expect(filterInterviews(SHADOWING_INTERVIEWS, 'quebec', 'Todos').every((v) => v.accent === 'quebec')).toBe(true);
    expect(filterInterviews(SHADOWING_INTERVIEWS, 'france', 'B2').every((v) => v.accent === 'france' && v.level === 'B2')).toBe(true);
  });

  it('formats the clock', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(75.6)).toBe('1:15');
    expect(formatClock(NaN)).toBe('--:--');
  });

  it('renders the first interview, the shadowing controls and the list', () => {
    const html = renderToString(<InterviewShadowing />);
    expect(html).toContain(SHADOWING_INTERVIEWS[0].player.replace("'", '&#x27;'));
    for (const label of ['Repetir trecho', 'Gravar minha voz', 'Marcar como praticada', 'Québec / Canadá']) expect(html).toContain(label);
    for (const step of INTERVIEW_STEPS) expect(html).toContain(step.title);
    expect(html).toContain(`i.ytimg.com/vi/${SHADOWING_INTERVIEWS[1].youtubeId}`);
  });
});
