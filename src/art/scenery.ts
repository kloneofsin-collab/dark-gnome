import type Phaser from 'phaser';
import { levelInWorld, worldOf } from '../data';
import { buildWorld, buildWorldProps, crystals } from './worlds';
import { blob, C, glow, LAYER_W, line, mix, mk, oval, P, PAD, WORLD_H, poly, rgba, Rng, rng, TAU, vgrad } from './util';

export interface Theme {
  world: number;
  skyTop: string;
  skyLow: string;
  moon: string;
  moonX: number;
  mist: string;
  far: string;
  mid: string;
  near: string;
  soil: string;
  moss: string;
  spore: number;
  castle: number; // 0 none, 1 distant, 2 full ramparts
  stone: boolean;
  accent: string;
}

type Look = Omit<Theme, 'world' | 'castle' | 'stone' | 'moonX'>;
/** One base look per world, nudged for each of its four levels. */
const LOOKS: { base: Look; stone?: boolean; days: (Partial<Look> & { moonX: number })[] }[] = [
  { base: { skyTop: '#070b14', skyLow: '#3d5470', moon: '#cfe0f5', mist: '#58718c', far: '#2f4258', mid: '#18242f', near: '#0a1015', soil: '#2a2620', moss: '#5f7433', spore: 0x9fe8ff, accent: '#8fd8ff' }, days: [
    { moonX: 0.3 },
    { moonX: 0.72, skyTop: '#050d0f', skyLow: '#2b5650', moon: '#c9f0d2', mist: '#417068', far: '#23463f', mid: '#122722', near: '#060f0d', soil: '#262119', moss: '#6c8a34', spore: 0xb6ff7a, accent: '#a9f06a' },
    { moonX: 0.5, skyTop: '#0b0a18', skyLow: '#575476', moon: '#e6dcf2', mist: '#66658a', far: '#3e3d5a', mid: '#20202f', near: '#0c0c14', soil: '#2c2830', spore: 0xffc870, accent: '#c8b4ff' },
    { moonX: 0.6, skyTop: '#12060c', skyLow: '#74384a', moon: '#ffb9a0', mist: '#7a4252', far: '#4f2a3a', mid: '#2a1721', near: '#10080d', soil: '#33262a', spore: 0xff8a4a, accent: '#ff8a5a' }] },
  { base: { skyTop: '#04050c', skyLow: '#1c2448', moon: '#a8c4ff', mist: '#34467c', far: '#232d54', mid: '#141a36', near: '#070915', soil: '#2c3350', moss: '#3a9a9a', spore: 0x7ac8ff, accent: '#4a8cff' }, days: [
    { moonX: 0.4 },
    { moonX: 0.6, skyLow: '#33204e', mist: '#553a80', far: '#35245a', mid: '#1f1538', near: '#0c0716', soil: '#372d50', moon: '#d8b0ff', accent: '#a45aff', moss: '#7a5ab8', spore: 0xc89aff },
    { moonX: 0.3, skyLow: '#123a44', mist: '#1f6470', far: '#164450', mid: '#0c2830', near: '#041014', soil: '#23404a', moon: '#a0fff0', accent: '#2ad8c0', moss: '#2f9a80', spore: 0x7affea },
    { moonX: 0.5, skyLow: '#4a1f3c', mist: '#7a3458', far: '#4c2240', mid: '#2a1226', near: '#12060f', soil: '#42293c', moon: '#ffb0d0', accent: '#ff4a90', moss: '#a04a78', spore: 0xff8ac0 }] },
  { base: { skyTop: '#060d09', skyLow: '#4a6238', moon: '#e8f0a8', mist: '#62794a', far: '#3a4f30', mid: '#1d2b1a', near: '#0a110a', soil: '#2e2a1c', moss: '#7d9440', spore: 0xc8ff6a, accent: '#b6ff5a' }, days: [
    { moonX: 0.65 },
    { moonX: 0.35, skyTop: '#04100e', skyLow: '#2f6a58', mist: '#3f8068', far: '#265244', mid: '#122c26', near: '#06120f', accent: '#5affb0', spore: 0x7affc0 },
    { moonX: 0.5, skyTop: '#0c0c08', skyLow: '#6e6440', mist: '#7e744c', far: '#504a30', mid: '#2a2719', near: '#110f09', accent: '#ffe06a', spore: 0xffe88a },
    { moonX: 0.7, skyTop: '#0a0812', skyLow: '#4e4a68', mist: '#5c6a5a', far: '#38424a', mid: '#1c2428', near: '#0a0e10', accent: '#9aff5a' }] },
  { base: { skyTop: '#140a2c', skyLow: '#74438e', moon: '#ffdcf5', mist: '#8f5cae', far: '#553272', mid: '#2e1a48', near: '#130a22', soil: '#3a2640', moss: '#4a9a72', spore: 0xffb0f0, accent: '#ff8ad8' }, days: [
    { moonX: 0.35 },
    { moonX: 0.7, skyTop: '#0c0a24', skyLow: '#454a96', mist: '#5c62b8', far: '#363c7c', mid: '#1c2050', near: '#0c0e26', spore: 0xb0c8ff, accent: '#7ab0ff' },
    { moonX: 0.5, skyTop: '#22091c', skyLow: '#a04a70', mist: '#b4607e', far: '#6c3252', mid: '#3a1a32', near: '#1a0a18', spore: 0xffd08a, accent: '#ffb05a' },
    { moonX: 0.55, skyTop: '#0a0418', skyLow: '#5a1f6a', mist: '#7a2f8c', far: '#451a5c', mid: '#24103a', near: '#10061c', spore: 0xff7ae0, accent: '#ff5ac8' }] },
  { base: { skyTop: '#3f8a9a', skyLow: '#f0e6a8', moon: '#fff6cc', mist: '#d4e2a4', far: '#8fae78', mid: '#5f7f4c', near: '#33502c', soil: '#5a3f26', moss: '#6f9a3c', spore: 0xfff0a0, accent: '#ffd870' }, days: [
    { moonX: 0.3 },
    { moonX: 0.6, skyTop: '#4a90c8', skyLow: '#d8f0d0', mist: '#c4e4b8', far: '#80b088' },
    { moonX: 0.4, skyTop: '#c07a4a', skyLow: '#ffdf90', mist: '#ecc880', far: '#b0a060', mid: '#7a7440', near: '#4a4824', moss: '#a08a34' },
    { moonX: 0.7, skyTop: '#5a4a7a', skyLow: '#f8a870', moon: '#ffe0b0', mist: '#dca080', far: '#9a7c6a', mid: '#665448', near: '#382e2c', moss: '#7c8038' }] },
  { base: { skyTop: '#2c1a48', skyLow: '#f09a58', moon: '#ffe4b0', mist: '#cc8c6c', far: '#8a5c50', mid: '#4e3430', near: '#1e1212', soil: '#4a3a34', moss: '#7a8a3a', spore: 0xffc070, accent: '#ffc870' }, stone: true, days: [
    { moonX: 0.75 },
    { moonX: 0.25, skyTop: '#141838', skyLow: '#6a5a9a', mist: '#7a6a9a', far: '#564a72', mid: '#30283f', near: '#120e1a', spore: 0xffe0a0 },
    { moonX: 0.5, skyTop: '#1a0f0a', skyLow: '#5a3a24', mist: '#9a6a40', far: '#5e4028', mid: '#3a2618', near: '#170e08', spore: 0xffd890 },
    { moonX: 0.5, skyTop: '#1a0a0c', skyLow: '#6a2a2a', mist: '#a85a3a', far: '#6a3828', mid: '#3e2018', near: '#180a08', spore: 0xff9a4a }] },
  // World 7: Troll Lands (rain-swept craggy moors, bone totems, slate twilight)
  { base: { skyTop: '#0b141a', skyLow: '#3a5562', moon: '#d6e8dc', mist: '#53717c', far: '#2c414a', mid: '#1a2930', near: '#0c1518', soil: '#2f322c', moss: '#5d7a42', spore: 0x9ad8b8, accent: '#80e0a8' }, stone: true, days: [
    { moonX: 0.35 },
    { moonX: 0.65, skyLow: '#44584c', mist: '#5f7664', far: '#33453a', mid: '#1c2821', moss: '#6e8c3e' },
    { moonX: 0.5, skyTop: '#101420', skyLow: '#4a526c', mist: '#646e88', far: '#394158', mid: '#202636', spore: 0xc0d8ff },
    { moonX: 0.28, skyLow: '#2d4c58', mist: '#486a76', far: '#243c44', mid: '#14242a', moss: '#4f7a52' },
    { moonX: 0.55, skyTop: '#120f18', skyLow: '#5c4654', moon: '#ffd8c4', mist: '#765c68', far: '#453540', mid: '#261c24', spore: 0xffb88a, accent: '#ff9a6a' },
  ] },
  // World 8: Orc Wastes (scorched ash plains, iron spikes, volcanic orange/crimson sky)
  { base: { skyTop: '#160908', skyLow: '#7c341c', moon: '#ffd09a', mist: '#9a4a2a', far: '#522418', mid: '#2e140e', near: '#150907', soil: '#36241d', moss: '#6a4a2a', spore: 0xff9a4a, accent: '#ff6a2a' }, stone: true, days: [
    { moonX: 0.7 },
    { moonX: 0.3, skyLow: '#8e401e', mist: '#b05a2e', far: '#622c18', mid: '#38180e', spore: 0xffb860 },
    { moonX: 0.5, skyTop: '#1c0c0a', skyLow: '#662824', mist: '#823834', far: '#481c1a', mid: '#281010', soil: '#30201f' },
    { moonX: 0.4, skyLow: '#9c4c24', mist: '#ba6834', far: '#6a361c', mid: '#3c1e10', accent: '#ff8a3a' },
    { moonX: 0.55, skyTop: '#1e0608', skyLow: '#a8281c', moon: '#ffe0a0', mist: '#c4422a', far: '#701c16', mid: '#3c0e0c', spore: 0xffc86a },
  ] },
  // World 9: Elven Woods (silver-barked oaks, golden lanterns, emerald & moonlight)
  { base: { skyTop: '#081a1c', skyLow: '#3a7a6e', moon: '#fff4d4', mist: '#6cb0a0', far: '#2c5a54', mid: '#183836', near: '#0b1e1e', soil: '#3a3c34', moss: '#589c62', spore: 0xffe89a, accent: '#ffd870' }, days: [
    { moonX: 0.3 },
    { moonX: 0.72, skyTop: '#0c1c2a', skyLow: '#4a7a9a', mist: '#7ab0c8', far: '#365872', mid: '#1e3448', spore: 0xd8f0ff, accent: '#9ae0ff' },
    { moonX: 0.5, skyTop: '#142018', skyLow: '#648a54', mist: '#96ba7c', far: '#48663e', mid: '#283c24', moss: '#78b454' },
    { moonX: 0.38, skyTop: '#1a1228', skyLow: '#6a588e', mist: '#9882ba', far: '#4c3e6c', mid: '#2a2040', spore: 0xffe0b8, accent: '#ffd08a' },
    { moonX: 0.5, skyTop: '#181422', skyLow: '#886a52', moon: '#fff2c4', mist: '#b8946e', far: '#68503e', mid: '#382a22', spore: 0xffe88a },
  ] },
  // World 10: Dwarven Halls (carved granite mountains, amber runes, magma glow)
  { base: { skyTop: '#0d0c12', skyLow: '#4c3228', moon: '#ffd89a', mist: '#784830', far: '#3c2a26', mid: '#241a18', near: '#110c0c', soil: '#3e3838', moss: '#c87a30', spore: 0xffa84a, accent: '#ffb84a' }, stone: true, days: [
    { moonX: 0.45 },
    { moonX: 0.6, skyLow: '#5e3422', mist: '#944a2a', far: '#48281c', mid: '#2c1812', spore: 0xffc060 },
    { moonX: 0.3, skyTop: '#0c1018', skyLow: '#344056', mist: '#52627c', far: '#283244', mid: '#161c28', soil: '#363c48', moss: '#6aa4c8', spore: 0x9ad0ff, accent: '#7ac0ff' },
    { moonX: 0.55, skyLow: '#6e361c', mist: '#aa5226', far: '#522a18', mid: '#30180e', spore: 0xff9a3a },
    { moonX: 0.5, skyTop: '#160a08', skyLow: '#8c3a18', moon: '#ffe4a0', mist: '#c45824', far: '#5e2814', mid: '#36140c', spore: 0xffd06a },
  ] },
  // World 11: Castle Kingdom of Man (grand stone citadel, royal crimson & gold)
  { base: { skyTop: '#161a32', skyLow: '#846276', moon: '#fff0d0', mist: '#a88490', far: '#5a485e', mid: '#322838', near: '#14101a', soil: '#4c484a', moss: '#7c8a48', spore: 0xffe49a, accent: '#ffd060' }, stone: true, days: [
    { moonX: 0.7 },
    { moonX: 0.3, skyTop: '#1c2440', skyLow: '#c08460', mist: '#d6a480', far: '#7a5c54', mid: '#463434', near: '#1c1416' },
    { moonX: 0.5, skyTop: '#1a1224', skyLow: '#7a3c48', mist: '#9e545c', far: '#582c36', mid: '#321820', near: '#140a0e', spore: 0xffb880 },
    { moonX: 0.4, skyTop: '#14101a', skyLow: '#684a34', mist: '#9a724e', far: '#583e2c', mid: '#34241a', near: '#160e0a', spore: 0xffe09a },
    { moonX: 0.5, skyTop: '#1c0e14', skyLow: '#8a3a30', moon: '#ffeaac', mist: '#bc6446', far: '#683028', mid: '#3c1a16', near: '#180a08', spore: 0xffd870 },
  ] },
];
export function themeFor(lv: number): Theme {
  const world = worldOf(lv);
  const L = LOOKS[world];
  return { ...L.base, ...L.days[levelInWorld(lv)], world, stone: !!L.stone, castle: 0 };
}



