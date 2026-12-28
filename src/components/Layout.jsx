import { useEffect, useState } from 'react';
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import Icon from './Icon';
import NeuralBg from './NeuralBg';
import { useProfile, useMuted } from '../hooks/hooks';
import { rankFor } from '../lib/achievements';
import { store } from '../lib/store';
import * as sound from '../lib/sound';
import { subscribeToasts } from '../lib/toast';
import { toast } from '../lib/toast';

const NAV = [
  { to: '/', label: 'Home', icon: 'home', end: true, code: '00' },
  { to: '/games', label: 'Modules', icon: 'games', code: '01' },
  { to: '/daily', label: 'Daily protocol', icon: 'calendar', code: '02' },
  { to: '/dashboard', label: 'Mission control', icon: 'dashboard', code: '03' },
  { to: '/analytics', label: 'Analytics', icon: 'analytics', code: '04' },
  { to: '/achievements', label: 'Achievements', icon: 'award', code: '05' },
  { to: '/leaderboard', label: 'Leaderboard', icon: 'trophy', code: '06' }
];

function Clock() {
  const [t, setT] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setT(new Date()), 1000); return () => clearInterval(i); }, []);
  return <span className="clock">{t.toLocaleTimeString([], { hour12: false })}</span>;
}

function Toasts() {
  const [items, setItems] = useState([]);
  useEffect(() => subscribeToasts(t => {
    setItems(a => [...a, t]);
    setTimeout(() => setItems(a => a.filter(x => x.id !== t.id)), 3800);
  }), []);
  return <div className="toasts" aria-live="polite">{items.map(t => <div key={t.id} className={`toast ${t.type}`}>{t.msg}</div>)}</div>;
}

export default function Layout() {
  const profile = useProfile(), muted = useMuted(), loc = useLocation();
  const rank = rankFor(profile.totalPoints);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  const rename = async () => {
    const v = (window.prompt('Operator name (3–16 letters, numbers or _):', profile.username) || '').trim();
    if (!v) return;
    if (!/^[A-Za-z0-9_]{3,16}$/.test(v)) return toast('Name must be 3–16 letters, numbers or underscores.', 'error');
    await store.rename(v); toast('Operator name updated', 'success');
  };

  return (
    <div className="app">
      <NeuralBg />
      <div className="vignette" aria-hidden="true" />
      <aside className="rail">
        <Link to="/" className="brand" aria-label="Memory Tracker home">
          <span className="brand-mark"><Icon name="logo" size={22} /></span>
          <span className="brand-t"><b>MEMORY</b><i>TRACKER</i></span>
        </Link>
        <nav aria-label="Primary">
          {NAV.map(n => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `nav-l${isActive ? ' active' : ''}`} onClick={() => sound.play('click')}>
              <Icon name={n.icon} size={18} /><span>{n.label}</span><em>{n.code}</em>
            </NavLink>
          ))}
        </nav>
        <div className="rail-foot">
          <div className="operator">
            <span className="avatar">{profile.username.charAt(0).toUpperCase()}</span>
            <div className="op-t">
              <b>{profile.username}</b>
              <small>{rank.name.toUpperCase()} · {profile.totalPoints.toLocaleString()} pts</small>
              <div className="op-bar"><i style={{ width: `${rank.progress * 100}%` }} /></div>
            </div>
          </div>
          <div className="rail-actions">
            <button className="chip-btn" onClick={() => sound.toggleMute()} aria-pressed={muted}><Icon name={muted ? 'mute' : 'volume'} size={15} />{muted ? 'Sound off' : 'Sound on'}</button>
            <button className="chip-btn" onClick={rename}><Icon name="edit" size={15} />Rename</button>
          </div>
        </div>
      </aside>

      <div className="stage-col">
        <header className="topbar">
          <span className="sys"><i className="pulse" />SYSTEM ONLINE</span>
          <span className="sys-r"><Clock /></span>
        </header>
        <main id="main" key={loc.pathname}><Outlet /></main>
        <footer className="footer"><span>MEMORY.TRACKER</span><span>{store.getMode() === 'firebase' ? 'sync: firebase' : 'sync: local device'}</span></footer>
      </div>

      <nav className="dock" aria-label="Primary mobile">
        {NAV.map(n => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `dock-l${isActive ? ' active' : ''}`} aria-label={n.label}>
            <Icon name={n.icon} size={20} /><span>{n.label.split(' ')[0]}</span>
          </NavLink>
        ))}
      </nav>
      <Toasts />
    </div>
  );
}
