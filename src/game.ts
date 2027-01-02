import Phaser from 'phaser';
import { audio, sfx } from './audio';
import { buildFoe, SHEETS, SPRITE_SCALE } from './art/characters';
import { buildBackdrop, groundCanvas, LAYER_W, PAD, platformCanvas, Theme, themeFor, WORLD_H } from './art/scenery';
import { ledgeCanvas, RAIL, walkCanvas } from './art/worlds';
import { rng } from './art/util';
import { stepBoss } from './boss';
import { BEATS, FALLEN_LINES, BossDef, BOSSES, DIFFICULTIES, DifficultyDef, HEART_CHANCE, levelWithExtras, FoeDef, FOES, FoeType, LevelDef, LEVELS, ORBS, OrbDef, XP_AT, FINAL_LEVEL, OrbId, worldOf } from './data';
import { input } from './input';
import { addXp, difficultyDef, G, maxHp, orbMul, save, stoneTime, wandCd } from './state';
import { ui } from './ui';

export interface Foe {
  t: FoeType; d: FoeDef; spr: Phaser.GameObjects.Sprite; x: number; y: number; hp: number; max: number;
  dir: number; st: string; tm: number; cd: number; stone: number; cursed: boolean; flash: number;
  x0: number; x1: number; ph: number; home: number; slow: number; dead: boolean; vx: number; vy: number; hitDone: boolean; seen: boolean;
  phase: number; lastAtk: string; blink: number;
  /** health the bar still shows in white after a hit */
  lag: number;
  /** Seconds left of the daze after stone wears off: it stands still and cannot strike. */
  daze: number;
  /** Patrol pause at the end of a walk. */
  wait: number;
  /** Nightbloom's flight maneuver and the seconds left in it. */
  man: string;
  manT: number;
  /** Flight clock, and the spot a maneuver started from. */
  fly: number;
  ax: number;
  ay: number;
  /** Time Nightbloom has spent flying high since her last low hover. */
  dipWait: number;
  /** Chasing across surfaces: airborne after stepping or leaping off, and the surface it left. */
  air: boolean;
  leaveY: number;
  /** Seconds of hesitation left at an edge before stepping down. */
  edge: number;
  edgePlan: { x: number; y: number; vx: number; vy: number } | null;
  edgeCd: number;
  /** Seconds since the player was last seen. */
  lost: number;
  hopCd: number;
  safeX: number;
  safeY: number;
  lastOrb?: OrbId;
  dipHits: number;
  retreat: number;
  pitAway: number;
  pitEdge: number;
  /** Anti-stuck: anchor x, seconds spent trying to move without progress, and a forced turn. */
  stuckT: number;
  stuckX: number;
  unstickT: number;
  unstickDir: number;
  /** Petrified and dropping into a pit. */
  stoneFall: boolean;
  /** Seconds left of a dodge hop over a low orb. */
  dodge: number;
  dodgeCd: number;
  /** Flanking: direction from the player to the side this chaser is circling toward (0 = not flanking). */
  flank: number;
}

interface Slab { a: number; b: number; y: number; solid: boolean; main: boolean }

/** Every jump is a full jump, however short the tap: 200px, then another 150px in the air. */
export const JUMP = 900;
export const JUMP2 = 780;
export const GRAVITY = 2000;
export type ShotKind = 'spore' | 'flame' | 'crystal' | 'shock' | 'arrow' | 'bubble' | 'petal' | 'royal';
interface Shot { kind: ShotKind; spr: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; g: number; r: number; dmg: number; life: number; floor: number }
interface Orb { d: OrbDef; core: Phaser.GameObjects.Image; halo: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; life: number; dmg: number }
interface Curse { spr: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; life: number; wave: boolean; hit: Set<Foe> }
interface Loot { kind: 'shard' | 'xp' | 'heart'; spr: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; age: number; n: number; still: boolean }
interface Marker { x: number; tm: number; spr: Phaser.GameObjects.Image; nut: Phaser.GameObjects.Image; dmg: number; spike: boolean }

export class Play extends Phaser.Scene {
  level = 0;
  L!: LevelDef;
  T!: Theme;
  paused = false;
  /** Set while the phone is upright. */
  static hold = false;
  slabs: Slab[] = [];
  /** Foes hit harder the deeper you go. */
  hard = 1;
  /** Difficulty is captured when a level starts. */
  mode: DifficultyDef = DIFFICULTIES.easy;
  def: BossDef | null = null;
  over: '' | 'dead' | 'won' | 'chest' = '';
  chests: { spr: Phaser.GameObjects.Image; x: number; y: number; amt: number; open: boolean }[] = [];
  fairyChest: { spr: Phaser.GameObjects.Image; x: number; y: number; open: boolean; label: Phaser.GameObjects.Text } | null = null;
  stop = 0;
  clock = 0;
  slowmo = 0;
  p = { x: 0, y: 0, vx: 0, vy: 0, face: 1, hp: 100, inv: 0, ground: true, coyote: 0, jumps: 0, buf: 0, shoot: 0, wandT: 0, orbCd: 0, wandCd: 0, hurt: 0, run: 0, safeX: 0, safeY: 0 };
  foes: Foe[] = [];
  orbs: Orb[] = [];
  curses: Curse[] = [];
  shots: Shot[] = [];
  loot: Loot[] = [];
  markers: Marker[] = [];
  boss: Foe | null = null;
  private told = new Set<number>();
  cp = -1;
  spr!: Phaser.GameObjects.Sprite;
  private handGlow!: Phaser.GameObjects.Image;
  private wandGlow!: Phaser.GameObjects.Image;
  private bars!: Phaser.GameObjects.Graphics;
  private bolts!: Phaser.GameObjects.Graphics;
  private arcs: { pts: [number, number][]; t: number }[] = [];
  private em: Record<string, Phaser.GameObjects.Particles.ParticleEmitter> = {};
  private texts: { o: Phaser.GameObjects.Text; t: number; vy: number }[] = [];
  private sky!: Phaser.GameObjects.Image;
  private spores: { o: Phaser.GameObjects.Image; x: number; y: number; s: number; k: number }[] = [];
  private fogs: { o: Phaser.GameObjects.Image; v: number }[] = [];
  private flames: { o: Phaser.GameObjects.Image; x: number; y: number; k: number }[] = [];
  private totems: { x: number; lit: Phaser.GameObjects.Image }[] = [];
  private water: Phaser.GameObjects.TileSprite[] = [];
  private portal: Phaser.GameObjects.Image[] = [];
  private acc = 0;
  private sx = 0;
  private sy = 0;
  view = { w: 1280, h: 720 };
  static dims = { w: 1280, h: 720, dpr: 1 };

  constructor() { super('play'); }

  init(d: { level: number; cp?: number }): void {
    this.level = d.level;
    this.cp = d.cp ?? -1;
  }

  create(): void {
    this.mode = difficultyDef();
    const L = (this.L = this.mode.extraFoes > 0 ? levelWithExtras(this.level, this.mode.extraFoes) : LEVELS[this.level]);
    const T = (this.T = themeFor(this.level));
    // Scene timers (including boss defeat and the victory card) must keep pace with gameplay
    // when Phaser smooths its frame delta at low frame rates or when the window loses focus.
    this.time.timeScale = 1;
    this.events.on(Phaser.Scenes.Events.PRE_UPDATE, (_time: number, delta: number) => {
      const actual = Math.min(250, Math.max(delta, this.game.loop.rawDelta || 0));
      this.time.timeScale = delta > 0 ? Math.max(1, actual / delta) : 1;
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.time.timeScale = 1; });
    this.paused = false; this.over = ''; this.stop = 0; this.clock = 0; this.slowmo = 0; this.acc = 0;
    this.foes = []; this.orbs = []; this.curses = []; this.shots = []; this.loot = []; this.markers = []; this.arcs = [];
    this.texts = []; this.spores = []; this.fogs = []; this.flames = []; this.totems = []; this.portal = []; this.boss = null; this.water = []; this.sx = 0; this.sy = 0; this.chests = []; this.fairyChest = null;
    const w = worldOf(this.level);
    this.hard = (1 + Math.min(this.level, 23) * 0.05 + Math.max(0, this.level - 23) * 0.025) * (1.25 + Math.min(5, w) * 0.03 + Math.max(0, w - 5) * 0.02);
    this.def = BOSSES[L.foes[0][0]] ?? null;
    this.slabs = [
      ...L.ground.map(([a, b, y, k]) => ({ a, b, y, solid: !k, main: true })),
      ...L.plats.map(([x, y, pw]) => ({ a: x, b: x + pw, y, solid: false, main: false })),
    ];
    input.clear();
    // The conquest never strands a player below the level that unlocks this stage's orb.
    const need = Math.min(3, this.level);
    if (G.run.lv < need + 1) { G.run.xp = Math.max(G.run.xp, XP_AT[need]); G.run.lv = need + 1; }

    buildBackdrop(this, this.level);
    const cast = new Set<string>([...L.foes.map((f) => f[0]), ...(this.def?.adds ?? [])]);
    for (const k of this.textures.getTextureKeys()) if (k.startsWith('lv_') || (k.replace('Rage', '') in FOES && !cast.has(k.replace('Rage', '')))) this.textures.remove(k);
    for (const t of cast) buildFoe(this, t);

    this.sky = this.add.image(0, 0, 'sky').setOrigin(0).setScrollFactor(0).setDepth(0);
    const fac = [0.18, 0.4, 0.72];
    fac.forEach((f, i) => {
      const n = Math.ceil((L.length * f + 1900) / LAYER_W) + 1;
      for (let k = 0; k < n; k++) {
        const im = this.add.image(k * LAYER_W, 0, 'layer' + i).setOrigin(0).setScrollFactor(f, 1).setDepth(1 + i * 1.5);
        im.setDisplaySize(LAYER_W + 1, WORLD_H);
      }
    });
    // the drop between ledges fades to black instead of showing where the backdrop ends
    if (T.world !== 2 && T.world !== 4) {
      const pit = this.add.graphics().setDepth(8.8);
      const low = Math.max(...L.ground.filter((g) => !g[3]).map((g) => g[2]), 760);
      const pitY = Math.max(780, low + 28);
      pit.fillGradientStyle(0x04060b, 0x04060b, 0x04060b, 0x04060b, 0, 0, 1, 1).fillRect(-40, pitY, L.length + 80, 130);
      pit.fillStyle(0x04060b, 1).fillRect(-40, pitY + 130, L.length + 80, 280);
    }
    if (T.world === 2) for (const [d, a, f] of [[8.7, 1, 0], [13, 0.62, 1]]) this.water.push(this.add.tileSprite(-20, 824 + f * 14, L.length + 40, 100, 'water').setOrigin(0).setTileScale(0.5 + f * 0.1).setDepth(d).setAlpha(a));
    const mist = Phaser.Display.Color.HexStringToColor(T.mist).color;
    for (let i = 0; i < 9; i++) {
      const o = this.add.image(i * 330, 600 + (i % 3) * 70, 'fog').setScrollFactor(0.55 + (i % 3) * 0.2, 1).setDepth(i % 3 === 2 ? 12.5 : 3.4).setTint(mist).setAlpha((i % 3 === 2 ? 0.4 : 0.8) * (T.world === 4 ? 0.55 : 1)).setScale(1 + (i % 2) * 0.4, 0.8);
      this.fogs.push({ o, v: 7 + (i % 4) * 5 });
    }

    L.ground.forEach(([a, b, y, kind], i) => {
      if (kind) {
        this.canvasImage('g' + i, walkCanvas(b - a, kind === 'bridge', T, i * 17 + this.level), a - PAD, y - RAIL, 10);
        return;
      }
      for (let s = a; s < b; s += 1300) {
        const e = Math.min(b, s + 1300);
        this.canvasImage('g' + i + '_' + s, groundCanvas(e - s, WORLD_H - y + 20, T, i * 31 + s + this.level * 7, s === a, e === b), s - PAD, y - PAD, 10);
      }
    });
    L.plats.forEach(([x, y, pw], i) => {
      const drop = this.supportDrop(x, y, pw);
      this.canvasImage('p' + i, (T.world === 0 ? platformCanvas : ledgeCanvas)(pw, T, i * 13 + 5, drop), x - PAD, y - PAD, 9.5);
    });
    this.decorate();

    const mkEm = (k: string, tex: string, tint: number[], life: number, sp: number, sc: number, g: number, add: boolean, a = 1): void => {
      this.em[k] = this.add.particles(0, 0, tex, { emitting: false, lifespan: { min: life * 0.5, max: life }, speed: { min: sp * 0.2, max: sp }, scale: { start: sc, end: 0 }, alpha: { start: a, end: 0 }, gravityY: g, tint, rotate: { min: 0, max: 360 }, blendMode: add ? 'ADD' : 'NORMAL', maxAliveParticles: 260 }).setDepth(20);
    };
    mkEm('ember', 'soft', [0xffd27a, 0xff8a2a, 0xff4a14], 460, 150, 0.13, -130, true);
    mkEm('hellfire', 'soft', [0xffb04a, 0xff4a14, 0xd81c0a], 480, 180, 0.13, -130, true);
    mkEm('seeker', 'soft', [0x9a8aff, 0x7a5aff, 0x3a5aff], 480, 90, 0.1, -40, true, 0.7);
    mkEm('nova', 'soft', [0xff8a6a, 0xd01a34, 0x7a0a2a], 640, 330, 0.24, -60, true);
    mkEm('curse', 'soft', [0xd9fff2, 0x64f2c8, 0x2aa688], 480, 150, 0.12, 0, true);
    mkEm('soul', 'soft', [0xe0c4ff, 0x9a5aff], 700, 130, 0.13, -180, true);
    mkEm('gold', 'soft', [0xfff0b0, 0xffc04a], 700, 260, 0.13, 160, true);
    mkEm('stone', 'chunk', [0xffffff, 0xaab4b2, 0x7c8684], 800, 380, 1.1, 1100, false);
    mkEm('dust', 'soft', [0x8a8474, 0x5c584e], 460, 100, 0.2, -30, false, 0.4);
    mkEm('leaf', 'leaf', [0xffffff, 0xa8b46a], 800, 170, 1, 380, false);

    const inf = SHEETS.player;
    const st = this.cp >= 0 ? this.cp : 120;
    this.p = { ...this.p, x: st, y: this.floorAt(st, 0), vx: 0, vy: 0, face: 1, hp: maxHp(), inv: 1, ground: true, coyote: 0, jumps: 0, buf: 0, shoot: 0, wandT: 0, orbCd: 0, wandCd: 0, hurt: 0, run: 0, safeX: st, safeY: 0 };
    this.spr = this.add.sprite(st, this.p.y, 'player', 'idle0').setOrigin(inf.ox, inf.oy).setScale(SPRITE_SCALE).setDepth(16);
    this.handGlow = this.add.image(0, 0, 'soft').setBlendMode('ADD').setDepth(15).setTint(0xff7a2a).setAlpha(0.3).setScale(1.8);
    this.wandGlow = this.add.image(0, 0, 'soft').setBlendMode('ADD').setDepth(15).setTint(0x64f2c8).setAlpha(0.16).setScale(1.2);
    this.bars = this.add.graphics().setDepth(21);
    this.bolts = this.add.graphics().setDepth(21).setBlendMode('ADD');

    for (const [t, x, y] of L.foes) if (x > this.cp) this.spawn(t, x, y);
    // Lifting flyers clear of ledges can bring them too close to another enemy.
    if (!this.def) for (const f of this.foes) {
      if (f.d.ai !== 'fly' && f.d.ai !== 'flyshoot') continue;
      const room = (x: number, y: number): number => this.foes.reduce((m, o) => o === f ? m : Math.min(m, Math.hypot(o.x - x, o.y - y)), Infinity);
      if (room(f.x, f.y) >= 124) continue;
      let best: [number, number] | null = null;
      let cost = Infinity;
      for (let dx = -800; dx <= 800; dx += 10) {
        const x = f.x + dx;
        if (x < 1220 || x > L.length - 120) continue;
        if (L.checkpoints.some((c) => Math.abs(x - c) < 290)) continue;
        for (let dy = -120; dy <= 120; dy += 20) {
          const y = f.y + dy;
          if (y < 250 || y > this.floorAt(x, 0) - 64) continue;
          if (L.plats.some((q) => x >= q[0] - 30 && x <= q[0] + q[2] + 30 && y > q[1] - 64 && y < q[1] + 50)) continue;
          if (room(x, y) < 124) continue;
          const c = Math.abs(dx) + Math.abs(dy) * 1.5;
          if (c < cost) { cost = c; best = [x, y]; }
        }
      }
      if (best) {
        f.x = f.ax = best[0];
        f.y = f.ay = f.home = best[1];
        f.spr.setPosition(f.x, f.y);
      }
    }
    for (const [x, y, n] of L.shards) if (x > this.cp) for (let i = 0; i < n; i++) this.drop('shard', x + i * 34, y, 1, true);
    for (const [x, y] of L.hearts) if (x > this.cp) this.drop('heart', x, y, 1, true);
    for (const [cx, cy, amt] of L.chests ?? []) {
      if (cx <= this.cp) continue;
      const spr = this.add.image(cx, cy + 2, 'chest').setOrigin(0.5, 1).setDepth(9);
      this.chests.push({ spr, x: cx, y: cy, amt, open: false });
    }

    for (let i = 0; i < 34; i++) {
      const k = 0.3 + Math.random() * 0.9;
      const o = this.add.image(0, 0, 'soft').setScrollFactor(0).setBlendMode('ADD').setTint(T.spore).setScale(0.04 + k * 0.07).setDepth(k > 0.9 ? 22 : 7);
      this.spores.push({ o, x: Math.random() * 2000, y: Math.random() * WORLD_H, s: Math.random() * 7, k });
    }
    this.layout();
    this.camGo(true);
    audio.level(this.level, !!this.def);
    this.told.clear();
    ui.levelStart(this.level, this.cp >= 0);
    this.pushHud();
    this.cameras.main.fadeIn(450, 0, 0, 0);
  }

