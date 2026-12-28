import { useEffect, useReducer, useRef } from 'react';
import { tracker, patternParams } from '../lib/adaptive';
import { avg, clamp, shuffle } from '../lib/utils';
import * as sound from '../lib/sound';
import { useTimeouts } from '../hooks/hooks';

/* Game 4: Pattern Memory. */
export default function PatternGame({ cfg, onHud, onEnd, resultRef }) {
  const after = useTimeouts(), [, force] = useReducer(x => x + 1, 0);
  const ref = useRef(null);
  if (!ref.current) ref.current = {
    tr: tracker(cfg.level), lives: 3, score: 0, rounds: 0, accSum: 0, mistakes: 0, times: [], size: 3,
    targets: new Set(), picked: new Set(), phase: 'show', marks: {}, msg: '', shownAt: 0, over: false
  };
  const s = ref.current;
  const hud = () => onHud({ score: s.score, level: s.tr.level, lives: s.lives });
  const result = () => ({
    score: s.score, level: s.tr.peak, accuracy: s.rounds ? (s.accSum / s.rounds) * 100 : 0, responseTime: avg(s.times),
    rounds: s.rounds, mistakes: s.mistakes, nextLevel: Math.max(1, s.tr.level - 1)
  });
  resultRef.current = result;

  function nextRound() {
    if (s.over) return;
    const p = patternParams(s.tr.level, s.tr);
    const idx = shuffle(Array.from({ length: p.size * p.size }, (_, i) => i), cfg.rng);
    Object.assign(s, { size: p.size, targets: new Set(idx.slice(0, p.count)), picked: new Set(), marks: {}, phase: 'show', msg: `Memorise the ${p.count} highlighted cells` });
    s.count = p.count; hud(); force();
    after(() => { s.phase = 'input'; s.shownAt = performance.now(); s.msg = `Tap the ${p.count} cells, then press Check.`; force(); }, p.showMs);
  }

  function toggle(i) {
    if (s.phase !== 'input') return;
    sound.play('click');
    s.picked.has(i) ? s.picked.delete(i) : s.picked.add(i); force();
  }
  function check() {
    if (s.phase !== 'input' || s.over) return;
    if (s.picked.size === 0) { s.msg = 'Select at least one cell first.'; return force(); }
    s.times.push(performance.now() - s.shownAt); s.rounds++;
    let hits = 0, wrong = 0;
    s.picked.forEach(i => (s.targets.has(i) ? hits++ : wrong++));
    const total = s.targets.size, acc = clamp((hits - wrong) / total, 0, 1), ok = hits === total && wrong === 0;
    s.accSum += acc; s.tr.record(ok);
    const marks = {};
    for (let i = 0; i < s.size * s.size; i++) {
      if (s.picked.has(i) && s.targets.has(i)) marks[i] = 'ok'; else if (s.picked.has(i)) marks[i] = 'bad'; else if (s.targets.has(i)) marks[i] = 'miss';
    }
    s.marks = marks; s.phase = 'result';
    if (ok) { s.score += total * 12 + s.tr.okStreak * 6; sound.play('correct'); s.msg = 'Pattern matched.'; }
    else {
      s.lives--; s.mistakes++; sound.play('wrong'); s.score += Math.round(acc * total * 4);
      s.msg = `${hits}/${total} correct, ${wrong} wrong. ` + (s.lives > 0 ? `Lives left: ${s.lives}` : 'Out of lives.');
    }
    hud(); force();
    if (s.lives <= 0 || s.rounds >= cfg.maxRounds) { s.over = true; after(() => onEnd(result()), 1500); return; }
    after(nextRound, 1700);
  }

  useEffect(() => { nextRound(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const cells = Array.from({ length: s.size * s.size }, (_, i) => i);
  return (
    <div className="g-wrap">
      <div className="g-msg">{s.msg}</div>
      <div className="pat-board" style={{ '--n': s.size }}>
        {cells.map(i => {
          const cls = s.phase === 'show' && s.targets.has(i) ? 'target' : s.phase === 'result' ? s.marks[i] || '' : s.picked.has(i) ? 'on' : '';
          return <button key={i} className={`pcell ${cls}`} disabled={s.phase !== 'input'} onClick={() => toggle(i)} aria-label={`Cell ${i + 1}`} />;
        })}
      </div>
      <div className="pat-actions">
        <button className="btn btn-ghost" disabled={s.phase !== 'input'} onClick={() => { s.picked.clear(); force(); }}><span>Clear</span></button>
        <button className="btn btn-cyan" disabled={s.phase !== 'input'} onClick={check}><span>Check pattern</span></button>
      </div>
    </div>
  );
}
