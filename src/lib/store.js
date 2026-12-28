/*
 * Data layer. No login: each browser gets one automatic operator profile.
 *   - Local mode (default): localStorage.
 *   - Firebase mode: set VITE_FIREBASE_* variables (see README). Uses anonymous auth + Firestore.
 *
 * Firestore layout
 *   users/{uid} : { uid, username, totalGames, totalPoints, bestLevel, streak, lastPlayedDate,
 *                   lastDailyDate, badges[], levels{}, createdAt }
 *   games/{id}  : { uid, username, gameType, score, level, accuracy, responseTime, rounds,
 *                   mistakes, daily, createdAt (ms), playedAt (ISO) }
 */
import { dateKey, seeded, hash, clamp } from './utils';
import { checkAchievements } from './achievements';
import { GAME_ORDER } from './games';

const LS = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
};

const SAMPLE_PLAYERS = [
  { username: 'NeuroNina', totalPoints: 4820, totalGames: 96, bestLevel: 14, streak: 12, badges: ['first_game', 'beginner', 'perfect', 'speed_master'] },
  { username: 'BrainBolt', totalPoints: 3975, totalGames: 81, bestLevel: 12, streak: 6, badges: ['first_game', 'beginner', 'speed_master'] },
  { username: 'MindMaven', totalPoints: 3210, totalGames: 64, bestLevel: 11, streak: 9, badges: ['first_game', 'beginner', 'streak7'] },
  { username: 'SynapseSam', totalPoints: 2540, totalGames: 52, bestLevel: 9, streak: 3, badges: ['first_game', 'beginner'] },
  { username: 'CortexKid', totalPoints: 1880, totalGames: 38, bestLevel: 8, streak: 2, badges: ['first_game', 'beginner', 'perfect'] },
  { username: 'RecallRay', totalPoints: 1260, totalGames: 27, bestLevel: 7, streak: 5, badges: ['first_game', 'beginner'] },
  { username: 'NeuronNeo', totalPoints: 740, totalGames: 15, bestLevel: 5, streak: 1, badges: ['first_game', 'beginner'] },
  { username: 'GreyMatter', totalPoints: 310, totalGames: 7, bestLevel: 3, streak: 0, badges: ['first_game'] }
].map((p, i) => ({ uid: 'sample-' + i, sample: true, ...p }));

function newProfile(uid, username) {
  return {
    uid, username, totalGames: 0, totalPoints: 0, bestLevel: 0, streak: 0,
    lastPlayedDate: null, lastDailyDate: null, badges: [],
    levels: { color: 1, number: 1, picture: 1, pattern: 1 }, createdAt: Date.now()
  };
}
function normalize(p) {
  const q = { ...p, badges: p.badges || [], levels: { color: 1, number: 1, picture: 1, pattern: 1, ...(p.levels || {}) } };
  ['totalGames', 'totalPoints', 'bestLevel', 'streak'].forEach(k => (q[k] = q[k] || 0));
  return q;
}
const yesterdayKey = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dateKey(d); };

// Streak shown to the user: 0 if they missed yesterday and haven't played today.
export function effectiveStreak(p) {
  if (!p || !p.lastPlayedDate) return 0;
  return p.lastPlayedDate === dateKey() || p.lastPlayedDate === yesterdayKey() ? p.streak : 0;
}

// Pure: returns { profile, newBadges } for a finished game.
function applyGame(profile, rec, sample = false) {
  const p = { ...profile, levels: { ...profile.levels }, badges: [...profile.badges] };
  p.totalGames += 1;
  p.totalPoints += (rec.score || 0) + (rec.bonus || 0);
  p.bestLevel = Math.max(p.bestLevel, rec.level || 0);
  if (sample) return { profile: p, newBadges: [] };
  const today = dateKey();
  if (p.lastPlayedDate !== today) {
    p.streak = p.lastPlayedDate === yesterdayKey() ? p.streak + 1 : 1;
    p.lastPlayedDate = today;
  }
  if (rec.daily) p.lastDailyDate = today; else p.levels[rec.gameType] = rec.nextLevel || rec.level || 1;
  const newBadges = checkAchievements(p, rec);
  p.badges = p.badges.concat(newBadges);
  return { profile: p, newBadges };
}

/* ---------- Backends ---------- */
const localBackend = {
  async init() {
    let p = LS.get('mt2_profile', null);
    if (!p) { p = newProfile('local_player', 'Operator'); LS.set('mt2_profile', p); }
    return normalize(p);
  },
  async saveProfile(p) { LS.set('mt2_profile', p); },
  async addGames(recs) { LS.set('mt2_games', LS.get('mt2_games', []).concat(recs)); },
  async listGames() { return LS.get('mt2_games', []); },
  async topUsers() { const p = LS.get('mt2_profile', null); return p ? [p] : []; }
};

