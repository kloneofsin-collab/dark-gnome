/** Procedural score for Dark Gnome. Kept as a fallback when a recorded music file cannot be loaded. */

export type TrackId = 'title' | 'forest' | 'caves' | 'swamps' | 'fairy' | 'village' | 'castle' | 'trolls' | 'orcs' | 'elves' | 'dwarves' | 'mancastle' | 'miniboss' | 'king' | 'manking' | 'victory' | 'defeat';

interface Track {
  bpm: number;
  /** bars in the loop */
  bars: number;
  /** chord tones per bar, midi */
  chords: number[][];
  /** melody per bar: 16 slots of midi, 0 = rest, -1 = hold */
  melody: number[][];
  bass: 'pulse' | 'walk' | 'drone' | 'march';
  lead: OscillatorType;
  pad: OscillatorType;
  drums: 'none' | 'soft' | 'march' | 'drive' | 'epic';
  sparkle?: boolean;
  drip?: boolean;
  bubble?: boolean;
  swing?: number;
  loop: boolean;
  gain: number;
}

const m = (s: string): number[] => s.trim().split(/\s+/).map((t) => (t === '.' ? 0 : t === '-' ? -1 : Number(t)));

const TRACKS: Record<TrackId, Track> = {
  title: {
    bpm: 76, bars: 8, loop: true, gain: 0.9, lead: 'triangle', pad: 'sine', bass: 'drone', drums: 'none',
    chords: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55], [50, 53, 57], [43, 46, 50], [46, 50, 53], [45, 49, 52]],
    melody: [
      m('62 . . 65 . . 69 . 67 . 65 . 62 . . .'),
      m('65 . . 62 . . 58 . 62 . . . - . . .'),
      m('69 . . 72 . . 70 . 69 . 65 . 67 . . .'),
      m('64 . . 67 . . 64 . 62 . . . - . . .'),
      m('62 . . 65 . . 69 . 74 . 72 . 69 . . .'),
      m('70 . . 69 . . 67 . 65 . 62 . 58 . . .'),
      m('62 . 65 . 69 . 70 . 69 . 65 . 62 . . .'),
      m('61 . . 64 . . 61 . 57 . . . - . . .'),
    ],
  },
  forest: {
    bpm: 92, bars: 8, loop: true, gain: 0.85, lead: 'triangle', pad: 'triangle', bass: 'walk', drums: 'soft',
    chords: [[50, 53, 57], [48, 52, 55], [46, 50, 53], [45, 49, 52], [50, 53, 57], [43, 47, 50], [46, 50, 53], [45, 49, 52]],
    melody: [
      m('69 . 65 . 62 . 65 . 69 . 72 . 69 . . .'),
      m('67 . 64 . 60 . 64 . 67 . 64 . 60 . . .'),
      m('65 . 62 . 58 . 62 . 65 . 69 . 65 . . .'),
      m('64 . 61 . 57 . 61 . 64 . . . - . . .'),
      m('69 . 72 . 74 . 72 . 69 . 65 . 62 . . .'),
      m('67 . 62 . 59 . 62 . 67 . 71 . 67 . . .'),
      m('65 . 69 . 70 . 69 . 65 . 62 . 58 . . .'),
      m('61 . 64 . 69 . 64 . 61 . . . 57 . . .'),
    ],
  },
  caves: {
    bpm: 66, bars: 8, loop: true, gain: 0.9, lead: 'sine', pad: 'sine', bass: 'drone', drums: 'none', drip: true,
    chords: [[45, 48, 52], [45, 48, 52], [41, 45, 48], [43, 46, 50], [45, 48, 52], [40, 43, 47], [41, 45, 48], [43, 47, 50]],
    melody: [
      m('64 . . . . . 60 . . . 57 . . . . .'),
      m('64 . . . 65 . . . 64 . . . . . . .'),
      m('60 . . . . . 57 . . . 53 . . . . .'),
      m('62 . . . 58 . . . 55 . . . . . . .'),
      m('69 . . . . . 64 . . . 60 . . . . .'),
      m('67 . . . 64 . . . 59 . . . . . . .'),
      m('60 . . . 65 . . . 64 . . . 60 . . .'),
      m('59 . . . 55 . . . 52 . . . . . . .'),
    ],
  },
  swamps: {
    bpm: 70, bars: 8, loop: true, gain: 0.88, lead: 'triangle', pad: 'sine', bass: 'drone', drums: 'soft', bubble: true, swing: 0.12,
    chords: [[43, 46, 50], [43, 46, 49], [39, 43, 46], [41, 45, 48], [43, 46, 50], [38, 41, 45], [39, 43, 46], [42, 46, 49]],
    melody: [
      m('58 . . 62 . . 61 . . . 58 . . . . .'),
      m('55 . . 58 . . 61 . . . 58 . . . . .'),
      m('55 . . 58 . . 55 . . . 51 . . . . .'),
      m('53 . . 57 . . 60 . . . 57 . . . . .'),
      m('62 . . 65 . . 62 . . . 58 . . . . .'),
      m('57 . . 53 . . 57 . . . 53 . . . . .'),
      m('55 . . 58 . . 62 . . . 58 . . . . .'),
      m('54 . . 58 . . 54 . . . 49 . . . . .'),
    ],
  },
  fairy: {
    bpm: 104, bars: 8, loop: true, gain: 0.8, lead: 'sine', pad: 'triangle', bass: 'pulse', drums: 'soft', sparkle: true,
    chords: [[52, 55, 59], [48, 52, 55], [53, 57, 60], [47, 51, 54], [52, 55, 59], [45, 48, 52], [53, 57, 60], [47, 50, 54]],
    melody: [
      m('76 . 79 . 83 . 79 . 76 . 71 . 76 . . .'),
      m('72 . 76 . 79 . 76 . 72 . 67 . 72 . . .'),
      m('77 . 81 . 84 . 81 . 77 . 72 . 77 . . .'),
      m('75 . 78 . 83 . 78 . 75 . 71 . 66 . . .'),
      m('76 . 83 . 79 . 76 . 71 . 76 . 79 . . .'),
      m('72 . 69 . 72 . 76 . 72 . 69 . 64 . . .'),
      m('77 . 81 . 77 . 72 . 69 . 72 . 77 . . .'),
      m('74 . 71 . 66 . 71 . 74 . . . 71 . . .'),
    ],
  },
  village: {
    bpm: 112, bars: 8, loop: true, gain: 0.86, lead: 'square', pad: 'triangle', bass: 'march', drums: 'march',
    chords: [[48, 52, 55], [48, 52, 55], [53, 57, 60], [43, 47, 50], [48, 52, 55], [45, 48, 52], [53, 57, 60], [43, 47, 50]],
    melody: [
      m('67 . 67 . 72 . 67 . 64 . 67 . 72 . . .'),
      m('71 . 67 . 64 . 60 . 64 . . . - . . .'),
      m('69 . 69 . 72 . 77 . 76 . 72 . 69 . . .'),
      m('67 . 62 . 59 . 62 . 67 . . . - . . .'),
      m('72 . 72 . 76 . 72 . 67 . 64 . 67 . . .'),
      m('69 . 72 . 69 . 64 . 60 . . . - . . .'),
      m('65 . 69 . 72 . 77 . 76 . 72 . 69 . . .'),
      m('67 . 71 . 74 . 71 . 67 . . . 62 . . .'),
    ],
  },
  castle: {
    bpm: 80, bars: 8, loop: true, gain: 0.92, lead: 'sawtooth', pad: 'sawtooth', bass: 'drone', drums: 'epic',
    chords: [[45, 48, 52], [41, 45, 48], [43, 47, 50], [40, 44, 47], [45, 48, 52], [38, 41, 45], [41, 45, 48], [40, 44, 47]],
    melody: [
      m('64 . . . 67 . . . 69 . . . 67 . . .'),
      m('65 . . . 64 . . . 60 . . . - . . .'),
      m('62 . . . 67 . . . 71 . . . 67 . . .'),
      m('64 . . . 59 . . . 56 . . . - . . .'),
      m('69 . . . 72 . . . 76 . . . 72 . . .'),
      m('69 . . . 65 . . . 62 . . . - . . .'),
      m('65 . . . 69 . . . 72 . . . 69 . . .'),
      m('68 . . . 64 . . . 59 . . . 56 . . .'),
    ],
  },
  trolls: {
    bpm: 96, bars: 4, loop: true, gain: 0.85, lead: 'sawtooth', pad: 'triangle', bass: 'march', drums: 'march',
    chords: [[38, 41, 45], [36, 40, 43], [34, 38, 41], [33, 37, 40]],
    melody: [
      m('50 . . 53 . 50 . 57 . . 53 . 50 . . .'),
      m('48 . . 52 . 48 . 55 . . 52 . 48 . . .'),
      m('46 . . 50 . 53 . 50 . . 46 . 45 . . .'),
      m('45 . . 49 . 52 . 57 . . 52 . 49 . . .'),
    ],
  },
  orcs: {
    bpm: 126, bars: 4, loop: true, gain: 0.9, lead: 'sawtooth', pad: 'sawtooth', bass: 'pulse', drums: 'drive',
    chords: [[40, 43, 47], [40, 43, 47], [38, 41, 45], [39, 42, 46]],
    melody: [
      m('64 . 64 67 . 64 . 62 64 . . 59 . 62 . 64'),
      m('64 . 67 . 71 . 67 . 64 . 62 . 59 . . .'),
      m('62 . 62 65 . 62 . 60 62 . . 57 . 60 . 62'),
      m('63 . 66 . 70 . 66 . 63 . 59 . 58 . . .'),
    ],
  },
  elves: {
    bpm: 102, bars: 4, loop: true, gain: 0.8, lead: 'triangle', pad: 'sine', bass: 'walk', drums: 'soft', sparkle: true,
    chords: [[52, 55, 59], [48, 52, 55], [50, 54, 57], [47, 51, 54]],
    melody: [
      m('76 . 79 . 83 . 79 . 76 . 74 . 71 . . .'),
      m('72 . 76 . 79 . 76 . 72 . 71 . 67 . . .'),
      m('74 . 78 . 81 . 78 . 74 . 71 . 69 . . .'),
      m('71 . 75 . 78 . 75 . 71 . . . - . . .'),
    ],
  },
  dwarves: {
    bpm: 112, bars: 4, loop: true, gain: 0.88, lead: 'triangle', pad: 'sawtooth', bass: 'march', drums: 'march',
    chords: [[41, 45, 48], [39, 43, 46], [36, 40, 43], [36, 39, 43]],
    melody: [
      m('65 . . 65 69 . 65 . 72 . . 69 . 65 . .'),
      m('63 . . 63 67 . 63 . 70 . . 67 . 63 . .'),
      m('60 . . 64 67 . 72 . 67 . . 64 . 60 . .'),
      m('60 . . 63 67 . 70 . 67 . . 63 . 60 . .'),
    ],
  },
  mancastle: {
    bpm: 116, bars: 4, loop: true, gain: 0.88, lead: 'sawtooth', pad: 'triangle', bass: 'march', drums: 'epic',
    chords: [[45, 48, 52], [43, 47, 50], [41, 45, 48], [40, 44, 47]],
    melody: [
      m('69 . . 72 . 76 . 72 . 69 . . 64 . . .'),
      m('67 . . 71 . 74 . 71 . 67 . . 62 . . .'),
      m('65 . . 69 . 72 . 69 . 65 . . 60 . . .'),
      m('64 . . 68 . 71 . 76 . 71 . . 68 . . .'),
    ],
  },
  manking: {
    bpm: 128, bars: 4, loop: true, gain: 0.96, lead: 'sawtooth', pad: 'sawtooth', bass: 'march', drums: 'epic',
    chords: [[40, 43, 47], [36, 40, 43], [38, 41, 45], [35, 39, 42]],
    melody: [
      m('64 . . 67 . 71 . 76 . . 74 . 71 . 67 .'),
      m('60 . . 64 . 67 . 72 . . 71 . 67 . 64 .'),
      m('62 . . 65 . 69 . 74 . . 72 . 69 . 65 .'),
      m('63 . . 66 . 71 . 75 . . 71 . 66 . 63 .'),
    ],
  },
  miniboss: {
    bpm: 132, bars: 8, loop: true, gain: 0.9, lead: 'sawtooth', pad: 'sawtooth', bass: 'pulse', drums: 'drive',
    chords: [[45, 48, 52], [45, 48, 52], [41, 45, 48], [43, 47, 50], [45, 48, 52], [46, 50, 53], [41, 45, 48], [40, 44, 47]],
    melody: [
      m('69 . 69 72 . 69 . 67 69 . . 64 . 67 . 69'),
      m('69 . 72 . 76 . 72 . 69 . 67 . 64 . . .'),
      m('65 . 65 69 . 65 . 64 65 . . 60 . 64 . 65'),
      m('67 . 71 . 74 . 71 . 67 . 62 . 59 . . .'),
      m('69 . 72 . 76 . 81 . 76 . 72 . 69 . . .'),
      m('70 . 74 . 77 . 74 . 70 . 65 . 62 . . .'),
      m('69 . 65 . 60 . 65 . 69 . 72 . 69 . . .'),
      m('68 . 64 . 59 . 64 . 68 . . . 64 . . .'),
    ],
  },
  king: {
    bpm: 120, bars: 8, loop: true, gain: 0.95, lead: 'sawtooth', pad: 'sawtooth', bass: 'march', drums: 'epic',
    chords: [[38, 41, 45], [38, 41, 45], [34, 38, 41], [36, 40, 43], [38, 41, 45], [39, 43, 46], [34, 38, 41], [33, 37, 40]],
    melody: [
      m('62 . . 65 . 62 . 69 . . 65 . 62 . . .'),
      m('62 . 65 . 69 . 74 . 72 . 69 . 65 . . .'),
      m('58 . . 62 . 58 . 65 . . 62 . 58 . . .'),
      m('60 . 64 . 67 . 64 . 60 . 55 . 52 . . .'),
      m('62 . . 69 . 74 . 77 . . 74 . 69 . . .'),
      m('63 . . 67 . 70 . 75 . . 70 . 67 . . .'),
      m('62 . 65 . 62 . 58 . 53 . 58 . 62 . . .'),
      m('61 . . 57 . 52 . 49 . . . - . . . .'),
    ],
  },
  victory: {
    bpm: 108, bars: 2, loop: false, gain: 0.95, lead: 'triangle', pad: 'triangle', bass: 'march', drums: 'march',
    chords: [[48, 52, 55], [53, 57, 60]],
    melody: [
      m('67 . 67 . 72 . . . 76 . . . 79 . . .'),
      m('77 . . . 79 . . . 84 . . . - - - -'),
    ],
  },
  defeat: {
    bpm: 66, bars: 2, loop: false, gain: 0.9, lead: 'triangle', pad: 'sine', bass: 'drone', drums: 'none',
    chords: [[45, 48, 52], [44, 47, 51]],
    melody: [
      m('64 . . . 60 . . . 57 . . . 52 . . .'),
      m('51 . . . 47 . . . 44 . . . - - - -'),
    ],
  },
};

