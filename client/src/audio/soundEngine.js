class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambienceNode = null;
    this.noiseBuffer = null;
  }

  getNoiseBuffer(ctx) {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 0.4);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(m) {
    this.muted = m;
    if (m && this.ambienceNode) {
      try {
        this.ambienceNode.stop();
      } catch {}
      this.ambienceNode = null;
    }
  }

  playThrow() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.14);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playHit(isHeadshot = false) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isHeadshot ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(isHeadshot ? 880 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(isHeadshot ? 1320 : 90, now + (isHeadshot ? 0.22 : 0.1));
    gain.gain.setValueAtTime(isHeadshot ? 0.25 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isHeadshot ? 0.24 : 0.12));
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (isHeadshot ? 0.25 : 0.13));
  }

  playElimination() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.18, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.23);
    });
  }

  playPickup() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);
      gain.gain.setValueAtTime(0.16, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.21);
    });
  }

  playFootstep(isSkating = false, intensity = 1.0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const noise = this.getNoiseBuffer(ctx);
    const vol = Math.min(1.3, Math.max(0.4, intensity));

    if (isSkating) {
      // Crisp ice-skate blade glide/scrape
      const src = ctx.createBufferSource();
      src.buffer = noise;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(2400 + Math.random() * 900, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.09 * vol, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(now, Math.random() * 0.15, 0.15);
      return;
    }

    // 1. Main snow crunch (bandpass filtered noise — randomized per step!)
    const crunchSrc = ctx.createBufferSource();
    crunchSrc.buffer = noise;
    const crunchFilter = ctx.createBiquadFilter();
    crunchFilter.type = 'bandpass';
    crunchFilter.frequency.setValueAtTime(950 + Math.random() * 650, now);
    crunchFilter.frequency.exponentialRampToValueAtTime(1600 + Math.random() * 500, now + 0.09);
    crunchFilter.Q.setValueAtTime(1.1, now);
    const crunchGain = ctx.createGain();
    crunchGain.gain.setValueAtTime(0.001, now);
    crunchGain.gain.linearRampToValueAtTime(0.18 * vol, now + 0.02);
    crunchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.145);
    crunchSrc.connect(crunchFilter).connect(crunchGain).connect(ctx.destination);
    crunchSrc.start(now, Math.random() * 0.2, 0.16);

    // 2. Fresh powdery snow crystal crackle (high bandpass shimmer)
    const crispSrc = ctx.createBufferSource();
    crispSrc.buffer = noise;
    const crispFilter = ctx.createBiquadFilter();
    crispFilter.type = 'bandpass';
    crispFilter.frequency.setValueAtTime(3400 + Math.random() * 1400, now);
    crispFilter.Q.setValueAtTime(2.2, now);
    const crispGain = ctx.createGain();
    crispGain.gain.setValueAtTime(0.001, now + 0.015);
    crispGain.gain.linearRampToValueAtTime(0.08 * vol, now + 0.045);
    crispGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    crispSrc.connect(crispFilter).connect(crispGain).connect(ctx.destination);
    crispSrc.start(now + 0.01, Math.random() * 0.2, 0.14);

    // 3. Soft boot compression thud underneath the snow crunch
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(92 + Math.random() * 18, now);
    thudOsc.frequency.exponentialRampToValueAtTime(42, now + 0.065);
    thudGain.gain.setValueAtTime(0.09 * vol, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    thudOsc.connect(thudGain).connect(ctx.destination);
    thudOsc.start(now);
    thudOsc.stop(now + 0.08);
  }
}

export const soundEngine = new SoundEngine();
