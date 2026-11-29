// audio.js — every sound is synthesized live with WebAudio: a slendro-ish
// gamelan loop (metallophone plucks + low gong) and all fight SFX. No audio files.

const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24]; // pelog-ish ladder, semitones
const BASE = 220; // A3

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.musicOn = false;
    this._step = 0;
    this._nextTime = 0;
    this._timer = null;
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.9;
    this.sfxGain.connect(this.master);
    this.startMusic();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _freq(semi) { return BASE * Math.pow(2, semi / 12); }

  // Metallophone pluck: sine + a bright 3rd harmonic, fast decay.
  _pluck(freq, time, vol, dur = 0.5) {
    const o1 = this.ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq;
    const o2 = this.ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 3.01;
    const g = this.ctx.createGain();
    const g2 = this.ctx.createGain(); g2.gain.value = 0.25;
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.musicGain);
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o1.start(time); o2.start(time); o1.stop(time + dur + 0.05); o2.stop(time + dur + 0.05);
  }

  _gong(freq, time, vol) {
    const o = this.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const o2 = this.ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 1.5;
    const g = this.ctx.createGain(); const g2 = this.ctx.createGain(); g2.gain.value = 0.3;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.musicGain);
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 2.2);
    o.start(time); o2.start(time); o.stop(time + 2.3); o2.stop(time + 2.3);
  }

  // 16-step loop, ~116 BPM. A sparse kenong melody over a steady kethuk pulse.
  _scheduleStep(step, time) {
    const melody = [0, -1, 2, -1, 4, -1, 5, -1, 7, -1, 5, 4, 2, -1, 0, -1];
    const m = melody[step % 16];
    if (m >= 0) this._pluck(this._freq(SCALE[m] + 12), time, 0.5, 0.55);
    if (step % 4 === 0) this._pluck(this._freq(SCALE[0]), time, 0.22, 0.3);
    if (step % 16 === 0) this._gong(55, time, 0.5);
    if (step % 16 === 8) this._gong(82.4, time, 0.25);
  }

  startMusic() {
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    this._step = 0;
    this._nextTime = this.ctx.currentTime + 0.1;
    const stepDur = 60 / 116 / 4;
    this._timer = setInterval(() => {
      if (!this.ctx) return;
      while (this._nextTime < this.ctx.currentTime + 0.25) {
        this._scheduleStep(this._step, this._nextTime);
        this._step = (this._step + 1) % 64;
        this._nextTime += stepDur;
      }
    }, 60);
  }

  _tone(freq0, freq1, dur, type, vol, when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(freq0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.sfxGain);
    o.start(t); o.stop(t + dur + 0.05);
  }

  _noise(dur, vol, freq, q = 1, when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(this.sfxGain);
    src.start(t);
  }

  whoosh() { this._noise(0.16, 0.35, 900, 1.2); }
  hit() { this._tone(190, 60, 0.14, 'triangle', 0.7); this._noise(0.08, 0.4, 500, 0.8); }
  heavy() { this._tone(140, 40, 0.24, 'triangle', 0.9); this._noise(0.14, 0.55, 300, 0.7); }
  block() { this._tone(1250, 900, 0.08, 'square', 0.22); this._tone(2500, 1800, 0.05, 'square', 0.1); }
  parry() { this._tone(880, 880, 0.1, 'sine', 0.5); this._tone(1320, 1320, 0.16, 'sine', 0.45, 0.07); }
  jump() { this._tone(300, 620, 0.12, 'sine', 0.25); }
  ko() { this._tone(90, 28, 0.6, 'sine', 1.0); this._noise(0.5, 0.7, 180, 0.6); this._gong(55, this.ctx ? this.ctx.currentTime : 0, 0.8); }
  firework() { this._tone(500, 2400, 0.35, 'sine', 0.3); this._noise(0.3, 0.5, 3200, 2, 0.3); }
  round() { this._tone(660, 660, 0.12, 'square', 0.3); this._tone(990, 990, 0.2, 'square', 0.3, 0.12); }
  click() { this._tone(700, 700, 0.05, 'square', 0.2); }
}
