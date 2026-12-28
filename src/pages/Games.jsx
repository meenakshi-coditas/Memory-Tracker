import { useRef } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { Panel, PageHead, Btn, Tag } from '../components/ui';
import { GAME_ORDER, GAMES } from '../lib/games';
import { useProfile } from '../hooks/hooks';
import { todaysProtocol, dailyDone } from '../lib/daily';

/* Module card with 3D tilt and a segmented level meter. */
export function ModuleCard({ g, level }) {
  const ref = useRef(null);
  const move = e => {
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.transform = `perspective(700px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateZ(0)`;
  };
  const leave = () => { ref.current.style.transform = ''; };
  return (
    <div className="tilt" ref={ref} onPointerMove={move} onPointerLeave={leave} style={{ '--hue': g.hue }}>
      <Panel className="module">
        <div className="mod-top"><span className="g-ic"><Icon name={g.icon} size={22} /></span><span className="code">{g.code}</span></div>
        <h3>{g.name}</h3>
        <p className="muted">{g.desc}</p>
        {level != null ? (
          <>
            <div className="seg" aria-label={`Level ${level}`}>{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < Math.min(level, 10) ? 'on' : ''} />)}</div>
            <div className="mod-foot"><span className="lvl">LEVEL <b>{level}</b></span><Btn to={`/play/${g.id}`} variant="cyan" size="sm" icon="play">Engage</Btn></div>
          </>
        ) : <div className="mod-foot"><Tag tone="plain">{g.tag}</Tag></div>}
      </Panel>
    </div>
  );
}

export default function Games() {
  const p = useProfile(), d = todaysProtocol(), done = dailyDone(p);
  return (
    <>
      <PageHead code="// 01 · MODULES" title="Training modules" sub={`Playing as ${p.username}. Progress is saved on this device.`} />
      <Link to="/daily" className="banner-link">
        <Panel className="banner" tone="amber">
          <span className="g-ic" style={{ '--hue': '#fbbf24' }}><Icon name="calendar" size={20} /></span>
          <div><b>Daily protocol: {GAMES[d.gameId].name}</b><div className="muted sm">{done ? 'Completed today. A new protocol unlocks tomorrow.' : `Complete it for +${d.bonus} bonus points.`}</div></div>
          <span className={`btn ${done ? 'btn-ghost' : 'btn-cyan'} btn-sm`}><span>{done ? 'View' : 'Play'}</span></span>
        </Panel>
      </Link>
      <div className="grid4">{GAME_ORDER.map(id => <ModuleCard key={id} g={GAMES[id]} level={p.levels[id]} />)}</div>
    </>
  );
}