/** Draw fn at px and again wrapped so the tile repeats without a seam. */
export function wrap(x: C, W: number, px: number, reach: number, seed: number, fn: (r: Rng) => void): void {
  for (const d of [-W, 0, W]) {
    if (px + d + reach < 0 || px + d - reach > W) continue;
    x.save();
    x.translate(px + d, 0);
    fn(rng(seed));
    x.restore();
  }
}

export function branch(x: C, r: Rng, px: number, py: number, a: number, len: number, wd: number, col: string, depth: number): void {
  const bend = (r() - 0.5) * 0.7;
  const mx = px + Math.cos(a) * len * 0.5;
  const my = py + Math.sin(a) * len * 0.5;
  const ex = mx + Math.cos(a + bend) * len * 0.5;
  const ey = my + Math.sin(a + bend) * len * 0.5;
  x.beginPath();
  x.moveTo(px, py);
  x.quadraticCurveTo(mx, my, ex, ey);
  x.strokeStyle = col;
  x.lineWidth = wd;
  x.stroke();
  if (depth <= 0) return;
  const n = depth > 2 ? 2 : 2 + (r() > 0.6 ? 1 : 0);
  for (let i = 0; i < n; i++) branch(x, r, ex, ey, a + bend + (r() - 0.5) * 1.7, len * (0.6 + r() * 0.22), wd * 0.62, col, depth - 1);
  if (r() > 0.4) branch(x, r, mx, my, a + (r() > 0.5 ? 1 : -1) * (0.6 + r() * 0.6), len * 0.5, wd * 0.42, col, depth - 2);
}

