/** Sound effects and the wind bed are synthesised; music plays recorded tracks (tracks.ts), with the synth score as a fallback. */
import { Score, TrackId } from './music';
import { FileMusic } from './tracks';
let ac: AudioContext | null = null;
let master: GainNode;
let music: GainNode;
let noiseBuf: AudioBuffer;
let muted = false;
let score: Score | null = null;
let files: FileMusic | null = null;
/** The track the game wants, and whether the synth fallback is playing it. */
let wanted: TrackId | null = 'title';
let synth = false;
let pending: TrackId | null = 'title';
let held = false;
let hidden = document.hidden;
let fadedIn = false;
try { muted = localStorage.getItem('dark-gnome-muted') === '1'; } catch { /* storage blocked */ }

function init(): void {
  if (ac) return;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain();
  master.gain.value = muted ? 0 : 0.6;
  const comp = ac.createDynamicsCompressor();
  master.connect(comp);
  comp.connect(ac.destination);
  music = ac.createGain();
  music.gain.value = 0;
  music.connect(master);
  ac.addEventListener('statechange', startFade);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // wind bed
  const wind = ac.createBufferSource();
  wind.buffer = noiseBuf;
  wind.loop = true;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 340;
  bp.Q.value = 1.6;
  const lfo = ac.createOscillator();
  const lg = ac.createGain();
  lfo.frequency.value = 0.09;
  lg.gain.value = 170;
  lfo.connect(lg);
  lg.connect(bp.frequency);
  const wg = ac.createGain();
  wg.gain.value = 0.07;
  wind.connect(bp);
  bp.connect(wg);
  wg.connect(music);
  wind.start();
  lfo.start();
  score = new Score(ac, music, noiseBuf);
  score.setPaused(held);
  files = new FileMusic(ac, music);
  files.setPaused(held);
  files.onFail = (id) => {
    if (id !== wanted || !score) return;
    synth = true;
    score.play(id);
  };
  files.onReady = (id) => {
    // A recorded track arrived after the synth fallback started: hand over to the recording.
    if (id === wanted && synth && files) { synth = false; score?.hush(); files.play(id); }
  };
  // Title first so it starts quickly; the other tracks load lazily when first needed.
  void files.load('title');
  if (pending) cue(pending);
  if (hidden) void ac.suspend().catch(() => {});
}

/** Fade the music in once, when the browser actually allows the context to run. */
function startFade(): void {
  if (!ac || fadedIn || ac.state !== 'running') return;
  fadedIn = true;
  const now = ac.currentTime;
  music.gain.cancelScheduledValues(now);
  music.gain.setValueAtTime(0, now);
  music.gain.linearRampToValueAtTime(1, now + 0.35);
  score?.begin();
}

function resumeContext(): void {
  if (!ac || hidden || ac.state === 'running' || ac.state === 'closed') return;
  try { void ac.resume().then(startFade, () => { /* blocked until a user gesture */ }); }
  catch { /* blocked until a user gesture */ }
}

function tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, at = 0, out: AudioNode = master): void {
  if (!ac) return;
  const t = ac.currentTime + at;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function hiss(f0: number, f1: number, dur: number, vol: number, q = 0.8, at = 0, type: BiquadFilterType = 'bandpass'): void {
  if (!ac) return;
  const t = ac.currentTime + at;
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(master);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.02);
}

export type Sfx = 'ember' | 'hellfire' | 'seeker' | 'nova' | 'boom' | 'wand' | 'petrify' | 'shatter' | 'shatterBoom' | 'hit' | 'block' | 'hurt' | 'jump' | 'shard' | 'level' | 'upgrade' | 'deny' | 'click' | 'roar' | 'slam' | 'bossHit' | 'die' | 'checkpoint' | 'heal' | 'win' | 'warn' | 'gate';
const last: Partial<Record<Sfx, number>> = {};

