// Procedural Web Audio API SFX Engine (zero external audio files needed)
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.master = null;
    this.noiseBuffer = null;
    this.fireLoop = null;
    this.runeLoop = null;
    this.chargeOsc = null;
    this.chargeGain = null;
    this.lastZapAt = 0;
    this.lastBeatAt = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.45;
      this.master.connect(this.ctx.destination);
      this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _createNoiseBuffer() {
    const sr = this.ctx.sampleRate;
    const len = sr * 2;
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (this.enabled) {
      this.ensureContext();
      this.playSelect();
    } else {
      this.stopLoops();
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  stopLoops() {
    if (this.fireLoop) {
      try {
        this.fireLoop.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
        this.fireLoop.src.stop(this.ctx.currentTime + 0.35);
      } catch {}
      this.fireLoop = null;
    }
    if (this.runeLoop) {
      try {
        this.runeLoop.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
        this.runeLoop.osc1.stop(this.ctx.currentTime + 0.35);
        this.runeLoop.osc2.stop(this.ctx.currentTime + 0.35);
      } catch {}
      this.runeLoop = null;
    }
    this.updateCharge(0);
  }

  playSelect() {
    if (!this.enabled || !this.ensureContext()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.085);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  playShutter() {
    if (!this.enabled || !this.ensureContext()) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(2400, t);
    filt.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.1);
  }

  updateFire(intensity, isBlue = false) {
    if (!this.enabled || !this.ensureContext()) {
      if (this.fireLoop) this.stopLoops();
      return;
    }
    const t = this.ctx.currentTime;
    if (intensity > 0.05 && !this.fireLoop) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = isBlue ? 680 : 320;
      filt.Q.value = isBlue ? 1.1 : 0.7;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.001;
      src.connect(filt);
      filt.connect(gain);
      gain.connect(this.master);
      src.start(t);
      this.fireLoop = { src, filt, gain };
    }
    if (this.fireLoop) {
      this.fireLoop.filt.frequency.setTargetAtTime(isBlue ? 640 + intensity * 420 : 280 + intensity * 300, t, 0.08);
      this.fireLoop.gain.gain.setTargetAtTime(Math.min(0.26, intensity * 0.22), t, 0.08);
    }
  }

  playPunch(strength = 1) {
    if (!this.enabled || !this.ensureContext()) return;
    const t = this.ctx.currentTime;
    // Low thud
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(155 * (0.9 + Math.random() * 0.2), t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.14);
    g.gain.setValueAtTime(0.45 * strength, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.18);

    // Glass crack transient
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2200, t);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.22 * strength, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(this.master);
    src.start(t);
    src.stop(t + 0.11);
  }

  playCountdownTick(finalGo = false) {
    if (!this.enabled || !this.ensureContext()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(finalGo ? 880 : 440, t);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (finalGo ? 0.28 : 0.12));
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + (finalGo ? 0.3 : 0.14));
  }

  playLightning(intensity = 0.7) {
    if (!this.enabled || !this.ensureContext()) return;
    const now = performance.now();
    if (now - this.lastZapAt < 95) return;
    this.lastZapAt = now;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1800 + Math.random() * 2400, t);
    bp.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18 * intensity, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.065 + Math.random() * 0.04);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.12);
  }

  updateCharge(level) {
    if (!this.enabled || !this.ensureContext() || level <= 0.02) {
      if (this.chargeGain && this.ctx) {
        this.chargeGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
      }
      if (this.chargeOsc && level <= 0.02) {
        try {
          this.chargeOsc.stop(this.ctx.currentTime + 0.2);
        } catch {}
        this.chargeOsc = null;
        this.chargeGain = null;
      }
      return;
    }
    const t = this.ctx.currentTime;
    if (!this.chargeOsc) {
      this.chargeOsc = this.ctx.createOscillator();
      this.chargeOsc.type = 'sawtooth';
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 600;
      this.chargeGain = this.ctx.createGain();
      this.chargeGain.gain.value = 0.001;
      this.chargeOsc.connect(lp);
      lp.connect(this.chargeGain);
      this.chargeGain.connect(this.master);
      this.chargeOsc.start(t);
      this._chargeFilter = lp;
    }
    this.chargeOsc.frequency.setTargetAtTime(95 + level * 420, t, 0.05);
    this._chargeFilter.frequency.setTargetAtTime(280 + level * 2200, t, 0.05);
    this.chargeGain.gain.setTargetAtTime(Math.min(0.24, level * 0.22), t, 0.05);
  }

  playBlastRelease() {
    if (!this.enabled || !this.ensureContext()) return;
    const t = this.ctx.currentTime;
    // Sub boom
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.55);
    g.gain.setValueAtTime(0.55, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.68);

    // Energy whoosh
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3600, t);
    lp.frequency.exponentialRampToValueAtTime(240, t + 0.5);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.32, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.master);
    src.start(t);
    src.stop(t + 0.58);
  }

  playWebThwip() {
    if (!this.enabled || !this.ensureContext()) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, t);
    bp.frequency.exponentialRampToValueAtTime(3200, t + 0.08);
    bp.frequency.exponentialRampToValueAtTime(600, t + 0.16);
    bp.Q.value = 2.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 0.2);
  }

  updateRunes(intensity) {
    if (!this.enabled || !this.ensureContext()) {
      if (this.runeLoop) this.stopLoops();
      return;
    }
    const t = this.ctx.currentTime;
    if (intensity > 0.05 && !this.runeLoop) {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.value = 196;
      osc2.frequency.value = 294.2;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 620;
      const gain = this.ctx.createGain();
      gain.gain.value = 0.001;
      osc1.connect(filt);
      osc2.connect(filt);
      filt.connect(gain);
      gain.connect(this.master);
      osc1.start(t);
      osc2.start(t);
      this.runeLoop = { osc1, osc2, gain };
    }
    if (this.runeLoop) {
      this.runeLoop.gain.gain.setTargetAtTime(Math.min(0.11, intensity * 0.09), t, 0.12);
    }
  }

  playXrayScan() {
    if (!this.enabled || !this.ensureContext()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(1180, t + 0.42);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.6);
  }

  playHeartbeat(intervalMs = 820) {
    if (!this.enabled || !this.ensureContext()) return;
    const now = performance.now();
    if (now - this.lastBeatAt < intervalMs) return;
    this.lastBeatAt = now;
    const t = this.ctx.currentTime;
    const beat = (delay, freq, amp) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + delay);
      osc.frequency.exponentialRampToValueAtTime(34, t + delay + 0.14);
      g.gain.setValueAtTime(amp, t + delay);
      g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.16);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t + delay);
      osc.stop(t + delay + 0.18);
    };
    beat(0, 74, 0.22);
    beat(0.17, 62, 0.15);
  }
}
