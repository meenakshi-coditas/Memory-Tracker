import { useEffect, useState } from 'react';
import Icon from './Icon';
import * as sound from '../lib/sound';

const LINES = [
  'MEMORY.TRACKER // neural interface v2.0',
  'calibrating synaptic grid ............ ok',
  'loading adaptive difficulty engine .... ok',
  'syncing operator profile .............. ok',
  'link established'
];

// One-time boot sequence per browser session. Click or press any key to skip.
export default function Boot({ ready, onDone }) {
  const [n, setN] = useState(0);
  const [out, setOut] = useState(false);
  const finished = n >= LINES.length;

  useEffect(() => {
    if (n >= LINES.length) return;
    const t = setTimeout(() => setN(n + 1), 330);
    return () => clearTimeout(t);
  }, [n]);
  useEffect(() => { if (n === 1) sound.play('boot'); }, [n]);

  const go = () => { setOut(true); setTimeout(onDone, 450); };
  useEffect(() => {
    if (finished && ready) { const t = setTimeout(go, 350); return () => clearTimeout(t); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished, ready]);
  useEffect(() => {
    const k = () => go();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`boot${out ? ' out' : ''}`} onClick={go} role="status" aria-live="polite">
      <div className="boot-core">
        <div className="boot-mark"><Icon name="logo" size={34} /></div>
        <pre className="boot-log">{LINES.slice(0, n).map((l, i) => <span key={i} className={i === LINES.length - 1 ? 'hi' : ''}>{'> ' + l + '\n'}</span>)}<i className="caret" /></pre>
        <div className="boot-bar"><i style={{ width: `${(n / LINES.length) * 100}%` }} /></div>
        <div className="boot-skip">click or press any key to skip</div>
      </div>
    </div>
  );
}
