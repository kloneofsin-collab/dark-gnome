/**
 * Recorded music for Dark Gnome. Each track is a pre-made piece (see CREDITS.md),
 * stored as Ogg Opus in music/. Files are fetched and decoded on demand; the title
 * track is requested first so it can start as soon as the browser allows audio.
 */
import type { TrackId } from './music';

export const LOOPING: Record<TrackId, boolean> = {
  title: true, forest: true, caves: true, swamps: true, fairy: true, village: true, castle: true,
  trolls: true, orcs: true, elves: true, dwarves: true, mancastle: true,
  miniboss: true, king: true, manking: true, victory: false, defeat: false,
};

const XFADE = 1.2;

interface Voice { src: AudioBufferSourceNode; gain: GainNode; id: TrackId; }

export class FileMusic {
  private ac: AudioContext;
  private out: GainNode;
  private buffers = new Map<TrackId, AudioBuffer>();
  private loads = new Map<TrackId, Promise<AudioBuffer | null>>();
  private failed = new Set<TrackId>();
  private voices: Voice[] = [];
  private current: TrackId | null = null;
  private enabled = true;
  private paused = false;
  /** Bumps whenever the wanted track changes, so a late download cannot start an old track. */
  private serial = 0;
  /** Called when a track's file cannot be loaded or decoded, so the synth fallback can take over. */
  onFail: (id: TrackId) => void = () => undefined;
  /** Called when a wanted track's file becomes ready. */
  onReady: (id: TrackId) => void = () => undefined;

  constructor(ac: AudioContext, dest: AudioNode) {
    this.ac = ac;
    this.out = ac.createGain();
    this.out.gain.value = 1;
    this.out.connect(dest);
    try { this.enabled = localStorage.getItem('dark-gnome-music') !== '0'; } catch { /* storage blocked */ }
    this.applyGain(0.01);
  }

  get musicOn(): boolean { return this.enabled; }
  get track(): TrackId | null { return this.current; }
  /** True while a recorded voice is sounding (used by tests). */
  get playing(): boolean { return this.voices.length > 0; }
  source(id: TrackId): 'file' | 'synth' | 'loading' {
    if (this.failed.has(id)) return 'synth';
    return this.buffers.has(id) ? 'file' : 'loading';
  }

  private url(id: TrackId): string {
    return import.meta.env.BASE_URL + 'music/' + id + '.ogg';
  }

  load(id: TrackId): Promise<AudioBuffer | null> {
    const have = this.loads.get(id);
    if (have) return have;
    const p = (async (): Promise<AudioBuffer | null> => {
      // The single-file build opened straight from disk has no music folder beside it; use the synth fallback quietly.
      if (location.protocol === 'file:') { this.failed.add(id); return null; }
      try {
        const res = await fetch(this.url(id));
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.arrayBuffer();
        const buf = await this.ac.decodeAudioData(data);
        this.buffers.set(id, buf);
        return buf;
      } catch {
        this.failed.add(id);
        return null;
      }
    })();
    this.loads.set(id, p);
    return p;
  }

  /** Ask for a track. Starts it when its file is decoded; falls back if the file fails. */
  play(id: TrackId): void {
    if (this.current === id && LOOPING[id] && this.voices.some((v) => v.id === id)) return;
    this.current = id;
    const mine = ++this.serial;
    if (this.failed.has(id)) { this.onFail(id); return; }
    const buf = this.buffers.get(id);
    if (buf) { this.start(id, buf); return; }
    void this.load(id).then((b) => {
      if (mine !== this.serial || this.current !== id) return;
      if (b) { this.start(id, b); this.onReady(id); }
      else this.onFail(id);
    });
  }

  /** Stop recorded voices, e.g. when the synth fallback takes over. */
  stopFiles(fade = 0.4): void {
    this.serial++;
    this.fadeOutAll(fade);
  }

  private start(id: TrackId, buf: AudioBuffer): void {
    const now = this.ac.currentTime;
    this.fadeOutAll(XFADE);
    const gain = this.ac.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(1, now + XFADE * 0.8);
    gain.connect(this.out);
    const src = this.ac.createBufferSource();
    src.buffer = buf;
    src.loop = LOOPING[id];
    src.connect(gain);
    src.start(now);
    const v: Voice = { src, gain, id };
    this.voices.push(v);
    src.onended = () => {
      if (!this.voices.includes(v)) return;
      this.voices = this.voices.filter((x) => x !== v);
      try { gain.disconnect(); } catch { /* already disconnected */ }
    };
  }

  private fadeOutAll(fade: number): void {
    const now = this.ac.currentTime;
    for (const v of this.voices) {
      v.gain.gain.cancelScheduledValues(now);
      v.gain.gain.setValueAtTime(v.gain.gain.value, now);
      v.gain.gain.linearRampToValueAtTime(0, now + fade);
      try { v.src.stop(now + fade + 0.05); } catch { /* not started */ }
    }
    this.voices = [];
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
    this.out.gain.setTargetAtTime(!this.enabled || this.paused ? 0 : 1, this.ac.currentTime, t);
  }
}
