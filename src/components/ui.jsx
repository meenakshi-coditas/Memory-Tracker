import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { cn } from '../lib/utils';
import { useCountUp } from '../hooks/hooks';
import * as sound from '../lib/sound';

/* Chamfered HUD panel with a cursor-following light. */
export function Panel({ children, className = '', title, kicker, actions, tone, as: Tag = 'section', ...rest }) {
  const ref = useRef(null);
  const onMove = e => {
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--mx', `${e.clientX - r.left}px`);
    ref.current.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <Tag ref={ref} className={cn('panel', tone && `tone-${tone}`, className)} onPointerMove={onMove} {...rest}>
      <div className="panel-in">
        {(title || kicker || actions) && (
          <header className="panel-head">
            <div>{kicker && <div className="kicker">{kicker}</div>}{title && <h3>{title}</h3>}</div>
            {actions}
          </header>
        )}
        {children}
      </div>
    </Tag>
  );
}

export function PageHead({ code, title, sub, children }) {
  return (
    <header className="page-head">
      <div>
        <div className="kicker">{code}</div>
        <h1 className="glitch" data-text={title}>{title}</h1>
        {sub && <p className="sub">{sub}</p>}
      </div>
      {children}
    </header>
  );
}

/* Button / link with chamfered corners. */
export function Btn({ to, variant = 'ghost', size, icon, children, className = '', sfx = true, onClick, ...rest }) {
  const cls = cn('btn', `btn-${variant}`, size && `btn-${size}`, className);
  const content = <>{icon && <Icon name={icon} size={size === 'sm' ? 14 : 16} />}<span>{children}</span></>;
  const click = e => { if (sfx) sound.play('click'); onClick && onClick(e); };
  const hover = () => sound.play('hover');
  if (to) return <Link to={to} className={cls} onClick={click} onMouseEnter={hover} {...rest}>{content}</Link>;
  return <button className={cls} onClick={click} onMouseEnter={hover} {...rest}>{content}</button>;
}

export const Tag = ({ children, tone = 'cyan', className = '' }) => <span className={cn('tag', `tag-${tone}`, className)}>{children}</span>;

/* Animated stat tile. value: number | string | null. */
export function Stat({ icon, label, value, suffix = '', decimals = 0, hint }) {
  const num = typeof value === 'number' ? value : null;
  const v = useCountUp(num);
  const shown = num === null ? (value ?? '–') : v.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
  return (
    <Panel className="stat">
      <div className="stat-top"><span className="stat-l">{label}</span><span className="stat-ic"><Icon name={icon} size={16} /></span></div>
      <div className="stat-v">{shown}</div>
      {hint && <div className="stat-h">{hint}</div>}
    </Panel>
  );
}

/* Radial gauge with tick ring and animated sweep. */
export function Gauge({ value, max = 100, label, sub, size = 190, suffix = '', color = 'var(--cyan)' }) {
  const [go, setGo] = useState(false);
  useEffect(() => { const t = setTimeout(() => setGo(true), 80); return () => clearTimeout(t); }, []);
  const R = 70, C = 2 * Math.PI * R, pct = Math.max(0, Math.min(1, value / max));
  const shown = useCountUp(value);
  const ticks = Array.from({ length: 60 }, (_, i) => i);
  return (
    <div className="gauge" style={{ width: size, height: size }}>
      <svg viewBox="0 0 180 180" width={size} height={size}>
        <g className="gauge-ticks">{ticks.map(i => {
          const a = (i / 60) * Math.PI * 2, r1 = 84, r2 = i % 5 === 0 ? 77 : 80;
          return <line key={i} x1={90 + Math.cos(a) * r1} y1={90 + Math.sin(a) * r1} x2={90 + Math.cos(a) * r2} y2={90 + Math.sin(a) * r2} className={i / 60 <= pct ? 'on' : ''} />;
        })}</g>
        <circle className="g-bg" cx="90" cy="90" r={R} />
        <circle className="g-fg" cx="90" cy="90" r={R} stroke={color} strokeDasharray={C} strokeDashoffset={go ? C * (1 - pct) : C} transform="rotate(-90 90 90)" />
      </svg>
      <div className="gauge-c"><b>{Math.round(shown).toLocaleString()}{suffix}</b>{label && <small>{label}</small>}{sub && <em>{sub}</em>}</div>
    </div>
  );
}

/* Three-cell lives indicator. */
export const Lives = ({ n, total = 3 }) => (
  <span className="lives" aria-label={`${n} lives left`}>{Array.from({ length: total }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span>
);

export function Loading({ text = 'Loading…' }) {
  return <div className="state"><div className="spinner" /><p>{text}</p></div>;
}
export function ErrorBox({ error, onRetry }) {
  return (
    <Panel className="state error"><div className="state-ic"><Icon name="alert" size={26} /></div>
      <h3>Signal lost</h3><p>{error?.message || String(error)}</p>{onRetry && <Btn variant="cyan" onClick={onRetry}>Retry</Btn>}</Panel>
  );
}
export function Empty({ icon = 'analytics', title, text, children }) {
  return (
    <Panel className="state"><div className="state-ic"><Icon name={icon} size={26} /></div>
      <h3>{title}</h3><p>{text}</p><div className="row center wrap">{children}</div></Panel>
  );
}
