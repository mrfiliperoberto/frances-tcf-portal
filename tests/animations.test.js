import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf-8');

describe('shared animations', () => {
  const css = read('../src/index.css');

  it('defines the card, stagger and study-step animation classes', () => {
    for (const cls of ['.card-interactive', '.stagger-children', '.tab-stagger', '.step-proven', '.step-unlocked']) {
      expect(css).toContain(cls);
    }
  });

  it('stagger keeps fill-mode "backwards" so the hover transform still works after the entrance', () => {
    expect(css).toMatch(/fade-up-in [^;]*backwards;/);
  });

  it('respects the system "reduce motion" setting (CSS and framer-motion)', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(read('../src/App.jsx')).toContain('<MotionConfig reducedMotion="user">');
  });

  it('hover styles only apply on devices that support hover (no sticky hover after a tap)', () => {
    expect(read('../tailwind.config.js')).toMatch(/hoverOnlyWhenSupported:\s*true/);
  });

  it('the dashboard celebrates a proven step and highlights the next unlocked one', () => {
    const src = read('../src/features/dashboard/DailyDashboard.jsx');
    expect(src).toContain("justProven ? 'step-proven'");
    expect(src).toContain("justUnlocked ? 'step-unlocked'");
    expect(src).toContain('<DrawnCheck');
  });
});
