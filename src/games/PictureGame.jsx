import { useEffect, useReducer, useRef } from 'react';
import { pictureParams, pictureNext } from '../lib/adaptive';
import { avg, shuffle } from '../lib/utils';
import * as sound from '../lib/sound';
import { useTimeouts } from '../hooks/hooks';
import Icon, { Shape, SHAPE_KEYS } from '../components/Icon';

const COLORS = ['#22d3ee', '#f472b6', '#fbbf24', '#a78bfa', '#3b82f6', '#34d399'];

/* Game 3: Picture Matching. One board per game; difficulty adapts between boards. */
export default function PictureGame({ cfg, onHud, onEnd, resultRef }) {
  const after = useTimeouts(), [, force] = useReducer(x => x + 1, 0);
  const ref = useRef(null);
  if (!ref.current) {
    const p = pictureParams(cfg.level);
    const deck = shuffle(shuffle(SHAPE_KEYS, cfg.rng).slice(0, p.pairs).flatMap(x => [x, x]), cfg.rng);
    ref.current = {
      p, deck, st: deck.map(() => 'up'), flipped: [], matched: 0, attempts: 0, mistakes: 0, score: 0, combo: 0,
      locked: true, over: false, completed: false, startT: 0, lastT: 0, times: [], msg: 'Memorise the cards.'
    };
  }
  const s = ref.current, p = s.p;
  const secs = () => (s.startT ? Math.floor((performance.now() - s.startT) / 1000) : 0);
  const hud = () => onHud({ score: s.score, level: cfg.level, info: `${secs()}s · ${s.attempts} attempts · ${s.matched}/${p.pairs} pairs` });
  const result = () => ({
    score: s.score, level: cfg.level, accuracy: s.attempts ? (s.matched / s.attempts) * 100 : 0, responseTime: avg(s.times),
    rounds: s.attempts, mistakes: s.mistakes,
    nextLevel: s.completed ? pictureNext(cfg.level, p.pairs, s.attempts) : Math.max(1, cfg.level - 1),
    extra: { seconds: s.startT ? Math.round((performance.now() - s.startT) / 1000) : 0, attempts: s.attempts, pairs: p.pairs, matched: s.matched }
  });
  resultRef.current = result;

  useEffect(() => {
    hud();
    after(() => {
      s.st = s.st.map(() => 'down'); s.msg = 'Find the matching pairs.'; s.locked = false; s.startT = s.lastT = performance.now(); force();
    }, p.previewMs);
    const t = setInterval(hud, 500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function flip(i) {
    if (s.locked || s.over || s.st[i] !== 'down') return;
    s.st[i] = 'up'; s.flipped.push(i); sound.play('flip');
    if (s.flipped.length < 2) return force();
    const [a, b] = s.flipped;
    s.attempts++; s.times.push(performance.now() - s.lastT);
    if (s.deck[a] === s.deck[b]) {
      s.matched++; s.combo++; s.score += 20 + (s.combo - 1) * 5; s.st[a] = s.st[b] = 'done'; s.flipped = [];
      s.lastT = performance.now(); sound.play('correct'); hud();
      if (s.matched === p.pairs) {
        const sec = (performance.now() - s.startT) / 1000;
        s.completed = s.over = true; s.score += Math.max(0, Math.round(p.pairs * 12 - sec));
        s.msg = `All pairs found in ${sec.toFixed(1)}s with ${s.attempts} attempts.`; sound.play('win'); hud();
        after(() => onEnd(result()), 1300);
      }
    } else {
      s.combo = 0; s.mistakes++; s.locked = true; sound.play('wrong'); hud();
      after(() => { s.st[a] = s.st[b] = 'down'; s.flipped = []; s.locked = false; s.lastT = performance.now(); force(); }, 800);
    }
    force();
  }

  return (
    <div className="g-wrap">
      <div className="g-msg">{s.msg}</div>
      <div className="pic-board" style={{ '--cols': p.cols }}>
        {s.deck.map((shape, i) => (
          <button key={i} className={`pcard${s.st[i] !== 'down' ? ' flipped' : ''}${s.st[i] === 'done' ? ' matched' : ''}`} onClick={() => flip(i)} aria-label={`Card ${i + 1}`}>
            <span className="face front"><Icon name="logo" size={22} /></span>
            <span className="face back"><Shape name={shape} color={COLORS[SHAPE_KEYS.indexOf(shape) % COLORS.length]} /></span>
          </button>
        ))}
      </div>
    </div>
  );
}
