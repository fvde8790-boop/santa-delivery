// Web Audio 합성 효과음 & 징글벨풍 배경음악 (외부 음원 파일 없음)
const NOTES = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98
};

// 징글벨즈 멜로디 (전통곡, 저작권 만료)
const MELODY = [
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5], ['E4', 4],
  ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5], ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5],
  ['E4', 1], ['D4', 1], ['D4', 1], ['E4', 1], ['D4', 2], ['G4', 2]
];

export class SantaAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.mode = 'off';
    this.timer = null;
    this.idx = 0;
    this.nextTime = 0;
    this.beat = 0.33;
    this.noiseBuf = null;
  }
  init() {
    if (this.ctx) { this.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.85;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.55;
      this.musicGain.connect(this.master);
      // 1초 화이트 노이즈 버퍼
      const len = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      if (this.mode !== 'off') { const m = this.mode; this.mode = 'off'; this.setMusic(m); }
    } catch (e) { this.ctx = null; }
  }
  resume() { try { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) {} }
  setMuted(m) {
    this.muted = !!m;
    if (this.master && this.ctx) { try { this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.02); } catch (e) {} }
  }
  toggleMute() { this.setMuted(!this.muted); return this.muted; }
  get now() { return this.ctx ? this.ctx.currentTime : 0; }

  // ---- 기본 합성 ----
  tone(freq, dur, { type = 'sine', vol = 0.25, when = 0, slideTo = null, attack = 0.008, release = null, dest = null } = {}) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(dest || this.master);
      o.start(t0); o.stop(t0 + dur + 0.05);
    } catch (e) {}
  }
  bellTone(freq, dur, { vol = 0.22, when = 0, dest = null } = {}) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      g.connect(dest || this.master);
      for (const [mult, v, ty] of [[1, 1, 'sine'], [2.01, 0.32, 'sine'], [3.02, 0.14, 'triangle']]) {
        const o = this.ctx.createOscillator(); const og = this.ctx.createGain();
        o.type = ty; o.frequency.value = freq * mult; og.gain.value = v;
        o.connect(og); og.connect(g); o.start(t0); o.stop(t0 + dur + 0.05);
      }
    } catch (e) {}
  }
  noise(dur, { vol = 0.2, when = 0, type = 'bandpass', freq = 1000, freqTo = null, q = 0.9, attack = 0.005, dest = null } = {}) {
    if (!this.ctx || this.muted || !this.noiseBuf) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
      if (freqTo) f.frequency.exponentialRampToValueAtTime(Math.max(40, freqTo), t0 + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(dest || this.master);
      src.start(t0, Math.random() * 0.5); src.stop(t0 + dur + 0.05);
    } catch (e) {}
  }

  // ---- 효과음 ----
  sfx(name, opt = {}) {
    if (!this.ctx) return;
    this.resume();
    switch (name) {
      case 'click': this.tone(660, 0.09, { type: 'triangle', vol: 0.22, slideTo: 990 }); break;
      case 'hover': this.tone(880, 0.05, { type: 'sine', vol: 0.08 }); break;
      case 'start': this.bellTone(NOTES.G5, 0.5, { vol: 0.25 }); this.bellTone(NOTES.C6, 0.6, { vol: 0.22, when: 0.1 }); this.bellTone(NOTES.E6, 0.8, { vol: 0.2, when: 0.2 }); break;
      case 'wrap':
        this.noise(0.22, { vol: 0.22, type: 'bandpass', freq: 1800, freqTo: 5200, q: 0.7 });
        this.bellTone(NOTES.E5, 0.22, { vol: 0.16, when: 0.02 });
        this.bellTone(NOTES.G5, 0.22, { vol: 0.14, when: 0.08 });
        break;
      case 'ribbon': this.bellTone(NOTES.C6, 0.35, { vol: 0.22 }); this.bellTone(NOTES.E6, 0.4, { vol: 0.16, when: 0.06 }); break;
      case 'wrong': this.tone(240, 0.16, { type: 'sawtooth', vol: 0.14, slideTo: 150 }); this.tone(180, 0.2, { type: 'square', vol: 0.08, when: 0.1, slideTo: 120 }); break;
      case 'combo': this.bellTone(660 + Math.min(10, opt.combo || 1) * 70, 0.26, { vol: 0.2 }); break;
      case 'depart':
        this.noise(1.4, { vol: 0.3, type: 'bandpass', freq: 300, freqTo: 2600, q: 0.8 });
        [NOTES.C5, NOTES.E5, NOTES.G5, NOTES.C6].forEach((f, i) => this.bellTone(f, 0.6, { vol: 0.2, when: 0.15 + i * 0.12 }));
        break;
      case 'whoosh': this.noise(0.45, { vol: 0.24, type: 'bandpass', freq: 2600, freqTo: 420, q: 1.1 }); this.tone(760, 0.35, { type: 'sine', vol: 0.12, slideTo: 260 }); break;
      case 'land':
        this.tone(130, 0.26, { type: 'sine', vol: 0.42, slideTo: 55 });
        this.noise(0.3, { vol: 0.24, type: 'lowpass', freq: 900, freqTo: 200 });
        this.bellTone(NOTES.G5, 0.3, { vol: 0.18, when: 0.04 });
        this.bellTone(NOTES.C6, 0.45, { vol: 0.2, when: 0.11 });
        this.bellTone(NOTES.E6, 0.5, { vol: 0.14, when: 0.18 });
        break;
      case 'miss': this.tone(300, 0.25, { type: 'triangle', vol: 0.16, slideTo: 140 }); this.noise(0.2, { vol: 0.12, type: 'lowpass', freq: 500 }); break;
      case 'boost': this.noise(0.3, { vol: 0.18, type: 'highpass', freq: 900, freqTo: 2200, q: 0.5 }); break;
      case 'door': this.tone(520, 0.12, { type: 'sine', vol: 0.16, slideTo: 380 }); this.noise(0.22, { vol: 0.1, type: 'lowpass', freq: 900, freqTo: 400 }); break;
      case 'bell': this.bellTone(NOTES.C6, 0.9, { vol: 0.2 }); break;
      case 'fold': this.noise(0.16, { vol: 0.17, type: 'bandpass', freq: 1300, freqTo: 3200, q: 0.8 }); this.tone(520, 0.09, { type: 'sine', vol: 0.07, slideTo: 660 }); break;
      case 'stroke': this.noise(0.22, { vol: 0.18, type: 'bandpass', freq: 2600, freqTo: 900, q: 1.0 }); this.bellTone(NOTES.E5, 0.18, { vol: 0.1 }); break;
      case 'poof': this.noise(0.5, { vol: 0.28, type: 'lowpass', freq: 700, freqTo: 180, q: 0.6 }); this.tone(160, 0.35, { type: 'sine', vol: 0.22, slideTo: 60 }); break;
      case 'slide': this.noise(0.35, { vol: 0.2, type: 'bandpass', freq: 1600, freqTo: 500, q: 1.0 }); this.tone(700, 0.28, { type: 'sine', vol: 0.1, slideTo: 300 }); break;
      case 'firework':
        this.noise(0.5, { vol: 0.28, type: 'lowpass', freq: 1200, freqTo: 150, q: 0.5 });
        this.noise(0.5, { vol: 0.1, type: 'highpass', freq: 4500, when: 0.16 });
        break;
      case 'fanfare': {
        const seq = [[NOTES.C5, 0], [NOTES.E5, 0.12], [NOTES.G5, 0.24], [NOTES.C6, 0.36], [NOTES.E6, 0.48], [NOTES.G6, 0.6], [NOTES.C6, 0.85], [NOTES.E6, 0.85], [NOTES.G6, 0.85], [NOTES.C6 * 2, 0.85]];
        seq.forEach(([f, w]) => this.bellTone(f, 1.1, { vol: 0.2, when: w }));
        this.noise(0.9, { vol: 0.08, type: 'highpass', freq: 6000, when: 0.85 });
        break;
      }
    }
  }

  // ---- 배경음악 (징글벨즈) ----
  setMusic(mode) { // 'off' | 'title' | 'prep' | 'delivery'
    if (mode === this.mode) return;
    this.mode = mode;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (mode === 'off' || !this.ctx) return;
    this.idx = 0; this.beat = mode === 'prep' ? 0.315 : mode === 'delivery' ? 0.36 : 0.42;
    this.nextTime = this.ctx.currentTime + 0.15;
    this.trackStart = this.nextTime;
    this.scheduledStep = 0;
    this.timer = setInterval(() => this.scheduleMusic(), 90);
    this.scheduleMusic();
  }
  scheduleMusic() {
    if (!this.ctx || this.mode === 'off') return;
    if (this.ctx.state !== 'running') { try { this.ctx.resume(); } catch (e) {} }
    const now = this.ctx.currentTime;
    if (this.nextTime < now - 0.5) this.nextTime = now + 0.05; // 오래 멈춰 있었다면 따라잡기
    let guard = 0;
    while (this.nextTime < now + 0.45 && guard++ < 16) {
      const [note, beats] = MELODY[this.idx];
      const dur = beats * this.beat;
      const f = NOTES[note];
      const soft = this.mode === 'delivery' ? 0.8 : this.mode === 'title' ? 0.55 : 0.95;
      const when = Math.max(0, this.nextTime - now);
      if (f) {
        this.bellTone(f, Math.min(0.9, dur * 1.6 + 0.15), { vol: 0.15 * soft, when, dest: this.musicGain });
      }
      // 징글벨 흔들림 소리 (박자마다 살랑)
      if (this.mode !== 'title' || this.scheduledStep % 2 === 0) {
        this.noise(0.11, { vol: 0.045 * soft, when, type: 'highpass', freq: 6800, q: 0.7, dest: this.musicGain });
      }
      // 베이스 (마디 첫 박)
      if (this.scheduledStep % 4 === 0) {
        const bass = note === 'C4' || note === 'D4' ? 'C3' : note === 'F4' ? 'F3' : note === 'G4' ? 'G3' : 'C3';
        this.tone(NOTES[bass], this.beat * 1.8, { type: 'triangle', vol: 0.09 * soft, when, dest: this.musicGain });
      }
      // 반짝이는 높은 음 한 겹
      if (this.scheduledStep % 2 === 0 && f) this.bellTone(f * 2, 0.18, { vol: 0.035 * soft, when, dest: this.musicGain });
      this.nextTime += dur;
      this.idx = (this.idx + 1) % MELODY.length;
      this.scheduledStep++;
    }
  }
  stopAll() { this.setMusic('off'); }
}