export function trunk(x: C, r: Rng, base: number, h: number, w: number, col: string): void {
  const lean = (r() - 0.5) * w * 1.6;
  const pts: P[] = [[-w * 1.7, base + 8], [-w * 0.75, base - h * 0.1], [-w * 0.5, base - h * 0.45], [lean - w * 0.34, base - h], [lean + w * 0.34, base - h], [w * 0.55, base - h * 0.5], [w * 0.7, base - h * 0.1], [w * 1.8, base + 8]];
  blob(x, pts, col);
  poly(x, [[-w * 0.52, base], [lean - w * 0.34, base - h * 0.98], [lean + w * 0.34, base - h * 0.98], [w * 0.55, base]], col);
}

export function deadTree(x: C, r: Rng, base: number, h: number, w: number, col: string, depth: number): void {
  trunk(x, r, base, h * 0.55, w, col);
  for (let i = 0; i < 4; i++) branch(x, r, (r() - 0.5) * w * 0.4, base - h * (0.38 + i * 0.055), -Math.PI / 2 + (i % 2 ? 1 : -1) * (0.25 + r() * 0.75), h * 0.24, w * 0.42, col, depth);
}

function pine(x: C, r: Rng, base: number, h: number, col: string): void {
  line(x, [[0, base], [0, base - h]], col, h * 0.018 + 1.5);
  const n = Math.floor(h / 13);
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const y = base - h * 0.16 - h * 0.84 * (1 - t);
    const w = h * 0.2 * t * (0.65 + r() * 0.5) + 3;
    for (const s of [-1, 1]) {
      const ww = w * (0.75 + r() * 0.45);
      poly(x, [[0, y - 7], [s * ww * 0.55, y + 3], [s * ww, y + 8 + r() * 7], [s * ww * 0.6, y + 9], [s * ww * 0.4, y + 14], [0, y + 8]], col);
    }
  }
}

/** Ancient tree with a hollow, watching face. */
function ghostTree(x: C, r: Rng, base: number, h: number, w: number, col: string, lit: string): void {
  deadTree(x, r, base, h * 1.05, w * 0.8, col, 3);
  trunk(x, r, base, h * 0.62, w, col);
  for (const s of [-1, 1]) {
    line(x, [[s * w * 0.3, base - h * 0.55], [s * w * 0.95, base - h * 0.63], [s * w * 1.05, base - h * 0.76]], col, w * 0.24);
    line(x, [[s * w * 1.02, base - h * 0.72], [s * w * 1.35, base - h * 0.83]], col, w * 0.1);
  }
  for (let i = 0; i < 15; i++) {
    const a = (r() - 0.5) * w * 1.1;
    x.beginPath();
    x.moveTo(a, base - h * 0.62);
    x.bezierCurveTo(a + (r() - 0.5) * 50, base - h * 0.4, a + (r() - 0.5) * 60, base - h * 0.2, a * 2 + (r() - 0.5) * 50, base);
    x.strokeStyle = i % 3 ? rgba('#000000', 0.35) : rgba(lit, 0.13);
    x.lineWidth = 1.5 + r() * 3;
    x.stroke();
  }
  const fy = base - h * 0.43;
  const k = w / 52;
  blob(x, [[-22 * k, fy - 26 * k], [0, fy - 36 * k], [22 * k, fy - 26 * k], [21 * k, fy + 8 * k], [11 * k, fy + 38 * k], [-11 * k, fy + 38 * k], [-21 * k, fy + 8 * k]], mix(col, lit, 0.12));
  for (const s of [-1, 1]) {
    oval(x, s * 9.5 * k, fy - 8 * k, 6.4 * k, 8.5 * k, '#020304', s * 0.25);
    glow(x, s * 9.5 * k, fy - 6 * k, 12 * k, lit, 0.5);
    line(x, [[s * 3 * k, fy - 17 * k], [s * 17 * k, fy - 22 * k]], col, 3.4 * k);
  }
  poly(x, [[-2.6 * k, fy + 7 * k], [0, fy], [2.6 * k, fy + 7 * k]], '#020304');
  blob(x, [[-7 * k, fy + 14 * k], [7 * k, fy + 14 * k], [6 * k, fy + 32 * k], [-6 * k, fy + 32 * k]], '#020304');
}

