// Procedural Web Audio API acoustic engine modeling real heavy matte/coated magazine stock:
// - Initial fingertip lift friction
// - Dual-formant curved sheet air-whoosh
// - Hollow air-pocket resonance trapped beneath the bending leaf
// - Organic micro-fiber crinkle transients along the fold
// - Live velocity-coupled drag friction while peeling a corner
// - Soft air-cushion settle slap as the page lands onto the stack

class PaperSoundEngine {
  private ctx: AudioContext | null = null;
  private pinkBuffer: AudioBuffer | null = null;
  private brownBuffer: AudioBuffer | null = null;
  private crispBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private dragGain: GainNode | null = null;
  private dragFilter: BiquadFilterNode | null = null;
  private dragSource: AudioBufferSourceNode | null = null;
  private volume = 0.92;
  private muted = typeof window !== 'undefined' && (() => {
    try {
      return localStorage.getItem('digital_and_books_muted_v1') === '1';
    } catch {
      return false;
    }
  })();
  private unlocked = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    try {
      if (next) localStorage.setItem('digital_and_books_muted_v1', '1');
      else localStorage.removeItem('digital_and_books_muted_v1');
    } catch {
      // ignore storage errors
    }
    if (next && this.dragGain && this.ctx) {
      this.dragGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.02);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      // Gentle soft-limiter dynamics compressor so layered paper crinkles feel tactile and punchy
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.14;

      this.masterGain.connect(compressor);
      compressor.connect(this.ctx.destination);
      this.buildBuffers(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    return this.ctx;
  }

