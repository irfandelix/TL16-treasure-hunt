const MUTE_KEY = 'dk_sfx_muted';

let audioCtx = null;
let mutedState = false;

if (typeof window !== 'undefined') {
  try {
    mutedState = localStorage.getItem(MUTE_KEY) === 'true';
  } catch {}
}

export function isDosenKillerMuted() {
  return mutedState;
}

export function setDosenKillerMuted(nextMuted) {
  mutedState = Boolean(nextMuted);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(MUTE_KEY, mutedState ? 'true' : 'false');
    } catch {}
  }
}

function getAudioContext() {
  if (mutedState || typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, startOffset, duration, type = 'triangle', volume = 0.1, endRatio = 0.5) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * endRatio), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  } catch {}
}

export function playGavelKnock() {
  playTone(215, 0.02, 0.11, 'triangle', 0.14, 0.45);
  playTone(170, 0.16, 0.1, 'triangle', 0.11, 0.45);
}

export function playStampThud() {
  playTone(125, 0.04, 0.18, 'sawtooth', 0.1, 0.42);
  playTone(84, 0.06, 0.22, 'triangle', 0.13, 0.45);
}

export function playNightBell() {
  playTone(392, 0.0, 0.32, 'sine', 0.08, 0.85);
  playTone(293.66, 0.18, 0.42, 'sine', 0.07, 0.8);
}

export function playMorningChime() {
  playTone(440, 0.0, 0.18, 'sine', 0.07, 1.0);
  playTone(554.37, 0.12, 0.24, 'sine', 0.07, 1.0);
}

export function playVoteLock() {
  playTone(520, 0.0, 0.09, 'triangle', 0.08, 0.75);
}