const hz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

export class Score {
  private ac: AudioContext;
  private out: GainNode;
  private wet: GainNode;
  private noise: AudioBuffer;
  private current: TrackId | null = null;
  private step = 0;
  private next = 0;

  private voice: GainNode | null = null;
  private paused = false;
  private enabled = true;
  track: TrackId | null = null;

  constructor(ac: AudioContext, dest: AudioNode, noise: AudioBuffer) {
    this.ac = ac;
    this.noise = noise;
    this.out = ac.createGain();
    this.out.gain.value = 0.42;
    this.out.connect(dest);
    const delay = ac.createDelay(1.2);
    delay.delayTime.value = 0.28;
    const fb = ac.createGain();
    fb.gain.value = 0.28;
    const damp = ac.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 1800;
    delay.connect(damp);
    damp.connect(fb);
    fb.connect(delay);
    this.wet = ac.createGain();
    this.wet.gain.value = 0.22;
    this.wet.connect(delay);
    delay.connect(this.out);
    const conv = ac.createConvolver();
    const len = Math.floor(ac.sampleRate * 1.8);
    const ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
    }
    conv.buffer = ir;
    const rg = ac.createGain();
    rg.gain.value = 0.28;
    this.wet.connect(conv);
    conv.connect(rg);
    rg.connect(this.out);
    try { this.enabled = localStorage.getItem('dark-gnome-music') !== '0'; } catch { /* storage blocked */ }
    window.setInterval(() => this.tick(), 90);
  }

  get musicOn(): boolean { return this.enabled; }

  /** Start scheduling immediately when the opening gesture unlocks audio. */
  begin(): void {
    if (this.voice && this.current) {
      const now = this.ac.currentTime;
      this.voice.gain.cancelScheduledValues(now);
      this.voice.gain.setValueAtTime(0.0001, now);
      this.voice.gain.linearRampToValueAtTime(TRACKS[this.current].gain, now + 0.35);
    }
    this.tick();
  }

  setMusic(on: boolean): void {
    this.enabled = on;
    try { localStorage.setItem('dark-gnome-music', on ? '1' : '0'); } catch { /* storage blocked */ }
    this.applyGain(0.2);
  }

  setPaused(p: boolean): void {
    this.paused = p;
    this.applyGain(0.15);
  }

  private applyGain(t: number): void {
    const v = !this.enabled || this.paused ? 0 : 0.42;
    this.out.gain.setTargetAtTime(v, this.ac.currentTime, t);
  }

  /** Silence the synth score, e.g. while recorded music plays. */
  hush(): void {
    if (!this.voice) { this.current = null; return; }
    const now = this.ac.currentTime;
    const old = this.voice;
    old.gain.cancelScheduledValues(now);
    old.gain.setTargetAtTime(0, now, 0.3);
    window.setTimeout(() => old.disconnect(), 2000);
    this.voice = null;
    this.current = null;
  }

  play(id: TrackId): void {
    if (this.current === id && TRACKS[id].loop) return;
    const now = this.ac.currentTime;
    if (this.voice) {
      const old = this.voice;
      old.gain.cancelScheduledValues(now);
      old.gain.setTargetAtTime(0, now, 0.35);
      window.setTimeout(() => old.disconnect(), 2200);
    }
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.setTargetAtTime(TRACKS[id].gain, now + 0.05, 0.45);
    g.connect(this.out);
    g.connect(this.wet);
    this.voice = g;
    this.current = id;
    this.track = id;
    this.step = 0;
    this.next = now + 0.08;
  }

  private tick(): void {
    if (!this.current || this.ac.state !== 'running' || !this.voice || this.paused) return;
    const T = TRACKS[this.current];
    const spb = 60 / T.bpm / 4;
    if (this.next < this.ac.currentTime - 0.2) this.next = this.ac.currentTime + 0.02;
    while (this.next < this.ac.currentTime + 0.28) {
      const total = T.bars * 16;
      if (!T.loop && this.step >= total) { this.next += spb; break; }
      this.schedule(T, this.step % total, this.next);
      this.step++;
      const swing = T.swing && this.step % 2 === 1 ? spb * T.swing : 0;
      this.next += spb + swing;
    }
  }

  private env(g: GainNode, t: number, vol: number, a: number, d: number): void {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  }

  private osc(type: OscillatorType, f: number, t: number, dur: number, vol: number, dest: AudioNode, detune = 0): void {
    const o = this.ac.createOscillator();
    const g = this.ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.detune.value = detune;
    this.env(g, t, vol, Math.min(0.04, dur * 0.2), dur);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private drum(kind: 'kick' | 'snare' | 'hat', t: number, dest: AudioNode): void {
    if (kind === 'kick') {
      const o = this.ac.createOscillator();
      const g = this.ac.createGain();
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
      this.env(g, t, 0.55, 0.005, 0.2);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 0.24);
      return;
    }
    const s = this.ac.createBufferSource();
    s.buffer = this.noise;
    const f = this.ac.createBiquadFilter();
    f.type = kind === 'hat' ? 'highpass' : 'bandpass';
    f.frequency.value = kind === 'hat' ? 6000 : 1800;
    const g = this.ac.createGain();
    this.env(g, t, kind === 'hat' ? 0.08 : 0.28, 0.004, kind === 'hat' ? 0.05 : 0.14);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t, Math.random() * 0.4);
    s.stop(t + 0.2);
  }

  private schedule(T: Track, step: number, t: number): void {
    const dest = this.voice!;
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const chord = T.chords[bar % T.chords.length];
    const spb = 60 / T.bpm / 4;
    if (s === 0) {
      for (const n of chord) {
        this.osc(T.pad, hz(n), t, spb * 15.2, T.pad === 'sawtooth' ? 0.035 : 0.055, dest, -6);
        this.osc(T.pad, hz(n), t, spb * 15.2, T.pad === 'sawtooth' ? 0.03 : 0.045, dest, 7);
      }
    }
    const root = chord[0] - 12;
    if (T.bass === 'drone' && s === 0) this.osc('sine', hz(root), t, spb * 15, 0.16, dest);
    if (T.bass === 'pulse' && s % 2 === 0) this.osc('triangle', hz(root + (s % 8 === 4 ? 12 : 0)), t, spb * 1.6, 0.16, dest);
    if (T.bass === 'walk' && s % 4 === 0) this.osc('triangle', hz(root + [0, 7, 12, 7][s / 4]), t, spb * 3.2, 0.15, dest);
    if (T.bass === 'march' && (s % 4 === 0)) this.osc('triangle', hz(root + (s === 8 ? 7 : 0)), t, spb * 2.4, 0.18, dest);

    const mel = T.melody[bar % T.melody.length][s];
    if (mel > 0) {
      let hold = 1;
      const row = T.melody[bar % T.melody.length];
      for (let k = s + 1; k < 16 && row[k] === -1; k++) hold++;
      const dur = spb * hold * 0.92;
      this.osc(T.lead, hz(mel), t, dur, T.lead === 'square' ? 0.045 : T.lead === 'sawtooth' ? 0.05 : 0.11, dest);
      if (T.sparkle) this.osc('sine', hz(mel + 12), t, dur * 0.6, 0.035, dest);
    }
    if (T.sparkle && s % 4 === 2) this.osc('sine', hz(chord[s % 3] + 24), t, spb * 1.2, 0.025, dest);
    if (T.drip && (s === 6 || s === 13)) this.osc('sine', hz(84 + (bar % 3) * 2), t, 0.18, 0.05, dest);
    if (T.bubble && s % 8 === 5) {
      const o = this.ac.createOscillator();
      const g = this.ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(180, t);
      o.frequency.exponentialRampToValueAtTime(420, t + 0.12);
      this.env(g, t, 0.05, 0.01, 0.14);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 0.18);
    }
    if (T.drums === 'soft') {
      if (s === 0 || s === 8) this.drum('kick', t, dest);
      if (s === 4 || s === 12) this.drum('snare', t, dest);
      if (s % 2 === 0) this.drum('hat', t, dest);
    } else if (T.drums === 'march') {
      if (s % 4 === 0) this.drum('kick', t, dest);
      if (s === 4 || s === 12) this.drum('snare', t, dest);
      if (s % 2 === 1) this.drum('hat', t, dest);
    } else if (T.drums === 'drive') {
      if (s % 4 === 0 || s === 10) this.drum('kick', t, dest);
      if (s === 4 || s === 12) this.drum('snare', t, dest);
      this.drum('hat', t, dest);
    } else if (T.drums === 'epic') {
      if (s === 0 || s === 6 || s === 8 || s === 14) this.drum('kick', t, dest);
      if (s === 4 || s === 12) this.drum('snare', t, dest);
      if (s % 2 === 0) this.drum('hat', t, dest);
    }
  }
}
