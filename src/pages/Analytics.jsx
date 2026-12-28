import { useState } from 'react';
import Icon from '../components/Icon';
import { Panel, PageHead, Btn, Tag, Stat, Loading, ErrorBox, Empty } from '../components/ui';
import { RadarChart, BarChart, MultiLine, C } from '../components/charts';
import { useProfile } from '../hooks/hooks';
import { useHistory, loadSample } from './Dashboard';
import { GAME_ORDER, GAMES } from '../lib/games';
import { avg, dateKey, fmtSec } from '../lib/utils';

export default function Analytics() {
  const p = useProfile(), { loading, error, data: hist, reload } = useHistory();
  const [busy, setBusy] = useState(false);
  if (loading && !hist) return <Loading text="Crunching numbers…" />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!hist.length) return (
    <>
      <PageHead code="// 04 · ANALYTICS" title="Analytics" />
      <Empty icon="analytics" title="No data yet" text="Play a few games or load sample data to see analytics.">
        <Btn to="/games" variant="cyan">Play a game</Btn><Btn icon="database" disabled={busy} onClick={loadSample(setBusy)}>{busy ? 'Loading…' : 'Load sample data'}</Btn>
      </Empty>
    </>
  );

  const chrono = hist.slice().sort((a, b) => a.createdAt - b.createdAt);
  const attempts = hist.reduce((s, h) => s + (h.rounds || 0), 0);
  const rts = hist.map(h => h.responseTime).filter(x => x > 0);
  const per = GAME_ORDER.map(id => {
    const g = hist.filter(h => h.gameType === id);
    return { id, n: g.length, acc: Math.round(avg(g.map(x => x.accuracy))), rt: Math.round(avg(g.map(x => x.responseTime).filter(x => x > 0))),
      best: g.reduce((m, x) => Math.max(m, x.level), 0), score: Math.round(avg(g.map(x => x.score))) };
  });
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  const onDay = d => hist.filter(h => dateKey(new Date(h.createdAt)) === dateKey(d));
  const dailyPts = days.map(d => onDay(d).reduce((s, h) => s + h.score + (h.bonus || 0), 0));
  const dailyAcc = days.map(d => { const g = onDay(d); return g.length ? Math.round(avg(g.map(x => x.accuracy))) : null; });
  const weekStart = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getTime(); };
  const thisWeek = weekStart(new Date()), weeks = Array.from({ length: 6 }, (_, i) => thisWeek - (5 - i) * 7 * 86400000);
  const wk = weeks.map(w => hist.filter(h => weekStart(h.createdAt) === w));
  const maxLen = Math.max(...GAME_ORDER.map(id => chrono.filter(h => h.gameType === id).length));
  const names = GAME_ORDER.map(id => GAMES[id].name);

  return (
    <>
      <PageHead code="// 04 · ANALYTICS" title="Analytics" sub={`Based on your last ${hist.length} games.`} />
      <div className="stats">
        <Stat icon="target" label="Accuracy" value={Math.round(avg(hist.map(h => h.accuracy)))} suffix="%" />
        <Stat icon="clock" label="Avg response time" value={rts.length ? +(avg(rts) / 1000).toFixed(1) : null} suffix="s" decimals={1} />
        <Stat icon="trend" label="Highest level" value={p.bestLevel} />
        <Stat icon="repeat" label="Total attempts" value={attempts} />
      </div>
      <div className="grid2">
        <Panel kicker="// RADAR" title="Game-wise accuracy"><div className="chart-box"><RadarChart labels={names} data={per.map(g => g.acc)} /></div></Panel>
        <Panel kicker="// SPEED" title="Average response time" actions={<Tag tone="plain">seconds</Tag>}>
          <div className="chart-box"><BarChart labels={names} datasets={[{ label: 'Seconds', data: per.map(g => +(g.rt / 1000).toFixed(2)), backgroundColor: GAME_ORDER.map(id => GAMES[id].hue), borderRadius: 4, maxBarThickness: 46 }]} /></div></Panel>
        <Panel kicker="// DAILY" title="Daily progress" actions={<Tag tone="plain">last 7 days</Tag>}>
          <div className="chart-box"><BarChart y1 labels={days.map(d => d.toLocaleDateString([], { weekday: 'short' }))} datasets={[
            { label: 'Points', data: dailyPts, backgroundColor: 'rgba(34,211,238,.75)', borderRadius: 4, maxBarThickness: 34 },
            { type: 'line', label: 'Accuracy %', data: dailyAcc, borderColor: C.violet, backgroundColor: C.violet, yAxisID: 'y1', spanGaps: true, tension: 0.3 }]} /></div></Panel>
        <Panel kicker="// WEEKLY" title="Weekly progress" actions={<Tag tone="plain">last 6 weeks</Tag>}>
          <div className="chart-box"><MultiLine max100 y1 labels={weeks.map(w => new Date(w).toLocaleDateString([], { month: 'short', day: 'numeric' }))} datasets={[
            { label: 'Avg accuracy %', data: wk.map(g => (g.length ? Math.round(avg(g.map(x => x.accuracy))) : null)), borderColor: C.cyan, backgroundColor: C.cyan, tension: 0.3, spanGaps: true, pointRadius: 4 },
            { label: 'Games played', data: wk.map(g => g.length), borderColor: C.violet, backgroundColor: C.violet, tension: 0.3, yAxisID: 'y1' }]} /></div></Panel>
      </div>
      <Panel kicker="// TREND" title="Performance improvement" actions={<Tag tone="plain">accuracy per session</Tag>}>
        <div className="chart-box tall"><MultiLine max100 labels={Array.from({ length: maxLen }, (_, i) => '#' + (i + 1))} datasets={GAME_ORDER.map(id => ({
          label: GAMES[id].name, data: chrono.filter(h => h.gameType === id).map(h => h.accuracy), borderColor: GAMES[id].hue, backgroundColor: GAMES[id].hue, tension: 0.3, pointRadius: 2 }))} /></div>
      </Panel>
      <Panel kicker="// BREAKDOWN" title="Game-wise performance" className="mt">
        <div className="table-wrap"><table>
          <thead><tr><th>Module</th><th>Played</th><th>Avg accuracy</th><th>Avg response</th><th>Best level</th><th>Avg score</th></tr></thead>
          <tbody>{per.map(g => (
            <tr key={g.id}><td><span className="cell-game" style={{ '--hue': GAMES[g.id].hue }}><Icon name={GAMES[g.id].icon} size={15} />{GAMES[g.id].name}</span></td>
              <td>{g.n}</td><td>{g.n ? g.acc + '%' : '–'}</td><td>{g.rt ? fmtSec(g.rt) : '–'}</td><td>{g.best || '–'}</td><td>{g.n ? g.score : '–'}</td></tr>
          ))}</tbody>
        </table></div>
      </Panel>
    </>
  );
}