export function banner(x: C, px: number, y: number, w: number, h: number, a = 1): void {
  x.globalAlpha = a;
  poly(x, [[px - w / 2, y], [px + w / 2, y], [px + w / 2, y + h], [px, y + h - w * 0.4], [px - w / 2, y + h]], vgrad(x, y, y + h, '#9a2b3b', '#46121f'));
  line(x, [[px - w / 2 - 3, y], [px + w / 2 + 3, y]], '#b8944a', 3);
  // gnome-hat crest
  poly(x, [[px - w * 0.27, y + h * 0.48], [px, y + h * 0.14], [px + w * 0.27, y + h * 0.48]], '#d8b45c');
  line(x, [[px - w * 0.33, y + h * 0.5], [px + w * 0.33, y + h * 0.5]], '#d8b45c', 2.4);
  x.globalAlpha = 1;
}

function rampart(x: C, W: number, base: number, col: string, lit: string, full: boolean, seed: number): void {
  const r = rng(seed);
  const top = base - (full ? 300 : 230);
  const hi = mix(col, lit, 0.2);
  poly(x, [[0, top], [W, top], [W, base + 60], [0, base + 60]], vgrad(x, top, base, hi, col));
  const cw = W / Math.round(W / 46);
  for (let i = 0; i * cw < W; i++) poly(x, [[i * cw + 5, top + 2], [i * cw + 5, top - 22], [i * cw + cw - 12, top - 22], [i * cw + cw - 12, top + 2]], hi);
  for (let yy = top + 16; yy < base; yy += 20) {
    line(x, [[0, yy], [W, yy]], rgba('#000000', 0.2), 1.5);
    for (let xx = (yy % 40 ? 0 : 24) + r() * 6; xx < W; xx += 48) if (r() > 0.25) line(x, [[xx, yy], [xx, yy + 20]], rgba('#000000', 0.2), 1.5);
  }
  const n = 4;
  for (let i = 0; i < n; i++) {
    const cx = (W / n) * (i + 0.5);
    const tw = 62 + r() * 22;
    const th = (full ? 210 : 160) + r() * 110;
    poly(x, [[cx - tw, base + 60], [cx - tw * 0.92, top - th], [cx + tw * 0.92, top - th], [cx + tw, base + 60]], vgrad(x, top - th, base, hi, col));
    line(x, [[cx - tw * 0.9, top - th], [cx - tw * 0.96, base]], rgba(lit, 0.12), 2);
    // hat-shaped roof
    blob(x, [[cx - tw * 1.3, top - th + 12], [cx - tw * 0.72, top - th - 40], [cx - tw * 0.2, top - th - 135], [cx - tw * 0.55, top - th - 168], [cx + tw * 0.1, top - th - 158], [cx + tw * 0.65, top - th - 50], [cx + tw * 1.3, top - th + 12]], vgrad(x, top - th - 170, top - th, mix('#7d2c3c', col, 0.35), mix('#2c1018', col, 0.4)));
    for (let q = 0; q < 3; q++) {
      const wy = top - th + 42 + q * 62;
      blob(x, [[cx - 9, wy + 26], [cx - 9, wy + 4], [cx, wy - 7], [cx + 9, wy + 4], [cx + 9, wy + 26]], '#ffcf78');
      line(x, [[cx, wy - 4], [cx, wy + 26]], '#3a2418', 2);
      glow(x, cx, wy + 10, 46, '#ffb04a', 0.4);
    }
    banner(x, cx + W / n / 2, top + 26, 44, 118);
  }
}

export function mistFade(x: C, W: number, from: number, to: number, col: string, a: number): void {
  x.globalCompositeOperation = 'source-atop';
  const g = x.createLinearGradient(0, from, 0, to);
  g.addColorStop(0, rgba(col, 0));
  g.addColorStop(1, rgba(col, a));
  x.fillStyle = g;
  x.fillRect(0, from, W, WORLD_H - from);
  x.globalCompositeOperation = 'source-over';
}

export function put(scene: Phaser.Scene, key: string, c: HTMLCanvasElement): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, c);
}



export function buildBackdrop(scene: Phaser.Scene, lv: number): void {
  const T = themeFor(lv);
  const cave = T.world === 1;
  const inside = lv >= 22;
  const r = rng(100 + lv * 17);
  // sky
  const s = mk(1024, 576);
  const x = s.x;
  const g = x.createLinearGradient(0, 0, 0, 576);
  g.addColorStop(0, T.skyTop);
  g.addColorStop(0.72, T.skyLow);
  g.addColorStop(1, mix(T.skyLow, '#000000', 0.45));
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 576);
  if (!cave && !inside && T.world !== 4) for (let i = 0; i < 90; i++) oval(x, r() * 1024, r() * 260, 0.5 + r() * 0.9, 0.5 + r() * 0.9, rgba('#dfe9ff', 0.15 + r() * 0.45));
  const mx = T.moonX * 1024;
  glow(x, mx, 128, 330, T.moon, 0.5);
  glow(x, mx, 128, 120, T.moon, 0.6);
  if (!cave && !inside) oval(x, mx, 128, 41, 41, T.moon);
  if (T.world < 4 && !cave) for (const [a, b, q] of [[-12, -9, 9], [11, 6, 12], [-6, 17, 6], [16, -16, 5]]) oval(x, mx + a, 128 + b, q, q * 0.9, rgba('#7f8ea8', 0.28));
  if (T.world === 4) for (let i = 0; i < 9; i++) {
    const a = mx - 420 + i * 100;
    poly(x, [[mx - 12, 120], [mx + 12, 120], [a + 50, 576], [a - 14, 576]], rgba('#fff6cc', 0.05 + (i % 3) * 0.03));
  }
  for (let i = 0; i < 46; i++) {
    const cx = r() * 1024;
    const cy = 60 + r() * 330;
    x.save();
    x.translate(cx, cy);
    x.scale(3.4, 0.7);
    glow(x, 0, 0, 34 + r() * 40, r() > 0.45 ? T.skyTop : T.mist, 0.34);
    x.restore();
  }
  put(scene, 'sky', s.c);
  buildWorld(scene, T, lv);
}

