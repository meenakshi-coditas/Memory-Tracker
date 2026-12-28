import { useEffect, useReducer, useRef } from 'react';
import { tracker, colorParams } from '../lib/adaptive';
import { avg } from '../lib/utils';
import * as sound from '../lib/sound';
import { useTimeouts } from '../hooks/hooks';

const COLORS = ['#22d3ee', '#f472b6', '#fbbf24', '#a78bfa', '#3b82f6', '#34d399'];
const NAMES = ['Cyan', 'Pink', 'Amber', 'Violet', 'Blue', 'Green'];

/* Game 1: Color Sequence. Mutable game state lives in a ref; `force` re-renders. */
export default function ColorGame({ cfg, onHud, onEnd, resultRef }) {
  const after = useTimeouts(), [, force] = useReducer(x => x + 1, 0);
  const ref = useRef(null);
  if (!ref.current) ref.current = {
    tr: tracker(cfg.level), lives: 3, score: 0, rounds: 0, taps: 0, good: 0, mistakes: 0, times: [],
    seq: [], pos: 0, accepting: false, last: 0, over: false, n: 4, lit: -1, msg: '', shake: false
  };
  const s = ref.current;

  const hud = () => onHud({ score: s.score, level: s.tr.level, lives: s.lives });
  const result = () => ({
    score: s.score, level: s.tr.peak, accuracy: s.taps ? (s.good / s.taps) * 100 : 0, responseTime: avg(s.times),
    rounds: s.rounds, mistakes: s.mistakes, nextLevel: Math.max(1, s.tr.level - 1)
  });
  resultRef.current = result;

  function flash(i, ms) {
    s.lit = i; sound.play('note', i); force();
    after(() => { if (s.lit === i) { s.lit = -1; force(); } }, ms);
  }

  function nextRound() {
    if (s.over) return;
    const p = colorParams(s.tr.level, s.tr);
    s.n = p.colors; s.accepting = false; s.pos = 0;
    s.seq = Array.from({ length: p.len }, () => Math.floor(cfg.rng() * p.colors));
    s.msg = `Watch the sequence (${p.len} nodes)`; hud(); force();
    after(() => {
      s.seq.forEach((c, i) => after(() => flash(c, p.stepMs * 0.65), i * p.stepMs));
      after(() => { s.accepting = true; s.msg = 'Your turn. Repeat the sequence.'; s.last = performance.now(); force(); }, s.seq.length * p.stepMs + 150);
    }, 700);
  }

  function roundDone(ok) {
    s.accepting = false; s.rounds++; s.tr.record(ok);
    if (ok) { s.score += s.seq.length * 10 + s.tr.okStreak * 5; sound.play('correct'); s.msg = 'Correct. The next sequence is longer.'; }
    else {
      s.lives--; s.mistakes++; sound.play('wrong'); s.shake = true; after(() => { s.shake = false; force(); }, 450);
      s.msg = s.lives > 0 ? `Wrong order. Lives left: ${s.lives}` : 'Out of lives.';
    }
    hud(); force();
    if (s.lives <= 0 || s.rounds >= cfg.maxRounds) { s.over = true; after(() => onEnd(result()), 1100); return; }
    after(nextRound, 1200);
  }

  function press(i) {
    if (!s.accepting || s.over) return;
    const now = performance.now(); s.times.push(now - s.last); s.last = now; s.taps++;
    flash(i, 220);
    if (i === s.seq[s.pos]) { s.good++; s.pos++; if (s.pos === s.seq.length) roundDone(true); } else roundDone(false);
    force();
  }

  useEffect(() => {
    nextRound();
    const key = e => { const i = parseInt(e.key, 10) - 1; if (i >= 0 && i < s.n) press(i); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="g-wrap">
      <div className="g-msg">{s.msg}</div>
      <div className={`color-board n${s.n}${s.shake ? ' shake' : ''}`}>
        {Array.from({ length: s.n }, (_, i) => (
          <button key={i} className={`cbtn${s.lit === i ? ' lit' : ''}`} style={{ '--c': COLORS[i] }} disabled={!s.accepting}
            onClick={() => press(i)} aria-label={NAMES[i]}><span>{i + 1}</span></button>
        ))}
      </div>
      <div className="g-hint">Keyboard: press 1–{s.n}</div>
    </div>
  );
}
