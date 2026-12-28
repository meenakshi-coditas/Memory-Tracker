import { useState } from 'react';
import Icon from '../components/Icon';
import { Panel, PageHead, Btn, Tag, Stat, Gauge, Loading, ErrorBox, Empty } from '../components/ui';
import { ScoreChart } from '../components/charts';
import { useProfile, useAsync } from '../hooks/hooks';
import { store, effectiveStreak } from '../lib/store';
import { GAMES } from '../lib/games';
import { ACHIEVEMENTS, rankFor, cognitiveIndex } from '../lib/achievements';
import { avg, dateKey, fmtDateTime } from '../lib/utils';
import { toast } from '../lib/toast';

export function useHistory() {
  const p = useProfile();
  return useAsync(() => store.history(300), [p.totalGames]);
}

export function loadSample(setBusy) {
  return async () => {
    setBusy && setBusy(true);
    try { await store.addSampleData(); toast('Sample data loaded', 'success'); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy && setBusy(false); }
  };
}

export default function Dashboard() {
  const p = useProfile(), { loading, error, data: hist, reload } = useHistory();
  const [busy, setBusy] = useState(false);
  if (loading && !hist) return <Loading text="Loading mission control…" />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const streak = effectiveStreak(p), rank = rankFor(p.totalPoints), ci = cognitiveIndex(p, hist);
  const acc = Math.round(avg(hist.map(h => h.accuracy)));
  const played = new Set(hist.map(h => dateKey(new Date(h.createdAt))));
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });

  return (
    <>
      <PageHead code="// 03 · MISSION CONTROL" title="Dashboard" sub={`Welcome back, ${p.username}.`} />
      <div className="grid-top">
        <Panel kicker="// COGNITIVE INDEX" title="Cognitive Index" tone="cyan" className="ci">
          <div className="ci-body">
            <Gauge value={ci} max={1000} label="of 1000" size={200} />
            <div className="ci-side">
              <p className="muted">A single score blending accuracy, level reached, experience and consistency.</p>
              {hist.length === 0 && <Tag tone="amber">Play a game to calibrate</Tag>}
            </div>
          </div>
        </Panel>
        <Panel kicker="// OPERATOR RANK" title={rank.name}>
          <div className="rank-line">{['Initiate', 'Operative', 'Synapse', 'Cortex', 'Architect'].map((n, i) => <span key={n} className={i <= rank.index ? 'on' : ''}><i />{n}</span>)}</div>
          <div className="bar"><i style={{ width: `${rank.progress * 100}%` }} /></div>
          <p className="muted sm">{rank.next ? `${(rank.next.min - p.totalPoints).toLocaleString()} points to ${rank.next.name}` : 'Maximum rank reached'}</p>
          <div className="kicker mt">// THIS WEEK</div>
          <div className="week">{days.map((d, i) => { const on = played.has(dateKey(d)); return (
            <div key={i} className={`day${on ? ' on' : ''}${i === 6 ? ' today' : ''}`}><i>{on && <Icon name="check" size={14} />}</i>{d.toLocaleDateString([], { weekday: 'short' })}</div>
          ); })}</div>
        </Panel>
      </div>

      <div className="stats">
        <Stat icon="games" label="Games played" value={p.totalGames} />
        <Stat icon="target" label="Average accuracy" value={hist.length ? acc : null} suffix="%" />
        <Stat icon="trend" label="Highest level" value={p.bestLevel || null} />
        <Stat icon="flame" label="Practice streak" value={streak} suffix={streak === 1 ? ' day' : ' days'} />
        <Stat icon="star" label="Total points" value={p.totalPoints} />
      </div>

      {hist.length === 0 ? (
        <Empty icon="analytics" title="No telemetry yet" text="Play a module, or load sample data to preview the dashboard and charts.">
          <Btn to="/games" variant="cyan">Play a game</Btn>
          <Btn icon="database" disabled={busy} onClick={loadSample(setBusy)}>{busy ? 'Loading…' : 'Load sample data'}</Btn>
        </Empty>
      ) : (
        <div className="grid2">
          <Panel kicker="// PERFORMANCE" title="Overall performance" actions={<Tag tone="plain">last 20 games</Tag>}><div className="chart-box"><ScoreChart rows={hist} /></div></Panel>
          <Panel kicker="// SESSION LOG" title="Recent games">
            <div className="table-wrap"><table>
              <thead><tr><th>Module</th><th>Score</th><th>Lvl</th><th>Acc.</th><th>When</th></tr></thead>
              <tbody>{hist.slice(0, 8).map((r, i) => (
                <tr key={i}><td><span className="cell-game" style={{ '--hue': GAMES[r.gameType]?.hue }}><Icon name={GAMES[r.gameType]?.icon || 'games'} size={15} />{GAMES[r.gameType]?.name}{r.daily && <Tag tone="amber">daily</Tag>}</span></td>
                  <td>{r.score}</td><td>{r.level}</td><td>{r.accuracy}%</td><td className="muted">{fmtDateTime(r.createdAt)}</td></tr>
              ))}</tbody>
            </table></div>
          </Panel>
        </div>
      )}

      <Panel kicker="// ACHIEVEMENTS" title="Badges" actions={<Btn to="/achievements" size="sm">View all</Btn>}>
        <div className="hexes">{ACHIEVEMENTS.map(b => { const on = p.badges.includes(b.id); return <span key={b.id} className={`hex${on ? ' on' : ''}`} title={b.name}><Icon name={on ? b.icon : 'lock'} size={20} /></span>; })}</div>
        <p className="muted sm">{p.badges.length} of {ACHIEVEMENTS.length} unlocked</p>
      </Panel>
    </>
  );
}
