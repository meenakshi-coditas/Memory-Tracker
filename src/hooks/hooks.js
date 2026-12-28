import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { store } from '../lib/store';
import { isMuted, subscribeMute } from '../lib/sound';

export const useProfile = () => useSyncExternalStore(store.subscribe, store.getProfile);
export const useMuted = () => useSyncExternalStore(subscribeMute, isMuted);

// Timeouts that are cancelled automatically when the component unmounts.
export function useTimeouts() {
  const ids = useRef([]), alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; ids.current.forEach(clearTimeout); ids.current = []; };
  }, []);
  return useCallback((fn, ms) => {
    const t = setTimeout(() => { if (alive.current) fn(); }, ms);
    ids.current.push(t); return t;
  }, []);
}

// Animates a number from 0 to `value`.
export function useCountUp(value, dur = 900) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (typeof value !== 'number' || !isFinite(value)) return;
    let raf; const t0 = performance.now();
    const step = t => {
      const k = Math.min(1, (t - t0) / dur);
      setV(value * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, dur]);
  return v;
}

// Loads async data for a page with loading / error states.
export function useAsync(fn, deps) {
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setState(s => ({ ...s, loading: true, error: null }));
    fn().then(data => live && setState({ loading: false, error: null, data }),
      error => live && setState({ loading: false, error, data: null }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: () => setTick(t => t + 1) };
}
