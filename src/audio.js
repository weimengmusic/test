const CHORDS = [
  [261.63, 329.63, 392.00, 493.88, 587.33],
  [220.00, 261.63, 329.63, 392.00, 493.88],
  [174.61, 220.00, 261.63, 329.63, 440.00],
  [196.00, 246.94, 293.66, 392.00, 493.88]
];
const FANFARE_NOTES = [523.25, 659.25, 783.99, 1046.50, 987.77, 1046.50];

export const AudioStudio = (() => {
  let ctx = null, masterGain = null, engineGain = null, oscPrimary = null, oscHarmonic = null;
  let bgmTimer = null, stepIndex = 0, initialized = false, muted = false, mood = 'calm';

  function init() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.74;
      masterGain.connect(ctx.destination);

      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0001;
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 780;

      oscPrimary = ctx.createOscillator();
      oscHarmonic = ctx.createOscillator();
      oscPrimary.type = 'sawtooth';
      oscHarmonic.type = 'triangle';
      oscPrimary.connect(lowpass);
      oscHarmonic.connect(lowpass);
      lowpass.connect(engineGain);
      engineGain.connect(masterGain);
      oscPrimary.start();
      oscHarmonic.start();

      initialized = true;
      startScheduler();
    } catch (_) {}
  }

  function scheduleTone(freq, duration, volume, waveform = 'sine', delay = 0) {
    if (!initialized || !ctx || muted) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = waveform;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + duration + 0.04);
  }

  function startScheduler() {
    if (bgmTimer) clearInterval(bgmTimer);
    bgmTimer = setInterval(() => {
      if (!initialized || muted || !ctx || ctx.state === 'suspended') return;
      const bar = Math.floor(stepIndex / 8) % CHORDS.length;
      const beat = stepIndex % 8;
      const chord = CHORDS[bar];
      const moodScale = mood === 'race' ? 1.0 : (mood === 'victory' ? 1.18 : 0.68);
      if (beat === 0) {
        scheduleTone(chord[0] * 0.5, 2.8, 0.044 * moodScale, 'sine', 0);
        scheduleTone(chord[2] * 0.5, 2.8, 0.026 * moodScale, 'triangle', 0);
      }
      const arpNote = chord[beat % chord.length] * (mood === 'victory' && beat % 2 === 0 ? 1.5 : 1.0);
      scheduleTone(arpNote, 0.65, 0.038 * moodScale, 'sine', 0);
      stepIndex++;
    }, 400);
  }

  function setMood(m) { mood = m; }
  function toggleMute() {
    muted = !muted;
    if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.74, ctx.currentTime, 0.05);
    return muted;
  }
  function updateEngine(rpmNorm, isActive, isBoosting) {
    if (!initialized || !ctx || !engineGain) return;
    const now = ctx.currentTime;
    const f = 64 + rpmNorm * 190 + (isBoosting ? 46 : 0);
    oscPrimary.frequency.setTargetAtTime(f, now, 0.04);
    oscHarmonic.frequency.setTargetAtTime(f * 1.99, now, 0.04);
    engineGain.gain.setTargetAtTime((isActive && !muted) ? (isBoosting ? 0.044 : 0.022) : 0.0001, now, 0.09);
  }
  function playGreetingChime() {
    scheduleTone(587.33, 0.36, 0.06, 'sine', 0);
    scheduleTone(783.99, 0.46, 0.06, 'sine', 0.14);
    scheduleTone(1046.5, 0.66, 0.06, 'triangle', 0.28);
  }
  function playCountdownTick(isGo) {
    if (isGo) {
      scheduleTone(783.99, 0.28, 0.065, 'triangle', 0);
      scheduleTone(1046.5, 0.52, 0.075, 'sine', 0.07);
    } else {
      scheduleTone(523.25, 0.18, 0.045, 'sine', 0);
    }
  }
  function playBoostBurst() {
    scheduleTone(392.0, 0.25, 0.05, 'triangle', 0);
    scheduleTone(587.33, 0.45, 0.06, 'sine', 0.08);
  }
  function playVictoryFanfare() {
    FANFARE_NOTES.forEach((f, i) => scheduleTone(f, 0.56, 0.078, i % 2 === 0 ? 'triangle' : 'sine', i * 0.15));
  }
  return { init, setMood, toggleMute, updateEngine, playGreetingChime, playCountdownTick, playBoostBurst, playVictoryFanfare };
})();


export function playStarChime(combo = 1) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!window.__wmAudioCtx) window.__wmAudioCtx = new AudioCtx();
    const ctx = window.__wmAudioCtx;
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    const baseFreq = 587.33 * Math.pow(1.06, Math.min(combo, 12));
    [baseFreq, baseFreq * 1.25, baseFreq * 1.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      gain.gain.setValueAtTime(0.001, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.045 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.3);
    });
  } catch (_) {}
}


export class CockpitAudioEngineV4 {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.oscMain = null;
    this.oscSub = null;
    this.turboGain = null;
    this.master = null;
    this.noiseBuf = null;
  }
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.12;
    this.master.connect(this.ctx.destination);

    this.oscMain = this.ctx.createOscillator();
    this.oscSub = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 780;

    this.oscMain.type = 'sawtooth';
    this.oscSub.type = 'triangle';
    this.oscMain.connect(lp);
    this.oscSub.connect(lp);
    lp.connect(this.master);
    this.oscMain.start();
    this.oscSub.start();

    const sr = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, Math.floor(sr * 0.28), sr);
    const ch = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.055));
    }
  }
  setEnabled(flag) {
    this.enabled = Boolean(flag);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.enabled ? 0.12 : 0.0001, this.ctx.currentTime, 0.04);
    }
  }
  updateTelemetry({ speedKmh, rpmRatio, isBoosting, isDrifting, onKerbs }) {
    if (!this.enabled || !this.ctx || !this.oscMain) return;
    const t = this.ctx.currentTime;
    const freq = 58 + rpmRatio * 220 + (isBoosting ? 48 : 0);
    this.oscMain.frequency.setTargetAtTime(freq, t, 0.035);
    this.oscSub.frequency.setTargetAtTime(freq * 0.5, t, 0.035);
    const vol = Math.min(0.18, 0.03 + (speedKmh / 330) * 0.08 + (isDrifting ? 0.03 : 0) + (onKerbs ? 0.025 : 0));
    this.master.gain.setTargetAtTime(vol, t, 0.05);
  }
  playPopBang(intensity = 1.0) {
    if (!this.enabled || !this.ctx || !this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 920 + Math.random() * 720;
    const g = this.ctx.createGain();
    g.gain.value = Math.min(0.35, 0.18 * intensity);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start();
  }
}
