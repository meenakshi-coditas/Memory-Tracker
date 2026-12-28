import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { Panel, Btn, Tag, Gauge, Lives, Empty } from '../components/ui';
import ColorGame from '../games/ColorGame';
import NumberGame from '../games/NumberGame';
import PictureGame from '../games/PictureGame';
import PatternGame from '../games/PatternGame';
import { GAMES } from '../lib/games';
import { store } from '../lib/store';
import { todaysProtocol, dailyDone } from '../lib/daily';
import { achievementById } from '../lib/achievements';
import { seeded, fmtSec } from '../lib/utils';
import { useProfile, useCountUp } from '../hooks/hooks';
import * as sound from '../lib/sound';

const COMPONENTS = { color: ColorGame, number: NumberGame, picture: PictureGame, pattern: PatternGame };

export default function Play({ daily = false }) {
  const { id } = useParams();
  const game = GAMES[id], profile = useProfile();
  const [phase, setPhase] = useState('intro');
  const [cfg, setCfg] = useState(null), [runKey, setRunKey] = useState(0);
  const [res, setRes] = useState(null);
  const [hud, setHud] = useState({ score: 0, level: 1 });
  const resultRef = useRef(null);
  const onHud = useCallback(h => setHud(prev => ({ ...prev, ...h })), []);
  const onEnd = useCallback(r => { setRes(r); setPhase('result'); }, []);

  if (!game) return <Empty icon="info" title="Module not found" text="That training module does not exist."><Btn to="/games" variant="cyan">Back to modules</Btn></Empty>;
  const dcfg = daily ? todaysProtocol() : null;
  if (daily && phase === 'intro' && (dailyDone(profile) || dcfg.gameId !== id)) return <Navigate to="/daily" replace />;

  const startLevel = daily ? dcfg.level : profile.levels[id] || 1;
  const engage = () => {
    setCfg({ level: startLevel, rng: daily ? seeded(dcfg.seed) : Math.random, maxRounds: daily ? dcfg.maxRounds : Infinity });
    setHud({ score: 0, level: startLevel }); setRunKey(k => k + 1); setPhase('run');
  };
  const Game = COMPONENTS[id];
  const style = { '--hue': game.hue };

  if (phase === 'intro') return (
    <div className="play" style={style}>
      <Panel className="briefing" kicker={daily ? '// DAILY PROTOCOL' : `// MODULE · ${game.code}`} title={game.name}>
        <div className="brief-ic"><Icon name={game.icon} size={34} /></div>
        <p className="muted">{game.how}</p>
        <dl className="kv">
          <div><dt>Starting level</dt><dd>{startLevel}</dd></div>
          <div><dt>Mode</dt><dd>{daily ? 'Daily · fixed seed' : 'Adaptive'}</dd></div>
          {daily && <><div><dt>Rounds</dt><dd>{dcfg.maxRounds}</dd></div><div><dt>Bonus</dt><dd>+{dcfg.bonus} pts</dd></div></>}
        </dl>
        <div className="row center wrap">
          <Btn variant="cyan" size="lg" icon="play" onClick={engage}>Engage</Btn>
          <Btn to={daily ? '/daily' : '/games'} size="lg">Back</Btn>
        </div>
      </Panel>
    </div>
  );

  if (phase === 'run') return (
    <div className="play" style={style}>
      <Panel className="hud">
        <div className="hud-title"><span className="g-ic"><Icon name={game.icon} size={18} /></span><div><b>{game.name}</b><small>{game.code}</small></div>{daily && <Tag tone="amber">Daily</Tag>}</div>
        <div className="hud-stats">
          <div><span>Level</span><b>{hud.level}</b></div>
          <div><span>Score</span><b>{hud.score}</b></div>
          {hud.lives != null && <div><span>Lives</span><Lives n={hud.lives} /></div>}
          {hud.info && <div><span>Progress</span><b className="small">{hud.info}</b></div>}
        </div>
        <Btn size="sm" onClick={() => onEnd(resultRef.current())}>Finish</Btn>
      </Panel>
      <div className="arena">
        <i className="br tl" /><i className="br tr" /><i className="br bl" /><i className="br brr" />
        <Game key={runKey} cfg={cfg} onHud={onHud} onEnd={onEnd} resultRef={resultRef} />
      </div>
    </div>
  );

  return <Results game={game} res={res} daily={daily} dcfg={dcfg} profile={profile} onAgain={engage} style={style} />;
}