export function buildForest(scene: Phaser.Scene, T: Theme, lv: number): void {
  const r = rng(140 + lv * 17);
  const W = LAYER_W;
  const base = 790;
  // far: misty pines
  const f = mk(W, WORLD_H, 0.7);
  if (T.castle === 1) rampart(f.x, W, base - 60, T.far, T.moon, false, 3);
  for (let i = 0; i < 46; i++) {
    const px = r() * W;
    const h = 230 + r() * 330;
    const c = mix(T.far, T.mist, r() * 0.34);
    if (T.castle && r() < 0.5) continue;
    wrap(f.x, W, px, 200, i + 900, (q) => (i % 5 === 4 ? deadTree(f.x, q, base, h * 1.1, 16, c, 3) : pine(f.x, q, base, h, c)));
  }
  mistFade(f.x, W, 300, base, T.mist, 0.85);
  put(scene, 'layer0', f.c);

  // middle: dead trees, faces, ramparts
  const m = mk(W, WORLD_H, 1);
  if (T.castle === 2) rampart(m.x, W, base - 10, T.mid, T.moon, true, 8);
  const mids = T.castle === 2 ? 5 : 11;
  for (let i = 0; i < mids; i++) {
    const px = ((i + 0.2 + r() * 0.6) / mids) * W;
    const h = 420 + r() * 260;
    const face = i % 3 === 1;
    const c = mix(T.mid, T.far, r() * 0.4);
    wrap(m.x, W, px, 420, i + 300 + lv * 50, (q) => (face ? ghostTree(m.x, q, base + 10, h, 58, c, T.accent) : deadTree(m.x, q, base + 10, h, 26 + r() * 16, c, 4)));
  }
  mistFade(m.x, W, 470, base + 20, T.mist, 0.62);
  put(scene, 'layer1', m.c);

  // near: black trunks, vines, undergrowth
  const n = mk(W, WORLD_H, 1);
  const count = T.castle === 2 ? 2 : T.castle === 1 ? 4 : 6;
  for (let i = 0; i < count; i++) {
    const px = ((i + 0.25 + r() * 0.5) / count) * W;
    wrap(n.x, W, px, 520, i + 700 + lv * 31, (q) => {
      deadTree(n.x, q, base + 30, 760 + q() * 160, 40 + q() * 16, T.near, 4);
      for (let k = 0; k < 34; k++) {
        const bx = (q() - 0.5) * 62;
        const by = base + 10 - q() * 420;
        const bl = 24 + q() * 60;
        line(n.x, [[bx * 0.75, by], [bx * 0.72 + (q() - 0.5) * 8, by - bl * 0.5], [bx * 0.68, by - bl]], k % 3 ? rgba(T.moon, 0.05 + q() * 0.07) : rgba('#000000', 0.5), 1.4 + q() * 2);
      }
      for (let k = 0; k < 26; k++) {
        const my = base + 14 - q() * q() * 330;
        oval(n.x, -18 - (my > base - 60 ? (my - base + 60) * 0.35 : 0) + q() * 13, my, 3 + q() * 7, 3 + q() * 8, rgba(mix(T.moss, T.near, 0.45), 0.5));
      }
      for (let k = 0; k < 7; k++) {
        const vx = (q() - 0.5) * 260;
        const vy = base - 430 - q() * 90;
        line(n.x, [[vx, vy], [vx + 5, vy + 60], [vx - 2, vy + 90 + q() * 120]], T.near, 2);
      }
    });
  }
  for (let i = 0; i < 120; i++) {
    const px = r() * W;
    wrap(n.x, W, px, 70, i + 5000, (q) => {
      for (let k = 0; k < 5; k++) line(n.x, [[k * 5 - 10, base + 30], [(k * 5 - 10) * 1.6 + (q() - 0.5) * 16, base - 8 - q() * 44]], T.near, 2.5);
    });
  }
  n.x.fillStyle = vgrad(n.x, base + 4, base + 60, rgba(T.near, 0), T.near);
  n.x.fillRect(0, base + 4, W, WORLD_H);
  put(scene, 'layer2', n.c);
}

