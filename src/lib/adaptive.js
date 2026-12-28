/*
 * Adaptive difficulty.
 *  - tracker(): follows streaks inside a session.
 *      level rises after every success, drops after 2 misses in a row.
 *      "pressure" rises after 2 successes in a row (shorter display times) and falls after each miss.
 *  - Per-game functions turn (level, pressure) into concrete settings: sequence length,
 *    digits, grid size and display duration.
 *  - The level a player ends on is saved and becomes their next starting level.
 */
import { clamp } from './utils';

export function tracker(startLevel) {
  return {
    level: startLevel, peak: startLevel, okStreak: 0, badStreak: 0, pressure: 0,
    record(ok) {
      if (ok) {
        this.okStreak++; this.badStreak = 0;
        if (this.okStreak >= 2) this.pressure = Math.min(4, this.pressure + 1);
        this.level++; this.peak = Math.max(this.peak, this.level);
      } else {
        this.badStreak++; this.okStreak = 0;
        this.pressure = Math.max(-3, this.pressure - 1);
        if (this.badStreak >= 2) { this.level = Math.max(1, this.level - 1); this.badStreak = 0; }
      }
    },
    scale(ms) { return ms * (1 - 0.07 * this.pressure); }
  };
}

export const colorParams = (level, tr) => ({
  len: Math.min(2 + level, 18),
  colors: level >= 6 ? 6 : 4,
  stepMs: clamp(Math.round(tr.scale(800 - level * 8)), 330, 950)
});

export const numberParams = (level, tr) => {
  const digits = Math.min(2 + level, 16);
  return { digits, showMs: clamp(Math.round(tr.scale(900 + digits * 650)), 1200, 14000) };
};

const PAIRS = [3, 4, 6, 8, 10, 12], COLS = [3, 4, 4, 4, 5, 6];
export const pictureParams = level => {
  const k = clamp(level, 1, 6) - 1, pairs = PAIRS[k];
  return { pairs, cols: COLS[k], previewMs: Math.max(1500, 1400 + pairs * 280 - level * 30) };
};
export const pictureNext = (level, pairs, attempts) =>
  attempts <= pairs * 1.6 ? level + 1 : attempts > pairs * 3 ? Math.max(1, level - 1) : level;

export const patternParams = (level, tr) => {
  const size = level <= 2 ? 3 : level <= 5 ? 4 : level <= 9 ? 5 : 6;
  const count = Math.min(Math.floor(size * size * 0.55), 2 + Math.ceil(level * 0.8));
  return { size, count, showMs: clamp(Math.round(tr.scale(1000 + count * 380)), 900, 7000) };
};