export function sfx(n: Sfx): void {
  if (!ac || muted) return;
  if (ac.currentTime - (last[n] ?? -1) < 0.035) return;
  last[n] = ac.currentTime;
  const chord = (fs: number[], gap: number, d: number, v: number): void => fs.forEach((f, i) => tone(f, f, d, 'triangle', v, i * gap));
  switch (n) {
    case 'ember': hiss(1500, 320, 0.2, 0.32); tone(380, 120, 0.16, 'sawtooth', 0.07); break;
    case 'hellfire': hiss(2100, 260, 0.3, 0.42); tone(300, 80, 0.24, 'sawtooth', 0.1); break;
    case 'seeker': tone(520, 940, 0.3, 'sine', 0.13); tone(780, 420, 0.32, 'triangle', 0.08); hiss(2600, 900, 0.22, 0.12); break;
    case 'nova': tone(150, 48, 0.4, 'sawtooth', 0.2); hiss(700, 140, 0.36, 0.4); break;
    case 'boom': tone(120, 28, 0.55, 'sine', 0.6); hiss(1400, 90, 0.5, 0.6, 0.5, 0, 'lowpass'); break;
    case 'wand': tone(320, 1250, 0.22, 'triangle', 0.16); tone(640, 1900, 0.2, 'sine', 0.08, 0.03); break;
    case 'petrify': for (let i = 0; i < 5; i++) hiss(2600 - i * 380, 800, 0.05, 0.42, 3, i * 0.042); tone(210, 65, 0.36, 'square', 0.08); break;
    case 'shatterBoom':
      tone(95, 24, 0.65, 'sine', 0.72);
      tone(150, 36, 0.5, 'triangle', 0.35);
      hiss(1800, 90, 0.55, 0.7, 0.5, 0, 'lowpass');
      hiss(4200, 650, 0.38, 0.62, 0.7);
      for (let i = 0; i < 6; i++) tone(720 + Math.random() * 1400, 320, 0.12, 'square', 0.05, i * 0.035);
      break;
    case 'shatter': hiss(4200, 700, 0.34, 0.6, 0.7); for (let i = 0; i < 5; i++) tone(900 + Math.random() * 1500, 420, 0.1, 'square', 0.045, i * 0.04); tone(130, 40, 0.24, 'sine', 0.36); break;
    case 'hit': hiss(1100, 260, 0.09, 0.34); tone(210, 90, 0.08, 'square', 0.07); break;
    case 'block': tone(1250, 1050, 0.14, 'square', 0.06); tone(1870, 1700, 0.17, 'triangle', 0.1); break;
    case 'hurt': tone(300, 95, 0.27, 'sawtooth', 0.2); hiss(700, 180, 0.2, 0.3); break;
    case 'jump': tone(170, 310, 0.13, 'triangle', 0.1); break;
    case 'shard': tone(1180, 1560, 0.09, 'sine', 0.08); break;
    case 'level': chord([220, 277.2, 329.6, 440, 554.4, 659.3], 0.075, 0.6, 0.17); hiss(900, 5200, 0.6, 0.1); break;
    case 'upgrade': chord([330, 392, 494, 659], 0.06, 0.42, 0.15); break;
    case 'deny': tone(150, 110, 0.2, 'square', 0.08); break;
    case 'click': tone(520, 430, 0.06, 'triangle', 0.12); break;
    case 'warn': tone(660, 640, 0.1, 'square', 0.06); tone(660, 640, 0.1, 'square', 0.06, 0.15); break;
    case 'roar': tone(130, 44, 1.15, 'sawtooth', 0.36); tone(97, 36, 1.2, 'square', 0.16); hiss(620, 120, 1.05, 0.55, 1.2); break;
    case 'slam': tone(88, 25, 0.6, 'sine', 0.75); hiss(900, 60, 0.5, 0.7, 0.5, 0, 'lowpass'); break;
    case 'bossHit': tone(520, 200, 0.09, 'square', 0.07); hiss(2100, 500, 0.08, 0.24, 1.4); break;
    case 'die': tone(330, 48, 1.1, 'sawtooth', 0.2); chord([220, 207.7, 174.6, 130.8], 0.2, 0.7, 0.13); break;
    case 'checkpoint': chord([293.7, 440, 587.3], 0.1, 0.8, 0.13); break;
    case 'heal': tone(420, 840, 0.26, 'sine', 0.16); break;
    case 'gate': tone(70, 145, 0.85, 'triangle', 0.3); chord([220, 330, 440], 0.12, 0.8, 0.1); break;
    case 'win': chord([220, 261.6, 329.6, 440, 523.3, 659.3, 880], 0.14, 1.3, 0.16); break;
  }
}

