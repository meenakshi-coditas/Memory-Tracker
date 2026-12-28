import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import { Panel, Btn, Tag } from '../components/ui';
import { ScoreChart } from '../components/charts';
import { ModuleCard } from './Games';
import { GAME_ORDER, GAMES } from '../lib/games';
import { seeded, shuffle } from '../lib/utils';
import * as sound from '../lib/sound';

/* Holographic core: rings tilt toward the pointer. */
function Core() {
  const ref = useRef(null);
  const move = e => {
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.setProperty('--ry', `${x * 26}deg`); ref.current.style.setProperty('--rx', `${-y * 26}deg`);
  };
  const reset = () => { ref.current.style.setProperty('--ry', '0deg'); ref.current.style.setProperty('--rx', '0deg'); };
  return (
    <div className="core-wrap" ref={ref} onPointerMove={move} onPointerLeave={reset} aria-hidden="true">
      <div className="core">
        <i className="ring r1" /><i className="ring r2" /><i className="ring r3" />
        <div className="core-c"><Icon name="logo" size={64} /></div>
        {['RECALL', 'FOCUS', 'SPEED', 'LOGIC'].map((t, i) => <span key={t} className={`orbit-tag o${i + 1}`}>{t}</span>)}
      </div>
    </div>
  );
}

/* Playable mini pattern test. */
function NeuralLinkTest() {
  const [cells, setCells] = useState(Array(9).fill(''));
  const [phase, setPhase] = useState('idle'), [msg, setMsg] = useState('Press start. Memorise 4 cells, then tap them.');
  const target = useRef(new Set()), picked = useRef(new Set()), timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));

  const start = () => {
    timers.current.forEach(clearTimeout); picked.current = new Set(); setCells(Array(9).fill('')); setPhase('show'); setMsg('Memorise the highlighted cells…');
    const idx = shuffle([...Array(9).keys()]).slice(0, 4); target.current = new Set(idx);
    idx.forEach((i, k) => later(() => { setCells(c => c.map((v, j) => (j === i ? 'lit' : v))); sound.play('note', k); }, 300 + k * 320));
    later(() => { setCells(Array(9).fill('')); setPhase('input'); setMsg('Now tap the 4 cells you saw.'); }, 2100);
  };
  const tap = i => {
    if (phase !== 'input') return;
    const p = picked.current; p.has(i) ? p.delete(i) : p.add(i); sound.play('click');
    setCells(Array.from({ length: 9 }, (_, j) => (p.has(j) ? 'on' : '')));
    if (p.size < 4) return;
    let hits = 0;
    setCells(Array.from({ length: 9 }, (_, j) => (p.has(j) && target.current.has(j) ? (hits++, 'ok') : p.has(j) ? 'bad' : target.current.has(j) ? 'miss' : '')));
    setPhase('done'); setMsg(hits === 4 ? 'Perfect recall: 4 of 4.' : `${hits} of 4 correct. Outlined cells were missed.`); sound.play(hits === 4 ? 'correct' : 'wrong');
  };
  return (
    <Panel className="demo" kicker="// LIVE TEST" title="Neural link test" tone="cyan">
      <div className="demo-grid">{cells.map((c, i) => <button key={i} className={`demo-cell ${c}`} onClick={() => tap(i)} aria-label={`Cell ${i + 1}`} />)}</div>
      <div className="demo-msg">{msg}</div>
      <Btn variant="cyan" disabled={phase === 'show'} onClick={start} className="block">{phase === 'idle' ? 'Start test' : phase === 'show' ? 'Observe…' : 'Try again'}</Btn>
    </Panel>
  );
}

const TICKER = ['4 TRAINING MODULES', 'ADAPTIVE DIFFICULTY', 'DAILY PROTOCOL', 'LIVE ANALYTICS', 'COGNITIVE INDEX', '6 ACHIEVEMENTS', 'GLOBAL LEADERBOARD', 'ZERO SIGN-UP'];

export default function Home() {
  const rng = seeded(7);
  const sample = Array.from({ length: 14 }, (_, i) => ({ createdAt: Date.now() - (14 - i) * 86400000, score: Math.round(90 + i * 9 + rng() * 40), accuracy: Math.round(60 + i * 2 + rng() * 10) }));
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy">
          <Tag>Neural training interface</Tag>
          <h1 className="hero-title"><span className="glitch" data-text="MEMORY">MEMORY</span><span className="glitch accent" data-text="TRACKER">TRACKER</span></h1>
          <p className="tagline">Train Your Brain. Challenge Your Memory. Track Your Progress.</p>
          <p className="lead">Four adaptive memory modules, a daily protocol, achievements and a Cognitive Index that scores how sharp you are. No sign-up. Just plug in.</p>
          <div className="row wrap"><Btn to="/games" variant="cyan" size="lg" icon="play">Start playing</Btn><Btn to="/dashboard" size="lg" icon="dashboard">Mission control</Btn></div>
        </div>
        <Core />
      </section>

      <div className="ticker" aria-hidden="true"><div className="ticker-in">{[...TICKER, ...TICKER].map((t, i) => <span key={i}><i />{t}</span>)}</div></div>

      <section className="section">
        <div className="sec-head"><div><div className="kicker">// 01 · TRAINING MODULES</div><h2>Four ways to stress-test your memory</h2></div></div>
        <div className="grid4">{GAME_ORDER.map(id => <ModuleCard key={id} g={GAMES[id]} />)}</div>
      </section>

      <section className="section split">
        <div>
          <div className="kicker">// 02 · TRY IT NOW</div><h2>Feel it before you commit</h2>
          <p className="muted">This is a miniature of the Pattern module. Real sessions adapt as you play: longer sequences, bigger grids and shorter display windows when you are on a streak.</p>
          <ul className="checks">
            <li><Icon name="sliders" size={16} />Difficulty rises after every success, eases after two misses</li>
            <li><Icon name="bolt" size={16} />Display time shrinks as your streak grows</li>
            <li><Icon name="target" size={16} />Accuracy and response time are logged per session</li>
          </ul>
        </div>
        <NeuralLinkTest />
      </section>

      <section className="section">
        <div className="sec-head"><div><div className="kicker">// 03 · HOW IT WORKS</div><h2>Calibrate. Train. Evolve.</h2></div></div>
        <div className="grid3">
          {[['01', 'Calibrate', 'Pick a module. Your starting level comes from your last session.'], ['02', 'Train', 'Play short rounds. The engine tunes length, grid size and timing in real time.'], ['03', 'Evolve', 'Points, badges, ranks and a Cognitive Index show how far you have come.']].map(([n, t, d]) => (
            <Panel key={n} className="step"><div className="step-n">{n}</div><h3>{t}</h3><p className="muted">{d}</p></Panel>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="sec-head"><div><div className="kicker">// 04 · TELEMETRY</div><h2>Mission control preview</h2></div><Tag tone="amber">Sample data</Tag></div>
        <Panel>
          <div className="mini-stats">{[['Games', '42'], ['Accuracy', '82%'], ['Top level', '9'], ['Streak', '5d'], ['Points', '2,310']].map(([k, v]) => <div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
          <div className="chart-box"><ScoreChart rows={sample} /></div>
        </Panel>
      </section>

      <section className="section"><Panel className="cta" tone="cyan">
        <div><h2>Ready to plug in?</h2><p className="muted">Your progress is saved on this device. No account needed.</p></div>
        <Btn to="/games" variant="cyan" size="lg" icon="arrow">Enter modules</Btn>
      </Panel></section>
    </div>
  );
}
