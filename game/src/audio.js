// EMBERKEEP — pocket-sized WebAudio sounds, all synthesised, no files.
// A chop is a short noise thock, a pickup a bright pop, a wolf a low saw
// growl. Everything is guarded: with no user gesture yet (or in a staged
// screenshot) the keeper stays silent instead of throwing.

class SoundBank {
  constructor() {
    this.ctx = null;
    this.enabled = false;
  }

  unlock() {
    if (this.ctx) {
      this.enabled = true;
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.enabled = true;
    } catch {
      this.ctx = null;
      this.enabled = false;
    }
  }

  tone(freqFrom, freqTo, seconds, type, volume, when = 0) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noise(seconds, volume, when = 0) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  chop() {
    this.noise(0.09, 0.5);
    this.tone(160, 70, 0.08, 'square', 0.16);
  }
  mine() {
    this.noise(0.05, 0.35);
    this.tone(880, 620, 0.06, 'triangle', 0.14);
  }
  pickup() {
    this.tone(620, 940, 0.09, 'sine', 0.22);
  }
  eat() {
    this.tone(300, 190, 0.12, 'sine', 0.2);
    this.tone(340, 220, 0.1, 'sine', 0.16, 0.1);
  }
  build() {
    this.noise(0.12, 0.4);
    this.tone(120, 60, 0.14, 'square', 0.2);
  }
  swing() {
    this.noise(0.07, 0.18);
  }
  hurt() {
    this.tone(220, 90, 0.18, 'sawtooth', 0.24);
  }
  wolfHit() {
    this.tone(420, 180, 0.12, 'sawtooth', 0.2);
  }
  growl() {
    this.tone(82, 55, 0.7, 'sawtooth', 0.12);
    this.tone(96, 60, 0.6, 'square', 0.05, 0.08);
  }
  trapSnap() {
    this.noise(0.06, 0.5);
    this.tone(1200, 300, 0.1, 'square', 0.2);
  }
  dawn() {
    this.tone(523, 523, 0.16, 'sine', 0.18);
    this.tone(659, 659, 0.16, 'sine', 0.18, 0.14);
    this.tone(784, 784, 0.3, 'sine', 0.2, 0.28);
  }
  dusk() {
    this.tone(392, 392, 0.2, 'sine', 0.14);
    this.tone(311, 311, 0.34, 'sine', 0.14, 0.16);
  }
  death() {
    this.tone(330, 55, 1.1, 'triangle', 0.24);
  }
}

export const sounds = new SoundBank();
