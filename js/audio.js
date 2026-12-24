/**
 * REAL BIKE SIMULATOR — Procedural Web Audio Engine
 * Synthesizes bike-specific engine notes (streetfighter, triple, superbike),
 * idle engine lope, wind rush, gear shifts, tire braking cues, horn,
 * coin/checkpoint chimes, unlock fanfare, and crunchy metallic impacts.
 */

export class BikeAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.engineGain = null;
    this.windGain = null;
    this.brakeGain = null;
    this.noiseBuf = null;

    this.osc1 = null;
    this.osc2 = null;
    this.subOsc = null;
    this.engineFilter = null;
    this.windFilter = null;
    this.brakeFilter = null;

    this.initialized = false;
    this.volume = 0.72;
    this.muted = false;
    this.active = false;
    this.lastGear = 1;
    this.revPreview = 0;
    this.engineTone = 'street';
    this.idlePhase = 0;
  }

  unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Engine harmonic synth
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 520;
      this.engineFilter.Q.value = 3.2;

      const waveShaper = this.ctx.createWaveShaper();
      waveShaper.curve = this._makeSoftClipCurve(2.4);

      this.osc1 = this.ctx.createOscillator();
      this.osc1.type = 'sawtooth';
      this.osc1.frequency.value = 68;

      this.osc2 = this.ctx.createOscillator();
      this.osc2.type = 'triangle';
      this.osc2.frequency.value = 136;

      this.subOsc = this.ctx.createOscillator();
      this.subOsc.type = 'square';
      this.subOsc.frequency.value = 34;

      const g1 = this.ctx.createGain();
      g1.gain.value = 0.42;
      const g2 = this.ctx.createGain();
      g2.gain.value = 0.34;
      const gSub = this.ctx.createGain();
      gSub.gain.value = 0.14;

      this.osc1.connect(g1).connect(waveShaper);
      this.osc2.connect(g2).connect(waveShaper);
      this.subOsc.connect(gSub).connect(waveShaper);
      waveShaper.connect(this.engineFilter).connect(this.engineGain).connect(this.masterGain);

      this.osc1.start();
      this.osc2.start();
      this.subOsc.start();

      // Shared white noise buffer for wind, tire scrub & crash impacts
      this.noiseBuf = this._createNoiseBuffer(2.0);

      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = this.noiseBuf;
      windSrc.loop = true;
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 380;
      this.windFilter.Q.value = 0.8;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      windSrc.connect(this.windFilter).connect(this.windGain).connect(this.masterGain);
      windSrc.start();

      const brakeSrc = this.ctx.createBufferSource();
      brakeSrc.buffer = this.noiseBuf;
      brakeSrc.loop = true;
      this.brakeFilter = this.ctx.createBiquadFilter();
      this.brakeFilter.type = 'bandpass';
      this.brakeFilter.frequency.value = 1650;
      this.brakeFilter.Q.value = 6.2;
      this.brakeGain = this.ctx.createGain();
      this.brakeGain.gain.value = 0;
      brakeSrc.connect(this.brakeFilter).connect(this.brakeGain).connect(this.masterGain);
      brakeSrc.start();

      this.initialized = true;
    } catch {
      this.initialized = false;
    }
  }

  _makeSoftClipCurve(amount) {
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((Math.PI + amount) * x) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  _createNoiseBuffer(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setVolume(vol, muted) {
    this.volume = Math.max(0, Math.min(1, vol));
    this.muted = !!muted;
    if (this.initialized && this.masterGain) {
      const t = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, t, 0.04);
    }
  }

  setEngineTone(tone = 'street') {
    this.engineTone = tone;
  }

  triggerRevPreview() {
    this.unlock();
    this.revPreview = 1.05;
  }

  update({ rpm = 1450, maxRpm = 14800, throttle = 0, speedKmh = 0, braking = 0, gear = 1, active = false, dt = 0.016 }) {
    this.active = active;
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;

    const t = this.ctx.currentTime;
    if (this.revPreview > 0) {
      this.revPreview = Math.max(0, this.revPreview - dt * 1.05);
    }

    const useEngine = active || this.revPreview > 0.01;
    if (!useEngine) {
      this.engineGain.gain.setTargetAtTime(0, t, 0.14);
      this.windGain.gain.setTargetAtTime(0, t, 0.12);
      this.brakeGain.gain.setTargetAtTime(0, t, 0.08);
      return;
    }

    const rpmRatio = Math.max(0.08, Math.min(1.06, rpm / maxRpm));
    this.idlePhase += dt * (this.engineTone === 'street' ? 14 : 18);
    const idleLope = speedKmh < 8 && throttle < 0.1 ? Math.sin(this.idlePhase) * 2.4 : 0;

    // Distinct engine harmonic multiplier per bike
    const pitchBase = this.engineTone === 'superbike' ? 50 : this.engineTone === 'triple' ? 44 : 40;
    const harmonic = this.engineTone === 'triple' ? 1.5 : this.engineTone === 'superbike' ? 2.0 : 1.995;
    const baseFreq = pitchBase + rpmRatio * (this.engineTone === 'superbike' ? 280 : 225) + Math.pow(rpmRatio, 2) * 85 + idleLope;

    this.osc1.frequency.setTargetAtTime(baseFreq, t, 0.03);
    this.osc2.frequency.setTargetAtTime(baseFreq * harmonic, t, 0.03);
    this.subOsc.frequency.setTargetAtTime(baseFreq * 0.5, t, 0.03);

    const filterCut = 320 + rpmRatio * 1950 + throttle * 980;
    this.engineFilter.frequency.setTargetAtTime(filterCut, t, 0.04);

    // Audible idle purr when stopped, stronger roar on throttle
    const idleGain = active ? (speedKmh < 5 ? 0.068 : 0.088) : 0.11;
    const targetEngGain = idleGain + throttle * 0.12 + rpmRatio * 0.08;
    this.engineGain.gain.setTargetAtTime(targetEngGain, t, 0.05);

    const speedNorm = Math.max(0, Math.min(1.2, speedKmh / 290));
    this.windGain.gain.setTargetAtTime(active ? speedNorm * speedNorm * 0.24 : 0, t, 0.08);
    this.windFilter.frequency.setTargetAtTime(280 + speedNorm * 1120, t, 0.08);

    const scrub = active && speedKmh > 25 && braking > 0.5 ? braking * 0.06 : 0;
    this.brakeGain.gain.setTargetAtTime(scrub, t, 0.04);

    if (active && gear !== this.lastGear && speedKmh > 18) {
      this._playShiftPop(gear > this.lastGear);
    }
    this.lastGear = gear;
  }

  _playShiftPop(upshift) {
    if (!this.initialized || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(upshift ? 165 : 215, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.08);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  playHorn() {
    this.unlock();
    if (!this.initialized || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [415, 520].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 0.015);
      g.gain.setValueAtTime(0.09, t + 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  playImpact(intensity = 0.7) {
    this.unlock();
    if (!this.initialized || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;

    // Low chassis thud
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.25);
    g.gain.setValueAtTime(Math.min(0.45, 0.24 + intensity * 0.2), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.29);

    // Metallic crunch noise burst
    if (this.noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(920, t);
      filt.frequency.exponentialRampToValueAtTime(320, t + 0.18);
      filt.Q.value = 1.6;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(Math.min(0.26, intensity * 0.22), t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      src.connect(filt).connect(ng).connect(this.masterGain);
      src.start(t);
      src.stop(t + 0.22);
    }
  }

  playCoin() {
    this.unlock();
    if (!this.initialized || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [987.77, 1318.51].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.055);
      g.gain.setValueAtTime(0.001, t + i * 0.055);
      g.gain.linearRampToValueAtTime(0.11, t + i * 0.055 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.18);
      osc.connect(g).connect(this.masterGain);
      osc.start(t + i * 0.055);
      osc.stop(t + i * 0.055 + 0.2);
    });
  }

  playCheckpoint() {
    this.unlock();
    if (!this.initialized || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.06);
      g.gain.setValueAtTime(0.001, t + i * 0.06);
      g.gain.linearRampToValueAtTime(0.12, t + i * 0.06 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.26);
      osc.connect(g).connect(this.masterGain);
      osc.start(t + i * 0.06);
      osc.stop(t + i * 0.06 + 0.28);
    });
  }

  playMissionComplete() {
    this.unlock();
    if (!this.initialized || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.09);
      g.gain.setValueAtTime(0.001, t + i * 0.09);
      g.gain.linearRampToValueAtTime(0.14, t + i * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.45);
      osc.connect(g).connect(this.masterGain);
      osc.start(t + i * 0.09);
      osc.stop(t + i * 0.09 + 0.48);
    });
  }

  playUnlock() {
    this.unlock();
    if (!this.initialized || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.075);
      g.gain.setValueAtTime(0.001, t + i * 0.075);
      g.gain.linearRampToValueAtTime(0.13, t + i * 0.075 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.075 + 0.35);
      osc.connect(g).connect(this.masterGain);
      osc.start(t + i * 0.075);
      osc.stop(t + i * 0.075 + 0.38);
    });
  }

  playGameOver() {
    this.unlock();
    if (!this.initialized || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [293.66, 261.63, 220.0].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.14);
      g.gain.setValueAtTime(0.001, t + i * 0.14);
      g.gain.linearRampToValueAtTime(0.13, t + i * 0.14 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.38);
      osc.connect(g).connect(this.masterGain);
      osc.start(t + i * 0.14);
      osc.stop(t + i * 0.14 + 0.4);
    });
  }

  playClick() {
    if (!this.initialized || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.exponentialRampToValueAtTime(380, t + 0.045);
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(g).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.055);
  }
}
