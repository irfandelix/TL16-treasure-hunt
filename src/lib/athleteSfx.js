const SFX_KEY = 'athlete_sfx_enabled';

let audioCtx = null;
let sfxEnabledCache = null;

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // Ignore storage access restrictions
  }
  return null;
}

export function isAthleteSfxEnabled() {
  if (sfxEnabledCache !== null) return sfxEnabledCache;
  const storage = getStorage();
  if (!storage) return true;
  const raw = storage.getItem(SFX_KEY);
  sfxEnabledCache = raw === null ? true : raw !== '0';
  return sfxEnabledCache;
}

export function setAthleteSfxEnabled(enabled) {
  sfxEnabledCache = Boolean(enabled);
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(SFX_KEY, sfxEnabledCache ? '1' : '0');
    } catch {
      // Ignore quota errors
    }
  }
  return sfxEnabledCache;
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration = 0.08, type = 'triangle', volume = 0.075, delaySec = 0) {
  if (!isAthleteSfxEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  } catch {
    // Ignore audio errors on blocked autoplay
  }
}

function safeVibrate(pattern) {
  if (!isAthleteSfxEnabled()) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported vibration
  }
}

export function playDiceTick(step = 0) {
  playTone(290 + (step % 6) * 32, 0.04, 'square', 0.04);
}

export function playRunnerStep(stepIndex = 0, forward = true) {
  const base = forward ? 430 + Math.min(8, stepIndex) * 30 : 230;
  playTone(base, 0.07, forward ? 'triangle' : 'sawtooth', 0.065);
}

export function playBoostSurge() {
  playTone(540, 0.09, 'triangle', 0.08, 0);
  playTone(720, 0.13, 'triangle', 0.085, 0.07);
  safeVibrate(24);
}

export function playTrapHit() {
  playTone(190, 0.12, 'sawtooth', 0.08, 0);
  playTone(135, 0.16, 'sawtooth', 0.075, 0.09);
  safeVibrate([35, 25, 35]);
}

export function playSkillTrigger(skillId = '') {
  const lowToneSkills = new Set(['acid_mine', 'slurry_tailing', 'waste_compactor', 'leachate', 'active_fault', 'mass_wasting']);
  if (lowToneSkills.has(skillId)) {
    playTone(260, 0.11, 'sawtooth', 0.07, 0);
    playTone(390, 0.14, 'triangle', 0.08, 0.08);
  } else {
    playTone(520, 0.09, 'triangle', 0.075, 0);
    playTone(680, 0.14, 'triangle', 0.085, 0.07);
  }
  safeVibrate(20);
}

export function playFinishFanfare() {
  playTone(523.25, 0.12, 'triangle', 0.09, 0);
  playTone(659.25, 0.12, 'triangle', 0.09, 0.11);
  playTone(783.99, 0.16, 'triangle', 0.095, 0.22);
  playTone(1046.5, 0.26, 'triangle', 0.1, 0.36);
  safeVibrate([40, 30, 60]);
}
