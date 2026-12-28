import { useEffect, useReducer, useRef } from 'react';
import { tracker, numberParams } from '../lib/adaptive';
import { avg } from '../lib/utils';
import * as sound from '../lib/sound';
import { useTimeouts } from '../hooks/hooks';

/* Game 2: Number Memory. */
export default function NumberGame({ cfg, onHud, onEnd, resultRef }) {
  const after = useTimeouts(), [, force] = useReducer(x => x + 1, 0);
  const ref = useRef(null), inputRef = useRef(null);
  if (!ref.current) ref.current = {
    tr: tracker(cfg.level), lives: 3, score: 0, rounds: 0, ok: 0, mistakes: 0, times: [], target: '', showMs: 2000,
    phase: 'show', input: '', err: '', msg: '', shownAt: 0, over: false, bad: false, round: 0, busy: false
  };
  const s = ref.current;
  const hud = () => onHud({ score: s.score, level: s.tr.level, lives: s.lives });
  const result = () => ({
    score: s.score, level: s.tr.peak, accuracy: s.rounds ? (s.ok / s.rounds) * 100 : 0, responseTime: avg(s.times),
    rounds: s.rounds, mistakes: s.mistakes, nextLevel: Math.max(1, s.tr.level - 1)
  });
  resultRef.current = result;

  function nextRound() {
    if (s.over) return;
    const p = numberParams(s.tr.level, s.tr);
    let t = String(1 + Math.floor(cfg.rng() * 9));
    for (let i = 1; i < p.digits; i++) t += Math.floor(cfg.rng() * 10);
    Object.assign(s, { target: t, showMs: p.showMs, phase: 'show', input: '', err: '', bad: false, busy: false, round: s.round + 1, msg: `Memorise this ${p.digits}-digit number` });
    hud(); force();
    after(() => { s.phase = 'input'; s.shownAt = performance.now(); s.msg = 'What was the number?'; force(); }, p.showMs);
  }

  function submit(e) {
    e.preventDefault();
    if (s.busy || s.over || s.phase !== 'input') return;
    const v = s.input.trim(), d = s.target.length;
    if (!/^\d+$/.test(v)) { s.err = 'Digits only, please (0–9).'; return force(); }
    if (v.length !== d) { s.err = `Enter all ${d} digits (you typed ${v.length}).`; return force(); }
    s.err = ''; s.busy = true;
    const rt = performance.now() - s.shownAt; s.times.push(rt); s.rounds++;
    const ok = v === s.target; s.tr.record(ok);
    if (ok) { s.ok++; s.score += d * 10 + Math.max(0, 10 - Math.floor(rt / 1000)) * 2; sound.play('correct'); s.msg = 'Correct. One more digit next round.'; }
    else {
      s.lives--; s.mistakes++; sound.play('wrong'); s.bad = true;
      s.msg = s.lives > 0 ? `Incorrect, it was ${s.target}. Lives left: ${s.lives}` : `Incorrect, it was ${s.target}. Out of lives.`;
    }
    s.phase = 'feedback'; hud(); force();
    if (s.lives <= 0 || s.rounds >= cfg.maxRounds) { s.over = true; after(() => onEnd(result()), 1500); return; }
    after(nextRound, ok ? 1000 : 1900);
  }

  useEffect(() => { nextRound(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  useEffect(() => { if (s.phase === 'input') inputRef.current?.focus(); });

  const shown = s.phase === 'show' ? s.target : s.phase === 'feedback' && s.bad ? s.target : '• • •';
  return (
    <div className="g-wrap">
      <div className="g-msg">{s.msg}</div>
      <div className={`num-display${s.phase === 'show' ? ' show' : ''}${s.bad && s.phase === 'feedback' ? ' bad' : ''}`}>{shown}</div>
      <div className="num-timer">{s.phase === 'show' && <i key={s.round} style={{ animationDuration: `${s.showMs}ms` }} />}</div>
      {s.phase === 'input' && (
        <form className="num-form" onSubmit={submit} autoComplete="off">
          <input ref={inputRef} inputMode="numeric" maxLength={s.target.length} value={s.input} aria-label="Type the number you saw" placeholder="type here"
            onChange={e => { s.input = e.target.value.replace(/\s/g, ''); s.err = ''; force(); }} />
          <button className="btn btn-cyan" type="submit"><span>Submit</span></button>
        </form>
      )}
      <div className="field-error" role="alert">{s.err}</div>
    </div>
  );
}
