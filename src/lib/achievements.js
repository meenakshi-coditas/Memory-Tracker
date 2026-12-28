// Badge rules. test(profile, lastRecord) runs after every saved game.
const SPEED = { color: 900, number: 7000, pattern: 6000, picture: 3500 }; // max avg response (ms)

export const ACHIEVEMENTS = [
  { id: 'first_game', name: 'First Game', icon: 'play', desc: 'Complete your first game.',
    test: p => p.totalGames >= 1, hint: p => `${Math.min(p.totalGames, 1)}/1 games` },
  { id: 'beginner', name: 'Memory Beginner', icon: 'trend', desc: 'Play 10 games.',
    test: p => p.totalGames >= 10, hint: p => `${Math.min(p.totalGames, 10)}/10 games` },
  { id: 'speed_master', name: 'Speed Master', icon: 'bolt', desc: 'Finish a game (3+ rounds) with 70%+ accuracy and a very fast average response.',
    test: (p, r) => !!r && r.rounds >= 3 && r.accuracy >= 70 && r.responseTime > 0 && r.responseTime <= (SPEED[r.gameType] || 0),
    hint: () => 'Answer fast and accurately' },
  { id: 'perfect', name: 'Perfect Score', icon: 'target', desc: 'Finish a game (3+ rounds) with 100% accuracy.',
    test: (p, r) => !!r && r.rounds >= 3 && r.accuracy >= 100, hint: () => 'No mistakes in one game' },
  { id: 'streak7', name: '7-Day Streak', icon: 'flame', desc: 'Practise 7 days in a row.',
    test: p => p.streak >= 7, hint: p => `${Math.min(p.streak, 7)}/7 days` },
  { id: 'champion', name: 'Memory Champion', icon: 'trophy', desc: 'Earn 5,000 total points.',
    test: p => p.totalPoints >= 5000, hint: p => `${Math.min(p.totalPoints, 5000).toLocaleString()}/5,000 pts` }
];

export const achievementById = id => ACHIEVEMENTS.find(b => b.id === id);

export function checkAchievements(profile, rec) {
  const have = new Set(profile.badges || []);
  return ACHIEVEMENTS.filter(b => !have.has(b.id) && b.test(profile, rec)).map(b => b.id);
}

// Operator ranks, by total points.
export const RANKS = [
  { name: 'Initiate', min: 0 }, { name: 'Operative', min: 300 }, { name: 'Synapse', min: 1000 },
  { name: 'Cortex', min: 2500 }, { name: 'Architect', min: 5000 }
];
export function rankFor(points) {
  let i = 0;
  RANKS.forEach((r, k) => { if (points >= r.min) i = k; });
  const cur = RANKS[i], next = RANKS[i + 1] || null;
  return { index: i, name: cur.name, next, progress: next ? (points - cur.min) / (next.min - cur.min) : 1 };
}

// Cognitive Index: a single 0–1000 score blending accuracy, level, experience and consistency.
export function cognitiveIndex(profile, history) {
  if (!history.length) return 0;
  const acc = history.reduce((s, h) => s + h.accuracy, 0) / history.length;
  return Math.round(
    450 * (acc / 100) +
    300 * (Math.min(profile.bestLevel, 15) / 15) +
    150 * (Math.min(profile.totalGames, 60) / 60) +
    100 * (Math.min(profile.streak, 10) / 10)
  );
}