const WORLD_TRACKS: TrackId[] = ['forest', 'caves', 'swamps', 'fairy', 'village', 'castle', 'trolls', 'orcs', 'elves', 'dwarves', 'mancastle'];

function cue(id: TrackId): void {
  pending = id;
  wanted = id;
  if (!files || !score) return;
  if (files.source(id) === 'synth') {
    synth = true;
    files.stopFiles();
    score.play(id);
    return;
  }
  if (synth) { synth = false; score.hush(); }
  files.play(id);
}

export const audio = {
  scene(id: TrackId): void { cue(id); },
  level(level: number, boss: boolean): void {
    const w = level < 24 ? Math.floor(level / 4) : 6 + Math.floor((level - 24) / 5);
    if (boss) cue(level === 48 ? 'manking' : level === 23 ? 'king' : 'miniboss');
    else cue(WORLD_TRACKS[w] ?? 'forest');
  },
  get track(): TrackId | null { return files ? wanted : pending; },
  /** Whether the current track is a recorded file, the synth fallback, or still loading. */
  get musicSource(): 'file' | 'synth' | 'loading' | 'none' { if (!files || !wanted) return 'none'; return synth ? 'synth' : files.source(wanted); },
  get musicPlaying(): boolean { return !!files && files.playing; },
  get musicOn(): boolean { return files ? files.musicOn : (() => { try { return localStorage.getItem('dark-gnome-music') !== '0'; } catch { return true; } })(); },
  toggleMusic(): boolean {
    const on = !audio.musicOn;
    if (files) { files.setMusic(on); score?.setMusic(on); }
    else { try { localStorage.setItem('dark-gnome-music', on ? '1' : '0'); } catch { /* storage blocked */ } }
    return on;
  },
  hold(h: boolean): void { held = h; score?.setPaused(h); files?.setPaused(h); },

  unlock(): void {
    try { init(); } catch { return; }
    resumeContext();
    startFade();
  },
  get running(): boolean { return !!ac && ac.state === 'running'; },
  /** Give an allowed autoplay a moment to start before deciding whether to show the splash. */
  async ready(ms = 250): Promise<boolean> {
    if (!ac || hidden) return this.running;
    const ctx = ac;
    if (ctx.state !== 'running') {
      await new Promise<void>((resolve) => {
        const done = (): void => { window.clearTimeout(t); ctx.removeEventListener('statechange', changed); resolve(); };
        const changed = (): void => { if (ctx.state === 'running') done(); };
        const t = window.setTimeout(done, ms);
        ctx.addEventListener('statechange', changed);
      });
    }
    return this.running;
  },
  onRunning(fn: () => void): void {
    if (ac) ac.addEventListener('statechange', () => { if (this.running) fn(); });
  },
  mood(m: 'forest' | 'boss' | 'quiet', w = 0): void { if (m === 'quiet') cue('title'); else if (m === 'boss') cue(w >= 5 ? 'king' : 'miniboss'); else cue(WORLD_TRACKS[w] ?? 'forest'); },
  get muted(): boolean { return muted; },
  toggle(): boolean {
    muted = !muted;
    if (ac) master.gain.setTargetAtTime(muted ? 0 : 0.6, ac.currentTime, 0.03);
    try { localStorage.setItem('dark-gnome-muted', muted ? '1' : '0'); } catch { /* storage blocked */ }
    return muted;
  },
  hidden(h: boolean): void { hidden = h; if (ac) { if (h) void ac.suspend().catch(() => {}); else resumeContext(); } },
  stop(): void { /* score timer lives with the page */ },
};