  /** Distance from a platform down to the nearest surface under its middle, or null over a gap. */
  private supportDrop(x: number, y: number, pw: number): number | null {
    const cx = x + pw / 2;
    let best = Infinity;
    for (const g of this.L.ground) {
      if (cx >= g[0] && cx <= g[1] && g[2] > y + 24) best = Math.min(best, g[2]);
    }
    for (const q of this.L.plats) {
      if (q[0] === x && q[1] === y) continue;
      if (cx >= q[0] && cx <= q[0] + q[2] && q[1] > y + 24) best = Math.min(best, q[1]);
    }
    return best === Infinity ? null : best - y;
  }

  private canvasImage(key: string, c: HTMLCanvasElement, x: number, y: number, depth: number): void {
    const k = 'lv_' + key;
    if (this.textures.exists(k)) this.textures.remove(k);
    this.textures.addCanvas(k, c);
    this.add.image(x, y, k).setOrigin(0).setScale(1 / 1.5).setDepth(depth);
  }

  private prop(k: string, x: number, y: number, s: number, d: number): Phaser.GameObjects.Image {
    return this.add.image(x, y, k).setOrigin(0.5, 1).setScale(s * 0.5).setDepth(d);
  }

  /** Trees, houses and railings that belong to a tree-house deck. */
  private treeHouse(a: number, b: number, y: number, i: number): void {
    const cx = (a + b) / 2;
    const T = this.T;
    const bole = this.add.image(cx, 0, 'bole').setOrigin(0.5, 0).setScale(0.5).setDepth(6.2).setFlipX(i % 2 === 0);
    bole.setTint(T.world === 5 ? 0xc8a890 : this.level === 18 ? 0xf0d0a0 : this.level === 19 ? 0xd8b0a0 : 0xffffff);
    const wide = b - a;
    this.prop('crown', cx + 20, y - 230, 1.05, 6.3).setAlpha(0.96);
    if (wide >= 420) {
      const n = wide > 1400 ? 3 : wide > 800 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const hx = a + (wide * (k + 0.5)) / n;
        this.prop('house' + ((i + k) % 4), hx, y + 3, 1, 6.6);
        this.add.image(hx, y - 46, 'soft').setBlendMode('ADD').setTint(0xffb860).setAlpha(0.28).setScale(2.6, 1.4).setDepth(6.7);
      }
    }
  }

  private decorate(): void {
    const r = rng(this.level * 91 + 12);
    const L = this.L;
    const at = (k: string, x: number, y: number, s: number, d: number): Phaser.GameObjects.Image => this.add.image(x, y, k).setOrigin(0.5, 1).setScale(s * 0.5).setDepth(d).setFlipX(r() > 0.5);
    const world = this.T.world;
    const kinds = [
      ['grass', 'grass', 'rock', 'skull', 'shrooms', 'grave', 'grass', 'shrooms'],
      ['crystal1', 'crystal2', 'rock', 'glowcap', 'skull', 'crystal1', 'glowcap', 'rock'],
      ['reeds', 'reeds', 'skull', 'grass', 'shrooms', 'reeds', 'grave', 'lily'],
      ['flower1', 'flower2', 'grass', 'fairylamp', 'flower3', 'grass', 'glowcap', 'skull'],
      ['planter', 'grass', 'barrel', 'grass', 'torch', 'planter'],
      ['banner', 'torch', 'planter', 'stained', 'torch', 'barrel', 'banner'],
      ['rock', 'skull', 'grave', 'grass', 'shrooms', 'rock', 'skull', 'barrel'],
      ['skull', 'rock', 'torch', 'barrel', 'grave', 'skull', 'torch'],
      ['flower1', 'flower3', 'grass', 'fairylamp', 'reeds', 'grass', 'glowcap'],
      ['crystal1', 'torch', 'barrel', 'rock', 'crystal2', 'torch', 'banner'],
      ['banner', 'torch', 'stained', 'barrel', 'planter', 'torch', 'banner'],
    ][world] ?? ['rock', 'grass', 'torch'];
    L.ground.forEach(([a, b, y, kind], i) => { if (kind === 'deck' && (world === 4 || world === 5)) this.treeHouse(a, b, y, i); });
    if (world === 5 || world === 10) for (const [a, b, y, kind] of L.ground) if (!kind && b - a > 500) this.prop('arch', (a + b) / 2 - 60, y + 5, 1.15, 7.4);
    for (const [tx, tw, ty] of L.thorns) {
      const tex = 'thorns' + ([0, 1, 0, 3, 5, 5, 0, 5, 3, 1, 5][world] ?? 0);
      const n = Math.max(2, Math.round(tw / 42));
      for (let i = 0; i < n; i++) this.prop(tex, tx + (tw * (i + 0.5)) / n, ty + 5, 1.05, 11).setFlipX(i % 2 === 1);
    }
    for (const [a, b, y, kind] of L.ground) {
      if (kind === 'bridge') continue;
      for (let x = a + 40; x < b - 40; x += 70 + r() * 120) {
        const k = kinds[Math.floor(r() * kinds.length)];
        if (L.checkpoints.some((c) => Math.abs(c - x) < 70) || Math.abs(L.exit - x) < 150 || L.thorns.some((t) => x > t[0] - 40 && x < t[0] + t[1] + 40)) continue;
        if (kind === 'deck' && world < 4 && k !== 'skull' && k !== 'barrel') continue;
        if (kind === 'deck' && (k === 'grass' || Math.abs(x - (a + b) / 2) < 90)) continue;
        const s = k === 'banner' ? 1.05 : k === 'skull' ? 0.6 + r() * 0.3 : 0.75 + r() * 0.5;
        const im = at(k, x, y + 5, s, k === 'grass' && r() > 0.5 ? 17 : 8);
        if (k === 'banner' || k === 'stained') im.setFlipX(false);
        if (k === 'stained' || k === 'reeds') im.setDepth(7.6);
        if (k === 'torch') this.flame(x, y - 82 * s + 2, s);
        if (k === 'shrooms') this.add.image(x, y - 14, 'soft').setBlendMode('ADD').setTint(0x3dffc8).setAlpha(0.22).setScale(1.1).setDepth(8);
      }
    }
    for (const c of L.checkpoints) {
      const y = this.floorAt(c, 0);
      this.add.image(c, y + 5, 'totem').setOrigin(0.5, 1).setScale(0.5).setDepth(8.5);
      const lit = this.add.image(c, y + 5, 'totemLit').setOrigin(0.5, 1).setScale(0.5).setDepth(8.6).setBlendMode('ADD').setAlpha(c <= this.cp ? 1 : 0.12);
      this.totems.push({ x: c, lit });
    }
    if (L.exit > 0) {
      const y = this.floorAt(L.exit, 0);
      const a = this.add.image(L.exit, y - 105, 'soft').setBlendMode('ADD').setTint(0x8a4dff).setScale(1.5, 2.9).setDepth(8.2);
      const b = this.add.image(L.exit, y - 105, 'ring').setBlendMode('ADD').setTint(0xb58aff).setScale(0.2, 0.36).setDepth(8.3);
      this.portal.push(a, b);
      this.add.image(L.exit, y + 6, 'gate').setOrigin(0.5, 1).setScale(0.5).setDepth(8.4);
    }
  }

  private flame(x: number, y: number, k: number): void {
    const o = this.add.image(x, y, 'soft').setBlendMode('ADD').setTint(0xff9a3a).setDepth(8.8);
    const c = this.add.image(x, y - 4, 'soft').setBlendMode('ADD').setTint(0xffe0a0).setDepth(8.9);
    this.flames.push({ o, x, y, k: k * 2 }, { o: c, x, y, k: k * 0.42 });
  }

  // ---------- geometry ----------
  /** Highest surface at x that is no higher than "above"; with above = 0, only the main route counts. */
  floorAt(x: number, above: number): number {
    let best = 9999;
    for (const q of this.slabs) if ((q.main || above > 0) && x >= q.a && x <= q.b && q.y >= above) best = Math.min(best, q.y);
    return best;
  }
  private solid(x: number, y: number): boolean {
    return this.slabs.some((q) => q.solid && x > q.a && x < q.b && y > q.y + 3);
  }
  /** World y of the very top of a foe's drawn head, hat included. */
  headY(f: Foe): number {
    return f.y - this.hover(f) - SHEETS[f.t].top;
  }
  private hover(f: Foe): number {
    if (f.stone > 0) return 0;
    return f.t === 'mage' ? 6 + Math.sin(this.clock * 3 + f.ph) * 4 : f.t === 'nightbloom' ? 16 + Math.sin(this.clock * 2.4) * 8 : 0;
  }

  // ---------- spawning ----------
  spawn(t: FoeType, x: number, y?: number): Foe {
    const d = FOES[t];
    let x0 = x - 200;
    let x1 = x + 200;
    let gy = y ?? 760;
    const boss = d.ai === 'boss';
    const wings = d.ai === 'fly' || d.ai === 'flyshoot';
    if (wings) {
      gy = y ?? 520;
      // a flyer hovering level with a ledge, or sunk into the floor, is lifted clear of it
      for (let k = 0; k < 4; k++) {
        for (const q of this.L.plats) if (x > q[0] - 30 && x < q[0] + q[2] + 30 && gy > q[1] - 64 && gy < q[1] + 50) gy = q[1] - 64;
        const fl = this.floorAt(x, 1);
        if (gy > fl - 64) gy = fl - 64;
      }
      gy = Math.max(250, gy);
      x0 = 40; x1 = this.L.length - 40;
    } else {
      const pl = y !== undefined ? this.L.plats.find((q) => x >= q[0] && x <= q[0] + q[2]) : undefined;
      if (pl) { x0 = pl[0] + 22; x1 = pl[0] + pl[2] - 22; gy = pl[1]; } else {
        const g = this.L.ground.find((q) => x >= q[0] && x <= q[1])!;
        x0 = Math.max(g[0] + 26, x - 620); x1 = Math.min(g[1] - 26, x + 620); gy = g[2];
        for (const h of this.L.ground) {
          if (h[0] === g[1] && h[2] < g[2]) x1 = Math.min(x1, g[1] - 34);
          if (h[1] === g[0] && h[2] < g[2]) x0 = Math.max(x0, g[0] + 34);
        }
        // walkers keep off the thorns
        for (const [tx, tw] of this.L.thorns) {
          if (tx + tw < x) x0 = Math.max(x0, tx + tw + 30);
          else if (tx > x) x1 = Math.min(x1, tx - 30);
        }
      }
    }
    if (boss) { x0 = 120; x1 = this.L.length - 120; }
    const inf = SHEETS[t];
    const spr = this.add.sprite(x, gy, t, 'walk0').setOrigin(inf.ox, inf.oy).setScale(SPRITE_SCALE).setDepth(boss ? 13.5 : 14);
    const w = worldOf(this.level);
    const hp = Math.round(d.hp * (boss ? 1.2 : (1.25 + Math.min(this.level, 23) * 0.19 + Math.max(0, this.level - 23) * 0.14) * (1 + w * 0.05)) * (boss ? this.mode.bossHp : this.mode.hp));
    const f: Foe = { t, d, spr, x, y: gy, hp, max: hp, dir: -1, st: 'walk', tm: 0, cd: 0.6 + Math.random() * 0.6, stone: 0, cursed: false, flash: 0, x0, x1, ph: Math.random(), home: gy, slow: 0, dead: false, vx: 0, vy: 0, hitDone: false, seen: false, phase: 1, lastAtk: '', blink: 0, lag: hp, daze: 0, wait: 0, man: '', manT: 0, fly: 0, ax: x, ay: gy, dipWait: 0, air: false, leaveY: gy, edge: 0, edgePlan: null, edgeCd: 0, lost: 0, hopCd: 0.5 + Math.random(), safeX: x, safeY: gy, dipHits: 0, retreat: 0, pitAway: 0, pitEdge: 0, stuckT: 0, stuckX: x, unstickT: 0, unstickDir: 0, stoneFall: false, dodge: 0, dodgeCd: 1 + Math.random(), flank: 0 };
    if (t === 'lurker') { f.st = 'sleep'; f.dir = 1; }
    if (boss) { this.boss = f; f.st = 'intro'; f.tm = 1.6; }
    this.foes.push(f);
    return f;
  }

  drop(kind: Loot['kind'], x: number, y: number, n: number, still = false): void {
    const spr = this.add.image(x, y, kind).setScale(0.5).setDepth(15.5);
    if (kind !== 'heart') spr.setBlendMode(kind === 'xp' ? 'ADD' : 'NORMAL');
    this.loot.push({ kind, spr, x, y, vx: still ? 0 : (Math.random() - 0.5) * 340, vy: still ? 0 : -160 - Math.random() * 260, age: 0, n, still });
  }

  // ---------- feedback ----------
  popup(s: string, x: number, y: number, color: string, size = 22): void {
    let e = this.texts.find((q) => q.t <= 0);
    if (!e) {
      if (this.texts.length > 26) e = this.texts.reduce((a, b) => (a.t < b.t ? a : b));
      else {
        e = { o: this.add.text(0, 0, '', { fontFamily: '"Pirata One", serif', fontSize: '24px', stroke: '#07060a', strokeThickness: 5 }).setOrigin(0.5).setDepth(30).setResolution(2), t: 0, vy: 0 };
        this.texts.push(e);
      }
    }
    for (let k = 0; k < 5; k++) if (this.texts.some((q) => q !== e && q.t > 0.12 && Math.abs(q.o.x - x) < (q.o.width + size * s.length * 0.5) / 2 && Math.abs(q.o.y - y) < size * 0.95)) y -= size * 0.95;
    e.o.setText(s).setColor(color).setFontSize(size).setPosition(x, y).setVisible(true).setAlpha(1);
    e.t = size > 26 ? 1.15 : 0.7;
    e.vy = size > 26 ? -46 : -78;
  }
  burst(k: string, x: number, y: number, n: number): void { this.em[k].emitParticleAt(x, y, n); }
  ring(x: number, y: number, r: number, color: number, ms = 340): void {
    const o = this.add.image(x, y, 'ring').setBlendMode('ADD').setTint(color).setScale(0.05).setDepth(19);
    const s = (r / 112) * 0.5;
    this.tweens.add({ targets: o, scale: s, alpha: 0, duration: ms, ease: 'Cubic.Out', onComplete: () => o.destroy() });
    const g = this.add.image(x, y, 'soft').setBlendMode('ADD').setTint(color).setScale(r / 58).setDepth(19).setAlpha(0.5);
    this.tweens.add({ targets: g, alpha: 0, duration: ms * 0.8, onComplete: () => g.destroy() });
  }
  shake(ms: number, k: number): void { this.cameras.main.shake(ms, k); }

  // ---------- player actions ----------
  private aim(): [number, number] {
    const ox = this.p.x + this.p.face * 26;
    const oy = this.p.y - 46;
    let best: Foe | null = null;
    let score = 1e9;
    for (const f of this.foes) {
      if (f.dead) continue;
      const dx = f.x - ox;
      const dy = f.y - f.d.h * 0.5 - oy;
      if (dx * this.p.face < -10 || Math.abs(dx) > 640) continue;
      const a = Math.abs(Math.atan2(dy, Math.abs(dx)));
      // The flying fairy can be targeted from the floor, even when she is steeply overhead.
      if (a > (f.t === 'nightbloom' ? 1.25 : 0.85)) continue;
      const s = Math.hypot(dx, dy) + a * 160;
      if (s < score) { score = s; best = f; }
    }
    if (!best) return [this.p.face, 0];
    const dx = best.x - ox;
    // aim inside the body so level shots stay level
    const top = best.y - best.d.h * 0.85;
    const bot = best.y - best.d.h * (best.t === 'nightbloom' ? 0.5 : 0.2);
    const ty = Phaser.Math.Clamp(oy, top, bot);
    const l = Math.hypot(dx, ty - oy) || 1;
    return Math.abs(dx) < 12 ? [this.p.face, 0] : [dx / l, (ty - oy) / l];
  }

  private shoot(): void {
    const p = this.p;
    const d = ORBS.find((o) => o.id === G.run.orb)!;
    p.orbCd = d.cd;
    p.shoot = 0.2;
    const [ax, ay] = this.aim();
    const x = p.x + p.face * 26;
    const y = p.y - 46;
    const base = Math.atan2(ay, ax);
    const angs = d.id === 'hellfire' ? [-0.2, 0, 0.2] : d.id === 'seeker' ? [-0.55, 0.45] : [0];
    for (const a of angs) {
      const s = d.id === 'nova' ? 1.05 : d.id === 'hellfire' ? 0.5 : 0.62;
      const halo = this.add.image(x, y, 'soft').setBlendMode('ADD').setTint(d.color).setScale(s * 1.35).setDepth(18);
      const core = this.add.image(x, y, 'orbCore').setBlendMode('ADD').setTint(d.hot).setScale(s * 0.85).setDepth(18);
      let life = d.id === 'seeker' ? 1.4 : d.id === 'nova' ? 1.05 : 0.74;
      // Give basic fire enough range to reach Nightbloom when firing upward.
      if (d.id === 'ember' && this.boss?.t === 'nightbloom' && !this.boss.dead) life = 0.95;
      this.orbs.push({ d, core, halo, x, y, vx: Math.cos(base + a) * d.speed, vy: Math.sin(base + a) * d.speed, life, dmg: d.dmg * orbMul() });
    }
    this.burst(d.id, x, y, d.id === 'seeker' ? 2 : 6);
    if (d.id === 'nova') p.vx -= p.face * 110;
    sfx(d.id);
  }

  private castWand(): void {
    if (!G.run.hasWand) return;
    const p = this.p;
    p.wandCd = wandCd();
    p.wandT = 0.28;
    const [ax, ay] = this.aim();
    const x = p.x + p.face * 38;
    const y = p.y - 52;
    const wave = G.run.wand === 'wave';
    sfx('wand');
    this.burst('curse', x, y, 14);
    if (G.run.wand === 'gaze') {
      this.ring(p.x, p.y - 50, 470, 0x64f2c8, 520);
      this.shake(160, 0.004);
      for (const f of [...this.foes]) if (!f.dead && f.stone <= 0 && Math.hypot(f.x - p.x, f.y - p.y) < 480) this.petrify(f, true);
      return;
    }
    const spr = this.add.image(x, y, wave ? 'crescent' : 'soft').setDepth(18).setBlendMode('ADD');
    if (wave) spr.setScale(0.62 * p.face, 0.62).setPosition(x, y - 6);
    else spr.setTint(0x7affd8).setScale(1, 0.4).setRotation(Math.atan2(ay, ax));
    const sp = wave ? 760 : 1050;
    this.curses.push({ spr, x, y, vx: wave ? p.face * sp : ax * sp, vy: wave ? 0 : ay * sp, life: wave ? 0.72 : 0.75, wave, hit: new Set() });
  }

  petrify(f: Foe, chained = false): void {
    if (f.dead) return;
    const cy = f.y - f.d.h * 0.5;
    sfx('petrify');
    this.burst('curse', f.x, cy, 16);
    this.stop = Math.max(this.stop, 0.05);
    if (f.d.ai === 'boss') {
      if (f.st === 'intro' || f.st === 'phase') { this.popup('RESISTED', f.x, this.headY(f) - 34, '#b8c0c4', 24); return; }
      f.slow = 2.6;
      if (f.y < f.home) { f.vy = Math.max(f.vy, 0); }
      if (f.st === 'wind') { f.st = 'walk'; f.cd = 0.9; for (const m of this.markers) this.killMarker(m); this.markers = []; }
      this.burst('stone', f.x, cy, 14);
      this.popup('STONE STAGGER!', f.x, this.headY(f) - 40, '#a9ffe2', 32);
      this.hurtFoe(f, 40 * orbMul(), 0, 'aoe');
    } else {
      G.run.stoned++;
      f.stone = stoneTime();
      f.vx = 0;
      f.vy = 0;
      f.cursed = G.run.wand === 'shatter';
      f.st = 'walk';
      f.spr.setFrame('stone').clearTint();
      this.ring(f.x, cy, f.d.h * 0.7, 0x64f2c8, 300);
      this.popup('PETRIFIED!', f.x, this.headY(f) - 30, '#a9ffe2', 28);
      ui.hint('shatter');
    }
    if (G.run.wand === 'chain' && !chained) {
      const near = this.foes.filter((q) => q !== f && !q.dead && q.stone <= 0 && Math.hypot(q.x - f.x, q.y - f.y) < 460).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x)).slice(0, 3);
      let from: Foe = f;
      for (const q of near) {
        const pts: [number, number][] = [];
        for (let i = 0; i <= 8; i++) pts.push([from.x + ((q.x - from.x) * i) / 8 + (i % 8 ? (Math.random() - 0.5) * 30 : 0), from.y - from.d.h / 2 + ((q.y - q.d.h / 2 - from.y + from.d.h / 2) * i) / 8 + (i % 8 ? (Math.random() - 0.5) * 34 : 0)]);
        this.arcs.push({ pts, t: 0.4 });
        this.petrify(q, true);
        from = q;
      }
    }
  }

  hurtFoe(f: Foe, dmg: number, dir: number, src: 'orb' | 'aoe', orb?: OrbId): void {
    if (f.dead) return;
    if (orb) f.lastOrb = orb;
    const top = this.headY(f) - 26;
    if (f.d.ai === 'boss') {
      if (f.st === 'phase' || f.st === 'intro') { this.popup('GUARDED', f.x, top, '#b8c0c4', 18); return; }
      if (f.slow > 0) dmg *= 1.5;
      else if ((f.t === 'oakshield' || f.t === 'gateboss') && src === 'orb' && dir === -f.dir && f.st === 'walk') {
        dmg *= 0.4;
        sfx('block');
        this.popup('BLOCKED', f.x, top, '#ffe08a', 20);
      } else if (f.t === 'nightbloom' && (src === 'orb' || src === 'aoe') && (f.man === 'dip' || f.man === 'dipHold' || f.man === 'low')) {
        // Fire orbs scorch Nightbloom's wings during her low dip, staggering and sinking her without needing the wand.
        f.dipHits += dmg >= 40 ? 2 : 1;
        if (f.dipHits >= 2) {
          f.dipHits = 0;
          f.slow = 3.2;
          f.man = 'rise';
          sfx('petrify');
          this.burst('ember', f.x, f.y - 80, 22);
          this.ring(f.x, f.y - 80, 140, 0xffa84a, 340);
          this.popup('WINGS SCORCHED!', f.x, top - 16, '#ffd08a', 30);
        }
      }
      sfx('bossHit');
    } else if (f.stone > 0) dmg *= 3;
    else if (f.d.ai === 'shield' && src === 'orb' && dir === -f.dir) {
      dmg *= 0.12;
      sfx('block');
      this.popup('BLOCKED', f.x, top, '#ffe08a', 20);
      ui.hint('shield');
    }
    if (f.st === 'sleep') this.wake(f);
    f.hp -= dmg;
    f.flash = 0.08;
    f.seen = true;
    this.popup(String(Math.max(1, Math.round(dmg))), f.x, top, f.stone > 0 || f.slow > 0 ? '#c9fff0' : '#ffd08a', f.stone > 0 ? 24 : 18);
    if (f.stone > 0) this.burst('stone', f.x, f.y - f.d.h * 0.5, 5);
    if (f.hp > 0) {
      sfx('hit');
      if (f.stone <= 0 && f.d.ai !== 'boss' && f.d.ai !== 'slam' && dir) f.x = Phaser.Math.Clamp(f.x + dir * 7, f.x0, f.x1);
      return;
    }
    if (f.d.ai === 'boss') this.bossDies(f);
    else this.kill(f);
  }

  private wake(f: Foe): void {
    const busy = this.foes.filter((o) => !o.dead && o.stone <= 0 && (o.st === 'wind' || o.st === 'hit') && Math.abs(o.x - this.p.x) < 760).length;
    f.st = busy >= this.mode.attackSlots ? 'walk' : 'wind';
    f.tm = 0.65;
    f.seen = true;
    sfx('warn');
    this.burst('stone', f.x, f.y - 30, 12);
    this.popup('!', f.x, this.headY(f) - 34, '#ffb08a', 40);
  }

  private kill(f: Foe): void {
    f.dead = true;
    G.run.kills++;
    const cy = f.y - f.d.h * 0.5;
    const stone = f.stone > 0;
    this.stop = Math.max(this.stop, stone ? 0.09 : 0.045);
    if (stone) {
      sfx('shatterBoom');
      this.burst('stone', f.x, cy, 44);
      this.burst('dust', f.x, cy, 20);
      this.ring(f.x, cy, 150, 0xc8dcd6, 360);
      this.popup('SHATTER!', f.x, this.headY(f) - 34, '#eafff8', 32);
      this.shake(220, 0.008);
      if (f.cursed) {
        this.ring(f.x, cy, 210, 0xb9d8d0, 380);
        this.burst('stone', f.x, cy, 28);
        for (const q of this.foes) if (q !== f && !q.dead && Math.hypot(q.x - f.x, q.y - f.y) < 215) this.hurtFoe(q, 46 * orbMul(), 0, 'aoe');
      }
    } else {
      sfx('hit');
      const oid = f.lastOrb;
      if (oid) {
        const od = ORBS.find((q) => q.id === oid)!;
        this.burst(oid, f.x, cy, 26);
        this.ring(f.x, cy, 110, od.color, 280);
      } else {
        this.burst('soul', f.x, cy, 14);
      }
      this.burst(f.d.ai === 'fly' ? 'leaf' : 'dust', f.x, cy, 8);
    }
    // Regular enemies drop XP only (no diamond/shard drops).
    for (let i = 0; i < 4; i++) this.drop('xp', f.x, cy, f.d.xp / 4);
    if (this.mode.hearts === 1) {
      if (Math.random() < HEART_CHANCE.base || (this.def && Math.random() < HEART_CHANCE.bossAdd)) this.drop('heart', f.x, cy, 1);
    } else {
      const chance = this.def ? 1 - (1 - HEART_CHANCE.base) * (1 - HEART_CHANCE.bossAdd) : HEART_CHANCE.base;
      if (Math.random() < chance * this.mode.hearts) this.drop('heart', f.x, cy, 1);
    }
    const s = f.spr;
    if (stone) s.destroy();
    else this.tweens.add({ targets: s, alpha: 0, angle: -f.dir * 70, y: s.y + 6, duration: 260, onComplete: () => s.destroy() });
  }

  private bossDies(f: Foe): void {
    f.dead = true;
    this.over = 'won';
    this.slowmo = 1.2;
    for (const q of this.foes) if (q !== f && !q.dead) this.kill(q);
    for (const s of this.shots) s.spr.destroy();
    this.shots = [];
    for (const m of this.markers) this.killMarker(m);
    this.markers = [];
    f.spr.setTexture(f.t, 'stone').clearTint();
    { const line = FALLEN_LINES[f.t]; if (line) this.time.delayedCall(500, () => ui.say(BOSSES[f.t as keyof typeof BOSSES]?.title ?? '', line, 3200)); }
    sfx('roar');
    this.popup('TURNED TO STONE', f.x, this.headY(f) - 30, '#a9ffe2', 34);
    audio.scene('victory');
    ui.boss(null);
    for (let i = 0; i < 6; i++) this.time.delayedCall(300 + i * 230, () => {
      const x = f.x + (Math.random() - 0.5) * 120;
      const y = f.y - 30 - Math.random() * 130;
      sfx('petrify');
      this.burst('stone', x, y, 10);
      this.ring(x, y, 60, 0x64f2c8, 260);
      this.shake(120, 0.004);
    });
    this.time.delayedCall(1800, () => {
      f.spr.setVisible(false);
      sfx('boom'); sfx('shatter');
      this.ring(f.x, f.y - 90, 420, 0xffd08a, 700);
      this.burst('stone', f.x, f.y - 90, 90);
      this.burst('gold', f.x, f.y - 90, 60);
      this.shake(600, 0.013);
      this.cameras.main.flash(420, 255, 225, 180);
      const reward = Math.max(26, f.d.shards);
      for (let i = 0; i < reward; i++) this.drop('shard', f.x, f.y - 90, 1);
      if (f.t === 'nightbloom') {
        const cx = Phaser.Math.Clamp(f.x, 420, this.L.length - 420);
        const cy = this.floorAt(cx, 0);
        const spr = this.add.image(cx, cy + 2, 'fairyChest').setOrigin(0.5, 1).setDepth(10);
        const label = this.add.text(cx, cy - 96, 'WALK TO OPEN CHEST', { fontFamily: 'Pirata One, serif', fontSize: '26px', color: '#a8ffe8', stroke: '#05070b', strokeThickness: 5 }).setOrigin(0.5).setDepth(26);
        this.fairyChest = { spr, x: cx, y: cy, open: false, label };
        this.burst('curse', cx, cy - 40, 28);
        this.ring(cx, cy - 40, 160, 0x64f2c8, 420);
        this.over = 'chest';
        ui.toast('A Fairy Chest appears!', 'Walk up to the chest to claim the Wand of Stone.', 4500);
      }
    });
    if (f.t !== 'nightbloom') {
      this.time.delayedCall(4000, () => {
        this.gather();
        sfx('win');
        if (this.level === FINAL_LEVEL) ui.victory();
        else ui.levelDone(this.level);
      });
    }
  }

  hurtPlayer(dmg: number, from: number, hazard = false): void {
    const p = this.p;
    if (p.inv > 0 || this.over) return;
    const base = Math.round(dmg * this.hard);
    const raw = dmg;
    dmg = base;
    if (!hazard && this.mode.damage !== 1) {
      // Never weaker than Easy, but a single hit should not suddenly erase a full health bar.
      const scaled = Math.round(raw * this.hard * this.mode.damage);
      dmg = Math.min(scaled, Math.max(base, Math.floor(maxHp() * this.mode.maxHit)));
    }
    p.hp -= dmg;
    p.inv = this.mode.invuln;
    p.hurt = 0.26;
    p.vx = (p.x < from ? -1 : 1) * 270;
    p.vy = Math.min(p.vy, -250);
    this.stop = 0.06;
    sfx('hurt');
    this.shake(170, 0.007);
    this.popup('-' + dmg, p.x, p.y - 118, '#ff7a7a', 24);
    ui.hurt();
    if (p.hp <= 0) this.die();
  }

  private die(): void {
    this.p.hp = 0;
    this.over = 'dead';
    sfx('die');
    audio.scene('defeat');
    this.burst('soul', this.p.x, this.p.y - 50, 40);
    this.spr.setVisible(false);
    save();
    this.time.delayedCall(900, () => ui.defeat());
  }

  gather(): void {
    let xp = 0;
    for (const l of this.loot) {
      if (l.kind === 'shard' && !l.still) G.run.shards += l.n;
      if (l.kind === 'xp') xp += l.n;
      l.spr.destroy();
    }
    this.loot = [];
    if (xp) addXp(xp);
  }

  private gainXp(n: number): void {
    const up = addXp(n);
    if (!up) return;
    const p = this.p;
    p.hp = Math.min(maxHp(), p.hp + 35);
    sfx('level');
    this.popup('LEVEL UP!', p.x, p.y - 140, '#ffe28a', 40);
    this.ring(p.x, p.y - 50, 190, 0xffc04a, 560);
    this.burst('gold', p.x, p.y - 50, 36);
    const o = ORBS.find((q) => q.lv === G.run.lv);
    if (o) { G.run.orb = o.id; ui.orbUnlocked(o); }
    save();
  }

  // ---------- main loop ----------
  update(_t: number, ms: number): void {
    // Preserve game speed at low frame rates; physics still runs in fixed 60 Hz steps.
    // Limit long stalls so returning to the game does not cause a large jump.
    const elapsed = Math.max(ms, this.game.loop.rawDelta || 0);
    const dt = Math.min(0.25, elapsed / 1000);
    if (!this.paused && !Play.hold) {
      this.acc += dt;
      while (this.acc >= 1 / 60) { this.acc -= 1 / 60; this.step(1 / 60); }
    }
    this.camGo(false);
    this.pushHud();
  }

  step(real: number): void {
    let dt = real;
    this.clock += dt;
    if (this.slowmo > 0) { this.slowmo -= dt; dt *= 0.3; }
    if (this.stop > 0) this.stop -= real;
    else {
      G.run.time += dt;
      if (this.over !== 'dead') this.stepPlayer(dt);
      for (const f of this.foes) if (!f.dead) this.stepFoe(f, dt);
      this.settleFoes(dt);
      this.recoverStuck(dt, this.slowmo > 0 ? real : dt);
      this.capAttackers();
      this.foes = this.foes.filter((f) => !f.dead);
      this.stepOrbs(dt);
      this.stepCurses(dt);
      this.stepShots(dt);
      this.stepMarkers(dt);
      this.stepLoot(dt);
    }
    this.stepFx(real);
  }

  private stepPlayer(dt: number): void {
    const p = this.p;
    const live = !this.over || this.over === 'chest';
    const l = live && input.held('left');
    const r = live && input.held('right');
    const want = p.hurt > 0 ? p.vx : (r ? 1 : 0) * 285 - (l ? 1 : 0) * 285;
    p.vx += (want - p.vx) * Math.min(1, dt * (p.ground ? 15 : 9));
    if (l !== r && p.hurt <= 0) p.face = r ? 1 : -1;
    p.inv -= dt; p.hurt -= dt; p.shoot -= dt; p.wandT -= dt; p.orbCd -= dt; p.wandCd -= dt; p.coyote -= dt; p.buf -= dt;
    if (p.ground) { p.coyote = 0.14; p.jumps = 0; }
    if (live && input.takeJump()) p.buf = 0.16;
    if (p.buf > 0 && (p.coyote > 0 || p.jumps < 1)) {
      const dbl = p.coyote <= 0;
      if (dbl) { p.jumps++; this.burst('soul', p.x, p.y, 10); } else this.burst('dust', p.x, p.y, 6);
      p.vy = dbl ? -JUMP2 : -JUMP;
      p.coyote = 0; p.buf = 0; p.ground = false;
      sfx('jump');
    }
    p.vy = Math.min(1050, p.vy + GRAVITY * dt);

    const oldY = p.y;
    p.x += p.vx * dt;
    p.x = Phaser.Math.Clamp(p.x, 30, this.L.length - 30);
    // Only solid earth has sides. Platforms, decks and bridges never block a jump from below.
    for (const { a, b, y, solid } of this.slabs) {
      if (solid && oldY > y + 14 && p.x + 17 > a && p.x - 17 < b) {
        p.x = p.x < (a + b) / 2 ? a - 17 : b + 17;
        p.vx = 0;
      }
    }
    p.y += p.vy * dt;
    p.ground = false;
    if (p.vy >= 0) {
      // Feet up to 14px short of a ledge still catch it.
      let on: Slab | null = null;
      for (const q of this.slabs) if (p.x + 15 > q.a && p.x - 15 < q.b && oldY <= q.y + 14 && p.y >= q.y && (!on || q.y < on.y)) on = q;
      if (on) {
        if (p.vy > 560) this.burst('dust', p.x, on.y, 6);
        p.y = on.y; p.vy = 0; p.ground = true;
        if (on.main && p.x > on.a + 45 && p.x < on.b - 45) { p.safeX = p.x; p.safeY = on.y; }
      }
    }
    if (live) for (const [tx, tw, ty] of this.L.thorns) if (p.x > tx - 6 && p.x < tx + tw + 6 && p.y > ty - 24 && p.y <= ty + 4) this.hurtPlayer(9, p.x < tx + tw / 2 ? tx + tw : tx, true);
    if (this.T.world === 2 && oldY < 850 && p.y >= 850) { this.ring(p.x, 838, 70, 0xb6ff5a, 300); this.burst('dust', p.x, 836, 20); sfx('slam'); }
    if (p.y > WORLD_H + 90) {
      p.x = p.safeX; p.y = this.floorAt(p.safeX, 0); p.vx = 0; p.vy = 0;
      p.inv = 0;
      this.hurtPlayer(12, p.x, true);
      p.vx = 0; p.vy = 0; p.hurt = 0;
      p.inv = 1.8;
    }
    if (!live) return;
    if (input.held('fire') && p.orbCd <= 0 && p.hurt <= 0) this.shoot();
    if (G.run.hasWand && input.held('wand') && p.wandCd <= 0 && p.hurt <= 0) this.castWand();

    for (const c of this.chests) if (!c.open && Math.abs(p.x - c.x) < 56 && Math.abs(p.y - c.y) < 76) {
      c.open = true;
      c.spr.setTexture('chestOpen');
      G.run.shards += c.amt;
      save();
      sfx('upgrade');
      this.burst('gold', c.x, c.y - 36, 20);
      this.burst('seeker', c.x, c.y - 36, 12);
      this.ring(c.x, c.y - 36, 110, 0x4fc4e8, 300);
      this.popup('+' + c.amt + ' SHARDS', c.x, c.y - 78, '#a8f4ff', 28);
    }
    if (this.fairyChest && !this.fairyChest.open && Math.abs(p.x - this.fairyChest.x) < 66 && Math.abs(p.y - this.fairyChest.y) < 90) {
      const fc = this.fairyChest;
      fc.open = true;
      fc.spr.setTexture('fairyChestOpen');
      fc.label.destroy();
      this.over = 'won';
      this.gather();
      sfx('win');
      this.burst('curse', fc.x, fc.y - 50, 44);
      this.burst('gold', fc.x, fc.y - 50, 32);
      this.ring(fc.x, fc.y - 50, 260, 0x64f2c8, 520);
      this.popup('WAND OF STONE!', fc.x, fc.y - 110, '#a8ffe8', 36);
      this.time.delayedCall(950, () => ui.wandClaimed(this.level));
    }
    for (const t of this.totems) if (t.x > this.cp && Math.abs(p.x - t.x) < 55) {
      this.cp = t.x;
      t.lit.setAlpha(1);
      p.hp = Math.min(maxHp(), p.hp + 40);
      sfx('checkpoint');
      this.popup('CHECKPOINT', t.x, p.y - 150, '#cdb0ff', 32);
      this.burst('soul', t.x, p.y - 60, 26);
      save();
    }
    for (const [at, title, text] of BEATS[this.level] ?? []) if (!this.told.has(at) && p.x >= at * this.L.length) { this.told.add(at); ui.story(title, text); }
    if (this.L.exit > 0 && p.x > this.L.exit - 34 && p.ground) {
      this.over = 'won';
      this.gather();
      sfx('gate');
      audio.scene('victory');
      this.burst('soul', p.x, p.y - 60, 40);
      this.cameras.main.fadeOut(650, 8, 3, 16);
      this.time.delayedCall(750, () => ui.levelDone(this.level));
    }
  }

  private near(x: number, y: number, r: number): boolean {
    const p = this.p;
    return Math.abs(x - p.x) < r + 16 && y > p.y - 88 - r && y < p.y + r;
  }

  fire(kind: ShotKind, x: number, y: number, vx: number, vy: number, dmg: number, life: number, g = 0): void {
    const tex = { spore: 'spore', flame: 'orbCore', crystal: 'crystal', shock: 'wave', arrow: 'arrow', bubble: 'bubble', petal: 'petal', royal: 'royal' }[kind];
    const spr = this.add.image(x, y, tex).setDepth(17).setScale(0.5);
    if (kind === 'flame') spr.setTint(0xffc04a).setBlendMode('ADD').setScale(0.95);
    if (kind === 'spore') spr.setScale(0.9);
    if (kind === 'crystal') spr.setScale(0.62);
    if (kind === 'arrow') spr.setScale(0.7);
    if (kind === 'bubble' || kind === 'royal') spr.setScale(0.75);
    if (kind === 'petal') spr.setScale(0.8);
    if (kind === 'shock') spr.setOrigin(0.5, 1).setFlipX(vx < 0).setScale(0.6);
    this.shots.push({ kind, spr, x, y, vx, vy, g, r: kind === 'shock' ? 20 : 9, dmg, life, floor: y });
  }

  /** A warned strike: something falls on x, or a spike bursts out of the ground there. */
  mark(x: number, delay: number, dmg: number, tex = 'acorn', spike = false): void {
    const spr = this.add.image(x, 762, 'soft').setTint(spike ? 0xffa030 : 0xff2a2a).setBlendMode('ADD').setScale(1.3, 0.34).setDepth(17).setAlpha(0);
    const nut = this.add.image(x, -80, tex).setScale(spike ? 0.62 : 0.95).setDepth(spike ? 13.2 : 17).setVisible(false);
    if (spike) nut.setOrigin(0.5, 0);
    this.markers.push({ x, tm: delay * this.mode.bossWind, spr, nut, dmg, spike });
  }
  private killMarker(m: Marker): void { m.spr.destroy(); m.nut.destroy(); }

  private stepMarkers(dt: number): void {
    const keep: Marker[] = [];
    for (const m of this.markers) {
      m.tm -= dt;
      m.spr.setAlpha(m.tm > 1.1 || m.tm < 0 ? 0 : 0.6 + Math.sin(this.clock * 26) * 0.35);
      if (!m.spike && m.tm < 0.5) m.nut.setVisible(true).setPosition(m.x, 752 - (m.tm / 0.5) * 760).setRotation(m.tm * 9);
      if (m.spike && m.tm < 0.8 && m.tm > 0 && Math.random() < 0.3) this.burst('dust', m.x, 756, 1);
      if (m.tm <= 0) {
        if (m.spike) {
          // rises, holds, sinks: dangerous for a third of a second
          const k = -m.tm;
          if (!m.nut.visible) { m.nut.setVisible(true); this.burst('stone', m.x, 750, 8); sfx('hit'); }
          m.nut.setPosition(m.x, 764 - 96 * Math.min(1, k * 14, Math.max(0, (0.5 - k) * 7)));
          if (k < 0.34 && Math.abs(this.p.x - m.x) < 32 && this.p.y > 684) this.hurtPlayer(m.dmg, m.x);
          if (k < 0.5) { keep.push(m); continue; }
        } else {
          this.burst('gold', m.x, 750, 12);
          this.burst('dust', m.x, 755, 8);
          this.ring(m.x, 745, 70, 0xffa04a, 260);
          sfx('hit');
          if (Math.abs(this.p.x - m.x) < 56 && this.p.y > 670) this.hurtPlayer(m.dmg, m.x);
        }
        this.killMarker(m);
      } else keep.push(m);
    }
    this.markers = keep;
  }


  // ---------- chasing across surfaces ----------
  private wings(f: Foe): boolean { return f.d.ai === 'fly' || f.d.ai === 'flyshoot'; }
  private hasFloor(x: number): boolean {
    return this.slabs.some((q) => x >= q.a - 4 && x <= q.b + 4);
  }

  /** The surface a grounded foe is standing on. */
  private surfaceOf(f: Foe): Slab | null {
    let best: Slab | null = null;
    for (const q of this.slabs) if (f.x >= q.a - 2 && f.x <= q.b + 2 && Math.abs(q.y - f.home) < 3 && (!best || Math.abs(q.y - f.y) < Math.abs(best.y - f.y))) best = q;
    return best;
  }

  private dropLimit(f: Foe): number {
    if (f.d.ai === 'hop') return 260;
    if (f.d.ai === 'slam' || f.d.ai === 'shield') return 170;
    return 210;
  }

  private onThorns(x: number, y: number): boolean {
    return this.L.thorns.some(([tx, tw, ty]) => x > tx - 16 && x < tx + tw + 16 && Math.abs(ty - y) < 3);
  }

  /** Highest surface under x strictly below y; 9999 if there is none (a pit). */
  private below(x: number, y: number): Slab | null {
    let best: Slab | null = null;
    for (const q of this.slabs) if (x >= q.a && x <= q.b && q.y > y + 6 && (!best || q.y < best.y)) best = q;
    return best;
  }

  /** Set patrol bounds and home to the surface the foe stands on now. */
  private adoptSurface(f: Foe, q: Slab): void {
    f.home = q.y;
    f.y = q.y;
    f.x = Phaser.Math.Clamp(f.x, q.a + 4, q.b - 4);
    if (q.main) {
      const gr = this.L.ground.find((h) => Math.abs(h[2] - q.y) < 3 && f.x >= h[0] - 1 && f.x <= h[1] + 1);
      f.x0 = Math.max(q.a + 26, f.x - 620); f.x1 = Math.min(q.b - 26, f.x + 620);
      if (gr) {
        for (const h of this.L.ground) {
          if (h[0] === gr[1] && h[2] < gr[2] - 60) f.x1 = Math.min(f.x1, gr[1] - 34);
          if (h[1] === gr[0] && h[2] < gr[2] - 60) f.x0 = Math.max(f.x0, gr[0] + 34);
        }
      }
      for (const [tx, tw, ty] of this.L.thorns) {
        if (Math.abs(ty - q.y) > 3) continue;
        if (tx + tw < f.x) f.x0 = Math.max(f.x0, tx + tw + 30);
        else if (tx > f.x) f.x1 = Math.min(f.x1, tx - 30);
      }
    } else {
      f.x0 = q.a + 22; f.x1 = q.b - 22;
    }
    if (f.x1 < f.x0) { f.x0 = q.a + 8; f.x1 = q.b - 8; }
    f.safeX = f.x; f.safeY = q.y;
  }

  /** Where a walker stepping off the edge in direction dir would land, if that is a safe, modest drop toward the player. */
  private stepDownPlan(f: Foe, dir: number, away = false): { x: number; y: number; vx: number; vy: number } | null {
    const q = this.surfaceOf(f);
    if (!q) return null;
    const edge = dir > 0 ? q.b : q.a;
    if (Math.abs(edge - f.x) > 46) return null;
    const limit = this.dropLimit(f);
    const p = this.p;
    // Only drop when the player is lower, or is across the gap and not above.
    if (!away && (p.x - f.x) * dir < -10) return null;
    for (const d of [14, 40, 70, 100, 130, 160, 190]) {
      const x = edge + dir * d;
      if (x < 30 || x > this.L.length - 30) return null;
      // still over the same surface? keep looking outward
      if (x >= q.a && x <= q.b) continue;
      const s = this.below(x, q.y);
      if (!s) continue;
      const drop = s.y - q.y;
      if (drop > limit) return null;
      if (this.onThorns(x, s.y)) return null;
      // the player should be at or below this landing, not far above it
      if (!away && p.y < s.y - 70) return null;
      const land = Phaser.Math.Clamp(x, s.a + 10, s.b - 10);
      const gap = Math.abs(land - edge);
      if (d <= 14) return { x: land, y: s.y, vx: dir * 70, vy: 0 };
      // Leap across the gap on an arc that comes down on the landing spot.
      const apex = 46;
      const vy = -Math.sqrt(2 * 2000 * apex);
      const t = (-vy + Math.sqrt(vy * vy + 2 * 2000 * drop)) / 2000;
      const vx = dir * Math.min(460, gap / t);
      return { x: land, y: s.y, vx, vy };
    }
    return null;
  }

  /** A small step up (about 60px) onto higher ground right beside the foe. */
  private stepUpTarget(f: Foe, dir: number): Slab | null {
    const q = this.surfaceOf(f);
    if (!q || !q.main) return null;
    const edge = dir > 0 ? q.b : q.a;
    if (Math.abs(edge - f.x) > 40) return null;
    const x = edge + dir * 12;
    for (const s of this.slabs) {
      if (!s.main || x < s.a || x > s.b) continue;
      const rise = q.y - s.y;
      if (rise > 4 && rise <= 62 && !this.onThorns(x, s.y)) return s;
    }
    return null;
  }

  /** Pick a leap for a frog: up onto a platform toward the player, or down/across toward the player. */
  private frogLeap(f: Foe): { x: number; y: number; vx: number; vy: number } | null {
    const p = this.p;
    const dx = p.x - f.x;
    const dir = dx < 0 ? -1 : 1;
    let best: { x: number; y: number; score: number } | null = null;
    for (const s of this.slabs) {
      if (Math.abs(s.y - f.y) < 4 && f.x >= s.a && f.x <= s.b) continue;
      const rise = f.y - s.y;
      if (rise > 235 || rise < -260) continue;
      // landing spot: the point on the platform closest to the player, kept inside it
      const tx = Phaser.Math.Clamp(p.x, s.a + 18, s.b - 18);
      const hx = tx - f.x;
      if (Math.abs(hx) > 260 || hx * dir < -20) continue;
      if (this.onThorns(tx, s.y)) continue;
      // prefer surfaces that bring the frog closer to the player's height and position
      const score = Math.abs(p.y - s.y) * 1.2 + Math.abs(p.x - tx) * 0.6 + Math.abs(hx) * 0.2;
      if (!best || score < best.score) best = { x: tx, y: s.y, score };
    }
    if (!best) return null;
    const here = Math.abs(p.y - f.y) * 1.2 + Math.abs(p.x - f.x) * 0.6;
    if (best.score > here - 30) return null;
    const g = 1900;
    const rise = f.y - best.y;
    const apex = Math.max(70, rise + 60);
    const vy = -Math.sqrt(2 * g * apex);
    const t = (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * -rise))) / g;
    const vx = Phaser.Math.Clamp((best.x - f.x) / Math.max(0.2, t), -420, 420);
    return { x: best.x, y: best.y, vx, vy };
  }

  private launch(f: Foe, vx: number, vy: number): void {
    f.air = true;
    f.leaveY = f.y;
    f.vx = vx;
    f.vy = vy;
    f.edge = 0;
    f.edgePlan = null;
  }

  /** Airborne foe: gravity, then land on the first surface crossed while falling. */
  private stepAir(f: Foe, dt: number): void {
    const g = f.d.ai === 'hop' ? 1900 : 2000;
    const oldY = f.y;
    f.vy += g * dt;
    f.x = Phaser.Math.Clamp(f.x + f.vx * dt, 30, this.L.length - 30);
    f.y += f.vy * dt;
    if (f.vy >= 0) {
      let on: Slab | null = null;
      // The surface it stepped off only counts again once the foe is clearly below it.
      for (const q of this.slabs) if (f.x + 10 > q.a && f.x - 10 < q.b && oldY <= q.y + 6 && f.y >= q.y && (!on || q.y < on.y)) on = q;
      if (on) {
        this.adoptSurface(f, on);
        f.air = false;
        f.vx = 0; f.vy = 0;
        f.st = 'walk';
        f.cd = Math.max(f.cd, 0.35);
        this.burst('dust', f.x, f.y, 6);
        return;
      }
    }
    if (f.y > f.leaveY + this.dropLimit(f) + 120 || f.y > 1100) {
      // Should never happen: recover onto the last safe spot.
      f.x = f.safeX; f.y = f.safeY; f.home = f.safeY; f.air = false; f.vx = 0; f.vy = 0;
    }
  }

  /** Keep chasing foes on the same surface from stacking up. */
  private separate(f: Foe): void {
    for (const o of this.foes) {
      if (o === f || o.dead || o.air || this.wings(o) || o.d.ai === 'boss') continue;
      if (Math.abs(o.y - f.y) > 12) continue;
      const d = f.x - o.x;
      if (Math.abs(d) < 84) {
        const push = (84 - Math.abs(d)) * 0.5 * (d === 0 ? (f.ph > 0.5 ? 1 : -1) : Math.sign(d));
        const nx = f.x + push;
        const q = this.surfaceOf(f);
        if (q && nx > q.a + 6 && nx < q.b - 6) f.x = nx;
        else if (!o.stone) {
          // This one is pinned at an edge: shove the neighbour the other way instead.
          const ox = o.x - push;
          const oq = this.surfaceOf(o);
          if (oq && ox > oq.a + 6 && ox < oq.b - 6) o.x = ox;
        }
      }
    }
  }

  /** Simulate an arc from (x, y) and return the surface it comes down on, or null if it falls into a pit. */
  private arcLanding(x: number, y: number, vx: number, vy: number, g: number): Slab | null {
    const dt = 1 / 120;
    for (let i = 0; i < 600; i++) {
      const oldY = y;
      vy += g * dt;
      x += vx * dt;
      y += vy * dt;
      if (vy >= 0) {
        let on: Slab | null = null;
        for (const q of this.slabs) if (x + 10 > q.a && x - 10 < q.b && oldY <= q.y + 6 && y >= q.y && (!on || q.y < on.y)) on = q;
        if (on) return this.onThorns(x, on.y) ? null : on;
      }
      if (y > 1000) return null;
    }
    return null;
  }


  /** Where a petrified ground foe stands relative to a pit: 0 solid, 2 unsupported over a pit, or the direction of a pit edge it is balanced on. */
  private stonePitDir(f: Foe): number {
    const on = this.slabs.filter((q) => f.x >= q.a - 1 && f.x <= q.b + 1 && Math.abs(q.y - f.y) < 12);
    if (!on.length) {
      const floorHere = this.slabs.some((q) => f.x >= q.a - 2 && f.x <= q.b + 2 && q.y >= f.y - 6);
      return floorHere ? 0 : 2;
    }
    for (const q of on) {
      for (const dir of [-1, 1]) {
        const edge = dir > 0 ? q.b : q.a;
        if (Math.abs(f.x - edge) > 28) continue;
        const x = edge + dir * 20;
        const same = this.slabs.some((s) => x >= s.a - 2 && x <= s.b + 2 && Math.abs(s.y - q.y) < 10);
        if (same) continue;
        if (!this.below(x, q.y)) return dir;
      }
    }
    return 0;
  }

  /** Petrified statue over a pit or balanced on its edge: slide off and fall, shattering at the bottom. */
  private stepStoneFall(f: Foe, dt: number): boolean {
    if (!f.stoneFall) {
      const d = this.stonePitDir(f);
      if (d === 0) return false;
      f.stoneFall = true;
      f.vx = d === 2 ? 0 : d * 70;
      f.vy = 0;
      f.air = true;
      f.leaveY = f.y;
    }
    f.vy += 2000 * dt;
    const oldY = f.y;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.vy >= 0) {
      let on: Slab | null = null;
      for (const q of this.slabs) if (f.x + 8 > q.a && f.x - 8 < q.b && oldY <= q.y + 6 && f.y >= q.y && q.y > f.leaveY + 8 && (!on || q.y < on.y)) on = q;
      if (on) {
        f.y = on.y; f.home = on.y; f.vy = 0; f.vx = 0; f.air = false; f.stoneFall = false; f.spr.setAngle(0);
        return true;
      }
    }
    if (f.y > 900) {
      f.stone = Math.max(f.stone, 0.1);
      this.kill(f);
      return true;
    }
    f.spr.setPosition(f.x, f.y).setAngle(f.spr.angle + f.vx * dt * 0.4);
    return true;
  }

  private stepFoe(f: Foe, dt: number): void {
    const p = this.p;
    f.flash -= dt;
    f.lag = Math.max(f.hp, f.lag - f.max * dt * (f.flash > -0.25 ? 0 : 0.9));
    if (f.d.ai === 'boss') { stepBoss(this, f, dt); this.paint(f); return; }
    if (!f.stoneFall && f.stone > 0) {
      const flying = this.wings(f);
      if (flying || f.air || (f.d.ai === 'hop' && f.st === 'hit' && f.y < f.home - 2)) {
        const floorHere = this.slabs.some((q) => f.x >= q.a - 1 && f.x <= q.b + 1 && q.y >= f.y - 6);
        if (!floorHere) {
          f.stoneFall = true; f.air = true; f.vx = 0; f.vy = flying ? 180 : Math.max(0, f.vy);
          f.leaveY = f.y; f.edge = 0; f.edgePlan = null;
        }
      } else {
        const d = this.stonePitDir(f);
        if (d !== 0) {
          f.stoneFall = true; f.air = true; f.vx = d === 2 ? 0 : d * 90; f.vy = 0;
          f.leaveY = f.y; f.edge = 0; f.edgePlan = null;
        }
      }
    }
    if (f.stoneFall) {
      f.stone -= dt;
      this.stepStoneFall(f, dt);
      if (f.dead) return;
      if (!f.stoneFall) f.stone = Math.max(f.stone, 0.05);
      else this.paint(f);
      return;
    }
    if (Math.abs(p.x - f.x) > 1300 * this.mode.detection) {
      // far away, but stone still wears off and a petrified body still falls
      if (f.stone > 0) {
        f.stone -= dt;
        if (f.air) this.stepAir(f, dt);
        else if (f.d.ai === 'fly' || f.d.ai === 'flyshoot') { if (!this.hasFloor(f.x)) { f.y += 420 * dt; if (f.y > 1020) { f.dead = true; f.spr.destroy(); return; } } else { const fl = this.floorAt(f.x, 1); if (f.y < fl) f.y = Math.min(fl, f.y + 380 * dt); } }
        else if (this.stepStoneFall(f, dt)) { if (f.dead) return; }
        else if (f.y < f.home) f.y = Math.min(f.home, f.y + 620 * dt);
        if (f.stone <= 0) { f.cursed = false; f.cd = 0.9; f.daze = 0.7; if (f.st !== 'sleep') f.st = 'walk'; }
      } else if (f.daze > 0) f.daze -= dt;
      return;
    }
    if (f.stone > 0) {
      f.stone -= dt;
      if (f.air) this.stepAir(f, dt);
      else if (f.d.ai !== 'fly' && f.d.ai !== 'flyshoot') { if (!this.stepStoneFall(f, dt) && f.y < f.home) f.y = Math.min(f.home, f.y + 620 * dt); if (f.dead) return; }
      else { if (!this.hasFloor(f.x)) { f.y += 420 * dt; if (f.y > 1020) { f.dead = true; f.spr.destroy(); return; } } else { const fl = this.floorAt(f.x, 1); if (f.y < fl) f.y = Math.min(fl, f.y + 380 * dt); } }
      f.spr.setPosition(f.x + (f.stone < 1 ? Math.sin(this.clock * 60) * 1.8 : 0), f.y);
      if (f.stone <= 0) { this.burst('stone', f.x, f.y - f.d.h / 2, 8); f.cursed = false; f.cd = 0.9; f.daze = 0.7; f.vx = 0; f.vy = 0; if (f.st !== 'sleep') f.st = 'walk'; } else {
        if (f.flash > 0) f.spr.setTintFill(0xffffff);
        else f.spr.clearTint();
        return;
      }
    }
    if (f.stoneFall && f.stone <= 0) {
      this.stepStoneFall(f, dt);
      if (f.dead) return;
      if (f.stoneFall) { this.paint(f); return; }
      f.spr.setAngle(0);
    }
    const dx = p.x - f.x;
    const ax = Math.abs(dx);
    const dy = p.y - f.y;
    const alive = !this.over;
    const heat = Math.min(1, this.level / FINAL_LEVEL);
    const sees = alive && ax < (f.seen ? 980 + heat * 220 : 720 + heat * 220) * this.mode.detection && Math.abs(dy) < 360 + heat * 100;
    if (sees) { f.seen = true; f.lost = 0; } else f.lost += dt;
    f.edgeCd -= dt;
    f.hopCd -= dt;
        f.cd -= dt;
    f.tm -= dt;
    f.blink -= dt;
    const D = f.d;
    const ai = D.ai;
    const wings = ai === 'fly' || ai === 'flyshoot';
    let mv = 0;
    if (f.daze > 0) {
      f.daze -= dt;
      if (f.air) this.stepAir(f, dt);
      else if (!wings && f.y < f.home) f.y = Math.min(f.home, f.y + 620 * dt);
      this.paint(f);
      if (f.daze > 0.2 && Math.sin(this.clock * 12) > 0.3) f.spr.setTint(0xb8c4c0);
      return;
    }
    if (f.air) {
      this.stepAir(f, dt);
      f.ph = (f.ph + dt * 2) % 1;
      if (!f.air && alive && ax < D.w * 0.42 + 12 && p.y > f.y - D.h * 0.8 && p.y - 80 < f.y) this.hurtPlayer(Math.round(D.dmg * 0.6), f.x);
      this.paint(f);
      return;
    }
    if (f.st === 'sleep') {
      if (alive && ax < (310 + heat * 150) * this.mode.detection && Math.abs(dy) < 210 + heat * 50) this.wake(f);
      this.paint(f);
      return;
    }
    const hunt = alive && (sees || (f.seen && f.lost < 3.2));
    if (f.edge > 0 && f.st === 'walk') {
      // Hesitating at the edge (or crouching before a leap): hold still, then go.
      f.edge -= dt;
      mv = 0;
      if (f.edge <= 0 && f.edgePlan) {
        const plan = f.edgePlan;
        if (ai === 'hop') f.dir = plan.vx < 0 ? -1 : 1;
        else {
          // Step past the edge so the drop starts over the lower surface or the gap.
          const q = this.surfaceOf(f);
          if (q) f.x = plan.vx < 0 ? q.a - 12 : q.b + 12;
        }
        this.launch(f, plan.vx, plan.vy);
        if (ai === 'hop') { this.burst('dust', f.x, f.y, 6); sfx('jump'); }
      } else if (!hunt) { f.edge = 0; f.edgePlan = null; }
    } else if (f.st === 'walk') {
      if (hunt) {
        // Turned away from a pit: keep patrolling away from it until the player gets close.
        if (f.pitAway !== 0 && ((ax > 220 && Math.abs(p.x - f.pitEdge) > 260) || Math.abs(f.x - f.pitEdge) < 42)) { f.dir = f.pitAway; mv = ai === 'hop' ? 0 : 0.5; } else { f.pitAway = 0; f.dir = dx < 0 ? -1 : 1; }
        const ranged = ai === 'lob' || ai === 'aim' || ai === 'fan';
        if (wings) mv = ax > (ai === 'fly' ? 190 : 300) ? 1 : 0;
        else if (ai === 'hop') mv = 0;
        else if (ranged) mv = ax < 210 ? -1 : ax > D.range * 0.78 ? 1 : 0;
        else mv = ax > D.range * 0.62 ? 1 : 0;
        // Flank: a chaser stuck behind a nearer ally on the same side circles to the player's other side when there is room.
        if (!wings && ai !== 'hop' && !ranged && mv > 0 && f.unstickT <= 0) {
          const side = dx < 0 ? -1 : 1;
          const blocked = this.foes.some((o) => o !== f && !o.dead && o.stone <= 0 && !this.wings(o) && Math.abs(o.y - f.y) < 14 && (o.x - f.x) * side > 8 && (o.x - f.x) * side < 90 && (p.x - o.x) * side > 0);
          if (blocked) {
            const behind = p.x + side * 150;
            const room = this.slabs.some((q) => behind >= q.a + 10 && behind <= q.b - 10 && Math.abs(q.y - f.y) < 80);
            if (room && ax < 420) { f.dir = side; mv = 1; }
          }
        }
        if (f.flank !== 0 && !wings && ai !== 'hop' && !ranged) {
          // Committed to flanking: keep going until on the far side of the player.
          if ((f.x - p.x) * f.flank > 110 || Math.abs(dy) > 36 || f.pitAway !== 0) f.flank = 0;
          else { f.dir = f.flank; mv = 1; }
        } else if (!wings && ai !== 'hop' && !ranged && f.ph > 0.5 && ax > 60 && ax < 380 && Math.abs(dy) < 36 && f.unstickT <= 0 && f.pitAway === 0) {
          const side = dx < 0 ? -1 : 1;
          const mates = this.foes.filter((o) => o !== f && !o.dead && o.stone <= 0 && !this.wings(o) && o.seen && Math.abs(o.y - f.y) < 14 && (p.x - o.x) * side > 0 && Math.abs(p.x - o.x) < 460).length;
          const far = p.x + side * 150;
          const q = this.surfaceOf(f);
          const covered = this.foes.some((o) => o !== f && !o.dead && !this.wings(o) && (o.flank !== 0 || (o.seen && Math.abs(o.y - f.y) < 14 && (o.x - p.x) * side > 70 && Math.abs(o.x - p.x) < 300)));
          if (mates >= 1 && !covered && q && far > q.a + 12 && far < q.b - 12) { f.flank = side; f.dir = side; mv = 1; }
        }
        // A forced turn never drives a foe back toward a pit it just turned away from.
        if (f.unstickT > 0 && f.pitAway !== 0 && f.unstickDir !== f.pitAway) f.unstickT = 0;
        if (f.pitAway !== 0 && ai !== 'hop') {
          f.dir = f.pitAway; mv = 0.6;
        }
        if (f.unstickT > 0) { f.dir = f.unstickDir; if (ai !== 'hop') mv = Math.max(0.7, Math.abs(mv)); }
        // The player is on another surface: keep moving toward them so the edge can be stepped off.
        if (!wings && ai !== 'hop' && Math.abs(dy) > 36 && mv === 0 && ax > 8) mv = ranged && ax < 150 ? -1 : 1;
        const onLine = wings || ranged || Math.abs(dy) < (ai === 'hop' ? 210 : 130);
        const busy = this.foes.filter((o) => !o.dead && o.stone <= 0 && (o.st === 'wind' || o.st === 'hit') && Math.abs(o.x - p.x) < 760).length;
        const slotOk = busy < this.mode.attackSlots;
        if (sees && f.cd <= 0 && ax < D.range && onLine && slotOk && f.unstickT <= 0) { f.st = 'wind'; f.tm = Math.max(D.wind, 0.42); f.hitDone = false; if (ai === 'slam' || ai === 'charge') sfx('warn'); }
        else if (sees && f.cd <= 0 && ax < D.range && onLine && !slotOk && !wings && ai !== 'hop' && f.unstickT <= 0 && f.pitAway === 0) {
          // Waiting for an attack slot: circle at a distance instead of piling in.
          if (ax < 150) mv = -0.45;
          else if (ax > 280) mv = 0.35;
          else mv = 0.25;
        }
        if (f.t === 'mage' && ax < 130 && f.blink <= 0) {
          f.blink = 4;
          this.burst('seeker', f.x, f.y - 45, 16);
          const to = f.x - f.dir * 250;
          f.x = Phaser.Math.Clamp(to < f.x0 || to > f.x1 ? f.x + f.dir * 280 : to, f.x0, f.x1);
          this.burst('seeker', f.x, f.y - 45, 16);
          f.cd = 0.4;
        }
        // Frogs leap toward the player across surfaces.
        if (ai === 'hop' && f.st === 'walk' && f.hopCd <= 0 && (Math.abs(dy) > 40 || ax > 150)) {
          let leap = this.frogLeap(f);
          f.hopCd = (0.9 + Math.random() * 0.5) / this.mode.speed;
          if (leap && !this.arcLanding(f.x, f.y, leap.vx, leap.vy, 1900)) leap = null;
          if (leap) { f.edge = 0.38; f.edgePlan = leap; f.dir = leap.vx < 0 ? -1 : 1; }
        }
      } else {
        mv = ai === 'hop' ? 0 : 0.45;
        if (f.unstickT > 0) { f.dir = f.unstickDir; f.wait = 0; }
        else if (f.x <= f.x0 + 4) { f.dir = 1; f.wait = 0.6; }
        else if (f.x >= f.x1 - 4) { f.dir = -1; f.wait = 0.6; }
        else if (f.wait > 0) { f.wait -= dt; mv = 0; }
        else if (Math.random() < dt * 0.25 && f.x > f.x0 + 30 && f.x < f.x1 - 30) f.dir *= -1;
      }
      const chase = hunt && mv > 0 ? 1.14 + heat * 0.42 : 1;
      if (wings) {
        let hy = f.home + Math.sin(this.clock * 2.2 + f.ph * 9) * 26;
        if (hunt) {
          // Flyers pursue in the air, staying clear of the floor and ledges.
          const ty = Phaser.Math.Clamp(p.y - 46, 240, this.floorAt(f.x, 1) - 60);
          hy = ty + Math.sin(this.clock * 2.2 + f.ph * 9) * 14;
          // Swoop: every few seconds a hunting flyer dives down to the player's height, then climbs back.
          const cyc = (this.clock * 0.3 + f.ph) % 1;
          if (ax < 340 && cyc > 0.7) hy = Math.min(this.floorAt(f.x, 1) - 30, p.y - 30 + (cyc - 0.7) * 60);
        }
        f.y += (hy - f.y) * dt * (hunt ? 2.2 : 3);
        f.x = Phaser.Math.Clamp(f.x + f.dir * mv * D.speed * chase * this.mode.speed * dt, f.x0, f.x1);
        for (const q of this.L.plats) if (f.x > q[0] - 16 && f.x < q[0] + q[2] + 16 && f.y > q[1] - 50 && f.y < q[1] + 44) f.y += ((f.y > q[1] - 4 ? q[1] + 50 : q[1] - 56) - f.y) * Math.min(1, dt * 6);
      } else if (mv !== 0) {
        const step = f.dir * mv * D.speed * chase * this.mode.speed * dt;
        const nx = f.x + step;
        const beforeX = f.x;
        const q = this.surfaceOf(f);
        if (!hunt || !q) {
          if (q && (f.x < f.x0 - 4 || f.x > f.x1 + 4)) {
            const inward = f.x < f.x0 ? 1 : -1;
            f.dir = inward;
            f.x = Phaser.Math.Clamp(f.x + inward * Math.abs(step), q.a + 4, q.b - 4);
          } else {
            const clamped = Phaser.Math.Clamp(nx, f.x0, f.x1);
            if (q && clamped < f.x && clamped <= q.a + 3) f.dir = 1;
            else if (q && clamped > f.x && clamped >= q.b - 3) f.dir = -1;
            else f.x = clamped;
          }
        } else if (nx > q.a + 8 && nx < q.b - 8) {
          f.x = nx;
        } else {
          const dir = step > 0 ? 1 : -1;
          const seam = this.slabs.find((z) => z !== q && Math.abs(z.y - q.y) < 3 && (dir > 0 ? z.a <= q.b + 2 && z.b > q.b + 8 : z.b >= q.a - 2 && z.a < q.a - 8));
          const up = this.stepUpTarget(f, dir);
          if (seam && !this.onThorns(dir > 0 ? seam.a + 6 : seam.b - 6, seam.y)) {
            f.x = Phaser.Math.Clamp(dir > 0 ? Math.max(nx, seam.a + 6) : Math.min(nx, seam.b - 6), seam.a + 4, seam.b - 4);
            this.adoptSurface(f, seam);
          } else if (up) {
            f.x = Phaser.Math.Clamp(nx + dir * 14, up.a + 8, up.b - 8);
            this.adoptSurface(f, up);
          } else {
            f.x = dir > 0 ? Math.max(f.x, Math.min(nx, q.b - 8)) : Math.min(f.x, Math.max(nx, q.a + 8));
            f.flank = 0;
            if (f.edgeCd <= 0) {
              const plan = this.stepDownPlan(f, dir, hunt && f.pitAway !== 0 && Math.abs(p.x - f.x) > 220);
              if (plan) { f.edge = 0.34; f.edgePlan = plan; }
              else { f.edgeCd = 0.6; f.dir = -dir; f.pitAway = -dir; f.pitEdge = dir > 0 ? q.b : q.a; f.unstickT = 0; }
            } else {
              f.dir = -dir; f.pitAway = -dir; f.pitEdge = dir > 0 ? q.b : q.a; f.unstickT = 0;
            }
          }
        }
        if (!wings) this.makeWay(f, beforeX);
      } else if (ai === 'hop' && hunt) {
        this.separate(f);
      }
      f.ph = (f.ph + dt * (wings ? 4 : ai === 'hop' ? 0.8 : Math.abs(mv) * 1.7 * (D.speed / 80) + (mv ? 0.2 : 0))) % 1;
    } else if (f.st === 'wind') {
      if (wings) f.ph = (f.ph + dt * 7) % 1;
      if (f.tm <= 0) { f.st = 'hit'; f.tm = 0.3; this.strike(f, dx, dy); }
    } else if (f.st === 'hit') {
      if (f.vx || f.vy) {
        if (ai === 'hop') {
          // Attack hop: a real arc that can land on another surface.
          const oldY = f.y;
          f.vy += 1900 * dt;
          f.x = Phaser.Math.Clamp(f.x + f.vx * dt, 30, this.L.length - 30);
          f.y += f.vy * dt;
          let landed = false;
          if (f.vy >= 0) {
            let on: Slab | null = null;
            for (const s of this.slabs) if (f.x + 10 > s.a && f.x - 10 < s.b && oldY <= s.y + 6 && f.y >= s.y && (!on || s.y < on.y)) on = s;
            if (on && (on.y >= f.home - 4 || f.y >= on.y)) { this.adoptSurface(f, on); landed = true; }
          }
          if (!landed && f.y > f.home + 300) { f.x = f.safeX; f.y = f.safeY; f.home = f.safeY; landed = true; }
          if (landed) {
            if (f.y !== f.home) f.y = f.home;
            f.vx = 0; f.vy = 0; f.tm = 0; this.burst('dust', f.x, f.y, 6);
          }
        } else {
          f.x = Phaser.Math.Clamp(f.x + f.vx * dt, f.x0, f.x1);
          f.y += f.vy * dt;
          if (wings) f.y = Math.min(f.y, this.floorAt(f.x, 1) - 4);
        }
        if (!f.hitDone && ax < D.w * 0.5 + (ai === 'charge' ? 52 : ai === 'hop' ? 14 : 34) && Math.abs(dy) < 74 && dx * f.dir > -20) { f.hitDone = true; this.hurtPlayer(D.dmg, f.x); }
      }
      if (f.tm <= 0) {
        if (ai === 'hop' && (f.y < f.home - 2 || !this.slabs.some((q) => f.x >= q.a - 3 && f.x <= q.b + 3 && Math.abs(q.y - f.y) < 4))) { f.air = true; f.leaveY = Math.min(f.y, f.home); }
        else if (!wings) f.y = f.home;
        f.st = 'walk'; f.cd = D.cd * (0.84 - heat * 0.30) * (0.92 + Math.random() * 0.2) * (ai === 'lob' || ai === 'aim' || ai === 'fan' || ai === 'flyshoot' ? 0.8 * this.mode.shooterCd : 1); if (!f.air) { f.vx = 0; f.vy = 0; }
      }
    }
    if (alive && ax < D.w * 0.42 + 12 && p.y > f.y - D.h * 0.8 && p.y - 80 < f.y) this.hurtPlayer(Math.round(D.dmg * 0.6), f.x);
    this.antiStuck(f, dt);
    this.paint(f);
  }

  /** If a walker tries to move but its x barely changes for about a second, turn it around. */
  /** Attack slots: at most 3 regular enemies near the player wind up or strike at once; extra wind-ups stand down. */
  private capAttackers(): void {
    const p = this.p;
    const busy = this.foes.filter((o) => !o.dead && o.d.ai !== 'boss' && o.stone <= 0 && (o.st === 'wind' || o.st === 'hit') && Math.abs(o.x - p.x) < 760);
    if (busy.length <= this.mode.attackSlots) return;
    const winding = busy.filter((o) => o.st === 'wind' && !o.hitDone).sort((a, b) => b.tm - a.tm);
    let over = busy.length - this.mode.attackSlots;
    for (const o of winding) {
      if (over <= 0) break;
      o.st = 'walk';
      o.cd = Math.max(o.cd, 0.5);
      over--;
    }
    // Active attacks can come into range together; cancel any excess ones.
    for (const o of busy.slice().reverse()) {
      if (over <= 0) break;
      if (o.st !== 'wind' && o.st !== 'hit') continue;
      if (!this.wings(o) && !o.air && (Math.abs(o.y - o.home) > 2 || !this.slabs.some((q) => o.x >= q.a - 3 && o.x <= q.b + 3 && Math.abs(q.y - o.y) < 4))) {
        this.launch(o, o.vx, o.vy);
      } else {
        o.vx = 0;
        o.vy = 0;
      }
      o.st = 'walk';
      o.hitDone = true;
      o.cd = Math.max(o.cd, 0.8);
      over--;
    }
  }

  private recovery = new WeakMap<Foe, { x: number; y: number; t: number; active: number; dir: number; committed: number; movedAt: number }>();

  /** After separation, move a stalled enemy and its nearby crowd together into open, safe ground. */
  private recoverStuck(dt: number, real: number): void {
    const p = this.p;
    const ground = (e: Foe, x: number): boolean => {
      if (!this.slabs.some((q) => Math.abs(q.y - e.y) < 3 && x >= q.a + 4 && x <= q.b - 4)) return false;
      if (this.onThorns(x, e.y) && !this.onThorns(e.x, e.y)) return false;
      return !this.slabs.some((q) => q.solid && x > q.a + 4 && x < q.b - 4 && e.y > q.y + 12 && e.y - e.d.h < q.y + 200);
    };
    const mobile = (e: Foe): boolean => !e.dead && e.d.ai !== 'boss' && !this.wings(e) && !e.air && !e.stoneFall && e.stone <= 0 && e.st === 'walk' && e.edge <= 0;
    const crowd = (f: Foe): Foe[] => {
      if (this.wings(f)) return [f];
      const group = [f];
      for (let i = 0; i < group.length; i++) {
        const cur = group[i];
        for (const o of this.foes) {
          if (group.includes(o) || !mobile(o) || Math.abs(o.y - f.y) > 8) continue;
          if (Math.abs(o.x - cur.x) < 82) group.push(o);
        }
      }
      return group;
    };
    const room = (group: Foe[], dir: number): number => {
      let available = 0;
      for (let d = 4; d <= 80; d += 4) {
        const ok = group.every((e) => {
          const x = e.x + dir * d;
          if (this.wings(e)) return x >= 30 && x <= this.L.length - 30;
          if (!ground(e, x)) return false;
          // Do not push into petrified or sleeping enemies, or bosses.
          return !this.foes.some((o) => !o.dead && !group.includes(o) && !this.wings(o) && !o.air && Math.abs(o.y - e.y) < 12 &&
            (o.stone > 0 || o.st === 'sleep' || o.d.ai === 'boss') && (o.x - e.x) * dir >= 0 && Math.abs(o.x - x) < 36 && Math.abs(o.x - x) < Math.abs(o.x - e.x));
        });
        if (!ok) break;
        available = d;
      }
      return available;
    };
    const processed = new Set<Foe>();
    for (const f of this.foes) {
      if (f.dead || f.d.ai === 'boss') continue;
      const wings = this.wings(f);
      const ranged = f.d.ai === 'lob' || f.d.ai === 'aim' || f.d.ai === 'fan';
      const ax = Math.abs(p.x - f.x);
      let wants = true;
      if (f.seen && f.lost < 3.2) {
        if (wings) wants = ax > (f.d.ai === 'fly' ? 190 : 300);
        else if (ranged) wants = ax < 210 || ax > f.d.range * 0.78 || Math.abs(p.y - f.y) > 36;
        else wants = ax > f.d.range * 0.62 || Math.abs(p.y - f.y) > 36;
      }
      let h = this.recovery.get(f);
      if (!h) {
        h = { x: f.x, y: f.y, t: 0, active: 0, dir: -f.dir || 1, committed: f.x, movedAt: -1 };
        this.recovery.set(f, h);
      }
      const eligible = wants && f.d.ai !== 'hop' && mobile(f) !== false && f.stone <= 0 && f.daze <= 0 && !f.air && !f.stoneFall && f.st === 'walk' && f.edge <= 0 && f.wait <= 0 && ax < 1300 * this.mode.detection;
      if (!eligible && !(h.active > 0 && (mobile(f) || (wings && f.st === 'walk' && f.stone <= 0)))) {
        h.x = f.x; h.y = f.y; h.t = 0; h.active = 0;
        continue;
      }
      if (eligible) {
        h.t += real;
        if (Math.hypot(f.x - h.x, f.y - h.y) > 16) { h.x = f.x; h.y = f.y; h.t = 0; }
      } else {
        h.x = f.x; h.y = f.y; h.t = 0;
      }
      if (eligible && h.t >= 0.65 && h.active <= 0) {
        let group = crowd(f);
        const preferred = f.pitAway || -f.dir || 1;
        let dir = preferred;
        let leftRoom = room(group, -1), rightRoom = room(group, 1);
        const score = (d: number): number => d < 0 ? leftRoom : rightRoom;
        if (score(-preferred) > score(preferred)) dir = -preferred;
        if (f.pitAway !== 0 && score(f.pitAway) >= 24) dir = f.pitAway;
        // A very large crowd may fill its platform; let this enemy slip through it as a last resort.
        const individual = room([f], -1) > 0 || room([f], 1) > 0;
        if (score(dir) < 20 && individual) {
          group = [f];
          dir = room(group, preferred) >= room(group, -preferred) ? preferred : -preferred;
        }
        // Preserve an existing recovery direction if part of this crowd is already moving.
        const existing = group.find((o) => o !== f && (this.recovery.get(o)?.active ?? 0) > 0);
        if (existing) {
          const ed = this.recovery.get(existing)!.dir;
          if (room(group, ed) >= 20) dir = ed;
        }
        // Confined between hazards, such as thorns and a pit: leap to a safe spot on the same surface.
        if (!wings && Math.max(room([f], -1), room([f], 1)) < 24) {
          const candidates: number[] = [];
          for (let d = 48; d <= 480; d += 16) {
            const dirs = p.x < f.x ? [-1, 1] : [1, -1];
            for (const d0 of dirs) candidates.push(f.x + d0 * d);
          }
          let escaped = false;
          for (const target of candidates) {
            if (!ground(f, target)) continue;
            const dirTo = Math.sign(target - f.x);
            let supported = true;
            for (let x = f.x + dirTo * 12; (target - x) * dirTo > 0; x += dirTo * 12) {
              if (!this.slabs.some((q) => Math.abs(q.y - f.y) < 3 && x >= q.a && x <= q.b)) { supported = false; break; }
            }
            if (!supported) continue;
            if (this.foes.some((o) => o !== f && !o.dead && !this.wings(o) && Math.abs(o.y - f.y) < 12 && Math.abs(o.x - target) < 40)) continue;
            const distance = Math.abs(target - f.x);
            const duration = Math.max(0.64, distance / 400);
            if (duration > 0.9) continue;
            const initialVy = -2000 * duration / 2;
            const vx = (target - f.x) / duration;
            let x = f.x, y = f.y, vy = initialVy;
            let landed: Slab | null = null;
            let blocked = false;
            for (let i = 0; i < 120; i++) {
              const step = 1 / 60;
              const oldY = y;
              vy += 2000 * step;
              x += vx * step;
              y += vy * step;
              if (this.slabs.some((q) => q.solid && x > q.a + 4 && x < q.b - 4 && q.y < f.y - 12 && y > q.y + 12)) { blocked = true; break; }
              if (vy >= 0) {
                for (const q of this.slabs) if (x + 10 > q.a && x - 10 < q.b && oldY <= q.y + 6 && y >= q.y && (!landed || q.y < landed.y)) landed = q;
                if (landed) break;
              }
            }
            if (blocked || !landed || Math.abs(landed.y - f.y) > 3 || this.onThorns(x, landed.y) || Math.abs(x - f.x) < 40) continue;
            this.launch(f, vx, initialVy);
            f.dir = dirTo;
            f.pitAway = 0;
            f.unstickT = 0;
            f.flank = 0;
            f.edgeCd = 0.8;
            h.active = 0;
            escaped = true;
            break;
          }
          if (escaped) continue;
        }
        for (const e of group) {
          let r = this.recovery.get(e);
          if (!r) {
            r = { x: e.x, y: e.y, t: 0, active: 0, dir, committed: e.x, movedAt: -1 };
            this.recovery.set(e, r);
          }
          r.active = 0.55;
          r.dir = dir;
          r.committed = e.x;
          e.dir = dir;
          e.unstickDir = dir;
          e.unstickT = 0.65;
          e.flank = 0;
        }
      }
    }

    // Apply committed movement now, after all detection, so groups move only once per frame.
    for (const f of this.foes) {
      if (f.dead || processed.has(f)) continue;
      const h = this.recovery.get(f);
      if (!h || h.active <= 0) continue;
      const dir = h.dir;
      const group: Foe[] = [f];
      for (let i = 0; i < group.length; i++) {
        const cur = group[i];
        if (this.wings(f)) break;
        for (const o of this.foes) {
          if (group.includes(o) || processed.has(o) || !mobile(o) || Math.abs(o.y - f.y) > 8) continue;
          const r = this.recovery.get(o);
          if (r && r.active > 0 && r.dir === dir && Math.abs(r.committed - h.committed) < 2000 && Math.abs(o.x - cur.x) < 100) group.push(o);
        }
      }
      const delta = Math.max(100 * dt, 100 * real * 0.5);
      const desired = group.map((e) => {
        const r = this.recovery.get(e)!;
        const next = r.committed + dir * delta;
        // Keep any additional progress made by normal walking in the same direction.
        return (e.x - next) * dir > 0 ? e.x : next;
      });
      const free = group.every((e, i) => {
        const x = desired[i];
        return this.wings(e) ? x >= 30 && x <= this.L.length - 30 : ground(e, x);
      });
      group.forEach((e, i) => {
        processed.add(e);
        const r = this.recovery.get(e)!;
        if (free) {
          e.x = desired[i];
          e.x0 = Math.min(e.x0, e.x);
          e.x1 = Math.max(e.x1, e.x);
          this.paint(e);
          r.committed = e.x;
          e.dir = dir;
          r.active -= real;
        } else {
          r.active = 0;
          r.committed = e.x;
        }
      });
    }
  }

  /** A walking enemy pushes allies ahead of it when there is safe room, avoiding a standstill. */
  private makeWay(f: Foe, beforeX: number): void {
    if (f.air || Math.abs(f.x - beforeX) < 0.001) return;
    const dir = Math.sign(f.x - beforeX);
    if (this.onThorns(f.x, f.y) && !this.onThorns(beforeX, f.y)) {
      f.x = beforeX;
      f.dir = -dir;
      f.unstickDir = -dir;
      f.unstickT = 1;
      f.flank = 0;
      return;
    }
    const saved: [Foe, number][] = [];
    let lead = f;
    for (let n = 0; n < this.foes.length; n++) {
      const cur = lead;
      const o = this.foes
        .filter((z) => z !== cur && z !== f && !z.dead && z.d.ai !== 'boss' && !this.wings(z) && !z.air && Math.abs(z.y - cur.y) < 12 &&
          (z.x - beforeX) * dir >= 0 && (z.x - cur.x) * dir >= -1 && Math.abs(z.x - cur.x) < 58)
        .sort((a, b) => (a.x - b.x) * dir)[0];
      if (!o) return;
      if (saved.some(([z]) => z === o)) break;
      const target = cur.x + dir * 58;
      if (o.stone > 0 || o.st === 'sleep' || !this.safeGround(target, o.y) || (o.d.ai === 'hop' && o.st === 'hit')) {
        for (let k = saved.length - 1; k >= 0; k--) saved[k][0].x = saved[k][1];
        return;
      }
      saved.push([o, o.x]);
      o.x = target;
      lead = o;
    }
  }

  /** Supported position on the same level, including across seams, and clear of thorns. */
  private safeGround(x: number, y: number): boolean {
    const support = (xx: number): boolean => this.slabs.some((q) => Math.abs(q.y - y) < 3 && xx >= q.a && xx <= q.b);
    return support(x) && support(x - 4) && support(x + 4) && !this.onThorns(x, y);
  }

  /** Separate grounded enemies in every active state, and keep enemies out of solid ground. */
  private settleFoes(dt: number): void {
    const movable = (f: Foe): boolean => !f.dead && f.d.ai !== 'boss' && !this.wings(f) && !f.air && !f.stoneFall && f.stone <= 0 && f.st !== 'sleep' && !(f.d.ai === 'hop' && f.st === 'hit') && Math.abs(f.y - f.home) < 4;

    for (const f of this.foes) {
      if (f.dead || f.d.ai === 'boss' || this.wings(f) || f.stoneFall) continue;
      const wall = this.slabs.find((q) => q.solid && f.x > q.a + 4 && f.x < q.b - 4 && f.y > q.y + 12 && f.y - f.d.h < q.y + 200);
      if (wall) {
        if (f.y - wall.y <= 140) {
          this.adoptSurface(f, wall);
        } else {
          f.x = f.safeX; f.y = f.safeY; f.home = f.safeY;
        }
        f.air = false; f.vx = 0; f.vy = 0;
        if (f.st === 'hit') f.st = 'walk';
        f.spr.setPosition(f.x, f.y);
      }
    }

    const fs = this.foes.filter((f) => !f.dead && f.d.ai !== 'boss' && !this.wings(f) && !f.air && !f.stoneFall && !(f.d.ai === 'hop' && f.st === 'hit'));
    const changed = new Set<Foe>();
    const tryMove = (e: Foe, amount: number): number => {
      if (Math.abs(amount) < 0.001) return 0;
      const nx = e.x + amount;
      if (!this.safeGround(nx, e.y)) return 0;
      e.x = nx;
      changed.add(e);
      return Math.abs(amount);
    };
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < fs.length; i++) {
        const f = fs[i];
        for (let j = i + 1; j < fs.length; j++) {
          const o = fs[j];
          if (Math.abs(f.y - o.y) > 12) continue;
          const d = f.x - o.x;
          const min = 64;
          if (Math.abs(d) >= min) continue;
          const fm = movable(f), om = movable(o);
          if (!fm && !om) continue;
          const sign = d === 0 ? -1 : Math.sign(d);
          const need = Math.min(min - Math.abs(d), Math.max(4, 480 * dt));
          const share = fm && om ? need / 2 : need;
          const m1 = fm ? tryMove(f, sign * share) : 0;
          const m2 = om ? tryMove(o, -sign * share) : 0;
          let left = need - m1 - m2;
          if (left > 0.01 && fm && m1 > 0) left -= tryMove(f, sign * left);
          if (left > 0.01 && om && m2 > 0) left -= tryMove(o, -sign * left);
        }
      }
    }
    for (const e of changed) {
      const q = this.surfaceOf(e);
      if (q && (e.x < e.x0 - 4 || e.x > e.x1 + 4)) {
        e.x0 = Math.min(e.x0, e.x);
        e.x1 = Math.max(e.x1, e.x);
      }
      this.paint(e);
    }
  }

  /** If a walker tries to move but its x barely changes for about a second, turn it around. */
  private antiStuck(f: Foe, dt: number): void {
    if (f.unstickT > 0) f.unstickT = Math.max(0, f.unstickT - dt);
    const wings = this.wings(f);
    const walking = f.st === 'walk' && f.stone <= 0 && f.daze <= 0 && !f.air && f.edge <= 0 && f.wait <= 0 && f.d.ai !== 'hop' && f.d.ai !== 'boss';
    if (!walking) {
      if (f.st !== 'walk' || f.air) { f.stuckT = 0; f.stuckX = f.x; }
      return;
    }
    const p = this.p;
    const ax = Math.abs(p.x - f.x);
    const ranged = f.d.ai === 'lob' || f.d.ai === 'aim' || f.d.ai === 'fan';
    const hunting = f.seen && f.lost < 3.2;
    let wants = true;
    if (hunting) {
      if (wings) wants = ax > (f.d.ai === 'fly' ? 190 : 300);
      else if (ranged) wants = ax < 210 || ax > f.d.range * 0.78 || Math.abs(p.y - f.y) > 36;
      else wants = ax > f.d.range * 0.62 || Math.abs(p.y - f.y) > 36;
    }
    if (!wants) { f.stuckT = 0; f.stuckX = f.x; return; }
    if (Math.abs(f.x - f.stuckX) > 12) { f.stuckT = 0; f.stuckX = f.x; return; }
    f.stuckT += dt;
    if (f.stuckT < 0.75) return;

    const room = (dir: number): number => {
      let r = 0;
      for (let d = 12; d <= 180; d += 12) {
        const x = f.x + dir * d;
        if (wings ? x < f.x0 || x > f.x1 : !this.safeGround(x, f.y)) break;
        r = d;
      }
      return r;
    };
    const left = room(-1), right = room(1);
    let dir = -f.dir;
    if (f.unstickT > 0) dir = f.unstickDir;
    if (f.pitAway !== 0 && (f.pitAway < 0 ? left : right) >= 24) dir = f.pitAway;
    const chosen = dir < 0 ? left : right;
    const other = dir < 0 ? right : left;
    if (chosen < 36 && other > chosen) dir = -dir;
    f.dir = dir;
    f.unstickDir = dir;
    f.unstickT = 1.0;
    f.flank = 0;
    f.pitAway = 0;
    f.edge = 0;
    f.edgePlan = null;
    f.edgeCd = 0;
    f.wait = 0;
    if (!hunting && !wings) {
      const q = this.surfaceOf(f);
      if (q) {
        f.x0 = Math.max(q.a + 8, Math.min(f.x0, f.x - 80));
        f.x1 = Math.min(q.b - 8, Math.max(f.x1, f.x + 80));
        if (f.x0 > f.x || f.x1 < f.x) { f.x0 = q.a + 4; f.x1 = q.b - 4; }
      }
    }
    f.stuckT = 0;
    f.stuckX = f.x;
  }

  private strike(f: Foe, dx: number, dy: number): void {
    const D = f.d;
    const hx = f.x + f.dir * 26;
    const hy = f.y - D.h * 0.55;
    const l = Math.hypot(dx, dy) || 1;
    switch (D.ai) {
      case 'melee': f.vx = f.dir * 330; f.tm = 0.26; break;
      case 'shield': f.vx = f.dir * 260; f.tm = 0.28; break;
      case 'charge': f.vx = f.dir * 560; f.tm = 0.46; this.burst('dust', f.x, f.y, 8); break;
      case 'fly': f.vx = (dx / l) * 420; f.vy = ((dy - 30) / l) * 420; f.tm = 0.7; break;
      case 'flyshoot': for (const a of [-0.14, 0.14]) { const b = Math.atan2(dy - 20, dx) + a; this.fire('petal', f.x + f.dir * 14, f.y - 26, Math.cos(b) * 330, Math.sin(b) * 330, D.dmg, 2); } sfx('seeker'); break;
      case 'hop': {
          // Attack hop toward the player, shortened if the full hop would come down in a pit.
          f.vy = -740; f.tm = 1.2;
          const want = Phaser.Math.Clamp(dx / 0.78, -430, 430);
          f.vx = 0;
          for (const k of [1, 0.8, 0.6, 0.45, 0.3, 0.15, 0]) {
            if (this.arcLanding(f.x, f.y, want * k, -740, 1900)) { f.vx = want * k; break; }
          }
          break;
        } this.burst('dust', f.x, f.y, 8); sfx('jump'); break;
      case 'slam':
        sfx('slam');
        this.shake(180, 0.006);
        this.burst('dust', f.x + f.dir * 40, f.y, 16);
        this.fire('shock', f.x + f.dir * 48, f.y + 2, f.dir * 300, 0, D.dmg, 0.8);
        this.fire('shock', f.x - f.dir * 48, f.y + 2, -f.dir * 300, 0, D.dmg, 0.5);
        f.tm = 0.5;
        break;
      case 'lob': {
        const t = Phaser.Math.Clamp(Math.abs(dx) / 430, 0.45, 1.25);
        for (const k of f.t === 'witch' ? [0.82, 1.2] : [1]) this.fire(f.t === 'witch' ? 'bubble' : 'spore', hx, hy, (dx * k) / t, (dy + 5) / t - 0.5 * 720 * t, D.dmg, 2.6, 720);
        break;
      }
      case 'aim': {
        const bow = f.t === 'canopy';
        const v = bow ? 520 : 310;
        this.fire(bow ? 'arrow' : 'flame', hx + f.dir * 8, f.y - (bow ? 40 : 62), (dx / l) * v, ((dy + (bow ? -8 : 14)) / l) * v, D.dmg, bow ? 1.7 : 2.4);
        break;
      }
      case 'fan': for (const a of [-0.2, 0, 0.2]) {
        const b = Math.atan2(dy + 40, dx) + a;
        this.fire('crystal', hx, f.y - 76, Math.cos(b) * 350, Math.sin(b) * 350, D.dmg, 1.9);
        }
        sfx('seeker');
        break;
    }
  }

  private paint(f: Foe): void {
    const s = f.spr;
    const hov = this.hover(f);
    const jx = f.d.ai === 'boss' && f.slow > 0 ? Math.sin(this.clock * 62) * 4.5 : 0;
    s.setPosition(f.x + jx, f.y - hov);
    s.setFlipX(f.dir < 0);
    const inf = SHEETS[f.t];
    s.setOrigin(f.dir < 0 ? 1 - inf.ox : inf.ox, inf.oy);
    if (f.d.ai !== 'boss') s.setFrame(f.air ? 'hit' : f.st === 'walk' ? 'walk' + Math.floor(f.ph * 6) : f.st);
    if (f.flash > 0) s.setTintFill(0xffffff);
    else if ((f.st === 'wind' || f.edge > 0) && Math.sin(this.clock * 34) > 0) s.setTint(0xffa08a);
    else if (f.slow > 0) s.setTint(0x9fb8b0);
    else s.clearTint();
  }

  private endOrb(o: Orb, foe: Foe | null): void {
    o.life = 0;
    const k = o.d.id;
    if (k === 'nova') {
      sfx('boom');
      this.shake(200, 0.007);
      this.ring(o.x, o.y, 165, 0xff2a3a, 420);
      this.burst('nova', o.x, o.y, 34);
      for (const f of this.foes) if (!f.dead && Math.abs(f.x - o.x) < 150 + f.d.w * 0.4 && Math.abs(f.y - f.d.h / 2 - o.y) < 130 + f.d.h * 0.4) this.hurtFoe(f, o.dmg * (f === foe ? 1 : 0.8), Math.sign(o.vx), 'aoe', k);
    } else {
      this.burst(k, o.x, o.y, 10);
      if (foe) this.hurtFoe(foe, o.dmg, Math.sign(o.vx), 'orb', k);
    }
  }

  private stepOrbs(dt: number): void {
    for (const o of this.orbs) {
      if (o.d.id === 'seeker') {
        let t: Foe | null = null;
        let best = 720;
        for (const f of this.foes) {
          const q = Math.hypot(f.x - o.x, f.y - f.d.h / 2 - o.y);
          if (!f.dead && q < best) { best = q; t = f; }
        }
        if (t) {
          const want = Math.atan2(t.y - t.d.h / 2 - o.y, t.x - o.x);
          const a = Phaser.Math.Angle.RotateTo(Math.atan2(o.vy, o.vx), want, 8.5 * dt);
          o.vx = Math.cos(a) * o.d.speed;
          o.vy = Math.sin(a) * o.d.speed;
        }
      }
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.life -= dt;
      if (Math.random() < (o.d.id === 'nova' ? 0.9 : 0.55)) this.burst(o.d.id, o.x, o.y, 1);
      const w = 1 + Math.sin(this.clock * 40) * 0.12;
      o.core.setPosition(o.x, o.y);
      o.halo.setPosition(o.x, o.y).setAlpha((o.d.id === 'seeker' ? 0.5 : 0.75) * w);
      const rad = o.d.id === 'nova' ? 18 : 10;
      for (const f of this.foes) {
        if (f.dead) continue;
        // Her wings are wider than her body, and her drawn sprite floats slightly above her feet.
        const fairy = f.t === 'nightbloom';
        const half = f.d.w / 2 + rad + (fairy ? 14 : 0);
        const top = f.y - f.d.h - rad - (fairy ? this.hover(f) : 0);
        if (Math.abs(f.x - o.x) < half && o.y > top && o.y < f.y + rad) { this.endOrb(o, f); break; }
      }
      if (o.life > 0 && this.solid(o.x, o.y)) this.endOrb(o, null);
      else if (o.life <= 0 && o.life > -1 && o.d.id === 'nova' && o.core.active && o.life + dt > 0 && !this.solid(o.x, o.y)) this.burst('nova', o.x, o.y, 6);
      if (o.life <= 0) { o.core.destroy(); o.halo.destroy(); }
    }
    this.orbs = this.orbs.filter((o) => o.life > 0);
  }

  private stepCurses(dt: number): void {
    for (const c of this.curses) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.life -= dt;
      c.spr.setPosition(c.x, c.y - (c.wave ? 6 : 0));
      if (c.wave) c.spr.setAlpha(Math.min(1, c.life * 4)).setScale((0.62 + (0.72 - c.life) * 0.75) * Math.sign(c.vx), 0.62 + (0.72 - c.life) * 0.75);
      this.burst('curse', c.x, c.y + (c.wave ? (Math.random() - 0.5) * 120 : 0), 1);
      const rx = c.wave ? 24 : 12;
      const ry = c.wave ? 92 : 14;
      for (const f of this.foes) {
        if (f.dead || c.hit.has(f)) continue;
        if (Math.abs(f.x - c.x) < f.d.w / 2 + rx && c.y + ry > f.y - f.d.h && c.y - ry < f.y) {
          if (f.stone > 0) { if (!c.wave) continue; c.hit.add(f); continue; }
          c.hit.add(f);
          this.petrify(f);
          if (!c.wave) { c.life = 0; break; }
        }
      }
      if (!c.wave && this.solid(c.x, c.y)) { this.burst('curse', c.x, c.y, 10); c.life = 0; }
      if (c.life <= 0) c.spr.destroy();
    }
    this.curses = this.curses.filter((c) => c.life > 0);
  }

  private stepShots(dt: number): void {
    for (const s of this.shots) {
      s.vy += s.g * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.kind === 'shock') {
        s.spr.setAlpha(Math.min(1, s.life * 3)).setScale(0.6, 0.6 + Math.sin(this.clock * 30) * 0.08);
        if (Math.random() < 0.4) this.burst('dust', s.x, s.y - 4, 1);
        if (Math.abs(s.x - this.p.x) < 34 && this.p.y > s.y - 26 && this.p.y < s.y + 40) this.hurtPlayer(s.dmg, s.x);
        if (this.floorAt(s.x, s.floor - 6) > s.floor + 8) s.life = 0;
      } else {
        if (s.kind === 'crystal' || s.kind === 'spore' || s.kind === 'arrow' || s.kind === 'petal') s.spr.setRotation(Math.atan2(s.vy, s.vx));
        if (s.kind === 'flame' && Math.random() < 0.5) this.burst('ember', s.x, s.y, 1);
        if (this.near(s.x, s.y, s.r)) { this.hurtPlayer(s.dmg, s.x); s.life = 0; }
        if (this.solid(s.x, s.y)) { this.burst(s.kind === 'crystal' ? 'seeker' : s.kind === 'flame' ? 'ember' : 'leaf', s.x, s.y, 7); s.life = 0; }
      }
      s.spr.setPosition(s.x, s.y);
      if (s.life <= 0) s.spr.destroy();
    }
    this.shots = this.shots.filter((s) => s.life > 0);
  }

  private stepLoot(dt: number): void {
    const p = this.p;
    for (const l of this.loot) {
      l.age += dt;
      const dx = p.x - l.x;
      const dy = p.y - 45 - l.y;
      const d = Math.hypot(dx, dy);
      if (l.kind === 'heart') {
        if (!l.still) {
          l.vy += 900 * dt;
          l.x += l.vx * dt * 0.4;
          l.y += l.vy * dt;
          const g = this.floorAt(l.x, Math.min(l.y - 8, 758)) - 12;
          if (l.y > g && g < 2000) { l.y = g; l.vy = 0; l.vx = 0; }
        }
        if (d < 52 && p.hp < maxHp() && !this.over) {
          p.hp = Math.min(maxHp(), p.hp + 30);
          this.popup('+30', p.x, p.y - 120, '#8affa8', 26);
          sfx('heal');
          l.n = 0;
        }
      } else if (l.still) {
        if (d < 62) l.n = -1;
      } else if (l.age < 0.42) {
        l.vy += 900 * dt;
        l.x += l.vx * dt;
        l.y += l.vy * dt;
      } else if (this.over !== 'dead') {
        const v = 380 + l.age * 420;
        l.x += (dx / (d || 1)) * v * dt;
        l.y += (dy / (d || 1)) * v * dt;
        if (d < 26) l.n = -Math.abs(l.n);
      }
      if (l.kind === 'shard' && l.n < 0) { G.run.shards += 1; sfx('shard'); this.burst('seeker', l.x, l.y, 3); }
      if (l.kind === 'xp' && l.n < 0) this.gainXp(-l.n);
      l.spr.setPosition(l.x, l.y + (l.still ? Math.sin(this.clock * 3 + l.x * 0.02) * 5 : 0));
      if (l.n <= 0) l.spr.destroy();
    }
    this.loot = this.loot.filter((l) => l.n > 0);
  }

  private stepFx(dt: number): void {
    const p = this.p;
    const c = this.clock;
    // player sprite
    let fr: string;
    const suf = p.wandT > 0 ? 'W' : p.shoot > 0 ? 'C' : '';
    if (p.hurt > 0) fr = 'hurt';
    else if (!p.ground) fr = 'jump' + suf;
    else if (Math.abs(p.vx) > 40) {
      p.run = (p.run + (Math.abs(p.vx) / 285) * dt * 1.9) % 1;
      fr = 'run' + Math.floor(p.run * 8) + suf;
    } else fr = suf ? 'idle' + suf : 'idle' + (Math.floor(c * 5) % 4);
    const inf = SHEETS.player;
    this.spr.setFrame(fr).setPosition(p.x, p.y).setFlipX(p.face < 0).setOrigin(p.face < 0 ? 1 - inf.ox : inf.ox, inf.oy);
    this.spr.setAlpha(p.inv > 0 && this.clock > 1 && Math.sin(c * 42) > 0.1 && !this.over ? 0.35 : 1);
    if (this.over === 'won' && this.L.exit > 0) this.spr.setAlpha(Math.max(0, this.spr.alpha - 0.5));
    const od = ORBS.find((o) => o.id === G.run.orb)!;
    const show = this.over !== 'dead';
    this.handGlow.setVisible(show).setPosition(p.x + p.face * (suf === 'C' ? 26 : 12), p.y - 34).setTint(od.color).setAlpha(0.24 + Math.sin(c * 9) * 0.05 + (p.shoot > 0 ? 0.35 : 0));
    const hasW = show && G.run.hasWand;
    this.wandGlow.setVisible(hasW).setPosition(p.x + p.face * 38, p.y - 62).setAlpha(p.wandT > 0 ? 0.6 : p.wandCd <= 0 ? 0.24 : 0.06);
    if (hasW && p.wandCd <= 0 && Math.random() < 0.1) this.burst('curse', p.x + p.face * 38, p.y - 64, 1);

    // health bars
    const g = this.bars.clear();
    for (const f of this.foes) {
      if (f.dead || f.x < this.sx - 120 || f.x > this.sx + this.view.w + 120) continue;
      const big = f.d.ai === 'boss';
      const w = big ? 150 : Math.max(54, Math.min(76, f.d.w + 10));
      const h = big ? 7 : 8;
      const x = f.x - w / 2;
      const y = this.headY(f) - h - 9;
      const k = Math.max(0, f.hp / f.max);
      const stone = f.stone > 0 || f.slow > 0;
      g.fillStyle(0x04050a, 1).fillRect(x - 3, y - 3, w + 6, h + 6);
      g.fillStyle(stone ? 0xdfe8e4 : 0xf4ead0, 0.9).fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
      g.fillStyle(0x1c0d10, 1).fillRect(x, y, w, h);
      g.fillStyle(0xffffff, 1).fillRect(x, y, w * Math.max(k, f.lag / f.max), h);
      g.fillStyle(stone ? 0x9aa8a4 : k > 0.35 ? 0xf0502a : 0xff2030, 1).fillRect(x, y, w * k, h);
      g.fillStyle(0xffffff, 0.32).fillRect(x, y, w * k, h * 0.34);
      if (f.stone > 0) g.fillStyle(0x04050a, 1).fillRect(x - 3, y + h + 3, w + 6, 5).fillStyle(0x64f2c8, 1).fillRect(x - 1, y + h + 3.5, (w + 2) * Math.min(1, f.stone / stoneTime()), 3);
    }
    const b = this.bolts.clear();
    for (const a of this.arcs) {
      a.t -= dt;
      for (const [lw, col] of [[9, 0x1f8a70], [3, 0xc9fff0]]) {
        b.lineStyle(lw, col, Math.max(0, a.t * 2.5));
        b.beginPath();
        a.pts.forEach((q, i) => (i ? b.lineTo(q[0], q[1]) : b.moveTo(q[0], q[1])));
        b.strokePath();
      }
    }
    this.arcs = this.arcs.filter((a) => a.t > 0);
    for (const t of this.texts) if (t.t > 0) {
      t.t -= dt;
      t.o.y += t.vy * dt;
      t.vy *= 0.95;
      t.o.setAlpha(Math.min(1, t.t * 3.4));
      if (t.t <= 0) t.o.setVisible(false);
    }
    for (const s of this.spores) {
      s.x -= (5 + s.k * 9) * dt;
      s.y -= (6 + s.k * 11) * dt * (this.level === 23 || this.level === FINAL_LEVEL ? 4 : 1);
      const W = this.view.w + 60;
      const x = (((s.x - this.sx * s.k * 0.7) % W) + W) % W - 30;
      const y = ((s.y % this.view.h) + this.view.h) % this.view.h;
      s.o.setPosition(x + Math.sin(c + s.s) * 14, y).setAlpha(0.35 + Math.sin(c * 1.7 + s.s) * 0.35);
    }
    this.water.forEach((q, i) => { q.tilePositionX += dt * (i ? 46 : -26); q.y = 824 + i * 14 + Math.sin(c * 1.3 + i) * 3; });
    for (const f of this.fogs) {
      f.o.x -= f.v * dt;
      const left = f.o.x - this.sx * f.o.scrollFactorX;
      if (left < -520) f.o.x += this.view.w + 1040;
      if (left > this.view.w + 540) f.o.x -= this.view.w + 1040;
    }
    for (const f of this.flames) {
      const n = Math.sin(c * 13 + f.x) * 0.1 + Math.sin(c * 23 + f.x * 2) * 0.07;
      f.o.setScale(f.k * (1 + n), f.k * (1.15 - n)).setAlpha(f.k > 1 ? 0.42 + n : 0.95);
    }
    if (this.portal.length) {
      this.portal[0].setAlpha(0.6 + Math.sin(c * 2) * 0.2);
      this.portal[1].setScale(0.2 + Math.sin(c * 2.6) * 0.02, 0.36 + Math.cos(c * 2.1) * 0.02);
      if (Math.abs(this.L.exit - p.x) < 1000 && Math.random() < 0.25) this.burst('soul', this.L.exit + (Math.random() - 0.5) * 60, this.floorAt(this.L.exit, 0) - 20, 1);
    }
  }

  // ---------- camera ----------
  layout(): void {
    const { w, h, dpr } = Play.dims;
    const H = h;
    const asp = w / H;
    const vh = h < 520 ? 540 : 720;
    this.view.h = asp > 2.5 ? w / 2.5 / (H / vh) : vh;
    const z = (H * dpr) / this.view.h;
    this.view.w = (w * dpr) / z;
    const cam = this.cameras.main;
    cam.setViewport(0, 0, w * dpr, H * dpr);
    cam.setOrigin(0, 0);
    cam.setZoom(z);
    cam.setBackgroundColor('#05070b');
    this.sky.setDisplaySize(this.view.w + 2, this.view.h + 2);
  }

  private camGo(snap: boolean): void {
    const p = this.p;
    const { w, h } = this.view;
    let tx = p.x - w / 2 + p.face * Math.min(110, w * 0.12);
    if (this.boss && !this.boss.dead && w > 900) tx = (p.x * 0.62 + this.boss.x * 0.38) - w / 2;
    tx = w > this.L.length ? (this.L.length - w) / 2 : Phaser.Math.Clamp(tx, 0, this.L.length - w);
    let ty = Phaser.Math.Clamp(p.y - h * 0.68, 0, WORLD_H - h);
    // Nightbloom flies high: lift the view so she and the floor are both on screen
    if (this.boss && this.boss.t === 'nightbloom' && !this.boss.dead) {
      const top = this.boss.y - this.boss.d.h - 36;
      const floor = Math.max(...this.L.ground.map((g) => g[2]));
      ty = Math.min(ty, top);
      ty = Math.max(ty, floor + 24 - h);
      ty = Phaser.Math.Clamp(ty, 0, WORLD_H - h);
    }
    const k = snap ? 1 : 0.085;
    this.sx += (tx - this.sx) * k;
    this.sy += (ty - this.sy) * (snap ? 1 : 0.07);
    this.cameras.main.setScroll(this.sx, this.sy);
  }

  private pushHud(): void {
    const p = this.p;
    ui.hud({ hp: p.hp, max: maxHp(), wand: G.run.hasWand ? Phaser.Math.Clamp(p.wandCd / wandCd(), 0, 1) : 1, wandSec: G.run.hasWand ? Math.max(0, p.wandCd) : 0, orb: Phaser.Math.Clamp(p.orbCd / 0.88, 0, 1), prog: this.L.exit > 0 ? p.x / this.L.exit : -1 });
    if (this.boss && !this.boss.dead && this.def) ui.boss({ name: this.boss.d.name, phases: this.def.phases.length, hp: this.boss.hp / this.boss.max, phase: this.boss.phase, slow: this.boss.slow > 0 });
  }
}
