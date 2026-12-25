export class AudioStudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
  }

  ensure() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.engineOsc = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 65;
      this.engineGain.gain.value = 0.0;
      this.engineOsc.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m) {
    this.muted = Boolean(m);
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(this.muted ? 0 : 0.025, this.ctx.currentTime, 0.05);
    }
  }

  updateEngine(rpm, active) {
    if (!this.ctx || !this.engineOsc || !this.engineGain) return;
    const now = this.ctx.currentTime;
    const freq = 48 + (rpm / 8400) * 185;
    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
    this.engineGain.gain.setTargetAtTime(this.muted || !active ? 0 : 0.032, now, 0.08);
  }

  playTone(freq = 520, duration = 0.12, gainVal = 0.08) {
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
    this.playTone(135 + Math.random() * 90, 0.07, 0.11);
  }

  playBoostIgnite() {
    this.playTone(260, 0.16, 0.1);
    setTimeout(() => this.playTone(520, 0.22, 0.09), 50);
  }
}

export class CockpitAudioEngineV4 extends AudioStudio {}
