import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { YOUTUBE_PLAYER_CONFIG, extractYouTubeId, seekPlayer, readPlayerTime } from '../src/services/youtubeConfig.js';

const source = (path) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf-8');

describe('YouTube player config', () => {
  it('turns French captions on by default', () => {
    expect(YOUTUBE_PLAYER_CONFIG.youtube).toMatchObject({ cc_load_policy: 1, cc_lang_pref: 'fr', hl: 'fr' });
  });

  it.each([
    'src/features/cartoon/DailyCartoonTab.jsx',
    'src/features/lessons/VideoLessonTab.jsx',
    'src/features/literature/YouTubeCinemaTab.jsx'
  ])('%s uses the shared config', (path) => {
    expect(source(path)).toContain('YOUTUBE_PLAYER_CONFIG');
  });
});

describe('YouTube helpers', () => {
  it('extracts ids from watch, short, embed URLs and bare ids', () => {
    expect(extractYouTubeId('https://www.youtube.com/watch?v=zUz8D7EDa7I')).toBe('zUz8D7EDa7I');
    expect(extractYouTubeId('https://youtu.be/zUz8D7EDa7I?t=10')).toBe('zUz8D7EDa7I');
    expect(extractYouTubeId('https://www.youtube.com/embed/zUz8D7EDa7I')).toBe('zUz8D7EDa7I');
    expect(extractYouTubeId('zUz8D7EDa7I')).toBe('zUz8D7EDa7I');
    expect(extractYouTubeId('not a video')).toBe('');
  });

  it('seekPlayer supports ReactPlayer v2 (seekTo) and v3 (currentTime)', () => {
    const v2 = { seekTo: vi.fn() };
    seekPlayer(v2, 42);
    expect(v2.seekTo).toHaveBeenCalledWith(42, 'seconds');
    const v3 = { currentTime: 0 };
    seekPlayer(v3, 12.5);
    expect(v3.currentTime).toBe(12.5);
    expect(() => seekPlayer(null, 3)).not.toThrow();
  });

  it('readPlayerTime reads events, v3 nodes and v2 nodes', () => {
    expect(readPlayerTime({ playedSeconds: 7 })).toBe(7);
    expect(readPlayerTime({ currentTarget: { currentTime: 9 } })).toBe(9);
    expect(readPlayerTime({ getCurrentTime: () => 11 })).toBe(11);
    expect(readPlayerTime(null)).toBeNull();
  });
});
