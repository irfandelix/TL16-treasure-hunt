const STORAGE_KEY = 'monopoli_sfx_enabled';

let audioCtx = null;
let fallbackEnabled = true;

const readStoredEnabled = () => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallbackEnabled;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === null) return fallbackEnabled;
    return saved !== 'false';
  } catch {
    return fallbackEnabled;
  }
};

export const isMonopoliSoundEnabled = () => readStoredEnabled();

export const setMonopoliSoundEnabled = (enabled) => {
  const next = Boolean(enabled);
  fallbackEnabled = next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, String(next));
    }
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
  return next;
};

const prefersReducedMotion = () => {
  try {
    return typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

const vibrate = (pattern) => {
  if (!readStoredEnabled() || prefersReducedMotion()) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Silent fallback on unsupported browsers
  }
};

const getAudioCtx = () => {
  if (!readStoredEnabled()) return null;
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!audioCtx) audioCtx = new Ctor();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
};

const playTone = (freq, dur, type = 'triangle', gainVal = 0.08, delay = 0) => {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const startAt = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);
    gain.gain.setValueAtTime(gainVal, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + dur);
  } catch {
    // Ignore restricted autoplay errors
  }
};

export const playDiceTick = () => {
  playTone(520 + Math.random() * 160, 0.045, 'square', 0.03);
  vibrate(10);
};

export const playPawnHop = (stepIndex = 0) => {
  const step = Math.max(0, Math.min(12, Math.floor(Number(stepIndex) || 0)));
  playTone(340 + step * 28, 0.09, 'sine', 0.07);
  vibrate(14);
};

export const playCashGain = () => {
  playTone(587, 0.1, 'triangle', 0.08, 0);
  playTone(880, 0.18, 'triangle', 0.09, 0.08);
  vibrate([16, 26, 20]);
};

export const playCashLoss = () => {
  playTone(310, 0.12, 'sawtooth', 0.05, 0);
  playTone(210, 0.2, 'sawtooth', 0.05, 0.1);
  vibrate(32);
};

export const playBuildPop = () => {
  playTone(440, 0.08, 'triangle', 0.08, 0);
  playTone(660, 0.14, 'triangle', 0.09, 0.07);
  vibrate([18, 22, 26]);
};

export const playSirenAlert = () => {
  playTone(680, 0.16, 'sawtooth', 0.05, 0);
  playTone(500, 0.18, 'sawtooth', 0.05, 0.16);
  playTone(680, 0.18, 'sawtooth', 0.05, 0.34);
  vibrate([45, 35, 55]);
};
