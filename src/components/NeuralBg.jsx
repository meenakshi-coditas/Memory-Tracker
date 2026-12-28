import { useEffect, useRef } from 'react';
import { clamp } from '../lib/utils';

// Full-screen particle network. Nodes drift, link to neighbours, and react to the pointer.
export default function NeuralBg() {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, ctx = c.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, raf = 0, nodes = [];
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(clamp((w * h) / 20000, 30, 95));
      nodes = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.28, vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.5 + 0.7, p: Math.random() * Math.PI * 2
      }));
      if (reduce) frame();
    };
    const move = e => { mouse.x = e.clientX; mouse.y = e.clientY; };
    const leave = () => { mouse.x = mouse.y = -9999; };

    function frame(t = 0) {
      ctx.clearRect(0, 0, w, h);
      for (const a of nodes) {
        if (!reduce) {
          a.x += a.vx; a.y += a.vy;
          if (a.x < 0 || a.x > w) a.vx *= -1;
          if (a.y < 0 || a.y > h) a.vy *= -1;
          const dx = a.x - mouse.x, dy = a.y - mouse.y, d = Math.hypot(dx, dy);
          if (d < 150 && d > 0) { a.x += (dx / d) * 0.7; a.y += (dy / d) * 0.7; }
        }
      }
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 125) { ctx.strokeStyle = `rgba(34,211,238,${(1 - d / 125) * 0.28})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
        const dm = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (dm < 190) { ctx.strokeStyle = `rgba(103,232,249,${(1 - dm / 190) * 0.65})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
        const pulse = 0.55 + 0.35 * Math.sin(t / 900 + a.p);
        ctx.fillStyle = `rgba(103,232,249,${pulse})`; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      }
      if (!reduce && !document.hidden) raf = requestAnimationFrame(frame);
      else if (!reduce) raf = requestAnimationFrame(frame);
    }

    resize();
    if (!reduce) raf = requestAnimationFrame(frame);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerleave', leave);
    };
  }, []);
  return <canvas ref={ref} className="neural-bg" aria-hidden="true" />;
}
