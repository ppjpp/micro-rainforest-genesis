/**
 * Zero-KB procedural Web Audio soundscape & 4-track ASMR mixer + SFX synthesizer.
 * Uses filtered pink noise loops + procedural droplets/nocturne chirps so white noise
 * has zero audible loop seams and consumes zero bundle size.
 */
export type AudioTrackName = 'stream' | 'rain' | 'breeze' | 'nocturne';
export type AudioTrackGains = Record<AudioTrackName, number>;

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private streamSource: AudioBufferSourceNode | null = null;
  private streamGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private mistSource: AudioBufferSourceNode | null = null;
  private mistGain: GainNode | null = null;
  private fanSource: AudioBufferSourceNode | null = null;
  private fanGain: GainNode | null = null;
  private nocturneGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;

  private lastScrubAt = 0;
  private lastGravelAt = 0;
  private lastSandAt = 0;
  private muted = false;
  private ambientActive = false;
  private fanningActive = false;
  private started = false;
  private sleepingSuspended = false;

  private trackGains: AudioTrackGains = {
    stream: 0.35,
    rain: 0,
    breeze: 0,
    nocturne: 0,
  };

  private showcaseMusicActive = false;
  private showcaseNoteStep = 0;
  private nocturneTimerId: ReturnType<typeof setInterval> | null = null;
  private rainDropTimerId: ReturnType<typeof setInterval> | null = null;
  private showcaseMusicTimerId: ReturnType<typeof setInterval> | null = null;
  private sleepFadeTimerId: ReturnType<typeof setTimeout> | null = null;
  private sleepEndTimerId: ReturnType<typeof setTimeout> | null = null;
  private sleepEndsAt = 0;

  public isRunning(): boolean {
    return Boolean(this.started && this.ctx && this.ctx.state === 'running' && !this.muted);
  }

  public isStarted(): boolean {
    return this.started;
  }

  private needsResume(): boolean {
    if (!this.ctx || this.sleepingSuspended) return false;
    const st = this.ctx.state as string;
    return st === 'suspended' || st === 'interrupted';
  }

  private playSilentUnlockPulse(ctx: AudioContext): void {
    try {
      const unlockBuf = ctx.createBuffer(1, 1, 22050);
      const unlockSrc = ctx.createBufferSource();
      unlockSrc.buffer = unlockBuf;
      unlockSrc.connect(ctx.destination);
      unlockSrc.start(0);
    } catch {
      // ignore Safari silent-buffer unlock fallback
    }
  }

  /**
   * Safari-safe recovery after app-switch / backgrounding (handles both 'suspended' and
   * WebKit's non-standard 'interrupted' AudioContext state).
   */
  public resumeIfNeeded(): void {
    if (!this.started || !this.ctx || this.sleepingSuspended) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (this.needsResume()) {
      const ctx = this.ctx;
      this.playSilentUnlockPulse(ctx);
      void ctx
        .resume()
        .then(() => {
          if (this.masterGain && this.ctx === ctx) {
            this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.7, ctx.currentTime, 0.05);
          }
          this.setAmbientBoost(this.ambientActive);
          this.syncAmbientSchedulers();
        })
        .catch(() => {
          // Safari may defer resume until the next user gesture; global gesture listener will retry
        });
    } else if (this.ctx.state === 'running' && !this.muted && this.masterGain) {
      if (this.masterGain.gain.value < 0.05) {
        this.masterGain.gain.setTargetAtTime(0.7, this.ctx.currentTime, 0.05);
      }
      this.syncAmbientSchedulers();
    }
  }

  public initOnGesture(): void {
    if (this.started) {
      this.resumeIfNeeded();
      return;
    }
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;
    if (typeof ctx.addEventListener === 'function') {
      ctx.addEventListener('statechange', () => {
        if (this.ctx !== ctx || this.sleepingSuspended || this.muted) return;
        if (typeof document !== 'undefined' && document.hidden) return;
        const st = ctx.state as string;
        if (st === 'interrupted' || st === 'suspended') {
          this.resumeIfNeeded();
        } else if (st === 'running') {
          if (this.masterGain) {
            this.masterGain.gain.setTargetAtTime(0.7, ctx.currentTime, 0.05);
          }
          this.syncAmbientSchedulers();
        }
      });
    }
    if ((ctx.state as string) !== 'running') {
      void ctx.resume();
    }
    this.playSilentUnlockPulse(ctx);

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

    // Track 1: Stream bed
    const streamSrc = ctx.createBufferSource();
    streamSrc.buffer = buf;
    streamSrc.loop = true;
    const streamFilter = ctx.createBiquadFilter();
    streamFilter.type = 'bandpass';
    streamFilter.frequency.value = 620;
    streamFilter.Q.value = 0.7;
    const sGain = ctx.createGain();
    sGain.gain.value = this.ambientActive ? 0.22 : this.trackGains.stream * 0.28;
    streamSrc.connect(streamFilter);
    streamFilter.connect(sGain);
    sGain.connect(master);
    streamSrc.start();
    this.streamSource = streamSrc;
    this.streamGain = sGain;

    // Track 2: Rain / rainforest mist bed
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 2350;
    rainFilter.Q.value = 0.75;
    const rGain = ctx.createGain();
    rGain.gain.value = this.trackGains.rain * 0.26;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rGain);
    rGain.connect(master);
    rainSrc.start();
    this.rainSource = rainSrc;
    this.rainGain = rGain;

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

    // Track 3: Breeze / fan canopy airflow loop
    const fanSrc = ctx.createBufferSource();
    fanSrc.buffer = buf;
    fanSrc.loop = true;
    const fanFilter = ctx.createBiquadFilter();
    fanFilter.type = 'lowpass';
    fanFilter.frequency.value = 420;
    const fGain = ctx.createGain();
    fGain.gain.value = this.fanningActive ? 0.36 : this.trackGains.breeze * 0.28;
    fanSrc.connect(fanFilter);
    fanFilter.connect(fGain);
    fGain.connect(master);
    fanSrc.start();
    this.fanSource = fanSrc;
    this.fanGain = fGain;

    // Track 4: Procedural Nocturne bus (crickets & distant tree frogs)
    const nGain = ctx.createGain();
    nGain.gain.value = this.trackGains.nocturne;
    nGain.connect(master);
    this.nocturneGain = nGain;

    this.noiseBuf = buf;
    this.started = true;
    this.syncAmbientSchedulers();
  }

  public setShowcaseMusic(active: boolean): void {
    const prev = this.showcaseMusicActive;
    this.showcaseMusicActive = active;
    this.syncAmbientSchedulers();
    if (active && !prev && this.started && !this.muted && !this.sleepingSuspended) {
      this.triggerShowcaseMelodyNote();
    }
  }

  private syncAmbientSchedulers(): void {
    const canRun = this.started && !this.sleepingSuspended && !this.muted;
    if (canRun && this.trackGains.nocturne > 0.02) {
      if (this.nocturneTimerId === null) {
        this.nocturneTimerId = setInterval(() => this.triggerNocturnePulse(), 920);
      }
    } else if (this.nocturneTimerId !== null) {
      clearInterval(this.nocturneTimerId);
      this.nocturneTimerId = null;
    }

    if (canRun && this.trackGains.rain > 0.05) {
      if (this.rainDropTimerId === null) {
        this.rainDropTimerId = setInterval(() => this.triggerRainDroplet(), 580);
      }
    } else if (this.rainDropTimerId !== null) {
      clearInterval(this.rainDropTimerId);
      this.rainDropTimerId = null;
    }

    if (canRun && this.showcaseMusicActive) {
      if (this.showcaseMusicTimerId === null) {
        this.showcaseMusicTimerId = setInterval(() => this.triggerShowcaseMelodyNote(), 1850);
      }
    } else if (this.showcaseMusicTimerId !== null) {
      clearInterval(this.showcaseMusicTimerId);
      this.showcaseMusicTimerId = null;
    }
  }

  private triggerShowcaseMelodyNote(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.sleepingSuspended || !this.showcaseMusicActive) return;
    if (this.ctx.state !== 'running') return;
    const scale = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0];
    const pattern = [0, 3, 4, 2, 5, 4, 1, 3];
    const freq = scale[pattern[this.showcaseNoteStep % pattern.length]];
    this.showcaseNoteStep += 1;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.052, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

    overGain.gain.setValueAtTime(0.0001, now);
    overGain.gain.linearRampToValueAtTime(0.014, now + 0.02);
    overGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc.connect(gain);
    overtone.connect(overGain);
    gain.connect(this.masterGain);
    overGain.connect(this.masterGain);

    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    overtone.onended = () => {
      overtone.disconnect();
      overGain.disconnect();
    };
    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.6);
    overtone.stop(now + 0.6);
  }

  private triggerNocturnePulse(): void {
    if (!this.ctx || !this.nocturneGain || this.muted || this.sleepingSuspended) return;
    if (this.trackGains.nocturne <= 0.02 || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const isCricket = Math.random() < 0.72;

    if (isCricket) {
      const pulses = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < pulses; i++) {
        const start = now + i * 0.055;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(3650 + Math.random() * 450, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.032, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.042);
        osc.connect(gain);
        gain.connect(this.nocturneGain);
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
        osc.start(start);
        osc.stop(start + 0.048);
      }
    } else {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240 + Math.random() * 40, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.07);
      filter.type = 'bandpass';
      filter.frequency.value = 620;
      filter.Q.value = 2.4;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.nocturneGain);
      osc.onended = () => {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + 0.12);
    }
  }

  private triggerRainDroplet(): void {
    if (!this.ctx || !this.rainGain || this.muted || this.sleepingSuspended) return;
    if (this.trackGains.rain <= 0.05 || this.ctx.state !== 'running') return;
    if (Math.random() > 0.55) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = 680 + Math.random() * 420;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.055);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.rainGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.085);
  }

  public setTrackGain(track: AudioTrackName, gain: number): void {
    const v = clamp01(gain);
    this.trackGains[track] = v;
    if (this.ctx) {
      const t = this.ctx.currentTime;
      if (track === 'stream' && this.streamGain) {
        const target = this.ambientActive ? Math.max(0.22, v * 0.28) : v * 0.28;
        this.streamGain.gain.setTargetAtTime(target, t, 0.12);
      } else if (track === 'rain' && this.rainGain) {
        this.rainGain.gain.setTargetAtTime(v * 0.26, t, 0.12);
      } else if (track === 'breeze' && this.fanGain) {
        const target = this.fanningActive ? Math.max(0.36, v * 0.28) : v * 0.28;
        this.fanGain.gain.setTargetAtTime(target, t, 0.12);
      } else if (track === 'nocturne' && this.nocturneGain) {
        this.nocturneGain.gain.setTargetAtTime(v, t, 0.12);
      }
    }
    this.syncAmbientSchedulers();
  }

  public getTrackGains(): AudioTrackGains {
    return {
      stream: this.trackGains.stream,
      rain: this.trackGains.rain,
      breeze: this.trackGains.breeze,
      nocturne: this.trackGains.nocturne,
    };
  }

  public startSleepTimer(minutes: number): void {
    this.cancelSleepTimer();
    if (!Number.isFinite(minutes) || minutes <= 0) return;

    const totalMs = Math.round(minutes * 60 * 1000);
    this.sleepEndsAt = Date.now() + totalMs;
    const fadeLeadMs = Math.min(10000, Math.round(totalMs * 0.25));
    const fadeDelayMs = Math.max(0, totalMs - fadeLeadMs);

    this.sleepFadeTimerId = setTimeout(() => {
      if (this.masterGain && this.ctx && !this.muted) {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, Math.max(0.2, fadeLeadMs / 3000));
      }
    }, fadeDelayMs);

    this.sleepEndTimerId = setTimeout(() => {
      this.sleepingSuspended = true;
      this.sleepEndsAt = 0;
      this.syncAmbientSchedulers();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      }
      if (this.ctx && this.ctx.state !== 'suspended') {
        void this.ctx.suspend();
      }
    }, totalMs);
  }

  public cancelSleepTimer(): void {
    if (this.sleepFadeTimerId !== null) {
      clearTimeout(this.sleepFadeTimerId);
      this.sleepFadeTimerId = null;
    }
    if (this.sleepEndTimerId !== null) {
      clearTimeout(this.sleepEndTimerId);
      this.sleepEndTimerId = null;
    }
    this.sleepEndsAt = 0;
    if (this.sleepingSuspended) {
      this.sleepingSuspended = false;
      this.resumeIfNeeded();
      this.syncAmbientSchedulers();
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime, 0.08);
    }
  }

  public getSleepTimerRemainingSec(): number {
    if (this.sleepEndsAt <= 0) return 0;
    return Math.max(0, Math.ceil((this.sleepEndsAt - Date.now()) / 1000));
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (!muted) {
      this.resumeIfNeeded();
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, this.ctx.currentTime, 0.06);
    }
    this.syncAmbientSchedulers();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setAmbientBoost(active: boolean): void {
    this.ambientActive = active;
    if (this.streamGain && this.ctx) {
      const target = active ? Math.max(0.22, this.trackGains.stream * 0.28) : this.trackGains.stream * 0.28;
      this.streamGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    }
  }

  public setMisting(active: boolean): void {
    this.initOnGesture();
    if (this.mistGain && this.ctx) {
      this.mistGain.gain.setTargetAtTime(active ? 0.34 : 0, this.ctx.currentTime, 0.08);
    }
  }

  public setFanning(active: boolean): void {
    this.fanningActive = active;
    this.initOnGesture();
    if (this.fanGain && this.ctx) {
      const target = active ? Math.max(0.36, this.trackGains.breeze * 0.28) : this.trackGains.breeze * 0.28;
      this.fanGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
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

  private frogChorusStep = 0;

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

  /**
   * Multi-voice stereo frog chorus + soft raindrop & mist swell for the
   * "dart_frog_rain_serenade" highlight and "frog_chorus_duet" micro-drama.
   */
  public playFrogChorusSerenade(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.sleepingSuspended) return;
    if (this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const master = this.masterGain;
    const now = ctx.currentTime;
    const motif = this.frogChorusStep % 3;
    this.frogChorusStep++;

    const connectWithPan = (node: AudioNode, panValue: number): AudioNode | null => {
      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, panValue)), now);
        node.connect(panner);
        panner.connect(master);
        return panner;
      }
      node.connect(master);
      return null;
    };

    const scheduleVoice = (
      offsetSec: number,
      startHz: number,
      endHz: number,
      pulses: number,
      gapSec: number,
      durSec: number,
      peakGain: number,
      pan: number,
      wave: OscillatorType,
      bandHz: number,
      bandQ: number
    ) => {
      for (let i = 0; i < pulses; i++) {
        const start = now + offsetSec + i * gapSec;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = wave;
        const jitter = 1 + (Math.random() - 0.5) * 0.03;
        osc.frequency.setValueAtTime(startHz * jitter, start);
        osc.frequency.exponentialRampToValueAtTime(endHz * jitter, start + durSec * 0.72);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(bandHz, start);
        filter.Q.setValueAtTime(bandQ, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(peakGain, start + Math.min(0.022, durSec * 0.25));
        gain.gain.exponentialRampToValueAtTime(0.0001, start + durSec);
        osc.connect(filter);
        filter.connect(gain);
        const panner = connectWithPan(gain, pan);
        osc.onended = () => {
          osc.disconnect();
          filter.disconnect();
          gain.disconnect();
          if (panner) panner.disconnect();
        };
        osc.start(start);
        osc.stop(start + durSec + 0.015);
      }
    };

    // 1. Lead frog (warm low-mid resonant trill, slightly left)
    const leadBase = motif === 0 ? 195 : motif === 1 ? 182 : 208;
    scheduleVoice(0.04, leadBase, leadBase * 1.46, motif === 1 ? 3 : 2, 0.135, 0.11, 0.115, -0.38, 'sawtooth', 620, 2.8);

    // 2. Answering frog (brighter lyrical mid-high duet, slightly right)
    const ansBase = motif === 0 ? 335 : motif === 1 ? 365 : 320;
    scheduleVoice(0.54, ansBase, ansBase * 1.42, 2, 0.12, 0.095, 0.088, 0.42, 'triangle', 980, 2.4);

    // 3. Distant chorus echo (soft crystalline high chirp, gently alternating pan)
    const echoBase = motif === 2 ? 540 : 495;
    scheduleVoice(
      1.18,
      echoBase,
      echoBase * 1.32,
      motif === 0 ? 2 : 1,
      0.11,
      0.105,
      0.052,
      motif % 2 === 0 ? -0.14 : 0.18,
      'sine',
      1320,
      1.8
    );

    // 4. Gentle rainforest rain-mist swell (soft filtered noise envelope)
    if (this.noiseBuf) {
      const nSrc = ctx.createBufferSource();
      nSrc.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2150, now);
      bp.Q.setValueAtTime(0.7, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.028, now + 0.55);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.35);
      nSrc.connect(bp);
      bp.connect(nGain);
      nGain.connect(master);
      nSrc.onended = () => {
        nSrc.disconnect();
        bp.disconnect();
        nGain.disconnect();
      };
      nSrc.start(now, Math.random() * 2.5, 2.4);
    }

    // 5. Soft raindrop plops on the water surface
    const dropOffsets = [0.22, 0.92, 1.66];
    for (let d = 0; d < dropOffsets.length; d++) {
      const start = now + dropOffsets[d] + Math.random() * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const baseHz = 740 + d * 170 + Math.random() * 140;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseHz, start);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 1.5, start + 0.055);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.028, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.075);
      osc.connect(gain);
      const panner = connectWithPan(gain, (d - 1) * 0.36);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
        if (panner) panner.disconnect();
      };
      osc.start(start);
      osc.stop(start + 0.085);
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
    const ms = nowMs();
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
    const ms = nowMs();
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
    const ms = nowMs();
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
      const target = this.trackGains.stream * 0.28 + Math.max(0, Math.min(1, intensity)) * 0.24;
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
    if (!this.ctx || typeof document === 'undefined') return;
    if (document.hidden) {
      this.setMisting(false);
      this.setFanning(false);
      void this.ctx.suspend().catch(() => {});
    } else if (!this.muted && !this.sleepingSuspended) {
      this.resumeIfNeeded();
      this.setAmbientBoost(this.ambientActive);
    }
  }

  public dispose(): void {
    this.cancelSleepTimer();
    if (this.nocturneTimerId !== null) {
      clearInterval(this.nocturneTimerId);
      this.nocturneTimerId = null;
    }
    if (this.rainDropTimerId !== null) {
      clearInterval(this.rainDropTimerId);
      this.rainDropTimerId = null;
    }
    if (this.showcaseMusicTimerId !== null) {
      clearInterval(this.showcaseMusicTimerId);
      this.showcaseMusicTimerId = null;
    }
    try {
      this.streamSource?.stop();
      this.rainSource?.stop();
      this.mistSource?.stop();
      this.fanSource?.stop();
      this.streamGain?.disconnect();
      this.rainGain?.disconnect();
      this.mistGain?.disconnect();
      this.fanGain?.disconnect();
      this.nocturneGain?.disconnect();
      this.masterGain?.disconnect();
      void this.ctx?.close();
    } catch {
      // ignore teardown errors
    } finally {
      this.started = false;
      this.ctx = null;
    }
  }

  public createRecordingStream(): MediaStream | null {
    this.initOnGesture();
    if (!this.ctx || !this.masterGain || typeof this.ctx.createMediaStreamDestination !== 'function') {
      return null;
    }
    const dest = this.ctx.createMediaStreamDestination();
    this.masterGain.connect(dest);
    return dest.stream;
  }
}
