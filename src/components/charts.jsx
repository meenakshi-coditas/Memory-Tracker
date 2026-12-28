import { Line, Bar, Radar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, RadialLinearScale,
  Filler, Tooltip, Legend
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, RadialLinearScale, Filler, Tooltip, Legend);

export const C = { cyan: '#22d3ee', ice: '#a5f3fc', blue: '#3b82f6', violet: '#a78bfa', pink: '#f472b6', grid: 'rgba(34,211,238,.09)', tick: '#7b93b5' };

// Soft neon glow under line datasets.
const glow = {
  id: 'glow',
  beforeDatasetDraw(chart, args) {
    if (chart.config.type === 'line' || chart.data.datasets[args.index].type === 'line') {
      chart.ctx.save(); chart.ctx.shadowColor = chart.data.datasets[args.index].borderColor; chart.ctx.shadowBlur = 10;
    }
  },
  afterDatasetDraw(chart, args) {
    if (chart.config.type === 'line' || chart.data.datasets[args.index].type === 'line') chart.ctx.restore();
  }
};
ChartJS.register(glow);

ChartJS.defaults.font.family = '"Chakra Petch", system-ui, sans-serif';
ChartJS.defaults.font.size = 12;
ChartJS.defaults.color = C.tick;
Object.assign(ChartJS.defaults.plugins.tooltip, {
  backgroundColor: 'rgba(4,10,22,.95)', borderColor: 'rgba(34,211,238,.5)', borderWidth: 1, padding: 10, cornerRadius: 0,
  titleColor: '#e6fbff', bodyColor: '#a5f3fc', boxPadding: 4
});

const grid = { color: C.grid }, noGrid = { display: false };
const base = (extra = {}) => ({
  responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
  plugins: { legend: { labels: { usePointStyle: true, boxWidth: 8, color: C.tick } } },
  scales: { x: { grid: noGrid, border: { color: C.grid } }, y: { beginAtZero: true, grid, border: { display: false } } },
  ...extra
});
const fill = (ctx, a) => {
  const { chart } = ctx, { ctx: c, chartArea } = chart;
  if (!chartArea) return a;
  const g = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
  g.addColorStop(0, 'rgba(34,211,238,.28)'); g.addColorStop(1, 'rgba(34,211,238,0)'); return g;
};

export function ScoreChart({ rows }) {
  const d = rows.slice().sort((a, b) => a.createdAt - b.createdAt).slice(-20);
  return (
    <Line data={{
      labels: d.map(r => new Date(r.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })),
      datasets: [
        { label: 'Score', data: d.map(r => r.score), borderColor: C.cyan, backgroundColor: ctx => fill(ctx), fill: true, tension: 0.35, pointRadius: 3, pointBackgroundColor: '#040a16', pointBorderColor: C.cyan, borderWidth: 2 },
        { label: 'Accuracy %', data: d.map(r => r.accuracy), borderColor: C.violet, tension: 0.35, pointRadius: 2, borderWidth: 2, yAxisID: 'y1' }
      ]
    }} options={base({ scales: { x: { grid: noGrid, border: { color: C.grid } }, y: { beginAtZero: true, grid, border: { display: false } }, y1: { position: 'right', min: 0, max: 100, grid: noGrid, border: { display: false } } } })} />
  );
}

export function RadarChart({ labels, data }) {
  return (
    <Radar data={{ labels, datasets: [{ label: 'Accuracy %', data, borderColor: C.cyan, backgroundColor: 'rgba(34,211,238,.18)', pointBackgroundColor: C.cyan, borderWidth: 2 }] }}
      options={{
        responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
        scales: { r: { min: 0, max: 100, angleLines: { color: C.grid }, grid: { color: C.grid }, pointLabels: { color: '#cfeaf5', font: { size: 12 } }, ticks: { display: false, stepSize: 25 } } }
      }} />
  );
}

export function BarChart({ labels, datasets, y1 }) {
  return (
    <Bar data={{ labels, datasets }} options={base(y1 ? { scales: { x: { grid: noGrid, border: { color: C.grid } }, y: { beginAtZero: true, grid, border: { display: false } }, y1: { position: 'right', min: 0, max: 100, grid: noGrid, border: { display: false } } } } : { plugins: { legend: { display: datasets.length > 1, labels: { color: C.tick, usePointStyle: true, boxWidth: 8 } } } })} />
  );
}

export function MultiLine({ labels, datasets, max100, y1 }) {
  const scales = { x: { grid: noGrid, border: { color: C.grid } }, y: { beginAtZero: true, ...(max100 ? { min: 0, max: 100 } : {}), grid, border: { display: false } } };
  if (y1) scales.y1 = { position: 'right', beginAtZero: true, grid: noGrid, border: { display: false }, ticks: { precision: 0 } };
  return <Line data={{ labels, datasets }} options={base({ scales })} />;
}
