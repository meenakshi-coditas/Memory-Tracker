import { GAME_ORDER } from './games';
import { dateKey, hash } from './utils';

export const DAILY_BONUS = 100;
const ROUNDS = 5;

// Same game, level and seed for every player on a given date.
export function todaysProtocol() {
  const d = new Date(), key = dateKey(d);
  const dayNo = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  return {
    key, gameId: GAME_ORDER[dayNo % GAME_ORDER.length], level: 2 + (dayNo % 4),
    seed: hash('memory-tracker-' + key), maxRounds: ROUNDS, bonus: DAILY_BONUS
  };
}
export const dailyDone = p => !!p && p.lastDailyDate === dateKey();
