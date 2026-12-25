export class AudioStudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.subOsc = null;
    this.engineGain = null;
  }

  ensure() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.engineOsc = this.ctx.createOscillator();
      this.subOsc = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      this.engineOsc.type = 'sawtooth';
      this.subOsc.type = 'triangle';
      this.engineOsc.frequency.value = 72;
      this.subOsc.frequency.value = 36;
      this.engineGain.gain.value = 0.0;
      this.engineOsc.connect(this.engineGain);
      this.subOsc.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
      this.subOsc.start();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(this.muted ? 0 : 0.04, this.ctx.currentTime, 0.04);
    }
  }

  updateEngine(rpm, active, boosting = false) {
    if (!this.ctx || !this.engineOsc || !this.engineGain) return;
    const now = this.ctx.currentTime;
    const freq = 52 + (rpm / 8800) * 235 + (boosting ? 38 : 0);
    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.05);
    if (this.subOsc) this.subOsc.frequency.setTargetAtTime(freq * 0.5, now, 0.05);
    const targetGain = this.muted || !active ? 0 : boosting ? 0.065 : 0.042;
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.06);
  }

  playTone(freq = 520, duration = 0.12, gainVal = 0.1) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playPopBang() {
    this.playTone(145 + Math.random() * 110, 0.08, 0.14);
  }

  playBoostIgnite() {
    this.playTone(280, 0.16, 0.13);
    setTimeout(() => this.playTone(580, 0.24, 0.12), 45);
  }

  playDriftMiniTurbo(tier = 1) {
    this.playTone(tier >= 2 ? 780 : 540, 0.14, 0.11);
  }
}

export class CockpitAudioEngineV4 extends AudioStudio {}