function Results({ game, res, daily, dcfg, profile, onAgain, style }) {
  const acc = Math.round(res.accuracy), rt = Math.round(res.responseTime);
  const played = res.rounds > 0, bonus = daily && played ? dcfg.bonus : 0;
  const [save, setSave] = useState({ state: played ? 'saving' : 'none', badges: [], error: null });
  const done = useRef(false);
  const pts = useCountUp(res.score);

  const run = useCallback(async () => {
    setSave(s => ({ ...s, state: 'saving', error: null }));
    try {
      const out = await store.saveGame({
        gameType: game.id, score: res.score, level: res.level, accuracy: acc, responseTime: rt,
        rounds: res.rounds, mistakes: res.mistakes, nextLevel: res.nextLevel, daily: !!daily, bonus
      });
      setSave({ state: 'saved', badges: out.newBadges, error: null });
      if (out.newBadges.length) sound.play('badge');
    } catch (e) { console.error(e); setSave({ state: 'error', badges: [], error: e }); }
  }, [game.id, res, acc, rt, daily, bonus]);

  useEffect(() => {
    if (done.current) return; done.current = true;
    sound.play(acc >= 50 ? 'win' : 'wrong');
    if (played) run();
  }, [acc, played, run]);

  const verdict = !played ? 'No rounds played' : acc >= 90 ? 'Excellent recall' : acc >= 70 ? 'Solid session' : acc >= 50 ? 'Good effort' : 'Keep calibrating';
  return (
    <div className="play" style={style}>
      <Panel className="results" kicker="// DEBRIEF" title={verdict}>
        <div className="res-top"><Gauge value={acc} max={100} suffix="%" label="Accuracy" size={170} /></div>
        <p className="muted center">{game.name}{daily ? ' · Daily protocol' : ''}</p>
        <div className="metrics">
          <div><b>{Math.round(pts)}{bonus ? <small> +{bonus}</small> : null}</b><span>Points</span></div>
          <div><b>{res.level}</b><span>Level reached</span></div>
          <div><b>{rt ? fmtSec(rt) : '–'}</b><span>Avg response</span></div>
          <div><b>{res.rounds}</b><span>{game.id === 'picture' ? 'Attempts' : 'Rounds'}</span></div>
          <div><b>{res.mistakes}</b><span>Mistakes</span></div>
          <div><b>{res.extra ? `${res.extra.seconds}s` : '–'}</b><span>{res.extra ? 'Completion time' : 'Time'}</span></div>
        </div>
        <div className="save-state">
          {save.state === 'saving' && <><span className="spinner sm" />Saving score…</>}
          {save.state === 'saved' && <><Tag tone="green">Saved</Tag>{bonus > 0 && <Tag tone="amber">+{bonus} daily bonus</Tag>}</>}
          {save.state === 'error' && <><Tag tone="red">Could not save: {save.error?.message}</Tag><Btn size="sm" onClick={run}>Retry</Btn></>}
          {save.state === 'none' && <span className="muted">Nothing to save.</span>}
        </div>
        {save.badges.map(b => { const a = achievementById(b); return (
          <div className="new-badge" key={b}><span className="hex on"><Icon name={a.icon} size={18} /></span><div><b>Badge unlocked: {a.name}</b><small>{a.desc}</small></div></div>
        ); })}
        <div className="row center wrap">
          {daily ? <Btn to="/daily" variant="cyan" size="lg">Back to daily</Btn> : <Btn variant="cyan" size="lg" icon="repeat" onClick={onAgain}>Re-engage</Btn>}
          <Btn to="/dashboard" size="lg">Mission control</Btn>
          <Btn to="/games" size="lg">All modules</Btn>
        </div>
      </Panel>
    </div>
  );
}