  private buildBuffers(ctx: AudioContext): void {
    const length = Math.floor(ctx.sampleRate * 3.0);

    // Pink noise (organic fiber body)
    const pink = ctx.createBuffer(1, length, ctx.sampleRate);
    const p = pink.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      p[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.068;
      b6 = w * 0.115926;
    }
    this.pinkBuffer = pink;

    // Brown noise (air displacement & warm body)
    const brown = ctx.createBuffer(1, length, ctx.sampleRate);
    const b = brown.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.032 * w) / 1.032;
      b[i] = last * 3.1;
    }
    this.brownBuffer = brown;

    // Coated magazine crisp high-frequency grain noise (subtle crackling texture)
    const crisp = ctx.createBuffer(1, length, ctx.sampleRate);
    const c = crisp.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1;
      const spike = Math.random() > 0.985 ? (Math.random() * 2 - 1) * 1.45 : 0;
      c[i] = (w - prev * 0.65) * 0.42 + spike * 0.25;
      prev = w;
    }
    this.crispBuffer = crisp;
  }

  public unlock(): void {
    if (!this.unlocked || (this.ctx && this.ctx.state === 'suspended')) {
      this.ensureContext();
    }
  }

  /** Continuous real-time paper rub sound while dragging/folding a sheet corner */
  public updateDragFriction(active: boolean, velocity: number, bendRatio: number): void {
    if (!active || this.muted) {
      if (this.dragGain && this.ctx) {
        this.dragGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.crispBuffer || !this.masterGain) return;

    if (!this.dragSource) {
      const src = ctx.createBufferSource();
      src.buffer = this.crispBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.65;
      filter.frequency.value = 1900;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start();

      this.dragSource = src;
      this.dragFilter = filter;
      this.dragGain = gain;
    }

    if (this.dragGain && this.dragFilter) {
      const clampedVel = Math.max(0, Math.min(1, velocity));
      const targetGain = 0.015 + clampedVel * 0.22 + Math.sin(bendRatio * Math.PI) * 0.04;
      const targetFreq = 1250 + clampedVel * 2100 + bendRatio * 900;
      this.dragGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.025);
      this.dragFilter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.03);
    }
  }

  /**
   * Multi-layered realistic magazine page flip:
   *  - Fingertip peel lift
   *  - Dual sweeping air-friction across the curved crease
   *  - Low air-pocket whoosh as the broad sheet arches over
   *  - Staggered micro-crinkle bursts (paper grain flexing)
   *  - Cushioned settle slap on landing
   */
  public playPageFlip(direction: 'forward' | 'backward' = 'forward', speed = 1): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.pinkBuffer || !this.brownBuffer || !this.crispBuffer || !this.masterGain) {
      return;
    }

    const now = ctx.currentTime;
    const rate = Math.max(0.75, Math.min(1.55, speed));
    const dirPitch = direction === 'forward' ? 1.03 : 0.92;
    const totalDur = 0.68 / rate;

    // 1. Fingertip peel & glossy corner release
    const peel = ctx.createBufferSource();
    peel.buffer = this.crispBuffer;
    peel.playbackRate.value = (0.9 + Math.random() * 0.16) * dirPitch;
    const peelFilter = ctx.createBiquadFilter();
    peelFilter.type = 'bandpass';
    peelFilter.Q.value = 1.5;
    peelFilter.frequency.setValueAtTime(1400 * dirPitch, now);
    peelFilter.frequency.exponentialRampToValueAtTime(4100 * dirPitch, now + 0.095 / rate);
    const peelGain = ctx.createGain();
    peelGain.gain.setValueAtTime(0.001, now);
    peelGain.gain.linearRampToValueAtTime(0.46, now + 0.022 / rate);
    peelGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17 / rate);
    peel.connect(peelFilter);
    peelFilter.connect(peelGain);
    peelGain.connect(this.masterGain);
    peel.start(now, Math.random() * 1.6, 0.22 / rate);

    // 2. Primary glossy magazine swoop (moving bandpass formant)
    const sweep = ctx.createBufferSource();
    sweep.buffer = this.pinkBuffer;
    sweep.playbackRate.value = (0.88 + Math.random() * 0.12) * dirPitch;
    const sweepFilter = ctx.createBiquadFilter();
    sweepFilter.type = 'bandpass';
    sweepFilter.Q.value = 0.85;
    sweepFilter.frequency.setValueAtTime(460 * dirPitch, now + 0.02);
    sweepFilter.frequency.exponentialRampToValueAtTime(2250 * dirPitch, now + totalDur * 0.42);
    sweepFilter.frequency.exponentialRampToValueAtTime(580 * dirPitch, now + totalDur * 0.9);
    const sweepGain = ctx.createGain();
    sweepGain.gain.setValueAtTime(0.001, now + 0.02);
    sweepGain.gain.linearRampToValueAtTime(0.88, now + totalDur * 0.34);
    sweepGain.gain.linearRampToValueAtTime(0.4, now + totalDur * 0.68);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + totalDur);
    sweep.connect(sweepFilter);
    sweepFilter.connect(sweepGain);
    sweepGain.connect(this.masterGain);
    sweep.start(now + 0.01, Math.random() * 1.4, totalDur + 0.08);

    // 3. Secondary shimmer sheet resonance (higher glossy overtone)
    const over = ctx.createBufferSource();
    over.buffer = this.crispBuffer;
    const overFilter = ctx.createBiquadFilter();
    overFilter.type = 'highpass';
    overFilter.frequency.setValueAtTime(2400 * dirPitch, now + 0.05);
    overFilter.frequency.exponentialRampToValueAtTime(1650 * dirPitch, now + totalDur * 0.85);
    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.001, now + 0.04);
    overGain.gain.linearRampToValueAtTime(0.24, now + totalDur * 0.38);
    overGain.gain.exponentialRampToValueAtTime(0.001, now + totalDur * 0.88);
    over.connect(overFilter);
    overFilter.connect(overGain);
    overGain.connect(this.masterGain);
    over.start(now + 0.03, Math.random() * 1.5, totalDur);

    // 4. Trapped air-pocket body whoosh (soft low-end movement)
    const air = ctx.createBufferSource();
    air.buffer = this.brownBuffer;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'lowpass';
    airFilter.frequency.setValueAtTime(210, now);
    airFilter.frequency.linearRampToValueAtTime(480, now + totalDur * 0.44);
    airFilter.frequency.linearRampToValueAtTime(140, now + totalDur);
    const airGain = ctx.createGain();
    airGain.gain.setValueAtTime(0.001, now);
    airGain.gain.linearRampToValueAtTime(0.45, now + totalDur * 0.4);
    airGain.gain.exponentialRampToValueAtTime(0.001, now + totalDur * 0.96);
    air.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(this.masterGain);
    air.start(now, Math.random() * 1.2, totalDur + 0.06);

    // 5. Realistic paper-fiber crinkle transients during bend peak
    const count = 6 + Math.floor(Math.random() * 4);
    for (let i = 0; i < count; i++) {
      const t = now + (0.045 + (i / count) * 0.42 + Math.random() * 0.045) / rate;
      const crk = ctx.createBufferSource();
      crk.buffer = this.crispBuffer;
      const crkFilter = ctx.createBiquadFilter();
      crkFilter.type = 'bandpass';
      crkFilter.Q.value = 3.2;
      crkFilter.frequency.value = 2100 + Math.random() * 3200;
      const crkGain = ctx.createGain();
      const peak = 0.07 + Math.random() * 0.14;
      crkGain.gain.setValueAtTime(0.001, t);
      crkGain.gain.linearRampToValueAtTime(peak, t + 0.005);
      crkGain.gain.exponentialRampToValueAtTime(0.001, t + 0.025 + Math.random() * 0.026);
      crk.connect(crkFilter);
      crkFilter.connect(crkGain);
      crkGain.connect(this.masterGain);
      crk.start(t, Math.random() * 2.1, 0.065);
    }

    // 6. Soft air-cushion slap as the curved sheet lands onto the stack
    const slapAt = now + totalDur * 0.78;
    const slapOsc = ctx.createOscillator();
    slapOsc.type = 'triangle';
    slapOsc.frequency.setValueAtTime(106 * dirPitch, slapAt);
    slapOsc.frequency.exponentialRampToValueAtTime(42, slapAt + 0.11);
    const slapGain = ctx.createGain();
    slapGain.gain.setValueAtTime(0.001, slapAt);
    slapGain.gain.linearRampToValueAtTime(0.15, slapAt + 0.011);
    slapGain.gain.exponentialRampToValueAtTime(0.001, slapAt + 0.13);
    slapOsc.connect(slapGain);
    slapGain.connect(this.masterGain);
    slapOsc.start(slapAt);
    slapOsc.stop(slapAt + 0.15);

    const puff = ctx.createBufferSource();
    puff.buffer = this.brownBuffer;
    const puffFilter = ctx.createBiquadFilter();
    puffFilter.type = 'bandpass';
    puffFilter.frequency.value = 320;
    puffFilter.Q.value = 0.9;
    const puffGain = ctx.createGain();
    puffGain.gain.setValueAtTime(0.001, slapAt);
    puffGain.gain.linearRampToValueAtTime(0.28, slapAt + 0.014);
    puffGain.gain.exponentialRampToValueAtTime(0.001, slapAt + 0.14);
    puff.connect(puffFilter);
    puffFilter.connect(puffGain);
    puffGain.connect(this.masterGain);
    puff.start(slapAt, Math.random() * 1.4, 0.16);
  }

  /** Heavy cardstock magazine cover turn */
  public playCoverThud(direction: 'forward' | 'backward' = 'forward'): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.brownBuffer || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(84, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.19);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.016);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.27);

    this.playPageFlip(direction, 0.84);
  }

  /** Crisp brass/leather clasp unlatch or close snap */
  public playClaspLatch(opening = true): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Metallic click transient
    const click = ctx.createOscillator();
    click.type = 'triangle';
    click.frequency.setValueAtTime(opening ? 1480 : 980, now);
    click.frequency.exponentialRampToValueAtTime(opening ? 460 : 320, now + 0.055);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.001, now);
    cg.gain.linearRampToValueAtTime(0.28, now + 0.004);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    click.connect(cg);
    cg.connect(this.masterGain);
    click.start(now);
    click.stop(now + 0.085);

    // Secondary leather strap release thump
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(opening ? 155 : 118, now + 0.025);
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.001, now + 0.025);
    tg.gain.linearRampToValueAtTime(0.24, now + 0.036);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    thump.connect(tg);
    tg.connect(this.masterGain);
    thump.start(now + 0.025);
    thump.stop(now + 0.18);
  }

  /** Soft muffled tug when reader tries to open a clasped cover */
  public playClaspTug(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(112, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }
}

export const soundEngine = new PaperSoundEngine();