/** Solid ground slab. The texture carries 24px of overhang above and beside it. */
export { LAYER_W, PAD, WORLD_H };
export function groundCanvas(w: number, d: number, T: Theme, seed: number, endL = true, endR = true): HTMLCanvasElement {
  const { c, x } = mk(w + PAD * 2, d + PAD, 1.5);
  const r = rng(seed);
  x.translate(PAD, PAD);
  const edge: P[] = [];
  for (let i = 0; i <= w; i += 14) edge.push([Math.min(i, w), 2 + Math.sin(i * 0.031 + seed) * 2 + r() * 3]);
  edge.push([w, 3]);
  if (T.stone) {
    poly(x, [[0, 2], [w, 2], [w, d], [0, d]], vgrad(x, 0, d, mix(T.soil, '#8f93a5', 0.38), mix(T.soil, '#000000', 0.72)));
    let row = 0;
    for (let y = 14; y < d; y += 27) {
      let px = row % 2 ? -26 : 0;
      while (px < w) {
        const bw = 42 + r() * 30;
        const x0 = Math.max(1, px);
        const x1 = Math.min(w - 1, px + bw - 3);
        if (x1 - x0 > 5) {
          const l = 0.32 * Math.max(0, 1 - y / d) * (0.5 + r());
          poly(x, [[x0 + 2, y], [x1 - 1, y + r() * 2], [x1, y + 23], [x0, y + 24]], mix(mix(T.soil, '#a7abc0', l), '#000000', (y / d) * 0.6));
          line(x, [[x0 + 2, y + 1], [x1 - 2, y + 1]], rgba('#d5dcf0', 0.15 * (1 - y / d)), 1.4);
          if (r() > 0.8) line(x, [[x0 + 8, y + 4], [x0 + 15, y + 12], [x0 + 12, y + 21]], rgba('#000000', 0.5), 1.2);
        }
        px += bw;
      }
      row++;
    }
    for (let px = 0; px < w; px += 58) {
      const e = Math.min(w, px + 56);
      poly(x, [[px, 0], [e, 0], [e, 14], [px + 1, 14]], vgrad(x, 0, 14, mix(T.soil, '#c3c8dc', 0.5), mix(T.soil, '#000000', 0.2)));
      line(x, [[px + 1, 1], [e - 1, 1]], rgba('#e6ecff', 0.45), 1.5);
    }
  } else {
    poly(x, [...edge, [endR ? w - 4 : w, d], [endL ? 4 : 0, d]], vgrad(x, 0, d, mix(T.soil, '#7a6a50', 0.25), mix(T.soil, '#000000', 0.8)));
    for (let i = 0; i < (w * d) / 1500; i++) {
      const px = 8 + r() * (w - 16);
      const py = 20 + r() * (d - 24);
      const s = 3 + r() * 9;
      oval(x, px, py, s * 1.3, s, mix(mix('#59606a', T.soil, 0.45), '#000000', Math.min(0.85, (py / d) * 0.9)), r());
      line(x, [[px - s * 0.7, py - s * 0.6], [px + s * 0.4, py - s * 0.8]], rgba('#c5d5ea', 0.16 * (1 - py / d)), 1.4);
    }
    for (let i = 0; i < w / 90; i++) {
      const px = 20 + r() * (w - 40);
      const pts: P[] = [[px, 8]];
      for (let k = 1; k < 6; k++) pts.push([px + (r() - 0.5) * 46, 8 + k * d * 0.14]);
      line(x, pts, rgba('#0d0906', 0.75), 5 - r() * 2);
      line(x, pts.map((q) => [q[0] - 1.4, q[1]] as P), rgba('#7d6748', 0.35), 1.2);
    }
  }
  if (T.world === 1) {
    // bright rim so the cave floor reads clearly against pits and the dark below
    line(x, [[0, 2], [w, 2]], '#d7ecff', 3.2);
    line(x, [[0, 6], [w, 6]], rgba('#8fd0ff', 0.35), 5);
    if (endL) line(x, [[2, 2], [3, 46]], rgba('#cfe8ff', 0.7), 3);
    if (endR) line(x, [[w - 2, 2], [w - 3, 46]], rgba('#cfe8ff', 0.7), 3);
  }
  if (T.world === 1) for (let i = 0; i < w / 150; i++) { const px = 30 + r() * (w - 60); crystals(x, r, px, 40 + r() * d * 0.5, 16 + r() * 12, T.accent); }
  if (T.world === 5) for (let i = 0; i < w / 80; i++) {
    const px = r() * w;
    const rt: P[] = [[px, 4], [px + (r() - 0.5) * 60, d * 0.25], [px + (r() - 0.5) * 90, d * 0.55], [px + (r() - 0.5) * 110, d]];
    x.lineJoin = 'round';
    line(x, rt, '#4a3220', 15 - r() * 5);
    line(x, rt.map((q) => [q[0] - 3, q[1]] as P), rgba('#b08a5a', 0.45), 2.6);
  }
  // moss blanket
  const dens = T.stone ? 0.28 : 1;
  for (let i = 0; i < w / 5; i++) {
    if (r() > dens) continue;
    const px = r() * w;
    oval(x, px, 5 + r() * 3, 9 + r() * 9, 4 + r() * 5, mix(T.moss, '#0c1208', 0.35 + r() * 0.35));
    if (r() > 0.6) line(x, [[px, 8], [px + (r() - 0.5) * 6, 16 + r() * 20]], mix(T.moss, '#0c1208', 0.5), 3);
  }
  for (let i = 0; i < w / 2.2; i++) {
    if (r() > dens) continue;
    const px = r() * w;
    const h = 3 + r() * 9;
    line(x, [[px, 5], [px + (r() - 0.5) * 7, 4 - h]], mix(T.moss, r() > 0.5 ? '#c8dc8a' : '#1a2410', 0.25 + r() * 0.25), 1.3);
  }
  // darken the sheer sides
  for (const [a, b, on] of [[0, 26, endL], [w, w - 26, endR]] as [number, number, boolean][]) {
    if (!on) continue;
    const g = x.createLinearGradient(a, 0, b, 0);
    g.addColorStop(0, 'rgba(0,0,0,.6)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(Math.min(a, b), 10, 26, d);
  }
  return c;
}

export function platformCanvas(w: number, T: Theme, seed: number, drop: number | null = null): HTMLCanvasElement {
  const rooted = drop != null && drop > 28 && drop <= 440;
  const reach = rooted ? drop! + 16 : 110;
  const { c, x } = mk(w + PAD * 2, Math.max(110, reach) + PAD, 1.5);
  const r = rng(seed);
  x.translate(PAD, PAD);
  const kind = seed % 3;
  if (kind === 1) {
    // gnarled root pushing out of the bank, curling down into the earth
    x.lineCap = 'round';
    line(x, [[-8, 14], [w * 0.25, 8], [w * 0.6, 12], [w + 8, 6]], '#2a1d12', 22);
    line(x, [[-6, 8], [w * 0.25, 3], [w * 0.6, 7], [w + 6, 2]], '#5a4330', 6);
    const rootEnd = rooted ? drop! + 6 : 96;
    line(x, [[w * 0.35, 18], [w * 0.3, rootEnd * 0.55], [w * 0.38, rootEnd]], '#241810', 11);
    line(x, [[w * 0.72, 18], [w * 0.78, rootEnd * 0.5], [w * 0.7, rooted ? rootEnd - 4 : 70]], '#241810', 8);
    for (let i = 0; i < 5; i++) line(x, [[10 + r() * (w - 20), 12], [6 + r() * (w - 12), 16 + r() * 6]], rgba('#a18358', 0.3), 1.2);
  } else if (kind === 2 && rooted) {
    // broad shelf mushroom rooted into the ground below, spotted cap
    const foot = drop! + 8;
    line(x, [[w / 2, 16], [w / 2 + 2, foot]], '#b8a888', 22);
    line(x, [[w / 2 - 5, 20], [w / 2 - 4, foot - 4]], rgba('#fff4dc', 0.35), 3);
    oval(x, w / 2, foot, 26, 9, '#3a2a18');
    oval(x, w / 2, foot - 2, 18, 6, '#4a6230');
    blob(x, [[-8, 12], [8, 1], [w * 0.5, -4], [w - 8, 1], [w + 8, 12], [w * 0.78, 26], [w * 0.22, 26]], vgrad(x, -4, 26, '#9a5a3a', '#3a1e14'));
    for (let i = 0; i < w / 28; i++) oval(x, 14 + r() * (w - 28), 5 + r() * 8, 5 + r() * 4, 3, '#f0dcc0');
    line(x, [[4, 3], [w * 0.5, -2], [w - 4, 3]], rgba('#ffe8c8', 0.4), 2);
  } else if (kind === 2) {
    // too high, or over a gap: a mossy bough instead of a floating mushroom
    x.lineCap = 'round';
    line(x, [[-10, 10], [w * 0.3, 3], [w * 0.7, 4], [w + 10, 9]], '#2a1d12', 18);
    line(x, [[-8, 6], [w * 0.3, 0], [w * 0.7, 1], [w + 8, 5]], '#6a5038', 5);
    line(x, [[w * 0.2, 12], [w * 0.16, 46]], '#241810', 6);
    line(x, [[w * 0.78, 12], [w * 0.84, 40]], '#241810', 5);
  } else {
    // fallen, moss-eaten log
    blob(x, [[-5, 4], [w * 0.3, 0], [w * 0.7, 0], [w + 5, 3], [w + 5, 22], [w * 0.6, 28], [w * 0.3, 26], [-5, 22]], vgrad(x, 0, 28, '#5a4630', '#170f0a'));
    for (let i = 0; i < 7; i++) line(x, [[6 + r() * 20, 6 + i * 2.6], [w - 6 - r() * 30, 6 + i * 2.8]], rgba(i % 2 ? '#000000' : '#a18358', 0.28), 1.3);
    oval(x, w - 1, 13, 6, 10, '#8a6d48');
    oval(x, w - 1, 13, 3.4, 6, '#4a3622');
    for (let i = 0; i < w / 22; i++) {
      const px = 8 + r() * (w - 16);
      line(x, [[px, 20], [px + (r() - 0.5) * 12, 34], [px + (r() - 0.5) * 14, 40 + r() * 26]], rgba('#1c140d', 0.95), 2.2);
    }
  }
  if (kind !== 2 || !rooted) for (let i = 0; i < w / 4; i++) {
    const px = 4 + r() * (w - 8);
    oval(x, px, 4, 6 + r() * 6, 2.5 + r() * 3.5, mix(T.moss, '#0c1208', 0.3 + r() * 0.35));
    line(x, [[px, 3], [px + (r() - 0.5) * 6, -3 - r() * 7]], mix(T.moss, '#c8dc8a', r() * 0.35), 1.3);
  }
  return c;
}

export function prop(scene: Phaser.Scene, key: string, w: number, h: number, draw: (x: C, r: Rng) => void): void {
  if (scene.textures.exists(key)) return;
  const { c, x } = mk(w, h, 2);
  x.translate(w / 2, h);
  draw(x, rng(key.length * 7 + key.charCodeAt(1)));
  scene.textures.addCanvas(key, c);
}

function moss(x: C, r: Rng, w: number, y: number, n: number): void {
  for (let i = 0; i < n; i++) oval(x, (r() - 0.5) * w, y + r() * 5, 3 + r() * 5, 2 + r() * 2.5, r() > 0.5 ? '#566a2e' : '#77903d');
}

export function buildProps(scene: Phaser.Scene): void {
  buildWorldProps(scene);
  prop(scene, 'skull', 44, 40, (x) => {
    blob(x, [[-17, -14], [-15, -31], [2, -38], [17, -30], [18, -15], [11, -8], [10, 1], [-7, 1], [-9, -7]], vgrad(x, -38, 0, '#c9c3a6', '#5a5542'));
    oval(x, -4, -17, 5, 5.6, '#0d0b08');
    oval(x, 9, -17, 4.4, 5.4, '#0d0b08');
    poly(x, [[2, -11], [5, -11], [3.5, -7]], '#0d0b08');
    for (let i = -5; i < 10; i += 3) line(x, [[i, -5], [i, 0]], '#2c281d', 1);
    line(x, [[-9, -34], [-4, -28], [-8, -24]], '#4d4836', 1.1);
    oval(x, -12, -29, 6, 3, '#5f7433');
  });
  prop(scene, 'rock', 100, 60, (x, r) => {
    blob(x, [[-44, 4], [-42, -22], [-20, -46], [10, -50], [36, -32], [44, 4]], vgrad(x, -50, 4, '#6d7682', '#1b1f24'));
    line(x, [[-10, -44], [-4, -24], [-14, -6]], '#14171a', 1.6);
    line(x, [[-4, -24], [16, -14]], '#14171a', 1.3);
    moss(x, r, 62, -46, 20);
  });
  prop(scene, 'shrooms', 60, 48, (x) => {
    for (const [px, h, s] of [[-14, 17, 9], [3, 31, 14], [18, 13, 7]]) {
      line(x, [[px, 1], [px + 1, -h]], '#cbd8c4', s * 0.38);
      blob(x, [[px - s, -h + 2], [px - s * 0.7, -h - s * 0.8], [px + s * 0.7, -h - s * 0.8], [px + s, -h + 2]], '#3fb7a0');
      oval(x, px - s * 0.2, -h - s * 0.3, s * 0.24, s * 0.18, '#e4fff4');
      glow(x, px, -h, s * 2, '#54ffd2', 0.4);
    }
  });
  prop(scene, 'grass', 70, 40, (x, r) => {
    for (let i = 0; i < 24; i++) {
      const px = (r() - 0.5) * 44;
      line(x, [[px, 2], [px * 1.2, -12], [px * 1.45 + (r() - 0.5) * 8, -14 - r() * 20]], mix('#2f3c1c', '#8ba04c', r()), 1.7);
    }
  });
  prop(scene, 'grave', 60, 70, (x, r) => {
    blob(x, [[-19, 6], [-20, -34], [-14, -58], [10, -60], [19, -36], [20, 6]], vgrad(x, -60, 0, '#717984', '#22262c'));
    poly(x, [[-9, -24], [1, -47], [10, -24]], '#2c3138');
    line(x, [[-11, -23], [12, -23]], '#2c3138', 2.6);
    line(x, [[11, -55], [5, -41], [12, -33]], '#14171a', 1.4);
    moss(x, r, 38, -3, 12);
  });
  prop(scene, 'torch', 40, 110, (x) => {
    line(x, [[0, 0], [0, -76]], '#3b2718', 6);
    line(x, [[-1.6, 0], [-1.6, -74]], '#7c5836', 1.4);
    poly(x, [[-9, -90], [9, -90], [6, -74], [-6, -74]], '#2b2b30');
    line(x, [[-9, -90], [9, -90]], '#7e8088', 2);
  });
  prop(scene, 'banner', 90, 210, (x) => {
    line(x, [[-26, 2], [-26, -202]], '#4a3422', 6);
    line(x, [[-28, 2], [-28, -200]], '#8c6a44', 1.4);
    oval(x, -26, -204, 5, 5, '#d8b45c');
    banner(x, 8, -190, 56, 128);
  });
  prop(scene, 'totem', 80, 130, (x, r) => {
    blob(x, [[-24, 5], [-20, -60], [-15, -112], [12, -118], [18, -60], [25, 5]], vgrad(x, -118, 0, '#5d6672', '#181b20'));
    for (const y of [-92, -62, -34]) {
      line(x, [[-7, y], [0, y - 11], [7, y], [0, y + 9], [-7, y]], '#0f1216', 4);
      line(x, [[-7, y], [0, y - 11], [7, y], [0, y + 9], [-7, y]], '#7d8a98', 1.4);
    }
    moss(x, r, 42, -6, 14);
    moss(x, r, 22, -115, 7);
  });
  prop(scene, 'totemLit', 80, 130, (x) => {
    for (const y of [-92, -62, -34]) {
      line(x, [[-7, y], [0, y - 11], [7, y], [0, y + 9], [-7, y]], '#b58aff', 3);
      glow(x, 0, y, 30, '#8d4dff', 0.6);
    }
  });
  prop(scene, 'gate', 220, 270, (x, r) => {
    for (const s of [-1, 1]) {
      blob(x, [[s * 60, 10], [s * 68, -90], [s * 78, -180], [s * 30, -252], [s * -8, -250], [s * 22, -224], [s * 50, -170], [s * 42, -80], [s * 30, 10]], '#1c1712');
      for (let i = 0; i < 9; i++) line(x, [[s * (38 + r() * 26), 0], [s * (46 + r() * 20), -100], [s * (50 + r() * 22), -170]], i % 2 ? '#3f3527' : '#0b0906', 2.4);
      branch(x, r, s * 62, -180, s > 0 ? -0.7 : -2.4, 42, 8, '#1c1712', 3);
    }
    moss(x, r, 60, -246, 14);
    blob(x, [[-11, -226], [-9, -246], [8, -248], [12, -228], [5, -216], [-5, -216]], '#c9c3a6');
    oval(x, -4, -232, 3.4, 4, '#0d0b08');
    oval(x, 5, -232, 3.4, 4, '#0d0b08');
  });
  prop(scene, 'shard', 26, 34, (x) => {
    glow(x, 0, -17, 13, '#7af0ff', 0.6);
    poly(x, [[0, -31], [8, -18], [0, -3], [-8, -18]], '#4fc4e8');
    poly(x, [[0, -31], [8, -18], [0, -15], [-8, -18]], '#d8fbff');
    poly(x, [[-8, -18], [0, -15], [0, -3]], '#2b86b8');
  });
  prop(scene, 'xp', 22, 22, (x) => {
    glow(x, 0, -11, 11, '#b36bff', 0.9);
    oval(x, 0, -11, 3.6, 3.6, '#f3e2ff');
  });
  prop(scene, 'heart', 36, 40, (x) => {
    glow(x, 0, -18, 18, '#ff4a5a', 0.5);
    line(x, [[0, -33], [0, -27]], '#8a6a42', 6);
    blob(x, [[-5, -28], [5, -28], [13, -14], [9, -3], [-9, -3], [-13, -14]], '#d8303f');
    blob(x, [[-7, -17], [0, -20], [4, -14], [-4, -8]], '#ff8a90');
    line(x, [[-5, -28], [5, -28]], '#e8d9b0', 2);
  });
  prop(scene, 'acorn', 40, 44, (x) => {
    blob(x, [[-11, -26], [11, -26], [10, -10], [0, 1], [-10, -10]], vgrad(x, -28, 0, '#e0a24a', '#6a3a18'));
    blob(x, [[-14, -24], [-9, -36], [9, -36], [14, -24], [0, -21]], '#6b4a2a');
    line(x, [[0, -35], [2, -42]], '#6b4a2a', 3);
    line(x, [[-3, -19], [0, -14], [3, -19], [0, -8]], '#ffe9a0', 1.6);
  });
  prop(scene, 'crystal', 34, 14, (x) => {
    poly(x, [[-15, -7], [-4, -12], [16, -7], [-4, -2]], '#5fb8ff');
    poly(x, [[-15, -7], [-4, -12], [16, -7]], '#e4f5ff');
  });
  prop(scene, 'spore', 22, 22, (x) => {
    glow(x, 0, -11, 11, '#b8f04a', 0.8);
    oval(x, 0, -11, 5, 5, '#d8f57a');
    oval(x, -1.5, -12.5, 1.6, 1.6, '#fffbe0');
  });
  prop(scene, 'chunk', 14, 14, (x) => poly(x, [[-5, -3], [-2, -12], [5, -10], [6, -4], [0, -1]], '#a9b2b0'));
  prop(scene, 'leaf', 14, 10, (x) => blob(x, [[-6, -4], [0, -9], [6, -5], [0, -1]], '#6b5a2c'));
  prop(scene, 'soft', 128, 128, (x) => glow(x, 0, -64, 64, '#ffffff', 1));
  prop(scene, 'fog', 512, 200, (x, r) => {
    for (let i = 0; i < 26; i++) {
      x.save();
      x.translate((r() - 0.5) * 300, -100 + (r() - 0.5) * 50);
      x.scale(2, 0.75);
      glow(x, 0, 0, 24 + r() * 34, '#ffffff', 0.1);
      x.restore();
    }
  });
  prop(scene, 'orbCore', 40, 40, (x) => {
    glow(x, 0, -20, 20, '#ffffff', 0.9);
    oval(x, 0, -20, 8, 8, '#ffffff');
  });
  prop(scene, 'ring', 256, 256, (x) => {
    for (const [lw, a] of [[16, 0.15], [8, 0.35], [3, 1]]) {
      x.beginPath();
      x.arc(0, -128, 112, 0, TAU);
      x.strokeStyle = 'rgba(255,255,255,' + a + ')';
      x.lineWidth = lw;
      x.stroke();
    }
  });
  prop(scene, 'crescent', 120, 200, (x) => {
    const g = x.createLinearGradient(-50, 0, 40, 0);
    g.addColorStop(0, 'rgba(90,255,200,0)');
    g.addColorStop(0.7, 'rgba(110,255,210,.55)');
    g.addColorStop(1, 'rgba(235,255,248,1)');
    x.beginPath();
    x.moveTo(-40, -195);
    x.quadraticCurveTo(95, -100, -40, -5);
    x.quadraticCurveTo(38, -100, -40, -195);
    x.fillStyle = g;
    x.fill();
  });
  prop(scene, 'wave', 90, 60, (x) => {
    blob(x, [[-40, 0], [-24, -22], [0, -46], [22, -50], [12, -34], [26, -16], [38, 0]], vgrad(x, -50, 0, '#ffe2a0', '#b8521c'));
    blob(x, [[-20, 0], [-6, -18], [10, -30], [8, -14], [20, 0]], '#fff4cc');
  });
}
