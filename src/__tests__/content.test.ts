import { describe, expect, it } from 'vitest';
import { EXERCISES, EXERCISE_BY_ID, exerciseSeconds } from '@/content/exercises';
import { TOOLKIT, REST_NOTES } from '@/content';

describe('content', () => {
  it('has unique exercise ids and realistic durations (1-10 min)', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    for (const e of EXERCISES) {
      expect(e.minutes).toBeGreaterThanOrEqual(1);
      expect(e.minutes).toBeLessThanOrEqual(10);
      const s = exerciseSeconds(e);
      expect(s).toBeGreaterThanOrEqual(45);
      expect(s).toBeLessThanOrEqual(600);
    }
  });
  it('covers every requested category', () => {
    const cats = new Set(EXERCISES.map((e) => e.category));
    for (const c of ['breathing', 'mindfulness', 'grounding', 'reset', 'journaling', 'gratitude', 'break', 'evening']) expect(cats.has(c as never)).toBe(true);
  });
  it('toolkit links only to existing exercises', () => {
    for (const t of TOOLKIT) if (t.exerciseId) expect(EXERCISE_BY_ID[t.exerciseId]).toBeDefined();
  });
  it('avoids guilt and streak language', () => {
    const text = JSON.stringify([EXERCISES, TOOLKIT, REST_NOTES]).toLowerCase();
    for (const w of ['streak', 'you failed', 'lazy', 'should have', 'you missed']) expect(text).not.toContain(w);
  });
});
