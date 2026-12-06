/**
 * Zero-KB procedural Web Audio soundscape & ASMR SFX synthesizer.
 * Uses filtered pink noise loops + subtle tonal droplets so white noise
 * has zero audible loop seams and consumes zero bundle size.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private streamGain: GainNode | null = null;
  private mistSource: AudioBufferSourceNode | null = null;
  private mistGain: GainNode | null = null;
  private fanSource: AudioBufferSourceNode | null = null;
  private fanGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private lastScrubAt = 0;
  private lastGravelAt = 0;
  private lastSandAt = 0;
  private muted = false;
  private ambientActive = false;
  private started = false;

  public initOnGesture(): void {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended' && !document.hidden) {
        void this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.7;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Build 4-second seamless pink-noise buffer using Paul Kellet's filter
    const sampleRate = ctx.sampleRate;
    const len = sampleRate * 4;
    const buf = ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }
    // Cross-fade first & last 2048 samples for clickless looping
    const fade = 2048;
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      data[i] = data[i] * t + data[len - fade + i] * (1 - t);
    }

    // Gentle continuous stream bed
    const streamSrc = ctx.createBufferSource();
    streamSrc.buffer = buf;
    streamSrc.loop = true;
    const streamFilter = ctx.createBiquadFilter();
    streamFilter.type = 'bandpass';
    streamFilter.frequency.value = 620;
    streamFilter.Q.value = 0.7;
    const sGain = ctx.createGain();
    sGain.gain.value = 0.09;
    streamSrc.connect(streamFilter);
    streamFilter.connect(sGain);
    sGain.connect(master);
    streamSrc.start();
    this.streamGain = sGain;

    // Mist spray loop (silent until held)
    const mistSrc = ctx.createBufferSource();
    mistSrc.buffer = buf;
    mistSrc.loop = true;
    const mistFilter = ctx.createBiquadFilter();
    mistFilter.type = 'highpass';
    mistFilter.frequency.value = 1800;
    const mGain = ctx.createGain();
    mGain.gain.value = 0;
    mistSrc.connect(mistFilter);
    mistFilter.connect(mGain);
    mGain.connect(master);
    mistSrc.start();
    this.mistSource = mistSrc;
    this.mistGain = mGain;

    // Breeze fan loop (silent until held)
    const fanSrc = ctx.createBufferSource();
    fanSrc.buffer = buf;
    fanSrc.loop = true;
    const fanFilter = ctx.createBiquadFilter();
    fanFilter.type = 'lowpass';
    fanFilter.frequency.value = 420;
    const fGain = ctx.createGain();
    fGain.gain.value = 0;
    fanSrc.connect(fanFilter);
    fanFilter.connect(fGain);
    fGain.connect(master);
    fanSrc.start();
    this.fanSource = fanSrc;
    this.fanGain = fGain;
    this.noiseBuf = buf;

    this.started = true;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, this.ctx.currentTime, 0.06);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setAmbientBoost(active: boolean): void {
    this.ambientActive = active;
    if (this.streamGain && this.ctx) {
      this.streamGain.gain.setTargetAtTime(active ? 0.22 : 0.09, this.ctx.currentTime, 0.25);
    }
  }

  public setMisting(active: boolean): void {
    this.initOnGesture();
    if (this.mistGain && this.ctx) {
      this.mistGain.gain.setTargetAtTime(active ? 0.34 : 0, this.ctx.currentTime, 0.08);
    }
  }

  public setFanning(active: boolean): void {
    this.initOnGesture();
    if (this.fanGain && this.ctx) {
      this.fanGain.gain.setTargetAtTime(active ? 0.36 : 0, this.ctx.currentTime, 0.12);
    }
  }

  public playWaterDrop(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = 520 + Math.random() * 180;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.85, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playMossTap(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190 + Math.random() * 50, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playFrogCroak(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.12;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(165, start);
      osc.frequency.exponentialRampToValueAtTime(240, start + 0.07);
      filter.type = 'bandpass';
      filter.frequency.value = 680;
      filter.Q.value = 3;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.09);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.095);
    }
  }

  /** Crisp metallic aquarium scissors snip when cutting stems/vines */
  public playSnip(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2800, now);
    osc.frequency.exponentialRampToValueAtTime(1350, now + 0.042);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);

    if (this.noiseBuf) {
      const nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3200;
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.22, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      nSrc.connect(hp);
      hp.connect(nGain);
      nGain.connect(this.masterGain);
      nSrc.start(now, Math.random() * 2, 0.05);
    }
  }

  /** Wet flick pop when a dart frog shoots its tongue */
  public playTongueSnap(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.022);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.055);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /** Soft organic snap when Venus flytrap jaws clamp shut */
  public playTrapSnap(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(108, now + 0.068);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /** Muffled magnetic glass scrubber swish (throttled ~140ms) */
  public playScrub(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || !this.noiseBuf || this.muted) return;
    const ms = performance.now();
    if (ms - this.lastScrubAt < 140) return;
    this.lastScrubAt = ms;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1100;
    bp.Q.value = 1.1;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 2.5, 0.12);
  }

  /** Soft earthy sand-bed thud when planting a stem underwater */
  public playPlantSilt(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.09);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Crisp glass tap when choosing enclosure vessel */
  public playGlassTap(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.07);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  /** Dry volcanic pebble clatter when pouring drainage layer */
  public playGravelPour(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || !this.noiseBuf || this.muted) return;
    const ms = performance.now();
    if (ms - this.lastGravelAt < 95) return;
    this.lastGravelAt = ms;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850 + Math.random() * 650;
    bp.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 2.5, 0.075);
  }

  /** Soft soil/sand sculpting friction */
  public playSandSculpt(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || !this.noiseBuf || this.muted) return;
    const ms = performance.now();
    if (ms - this.lastSandAt < 110) return;
    this.lastSandAt = ms;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 780;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 2.5, 0.095);
  }

  /** Deep earthy thud when locking rock & bogwood hardscape */
  public playHardscapeDrop(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  /** Shimmering harmonic droplet chime when seeding pioneer microbes */
  public playMicrobeDrop(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [740, 1110].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = now + idx * 0.05;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.09, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.19);
    });
  }

  /** Boosts waterfall stream bed dynamically during Step 5 valve hold */
  public setWaterFillFlow(intensity: number): void {
    this.initOnGesture();
    if (this.streamGain && this.ctx) {
      const target = 0.09 + Math.max(0, Math.min(1, intensity)) * 0.24;
      this.streamGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.1);
    }
  }

  /** Warm rainforest chime when launching newly created world */
  public playGenesisComplete(): void {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const st = now + idx * 0.08;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, st);
      gain.gain.setValueAtTime(0.08, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.36);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(st);
      osc.stop(st + 0.38);
    });
  }

  public handleVisibilityChange(): void {
    if (!this.ctx) return;
    if (document.hidden) {
      this.setMisting(false);
      this.setFanning(false);
      void this.ctx.suspend();
    } else if (!this.muted) {
      void this.ctx.resume();
      this.setAmbientBoost(this.ambientActive);
    }
  }

  public dispose(): void {
    try {
      this.mistSource?.stop();
      this.fanSource?.stop();
      void this.ctx?.close();
    } catch {
      // ignore teardown errors
    }
  }
}
