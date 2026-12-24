export class MerryAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.lastTapTs = 0;
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicStarted = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.64;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  startMusicBox() {
    if (this.musicStarted) return;
    this.ensureContext();
    this.musicStarted = true;
    // Delicate cozy Christmas Eve celesta music-box waltz (very gentle ambient bed!)
    const melody = [
      523.25, 659.25, 783.99, 1046.50, 987.77, 783.99,
      659.25, 783.99, 880.00, 1046.50, 783.99, 659.25,
      587.33, 698.46, 880.00, 1174.66, 1046.50, 880.00,
      783.99, 659.25, 587.33, 783.99, 659.25, 523.25,
    ];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      const f = melody[this.musicStep % melody.length];
      this.musicStep++;
      this._bellNote(f, 0, 0.52, 0.042, 'sine');
      if (this.musicStep % 6 === 1) {
        this._bellNote(f * 0.5, 0, 0.72, 0.028, 'triangle');
      }
    }, 390);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.64, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  _bellNote(freq, startOffset, dur = 0.35, vol = 0.22, type = 'triangle') {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + startOffset;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  playDrop(tier) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const base = 460 - tier * 32;
    osc.frequency.setValueAtTime(base, t0);
    osc.frequency.exponentialRampToValueAtTime(base * 0.56, t0 + 0.11);
    g.gain.setValueAtTime(0.14, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + 0.14);
  }

  playToyBounce(impactSpeed, tier) {
    if (!this.ctx || this.muted) return;
    const now = performance.now();
    if (now - this.lastTapTs < 48 || impactSpeed < 0.85) return;
    this.lastTapTs = now;
    const vol = Math.min(0.14, (impactSpeed / 9) * 0.14);
    const base = 620 - tier * 52 + (Math.random() - 0.5) * 35;
    this._bellNote(Math.max(170, base), 0, 0.07, vol, 'sine');
  }

  playCharacterVoice(tier) {
    if (!this.ctx || this.muted) return;
    if (tier === 0) {
      this._bellNote(1318.5, 0, 0.25, 0.16, 'sine');
      this._bellNote(1760.0, 0.05, 0.28, 0.12, 'triangle');
    } else if (tier === 1 || tier === 2 || tier === 3) {
      const f = [659.25, 783.99, 880.0][tier - 1];
      this._bellNote(f, 0, 0.22, 0.16, 'triangle');
      this._bellNote(f * 1.25, 0.05, 0.24, 0.12, 'sine');
    } else if (tier === 4) {
      // Cozy Penguin cute vinyl squeak-honk!
      const t0 = this.ctx.currentTime + 0.02;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 1480;
      flt.Q.value = 3.2;
      osc.frequency.setValueAtTime(520, t0);
      osc.frequency.exponentialRampToValueAtTime(880, t0 + 0.07);
      osc.frequency.exponentialRampToValueAtTime(600, t0 + 0.16);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.17, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + 0.2);
    } else if (tier === 5) {
      // Jolly Snowman bubbly 3-note frosty chuckle!
      [392, 493.88, 587.33].forEach((f, idx) => this._bellNote(f, 0.03 + idx * 0.055, 0.2, 0.15, 'sine'));
    } else if (tier === 6) {
      // Rudolph twinkling sleigh-bell harp!
      [659.25, 783.99, 987.77, 1318.51].forEach((f, idx) => this._bellNote(f, 0.02 + idx * 0.045, 0.38, 0.16, 'triangle'));
    } else if (tier >= 7) {
      this.playSantaFanfare();
    }
  }

  playMerge(newTier, combo = 1, isNewDiscovery = false) {
    if (!this.ctx || this.muted) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const pitchBoost = Math.pow(1.065, Math.min(6, combo - 1));
    const root = scale[Math.min(scale.length - 1, newTier)] * pitchBoost;

    this._bellNote(root, 0, 0.34, 0.24, 'triangle');
    this._bellNote(root * 1.5, 0.04, 0.38, 0.15, 'sine');
    if (combo >= 2) this._bellNote(root * 2.0, 0.08, 0.42, 0.17, 'sine');

    if (newTier >= 4) {
      this.playCharacterVoice(newTier);
    }
    if (isNewDiscovery && newTier < 7) {
      this._bellNote(1567.98, 0.14, 0.42, 0.14, 'sine');
      this._bellNote(2093.0, 0.20, 0.48, 0.13, 'sine');
    }
  }

  playFeverStart() {
    if (!this.ctx || this.muted) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
      this._bellNote(f, i * 0.045, 0.45, 0.16, 'triangle');
    });
  }

  playWildStarFuse() {
    if (!this.ctx || this.muted) return;
    [783.99, 987.77, 1174.66, 1567.98, 1975.53].forEach((f, i) => {
      this._bellNote(f, i * 0.045, 0.44, 0.17, 'sine');
    });
  }

  playShakeGlobe() {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.52);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(900, t0);
    flt.frequency.exponentialRampToValueAtTime(2600, t0 + 0.25);
    flt.frequency.exponentialRampToValueAtTime(1100, t0 + 0.5);
    flt.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.52);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    src.start(t0);

    [1318, 1568, 1760, 2093, 2349].forEach((f, i) => {
      this._bellNote(f, 0.03 + i * 0.06, 0.24, 0.11, 'triangle');
    });
  }

  playSantaFanfare() {
    if (!this.ctx || this.muted) return;
    const notes = [
      [523.25, 0.00], [659.25, 0.08], [783.99, 0.16],
      [1046.50, 0.26], [987.77, 0.36], [1046.50, 0.44],
      [1318.51, 0.54], [1567.98, 0.62],
    ];
    notes.forEach(([f, dt]) => {
      this._bellNote(f, dt, 0.65, 0.20, 'triangle');
      this._bellNote(f * 0.5, dt, 0.65, 0.11, 'sine');
    });
  }

  playFinish(wonSanta) {
    if (wonSanta) {
      this.playSantaFanfare();
    } else {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this._bellNote(f, i * 0.09, 0.48, 0.16, 'triangle');
      });
    }
  }
}
