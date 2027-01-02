import { Difficulty, DIFFICULTIES, FoeType, LEVELS, MAX_LV, ORBS, OrbId, STATS, StatId, WANDS, WandId, XP_AT } from './data';

export interface Run {
  /** level is where Continue goes; max is the furthest unlocked. */
  level: number; max: number; won: boolean; hasWand: boolean; xp: number; lv: number; shards: number; orb: OrbId; wand: WandId;
  owned: WandId[]; stats: Record<StatId, number>; kills: number; stoned: number; time: number;
}
const KEY = 'dark-gnome-run';
export const fresh = (): Run => ({ level: 0, max: 0, won: false, hasWand: false, xp: 0, lv: 1, shards: 0, orb: 'ember', wand: 'bolt', owned: ['bolt'], stats: { cool: 0, orb: 0, hp: 0, last: 0 }, kills: 0, stoned: 0, time: 0 });

export const G: { run: Run } = { run: fresh() };

const DIFFICULTY_KEY = 'dark-gnome-difficulty';
let difficulty: Difficulty | null = null;
const validDifficulty = (v: string | null): v is Difficulty => v === 'easy' || v === 'normal' || v === 'hard';
export const getDifficulty = (): Difficulty => {
  if (difficulty) return difficulty;
  try {
    const saved = localStorage.getItem(DIFFICULTY_KEY);
    difficulty = validDifficulty(saved) ? saved : 'easy';
  } catch { difficulty = 'easy'; }
  return difficulty;
};
export const difficultyDef = () => DIFFICULTIES[getDifficulty()];
export function setDifficulty(d: Difficulty): void {
  if (!validDifficulty(d)) return;
  difficulty = d;
  try { localStorage.setItem(DIFFICULTY_KEY, d); } catch { /* storage blocked */ }
}

export function save(): void {
  try { localStorage.setItem(KEY, JSON.stringify(G.run)); } catch { /* storage blocked */ }
}
export function load(): Run | null {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || 'null') as Partial<Run> | null;
    if (!r || !r.stats || !r.owned || !(typeof r.level === 'number' && r.level >= 0 && r.level < LEVELS.length)) return null;
    const f = fresh();
    const max = Math.max(r.max ?? 0, r.level);
    // Old saves that already passed Queen Nightbloom (L16, index 15) receive the wand automatically.
    const hasWand = typeof r.hasWand === 'boolean' ? r.hasWand : (max >= 16 || !!r.won);
    return { ...f, ...r, max, hasWand, stats: { ...f.stats, ...r.stats } };
  } catch { return null; }
}
export function wipe(): void {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

export const maxHp = (): number => 100 + G.run.stats.hp * 20 + Math.max(0, G.run.lv - 1) * 8;
export const orbMul = (): number => (1 + G.run.stats.orb * 0.14) * (1 + (G.run.lv - 1) * 0.05);
/** Base wand cooldown is 9.0s (3x the original 3.0s); Quick Wand shortens it by 11% per rank down to ~2.8s. */
export const wandCd = (): number => 9 * Math.pow(0.89, G.run.stats.cool);
export const stoneTime = (): number => 5.5 + G.run.stats.last * 0.8;
export const orbUnlocked = (id: OrbId): boolean => G.run.lv >= ORBS.find((o) => o.id === id)!.lv;

/** Returns how many levels were gained. */
export function addXp(n: number): number {
  const before = G.run.lv;
  G.run.xp += n;
  while (G.run.lv < MAX_LV && G.run.xp >= XP_AT[G.run.lv]) G.run.lv++;
  return G.run.lv - before;
}
export const statCost = (id: StatId): number => {
  const s = STATS.find((q) => q.id === id)!;
  return s.base + s.step * G.run.stats[id];
};
export function buyStat(id: StatId): boolean {
  const s = STATS.find((q) => q.id === id)!;
  if (s.wand && !G.run.hasWand) return false;
  const c = statCost(id);
  if (G.run.stats[id] >= s.max || G.run.shards < c) return false;
  G.run.shards -= c;
  G.run.stats[id]++;
  return true;
}
/** Buys the power if needed, then equips it. */
export function takeWand(id: WandId): 'bought' | 'equipped' | 'no' {
  if (!G.run.hasWand) return 'no';
  const d = WANDS.find((q) => q.id === id)!;
  if (G.run.owned.includes(id)) { G.run.wand = id; return 'equipped'; }
  if (G.run.shards < d.cost) return 'no';
  G.run.shards -= d.cost;
  G.run.owned.push(id);
  G.run.wand = id;
  return 'bought';
}
export type { FoeType };

export type PadId = 'left' | 'right' | 'jump' | 'wand' | 'fire';
export interface PadPos { x: number; y: number; s: number }
export type PadLayout = Record<PadId, PadPos>;

const PAD_KEY = 'dark-gnome-pads';
export const PAD_BASE: Record<PadId, number> = { left: 74, right: 74, jump: 74, wand: 80, fire: 98 };
export const PAD_NAME: Record<PadId, string> = { left: 'Left', right: 'Right', jump: 'Jump', wand: 'Wand', fire: 'Fire' };

export const defaultPads = (): PadLayout => ({
  left: { x: 0.07, y: 0.855, s: 1 },
  right: { x: 0.175, y: 0.855, s: 1 },
  jump: { x: 0.90, y: 0.56, s: 1 },
  wand: { x: 0.79, y: 0.855, s: 1 },
  fire: { x: 0.92, y: 0.84, s: 1 },
});

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

export function loadPads(): PadLayout {
  const def = defaultPads();
  try {
    const raw = JSON.parse(localStorage.getItem(PAD_KEY) || 'null') as Partial<Record<PadId, Partial<PadPos>>> | null;
    if (!raw || typeof raw !== 'object') return def;
    for (const id of Object.keys(def) as PadId[]) {
      const p = raw[id];
      if (!p || typeof p !== 'object') continue;
      if (typeof p.x === 'number' && Number.isFinite(p.x)) def[id].x = clamp(p.x, 0, 1);
      if (typeof p.y === 'number' && Number.isFinite(p.y)) def[id].y = clamp(p.y, 0, 1);
      if (typeof p.s === 'number' && Number.isFinite(p.s)) def[id].s = Math.round(clamp(p.s, 0.7, 1.4) * 10) / 10;
    }
  } catch { /* storage blocked */ }
  return def;
}

export function savePads(l: PadLayout): void {
  try { localStorage.setItem(PAD_KEY, JSON.stringify(l)); } catch { /* storage blocked */ }
}

export function resetPads(): PadLayout {
  try { localStorage.removeItem(PAD_KEY); } catch { /* storage blocked */ }
  return defaultPads();
}
