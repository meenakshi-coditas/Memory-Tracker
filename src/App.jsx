import { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Boot from './components/Boot';
import NeuralBg from './components/NeuralBg';
import { ErrorBox } from './components/ui';
import Home from './pages/Home';
import Games from './pages/Games';
import Play from './pages/Play';
import Dashboard from './pages/Dashboard';
import Analytics from './pages/Analytics';
import { Daily, Achievements, Leaderboard } from './pages/Other';
import { store } from './lib/store';

export default function App() {
  const [ready, setReady] = useState(false), [error, setError] = useState(null);
  const [booted, setBooted] = useState(() => sessionStorage.getItem('mt2_booted') === '1');

  useEffect(() => { store.init().then(() => setReady(true), setError); }, []);

  if (error) return <div className="app"><NeuralBg /><main style={{ padding: 40 }}><ErrorBox error={error} onRetry={() => location.reload()} /></main></div>;
  if (!booted) return <><NeuralBg /><Boot ready={ready} onDone={() => { sessionStorage.setItem('mt2_booted', '1'); setBooted(true); }} /></>;
  if (!ready) return <div className="app"><NeuralBg /><div className="state" style={{ margin: 'auto' }}><div className="spinner" /><p>Linking…</p></div></div>;

  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="games" element={<Games />} />
          <Route path="play/:id" element={<Play />} />
          <Route path="daily" element={<Daily />} />
          <Route path="daily/play/:id" element={<Play daily />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="achievements" element={<Achievements />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
