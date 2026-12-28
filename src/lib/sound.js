// Tiny WebAudio synth: no audio files needed.
let ctx = null;
let muted = localStorage.getItem('mt2_muted') === '1';
const NOTES = [262, 330, 392, 494, 587, 698];
const listeners = new Set();

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur = 0.15, type = 'sine', vol = 0.1, delay = 0) {
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}

export function play(name, i = 0) {
  if (muted) return;
  try {
    switch (name) {
      case 'note': tone(NOTES[i % NOTES.length] * 1.5, 0.26, 'triangle', 0.14); break;
      case 'flip': tone(560, 0.07, 'square', 0.04); break;
      case 'click': tone(740, 0.05, 'sine', 0.07); break;
      case 'hover': tone(1200, 0.03, 'sine', 0.02); break;
      case 'correct': tone(523, 0.1, 'sine', 0.12); tone(784, 0.1, 'sine', 0.12, 0.09); tone(1047, 0.18, 'sine', 0.12, 0.18); break;
      case 'wrong': tone(170, 0.28, 'sawtooth', 0.1); tone(120, 0.3, 'sawtooth', 0.08, 0.12); break;
      case 'win': [523, 659, 784, 1047].forEach((f, k) => tone(f, 0.2, 'triangle', 0.13, k * 0.11)); break;
      case 'badge': [784, 988, 1175, 1568].forEach((f, k) => tone(f, 0.24, 'sine', 0.12, k * 0.1)); break;
      case 'boot': [220, 330, 440, 660].forEach((f, k) => tone(f, 0.12, 'square', 0.04, k * 0.09)); break;
      default:
    }
  } catch { /* audio is optional */ }
}
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted; localStorage.setItem('mt2_muted', muted ? '1' : '0');
  listeners.forEach(f => f(muted)); if (!muted) play('click'); return muted;
}
export const subscribeMute = f => { listeners.add(f); return () => listeners.delete(f); };
