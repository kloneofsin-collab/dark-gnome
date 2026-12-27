import { FoeType, MAX_LV, ORBS, OrbId, STATS, StatId, WANDS, WandId, XP_AT } from './data';

export interface Run {
  /** level is where Continue goes; max is the furthest unlocked. */
  level: number; max: number; won: boolean; xp: number; lv: number; shards: number; orb: OrbId; wand: WandId;
  owned: WandId[]; stats: Record<StatId, number>; kills: number; stoned: number; time: number;
}
const KEY = 'dark-gnome-run';
export const fresh = (): Run => ({ level: 0, max: 0, won: false, xp: 0, lv: 1, shards: 0, orb: 'ember', wand: 'bolt', owned: ['bolt'], stats: { cool: 0, orb: 0, hp: 0, last: 0 }, kills: 0, stoned: 0, time: 0 });

export const G: { run: Run } = { run: fresh() };

export function save(): void {
  try { localStorage.setItem(KEY, JSON.stringify(G.run)); } catch { /* storage blocked */ }
}
export function load(): Run | null {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || 'null') as Run | null;
    if (!r || !r.stats || !r.owned || !(r.level >= 0 && r.level < 24)) return null;
    const f = fresh();
    return { ...f, ...r, max: Math.max(r.max ?? 0, r.level), stats: { ...f.stats, ...r.stats } };
  } catch { return null; }
}
export function wipe(): void {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

export const maxHp = (): number => 100 + G.run.stats.hp * 20 + Math.max(0, G.run.lv - 1) * 8;
export const orbMul = (): number => (1 + G.run.stats.orb * 0.14) * (1 + (G.run.lv - 1) * 0.05);
export const wandCd = (): number => 3 * Math.pow(0.91, G.run.stats.cool);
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
  const c = statCost(id);
  if (G.run.stats[id] >= s.max || G.run.shards < c) return false;
  G.run.shards -= c;
  G.run.stats[id]++;
  return true;
}
/** Buys the power if needed, then equips it. */
export function takeWand(id: WandId): 'bought' | 'equipped' | 'no' {
  const d = WANDS.find((q) => q.id === id)!;
  if (G.run.owned.includes(id)) { G.run.wand = id; return 'equipped'; }
  if (G.run.shards < d.cost) return 'no';
  G.run.shards -= d.cost;
  G.run.owned.push(id);
  G.run.wand = id;
  return 'bought';
}
export type { FoeType };