async function firebaseBackend(cfg) {
  const [{ initializeApp }, { getAuth, signInAnonymously }, fs] = await Promise.all([
    import('firebase/app'), import('firebase/auth'), import('firebase/firestore')
  ]);
  const app = initializeApp(cfg), db = fs.getFirestore(app);
  const { user } = await signInAnonymously(getAuth(app));
  const uid = user.uid;
  return {
    async init() {
      const ref = fs.doc(db, 'users', uid), snap = await fs.getDoc(ref);
      if (snap.exists()) return normalize(snap.data());
      const p = newProfile(uid, 'Operator'); await fs.setDoc(ref, p); return p;
    },
    async saveProfile(p) { await fs.setDoc(fs.doc(db, 'users', uid), p); },
    async addGames(recs) {
      const b = fs.writeBatch(db);
      recs.forEach(r => b.set(fs.doc(fs.collection(db, 'games')), r));
      await b.commit();
    },
    async listGames() {
      const s = await fs.getDocs(fs.query(fs.collection(db, 'games'), fs.where('uid', '==', uid)));
      return s.docs.map(d => d.data());
    },
    async topUsers() {
      const s = await fs.getDocs(fs.query(fs.collection(db, 'users'), fs.orderBy('totalPoints', 'desc'), fs.limit(25)));
      return s.docs.map(d => d.data());
    }
  };
}

/* ---------- Store ---------- */
let backend = localBackend, profile = null, mode = 'local', initPromise = null;
const subs = new Set();
const emit = () => subs.forEach(f => f());
const setProfile = p => { profile = p; emit(); };

export const store = {
  subscribe(f) { subs.add(f); return () => subs.delete(f); },
  getProfile: () => profile,
  getMode: () => mode,

  init() {
    if (!initPromise) {
      initPromise = (async () => {
        const env = import.meta.env, cfg = {
          apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID,
          storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET, messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID, appId: env.VITE_FIREBASE_APP_ID
        };
        if (cfg.apiKey) {
          try { backend = await firebaseBackend(cfg); mode = 'firebase'; }
          catch (e) { console.error('Firebase unavailable, using local storage', e); backend = localBackend; mode = 'local'; }
        }
        setProfile(await backend.init());
      })();
    }
    return initPromise;
  },

  async rename(name) { const p = { ...profile, username: name }; await backend.saveProfile(p); setProfile(p); },

  async saveGame(rec) {
    const full = { ...rec, uid: profile.uid, username: profile.username, createdAt: Date.now(), playedAt: new Date().toISOString() };
    const { profile: p, newBadges } = applyGame(profile, full);
    await backend.addGames([full]); await backend.saveProfile(p);
    setProfile(p);
    return { record: full, newBadges };
  },

  async history(limit = 300) {
    const rows = (await backend.listGames()).filter(g => g.uid === profile.uid);
    return rows.sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
  },

  async leaderboard() {
    const real = await backend.topUsers(), seen = new Set(real.map(r => r.uid));
    const all = real.map(r => (r.uid === profile.uid ? profile : r)).concat(SAMPLE_PLAYERS.filter(s => !seen.has(s.uid)));
    return all.sort((a, b) => b.totalPoints - a.totalPoints).slice(0, 20);
  },

  // ~28 realistic sample games across the last 14 days, so charts have something to show.
  async addSampleData() {
    const rng = seeded(hash(profile.uid)), recs = [];
    const base = { color: 700, number: 5200, picture: 2800, pattern: 4600 };
    for (let i = 0; i < 28; i++) {
      const gameType = GAME_ORDER[Math.floor(rng() * 4)], prog = i / 27;
      const when = Date.now() - (14 - Math.floor(i / 2)) * 86400000 + Math.floor(rng() * 3e7);
      const level = Math.max(1, Math.round(1 + prog * 6 + rng() * 2));
      const accuracy = Math.round(clamp(58 + prog * 30 + rng() * 12, 40, 100));
      recs.push({
        uid: profile.uid, username: profile.username, gameType, level, accuracy, sample: true, daily: false,
        score: Math.round(level * 22 + accuracy * 1.4 + rng() * 40),
        responseTime: Math.round(base[gameType] * (1.25 - prog * 0.4 + rng() * 0.2)),
        rounds: 3 + Math.floor(rng() * 6), mistakes: Math.round((100 - accuracy) / 12),
        createdAt: when, playedAt: new Date(when).toISOString()
      });
    }
    let p = profile;
    recs.forEach(r => { p = applyGame(p, r, true).profile; });
    p = { ...p, badges: p.badges.concat(checkAchievements(p, null)) };
    await backend.addGames(recs); await backend.saveProfile(p);
    setProfile(p);
  },

  async resetAll() {
    if (mode === 'local') { localStorage.removeItem('mt2_profile'); localStorage.removeItem('mt2_games'); setProfile(await backend.init()); }
  }
};

export { SAMPLE_PLAYERS };
