import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { Panel, PageHead, Btn, Tag, Loading, ErrorBox } from '../components/ui';
import { useProfile, useAsync } from '../hooks/hooks';
import { store, effectiveStreak } from '../lib/store';
import { GAMES } from '../lib/games';
import { todaysProtocol, dailyDone } from '../lib/daily';
import { ACHIEVEMENTS } from '../lib/achievements';

/* ---------- Daily protocol ---------- */
function useCountdown() {
  const calc = () => { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); return Math.max(0, m - n); };
  const [ms, setMs] = useState(calc);
  useEffect(() => { const i = setInterval(() => setMs(calc()), 1000); return () => clearInterval(i); }, []);
  const z = n => String(n).padStart(2, '0');
  return `${z(Math.floor(ms / 3600000))}:${z(Math.floor(ms / 60000) % 60)}:${z(Math.floor(ms / 1000) % 60)}`;
}

export function Daily() {
  const p = useProfile(), d = todaysProtocol(), g = GAMES[d.gameId], done = dailyDone(p), streak = effectiveStreak(p), left = useCountdown();
  return (
    <>
      <PageHead code="// 02 · DAILY PROTOCOL" title="Daily protocol" sub="One new challenge every day, identical for every operator." />
      <Panel className="daily" tone="amber" kicker={new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()} title={g.name}>
        <div style={{ '--hue': g.hue }} className="brief-ic"><Icon name={g.icon} size={34} /></div>
        <p className="muted">{g.how}</p>
        <dl className="kv">
          <div><dt>Level</dt><dd>{d.level}</dd></div><div><dt>Rounds</dt><dd>{d.maxRounds}</dd></div>
          <div><dt>Bonus</dt><dd>+{d.bonus} pts</dd></div><div><dt>Current streak</dt><dd>{streak} day{streak === 1 ? '' : 's'}</dd></div>
          <div><dt>Next protocol in</dt><dd className="mono-lg">{left}</dd></div>
        </dl>
        <div className="row center wrap">
          {done ? <Tag tone="green"><Icon name="check" size={13} /> Completed today</Tag> : <Btn to={`/daily/play/${g.id}`} variant="cyan" size="lg" icon="play">Start today&apos;s protocol</Btn>}
          {done && <Btn to="/games">Practice modules</Btn>}
        </div>
      </Panel>
    </>
  );
}

/* ---------- Achievements ---------- */
export function Achievements() {
  const p = useProfile(), have = new Set(p.badges), total = ACHIEVEMENTS.length, prof = { ...p, streak: effectiveStreak(p) };
  const [w, setW] = useState(0);
  useEffect(() => { const t = setTimeout(() => setW((have.size / total) * 100), 80); return () => clearTimeout(t); }, [have.size, total]);
  return (
    <>
      <PageHead code="// 05 · ACHIEVEMENTS" title="Achievements" sub={`${have.size} of ${total} badges unlocked.`} />
      <div className="bar big"><i style={{ width: `${w}%` }} /></div>
      <div className="grid3 mt">
        {ACHIEVEMENTS.map(b => { const on = have.has(b.id); return (
          <Panel key={b.id} className={`badge${on ? ' earned' : ''}`} tone={on ? 'cyan' : undefined}>
            <span className={`hex lg${on ? ' on' : ''}`}><Icon name={on ? b.icon : 'lock'} size={26} /></span>
            <div><h3>{b.name}</h3><p className="muted sm">{b.desc}</p>{on ? <Tag tone="green">Unlocked</Tag> : <Tag tone="plain">{b.hint(prof)}</Tag>}</div>
          </Panel>
        ); })}
      </div>
    </>
  );
}

/* ---------- Leaderboard ---------- */
export function Leaderboard() {
  const me = useProfile(), { loading, error, data: rows, reload } = useAsync(() => store.leaderboard(), [me.totalPoints, me.username]);
  const [sel, setSel] = useState(null);
  if (loading && !rows) return <Loading text="Loading leaderboard…" />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const o = sel != null ? rows[sel] : null;
  const line = (label, a, c) => <tr><td>{label}</td><td className={a >= c ? 'win' : ''}>{a.toLocaleString()}</td><td className={c > a ? 'win' : ''}>{c.toLocaleString()}</td></tr>;
  return (
    <>
      <PageHead code="// 06 · LEADERBOARD" title="Leaderboard" sub="Top operators by total points. Entries tagged demo are sample players." />
      <div className="lb">
        <Panel>
          <div className="table-wrap"><table>
            <thead><tr><th>Rank</th><th>Operator</th><th>Points</th><th>Games</th><th /></tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={r.uid} className={r.uid === me.uid ? 'me' : ''}>
                <td><span className={`rank${i < 3 ? ' r' + (i + 1) : ''}`}>{i + 1}</span></td>
                <td>{r.username}{r.sample && <Tag tone="plain">demo</Tag>}{r.uid === me.uid && <Tag tone="green">you</Tag>}</td>
                <td><b>{r.totalPoints.toLocaleString()}</b></td><td>{r.totalGames}</td>
                <td>{r.uid !== me.uid && <Btn size="sm" onClick={() => setSel(i)}>Compare</Btn>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </Panel>
        <Panel kicker="// HEAD TO HEAD" title={o ? `You vs ${o.username}` : 'Compare with me'}>
          {!o ? <p className="muted">Choose “Compare” on any operator to see how you stack up.</p> : (
            <>
              <div className="table-wrap"><table>
                <thead><tr><th /><th>You</th><th>{o.username}</th></tr></thead>
                <tbody>{line('Points', me.totalPoints, o.totalPoints)}{line('Games played', me.totalGames, o.totalGames)}{line('Highest level', me.bestLevel, o.bestLevel)}{line('Streak (days)', effectiveStreak(me), o.streak || 0)}{line('Badges', me.badges.length, (o.badges || []).length)}</tbody>
              </table></div>
              <p className="muted sm mt">{me.totalPoints >= o.totalPoints ? 'You are ahead on points.' : `${(o.totalPoints - me.totalPoints).toLocaleString()} more points to catch up.`}</p>
            </>
          )}
        </Panel>
      </div>
    </>
  );
}
