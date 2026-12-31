import type Phaser from 'phaser';
import { banner, branch, buildForest, deadTree, mistFade, prop, put, Theme, trunk, wrap } from './scenery';
import { blob, C, glow, LAYER_W, line, mix, mk, oval, P, PAD, poly, rgba, Rng, rng, TAU, vgrad, WORLD_H } from './util';

const W = LAYER_W;
const BASE = 790;

/* ---------- shared pieces ---------- */
export function crystals(x: C, r: Rng, px: number, py: number, s: number, c: string, down = false): void {
  glow(x, px, py + (down ? s * 0.4 : -s * 0.4), s * 1.5, c, 0.4);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 1.5 + (r() - 0.5) * 0.2;
    const l = s * (0.55 + r() * 0.6) * (1 - Math.abs(a) * 0.35);
    const wd = s * (0.11 + r() * 0.06);
    x.save();
    x.translate(px + a * s * 0.4, py);
    x.rotate(down ? Math.PI - a : a);
    poly(x, [[-wd, 4], [-wd * 0.8, -l * 0.75], [0, -l], [wd * 0.8, -l * 0.75], [wd, 4]], vgrad(x, -l, 0, mix(c, '#ffffff', 0.3), mix(c, '#05060d', 0.55)));
    poly(x, [[-wd, 4], [-wd * 0.8, -l * 0.75], [0, -l], [-wd * 0.1, 4]], rgba('#ffffff', 0.32));
    x.restore();
  }
}

function shroom(x: C, px: number, py: number, h: number, c: string): void {
  line(x, [[px, py], [px + h * 0.05, py - h * 0.5], [px, py - h]], mix(c, '#d8e8e0', 0.45), h * 0.11);
  const s = h * 0.42;
  blob(x, [[px - s, py - h + s * 0.2], [px - s * 0.8, py - h - s * 0.5], [px, py - h - s * 0.85], [px + s * 0.8, py - h - s * 0.5], [px + s, py - h + s * 0.2], [px, py - h + s * 0.35]], vgrad(x, py - h - s, py - h + s * 0.3, mix(c, '#ffffff', 0.25), mix(c, '#000000', 0.35)));
  for (const [a, b] of [[-0.4, -0.3], [0.2, -0.5], [0.5, -0.1]]) oval(x, px + a * s, py - h + b * s, s * 0.1, s * 0.07, '#f4fff8');
  glow(x, px, py - h, s * 2, c, 0.38);
}

/** Rock hanging down (or rising up when dir is -1). */
function spike(x: C, r: Rng, y: number, l: number, wd: number, dir: number, c: string, lit: string): void {
  const pts: P[] = [[-wd, y - dir * 30], [-wd * 0.72, y + dir * l * 0.22], [-wd * 0.34, y + dir * l * 0.55], [-wd * 0.12, y + dir * l * 0.85], [0, y + dir * l], [wd * 0.14, y + dir * l * 0.8], [wd * 0.42, y + dir * l * 0.45], [wd * 0.78, y + dir * l * 0.2], [wd, y - dir * 30]];
  poly(x, pts, c);
  line(x, [[-wd * 0.6, y + dir * l * 0.2], [-wd * 0.3, y + dir * l * 0.52], [-wd * 0.08, y + dir * l * 0.84]], rgba(lit, 0.28), 2.4);
  for (let i = 1; i < 5; i++) { const q = 1 - i / 6; line(x, [[-wd * q * 0.6, y + dir * l * i * 0.14], [wd * q * 0.5, y + dir * l * i * 0.14 + (r() - 0.5) * 8]], rgba('#000000', 0.22), 2); }
}

function foliage(x: C, r: Rng, cx: number, cy: number, rx: number, ry: number, c: string, n = 90): void {
  for (let i = 0; i < n; i++) {
    const a = r() * TAU;
    const q = Math.sqrt(r());
    const py = Math.sin(a) * q;
    const s = 8 + r() * 15;
    oval(x, cx + Math.cos(a) * q * rx, cy + py * ry, s, s * 0.62, mix(py < -0.1 ? mix(c, '#f4f0a0', 0.24 * r()) : mix(c, '#0c1a10', 0.32 * r()), c, 0.4), r() * 3);
  }
}

export function stained(x: C, cx: number, y: number, w: number, h: number, seed: number): void {
  const r = rng(seed);
  const cols = ['#e8485a', '#f0b83a', '#3f9ae0', '#46b86a', '#a05ae0', '#f07a3a'];
  const arch = (k: number): void => {
    x.beginPath();
    x.moveTo(cx - w / 2 - k, y + h + k);
    x.lineTo(cx - w / 2 - k, y + w * 0.55);
    x.quadraticCurveTo(cx - w / 2 - k, y + w * 0.12, cx, y - k * 1.3);
    x.quadraticCurveTo(cx + w / 2 + k, y + w * 0.12, cx + w / 2 + k, y + w * 0.55);
    x.lineTo(cx + w / 2 + k, y + h + k);
    x.closePath();
  };
  glow(x, cx, y + h * 0.5, h * 0.8, '#ffc870', 0.32);
  arch(w * 0.09);
  x.fillStyle = '#2a1a10';
  x.fill();
  x.save();
  arch(0);
  x.clip();
  const s = w / 4;
  for (let yy = y - s; yy < y + h + s; yy += s) for (let k = 0; k < 5; k++) {
    const xx = cx - w / 2 + k * s;
    const c = cols[Math.floor(r() * cols.length)];
    poly(x, [[xx, yy], [xx + s, yy], [xx + s * 0.5, yy + s * 0.55]], mix(c, '#fff0c0', 0.25));
    poly(x, [[xx, yy], [xx + s * 0.5, yy + s * 0.55], [xx, yy + s]], c);
    poly(x, [[xx + s, yy], [xx + s * 0.5, yy + s * 0.55], [xx + s, yy + s]], mix(c, '#000000', 0.15));
    poly(x, [[xx, yy + s], [xx + s * 0.5, yy + s * 0.55], [xx + s, yy + s]], cols[Math.floor(r() * cols.length)]);
    line(x, [[xx, yy], [xx + s, yy + s]], '#2a1a10', 1.6);
    line(x, [[xx + s, yy], [xx, yy + s]], '#2a1a10', 1.6);
  }
  poly(x, [[cx - w * 0.26, y + h * 0.62], [cx, y + h * 0.24], [cx + w * 0.26, y + h * 0.62]], '#ffe9a0');
  line(x, [[cx - w * 0.32, y + h * 0.64], [cx + w * 0.32, y + h * 0.64]], '#ffe9a0', w * 0.05);
  line(x, [[cx, y], [cx, y + h]], '#2a1a10', 3);
  x.restore();
}

/** A gnome house: round timber walls, hat roof, lit windows. (cx, y) is the middle of its floor. */
export function house(x: C, cx: number, y: number, s: number, seed: number, fade = 0, mist = '#cfe0a0'): void {
  const r = rng(seed);
  const m = (c: string): string => mix(c, mist, fade);
  const roof = [['#c04a38', '#6e2020'], ['#4a7ab0', '#22406a'], ['#7a9a3a', '#3c5420'], ['#c8883a', '#74441a']][seed % 4];
  x.save();
  x.translate(cx, y);
  x.scale(s, s);
  blob(x, [[-62, 2], [-68, -46], [-58, -88], [58, -88], [68, -46], [62, 2]], vgrad(x, -88, 0, m('#b98a56'), m('#6a4526')));
  for (let i = -5; i <= 5; i++) line(x, [[i * 11.5, -86], [i * 12.4, -44], [i * 11.5, 0]], rgba(m('#3a2414'), 0.55), 1.8);
  for (const q of [-70, -20]) line(x, [[-65, q], [65, q]], m('#5a3a20'), 5);
  // door
  blob(x, [[-17, 2], [-18, -34], [-12, -52], [12, -52], [18, -34], [17, 2]], m('#3a2212'));
  blob(x, [[-13, 1], [-14, -32], [-8, -46], [8, -46], [14, -32], [13, 1]], m('#8a4a2a'));
  line(x, [[0, -44], [0, 0]], m('#4a2614'), 1.6);
  oval(x, 8, -20, 2.2, 2.2, m('#ffd870'));
  for (const k of [-41, 41]) {
    oval(x, k, -46, 15, 16, m('#3a2212'));
    oval(x, k, -46, 11.5, 12.5, m('#ffd070'));
    oval(x, k - 3, -50, 5, 5, m('#fff0b8'));
    line(x, [[k, -58], [k, -34]], m('#3a2212'), 2.4);
    line(x, [[k - 11, -46], [k + 11, -46]], m('#3a2212'), 2.4);
    glow(x, k, -46, 46, '#ffc05a', 0.45 * (1 - fade));
    line(x, [[k - 15, -28], [k + 15, -28]], m('#6a4526'), 6);
    for (let i = 0; i < 6; i++) oval(x, k - 12 + i * 5, -33 - r() * 3, 3.4, 3.2, m(['#ff7a9a', '#ffd84a', '#fff4e0'][i % 3]));
  }
  // chimney
  poly(x, [[34, -118], [50, -118], [50, -160], [34, -160]], m('#8a8078'));
  line(x, [[31, -160], [53, -160]], m('#5a524c'), 5);
  for (let i = 0; i < 4; i++) oval(x, 44 + i * 7, -172 - i * 15, 6 + i * 3, 5 + i * 2.4, rgba('#ffffff', 0.2 - i * 0.04));
  // crooked hat roof
  const g = x.createLinearGradient(-80, 0, 80, 0);
  g.addColorStop(0, m(mix(roof[0], '#fff0c0', 0.2)));
  g.addColorStop(1, m(roof[1]));
  blob(x, [[-90, -76], [-68, -102], [-36, -150], [-16, -196], [-34, -222], [-14, -228], [8, -200], [34, -146], [66, -102], [90, -76], [0, -70]], g);
  for (let i = 0; i < 5; i++) {
    const yy = -90 - i * 22;
    const hw = 72 - i * 13;
    for (let k = -hw; k < hw; k += 13) { x.beginPath(); x.arc(k + 6 - i * 2, yy, 7, 0, Math.PI); x.strokeStyle = rgba(m(roof[1]), 0.7); x.lineWidth = 2; x.stroke(); }
  }
  oval(x, -34, -224, 5, 5, m('#ffd870'));
  for (let i = 0; i < 12; i++) oval(x, -74 + r() * 60, -84 - r() * 14, 7, 4, m('#7a9a42'));
  x.restore();
}

export function rope(x: C, x0: number, y0: number, x1: number, y1: number, sag: number, c: string, plank: string, k = 1): void {
  const n = Math.max(4, Math.round(Math.abs(x1 - x0) / (13 * k)));
  const at = (t: number, up: number): P => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag - up];
  for (let i = 0; i <= n; i++) {
    const [a, b] = at(i / n, 0);
    poly(x, [[a - 5 * k, b], [a + 5 * k, b], [a + 5 * k, b + 5 * k], [a - 5 * k, b + 5 * k]], plank);
    if (i % 3 === 0) line(x, [at(i / n, 0), at(i / n, 26 * k)], c, 1.4 * k);
  }
  line(x, Array.from({ length: 21 }, (_, i) => at(i / 20, 26 * k)), c, 2.4 * k);
}

/* ---------- backdrops ---------- */
function caves(scene: Phaser.Scene, T: Theme, lv: number): void {
  const r = rng(lv * 53);
  const f = mk(W, WORLD_H, 0.7);
  let x = f.x;
  for (let i = 0; i < 9; i++) wrap(x, W, r() * W, 330, i + 20, () => { x.save(); x.translate(0, 560); x.scale(1.4, 0.8); glow(x, 0, 0, 230, i % 2 ? T.accent : T.mist, 0.3); x.restore(); });
  for (let i = 0; i < 20; i++) {
    const c = mix(T.far, T.mist, r() * 0.3);
    const px = r() * W;
    const col = i % 4 === 0;
    wrap(x, W, px, 170, i + 60, (q) => {
      if (col) poly(x, [[-90, 100], [-46, 330], [-30, 520], [-48, 680], [-100, 830], [104, 830], [52, 690], [34, 500], [50, 330], [96, 100]], c);
      else { spike(x, q, 230, 150 + q() * 230, 50 + q() * 45, 1, c, T.moon); spike(x, q, BASE + 20, 70 + q() * 160, 50 + q() * 60, -1, c, T.moon); }
    });
  }
  poly(x, [[0, 0], [W, 0], [W, 240], [0, 240]], T.far);
  mistFade(x, W, 420, BASE, T.mist, 0.6);
  put(scene, 'layer0', f.c);

  const m = mk(W, WORLD_H, 1);
  x = m.x;
  poly(x, [[0, 0], [W, 0], [W, 215], [0, 215]], T.mid);
  for (let i = 0; i < 17; i++) {
    const px = ((i + r() * 0.8) / 17) * W;
    const c = mix(T.mid, T.far, r() * 0.35);
    wrap(x, W, px, 190, i + 400 + lv, (q) => {
      spike(x, q, 205, 120 + q() * 260, 40 + q() * 46, 1, c, T.moon);
      if (i % 2) spike(x, q, BASE + 24, 60 + q() * 150, 54 + q() * 60, -1, c, T.moon);
      if (i % 3 === 0) crystals(x, q, 70, BASE + 4, 80 + q() * 80, i % 2 ? T.accent : T.moon);
      if (i % 4 === 1) crystals(x, q, -60, 214, 60 + q() * 50, T.accent, true);
      if (i % 3 === 1) { shroom(x, 60, BASE + 8, 120 + q() * 90, T.accent); shroom(x, 104, BASE + 8, 66 + q() * 30, T.moon); shroom(x, 20, BASE + 8, 50, T.accent); }
    });
  }
  mistFade(x, W, 520, BASE + 20, T.mist, 0.5);
  put(scene, 'layer1', m.c);

  const n = mk(W, WORLD_H, 1);
  x = n.x;
  poly(x, [[0, 0], [W, 0], [W, 170], [0, 170]], T.near);
  for (let i = 0; i < 12; i++) {
    const px = ((i + r() * 0.7) / 12) * W;
    wrap(x, W, px, 140, i + 800 + lv, (q) => {
      spike(x, q, 160, 130 + q() * 250, 34 + q() * 44, 1, T.near, T.accent);
      if (i % 2 === 0) spike(x, q, BASE + 60, 60 + q() * 110, 60 + q() * 50, -1, T.near, T.accent);
      if (i % 4 === 2) crystals(x, q, 30, BASE + 40, 74, T.accent);
    });
  }
  x.fillStyle = T.near;
  x.fillRect(0, BASE + 46, W, 200);
  put(scene, 'layer2', n.c);
}

function cypress(x: C, r: Rng, base: number, h: number, w: number, c: string, moss: string, lit: string): void {
  for (let i = -4; i <= 4; i++) {
    const e = i * w * 0.62 + (r() - 0.5) * 14;
    x.beginPath();
    x.moveTo(i * w * 0.1 - w * 0.16, base - h * 0.34);
    x.quadraticCurveTo(i * w * 0.2, base - h * 0.1, e - 5, base + 26);
    x.lineTo(e + 9, base + 26);
    x.quadraticCurveTo(i * w * 0.24 + 8, base - h * 0.1, i * w * 0.1 + w * 0.16, base - h * 0.34);
    x.fillStyle = i % 2 ? c : mix(c, '#000000', 0.2);
    x.fill();
  }
  trunk(x, r, base - h * 0.12, h * 0.86, w * 0.62, c);
  for (let i = 0; i < 8; i++) line(x, [[(r() - 0.5) * w * 0.5, base - h * 0.8], [(r() - 0.5) * w * 0.6, base - h * 0.4], [(r() - 0.5) * w, base - h * 0.08]], i % 2 ? rgba('#000000', 0.3) : rgba(lit, 0.12), 2.4);
  const tips: P[] = [];
  for (let i = 0; i < 7; i++) {
    const s = i % 2 ? 1 : -1;
    const y = base - h * (0.55 + i * 0.06);
    const ex = s * (w * 1.3 + r() * w * 2);
    const ey = y - 34 - r() * 60;
    x.beginPath();
    x.moveTo(0, y);
    x.quadraticCurveTo(ex * 0.5, y - 60, ex, ey);
    x.strokeStyle = c;
    x.lineWidth = w * 0.2;
    x.stroke();
    for (let k = 0.3; k <= 1; k += 0.14) tips.push([ex * k, y + (ey - y) * k - 60 * k * (1 - k) * 1.2]);
  }
  for (const [a, b] of tips) for (let k = 0; k < 4; k++) {
    const l = 40 + r() * 110;
    const o = a + (r() - 0.5) * 22;
    line(x, [[o, b], [o + (r() - 0.5) * 8, b + l * 0.5], [o + (r() - 0.5) * 14, b + l]], k % 2 ? moss : mix(moss, '#000000', 0.35), 2.6);
  }
}

function swamp(scene: Phaser.Scene, T: Theme, lv: number): void {
  const r = rng(lv * 71);
  const f = mk(W, WORLD_H, 0.7);
  for (let i = 0; i < 20; i++) {
    const h = 420 + r() * 200;
    const c = mix(T.far, T.mist, r() * 0.4);
    wrap(f.x, W, r() * W, 260, i + 30, (q) => cypress(f.x, q, BASE, h, 26 + q() * 14, c, mix(c, T.mist, 0.2), T.moon));
  }
  mistFade(f.x, W, 380, BASE, T.mist, 0.85);
  put(scene, 'layer0', f.c);
  const m = mk(W, WORLD_H, 1);
  for (let i = 0; i < 7; i++) {
    const px = ((i + 0.2 + r() * 0.6) / 7) * W;
    const c = mix(T.mid, T.far, r() * 0.35);
    wrap(m.x, W, px, 420, i + 200 + lv, (q) => {
      cypress(m.x, q, BASE, 520 + q() * 160, 54 + q() * 22, c, mix(T.moss, T.mid, 0.55), T.moon);
      if (i % 2) { const lx = 130; line(m.x, [[lx, 430], [lx, 560]], T.mid, 2); oval(m.x, lx, 572, 11, 14, T.accent); glow(m.x, lx, 572, 80, T.accent, 0.45); }
    });
  }
  mistFade(m.x, W, 540, BASE + 10, T.mist, 0.7);
  put(scene, 'layer1', m.c);
  const n = mk(W, WORLD_H, 1);
  for (let i = 0; i < 4; i++) wrap(n.x, W, ((i + 0.3 + r() * 0.4) / 4) * W, 480, i + 500 + lv, (q) => cypress(n.x, q, BASE + 40, 700, 70 + q() * 16, T.near, mix(T.moss, T.near, 0.7), T.accent));
  for (let i = 0; i < 70; i++) {
    const px = r() * W;
    wrap(n.x, W, px, 40, i + 3000, (q) => {
      const h = 50 + q() * 90;
      const k = (q() - 0.5) * 20;
      line(n.x, [[0, BASE + 40], [k * 0.4, BASE + 20 - h * 0.5], [k, BASE + 20 - h]], T.near, 3);
      if (i % 3 === 0) line(n.x, [[k, BASE + 22 - h], [k * 1.1, BASE - 2 - h]], mix(T.near, '#6b4424', 0.4), 8);
    });
  }
  n.x.fillStyle = vgrad(n.x, BASE + 10, BASE + 60, rgba(T.near, 0), T.near);
  n.x.fillRect(0, BASE + 10, W, 200);
  put(scene, 'layer2', n.c);
}

function blossom(x: C, px: number, py: number, s: number, c: string, open: number): void {
  glow(x, px, py, s * 2.1, c, 0.42);
  for (const [n, k, t] of [[7, 1, 0], [6, 0.7, 0.2]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + t;
    x.save();
    x.translate(px, py);
    x.scale(1, open);
    x.rotate(a);
    blob(x, [[0, 0], [-s * 0.32 * k, -s * 0.5 * k], [-s * 0.16 * k, -s * k], [0, -s * 1.12 * k], [s * 0.16 * k, -s * k], [s * 0.32 * k, -s * 0.5 * k]], vgrad(x, -s * k, 0, mix(c, '#ffffff', t ? 0.42 : 0.18), mix(c, '#2a0a3a', 0.45)));
    line(x, [[0, -s * 0.2 * k], [0, -s * 0.9 * k]], rgba('#ffffff', 0.25), 1.5);
    x.restore();
  }
  oval(x, px, py, s * 0.2, s * 0.2 * open, '#ffe89a');
  glow(x, px, py, s * 0.6, '#ffe89a', 0.6);
}

function curl(x: C, r: Rng, base: number, h: number, w: number, c: string, thorn: string): P {
  const s = r() > 0.5 ? 1 : -1;
  const pts: P[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    pts.push([Math.sin(t * 5 + s) * h * 0.09 + s * t * h * 0.16, base - h * t]);
  }
  for (let i = 0; i < 24; i++) line(x, [pts[i], pts[i + 1]], c, w * (1.1 - (i / 24) * 0.7));
  for (let i = 3; i < 24; i += 2) { const [a, b] = pts[i]; const k = i % 4 === 1 ? 1 : -1; poly(x, [[a, b - 5], [a + k * w * 1.3, b - 14], [a, b + 5]], thorn); }
  return pts[24];
}

function fairy(scene: Phaser.Scene, T: Theme, lv: number): void {
  const r = rng(lv * 37);
  const cols = ['#ff6ac0', '#b06aff', '#5ac8ff', '#ff9a6a'];
  const f = mk(W, WORLD_H, 0.7);
  for (let i = 0; i < 22; i++) {
    const c = mix(T.far, T.mist, r() * 0.4);
    const h = 380 + r() * 260;
    wrap(f.x, W, r() * W, 240, i + 70, (q) => {
      trunk(f.x, q, BASE, h, 20 + q() * 12, c);
      for (let k = 0; k < 4; k++) foliage(f.x, q, (q() - 0.5) * 190, BASE - h + (q() - 0.5) * 90, 90, 48, mix(c, i % 2 ? '#c06ad0' : '#6a7ae0', 0.3), 26);
    });
  }
  mistFade(f.x, W, 380, BASE, T.mist, 0.75);
  put(scene, 'layer0', f.c);
  const m = mk(W, WORLD_H, 1);
  for (let i = 0; i < 6; i++) {
    const px = ((i + r() * 0.6) / 6) * W;
    const c = mix(T.mid, T.far, r() * 0.4);
    wrap(m.x, W, px, 380, i + 120 + lv, (q) => {
      deadTree(m.x, q, BASE + 10, 620, 36, c, 3);
      for (let k = 0; k < 6; k++) foliage(m.x, q, (q() - 0.5) * 420, 330 + (q() - 0.5) * 150, 120, 50, mix(c, i % 2 ? '#a04ac0' : '#4a5ac8', 0.4), 46);
      for (let k = 0; k < 3; k++) { const a = (q() - 0.5) * 320; const b = 440 + q() * 110; line(m.x, [[a, 360], [a, b]], c, 1.6); oval(m.x, a, b + 9, 8, 11, '#ffe6a0'); line(m.x, [[a - 8, b], [a + 8, b]], '#4a2a4a', 3); glow(m.x, a, b + 9, 58, k % 2 ? '#ffb05a' : '#ff7ad8', 0.5); }
    });
  }
  for (let i = 0; i < 9; i++) {
    const px = ((i + 0.3 + r() * 0.5) / 9) * W;
    wrap(m.x, W, px, 260, i + 900 + lv, (q) => { const [a, b] = curl(m.x, q, BASE + 20, 170 + q() * 230, 13, mix(T.mid, '#3a6a4a', 0.4), mix(T.mid, '#c04a80', 0.3)); blossom(m.x, a, b, 52 + q() * 40, cols[i % 4], 0.62 + q() * 0.25); });
  }
  mistFade(m.x, W, 560, BASE + 20, T.mist, 0.5);
  put(scene, 'layer1', m.c);
  const n = mk(W, WORLD_H, 1);
  for (let i = 0; i < 9; i++) {
    const px = ((i + r() * 0.7) / 9) * W;
    wrap(n.x, W, px, 420, i + 40 + lv, (q) => {
      const arc: P[] = [];
      const l = 190 + q() * 190;
      const hh = 130 + q() * 190;
      for (let k = 0; k <= 26; k++) { const t = k / 26; arc.push([(t - 0.5) * l * 1.7, BASE + 40 - Math.sin(t * Math.PI) * hh]); }
      for (let k = 0; k < 26; k++) line(n.x, [arc[k], arc[k + 1]], T.near, 15 - Math.abs(k - 13) * 0.35);
      for (let k = 2; k < 25; k += 2) { const [a, b] = arc[k]; const s = k % 4 ? 1 : -1; poly(n.x, [[a - 7, b], [a + s * 8, b - s * 30], [a + 7, b]], T.near); }
      if (i % 3 === 0) blossom(n.x, arc[13][0], arc[13][1], 40, cols[(i + 1) % 4], 0.7);
    });
  }
  for (let i = 0; i < 90; i++) wrap(n.x, W, r() * W, 30, i + 6000, (q) => line(n.x, [[0, BASE + 40], [(q() - 0.5) * 24, BASE - q() * 50]], T.near, 4));
  n.x.fillStyle = T.near;
  n.x.fillRect(0, BASE + 36, W, 200);
  put(scene, 'layer2', n.c);
}

function giant(x: C, r: Rng, w: number, c: string, lit: string): void {
  const g = x.createLinearGradient(-w, 0, w, 0);
  g.addColorStop(0, mix(c, lit, 0.34));
  g.addColorStop(0.5, c);
  g.addColorStop(1, mix(c, '#0c140c', 0.4));
  poly(x, [[-w * 0.8, 0], [-w * 0.74, 420], [-w * 0.9, 700], [-w * 1.6, 920], [w * 1.7, 920], [w * 0.94, 700], [w * 0.76, 420], [w * 0.84, 0]], g);
  for (let i = 0; i < 24; i++) { const a = (r() - 0.5) * w * 1.4; line(x, [[a, r() * 300], [a + (r() - 0.5) * 16, 400 + r() * 100], [a * 1.25, 700 + r() * 150]], i % 3 ? rgba('#1c1208', 0.22) : rgba(lit, 0.22), 1.5 + r() * 3); }
  for (let i = 0; i < 3; i++) { const b = 300 + r() * 400; oval(x, (r() - 0.5) * w * 0.7, b, w * 0.13, w * 0.19, rgba('#1c1208', 0.4)); }
}

function village(scene: Phaser.Scene, T: Theme, lv: number): void {
  const r = rng(lv * 29);
  const f = mk(W, WORLD_H, 0.7);
  for (let i = 0; i < 11; i++) {
    const c = mix(T.far, T.mist, 0.25 + r() * 0.35);
    wrap(f.x, W, ((i + r() * 0.7) / 11) * W, 200, i + 11, (q) => {
      giant(f.x, q, 26 + q() * 24, c, T.moon);
      if (i % 2) house(f.x, 40, 470 + q() * 170, 0.52, i, 0.52, T.mist);
      for (let k = 0; k < 5; k++) foliage(f.x, q, (q() - 0.5) * 260, 170 + q() * 200, 110, 46, mix(T.moss, T.mist, 0.52), 34);
    });
  }
  mistFade(f.x, W, 420, 860, T.mist, 0.8);
  put(scene, 'layer0', f.c);
  const m = mk(W, WORLD_H, 1);
  const n = 5;
  const spots: P[] = [];
  for (let i = 0; i < n; i++) spots.push([((i + 0.25 + r() * 0.4) / n) * W, 500 + (i % 2) * 120 + r() * 40]);
  for (let i = 0; i < n; i++) {
    const a = spots[i];
    const b = spots[(i + 1) % n];
    const bx = i === n - 1 ? b[0] + W : b[0];
    for (const d of [0, -W]) rope(m.x, a[0] + 70 + d, a[1], bx - 70 + d, b[1], 34, mix('#6a4a2a', T.mist, 0.2), mix('#a8804e', T.mist, 0.25), 0.9);
  }
  spots.forEach(([px, py], i) => wrap(m.x, W, px, 300, i + 90 + lv, (q) => {
    giant(m.x, q, 52 + q() * 14, mix(T.mid, '#6a4a30', 0.55), T.moon);
    for (const k of [-1, 1]) line(m.x, [[k * 40, py + 90], [k * 92, py + 8]], mix('#5a3a20', T.mist, 0.1), 9);
    poly(m.x, [[-112, py], [112, py], [108, py + 14], [-108, py + 14]], mix('#a8804e', T.mist, 0.12));
    house(m.x, 0, py, 0.96, i + lv, 0.12, T.mist);
    for (let k = -104; k <= 104; k += 26) if (Math.abs(k) > 58) line(m.x, [[k, py], [k, py - 28]], mix('#6a4526', T.mist, 0.1), 4);
    for (const k of [-1, 1]) line(m.x, [[k * 60, py - 27], [k * 108, py - 27]], mix('#8a6238', T.mist, 0.1), 4);
  }));
  for (let i = 0; i < 24; i++) { const px = r() * W; const py = 120 + r() * 200; wrap(m.x, W, px, 180, i + 700, (q) => foliage(m.x, q, 0, py, 140, 52, mix(T.moss, T.mist, 0.18), 60)); }
  for (let i = 0; i < 14; i++) wrap(m.x, W, r() * W, 160, i + 1700, (q) => foliage(m.x, q, 0, 880, 130, 50, mix(T.moss, T.mid, 0.4), 44));
  mistFade(m.x, W, 640, 900, T.mist, 0.5);
  put(scene, 'layer1', m.c);
  const e = mk(W, WORLD_H, 1);
  for (let i = 0; i < 15; i++) { const px = r() * W; const py = 60 + r() * 120; wrap(e.x, W, px, 190, i + 60, (q) => { foliage(e.x, q, 0, py, 150, 56, mix(T.moss, T.near, 0.5), 60); for (let k = 0; k < 4; k++) { const a = (q() - 0.5) * 200; line(e.x, [[a, py + 20], [a + 4, py + 80 + q() * 90]], mix(T.moss, T.near, 0.4), 2.4); } }); }
  for (let i = 0; i < 16; i++) wrap(e.x, W, r() * W, 170, i + 1100, (q) => foliage(e.x, q, 0, 886, 140, 40, mix(T.moss, T.near, 0.62), 50));
  put(scene, 'layer2', e.c);
}

function turret(x: C, r: Rng, cx: number, top: number, base: number, tw: number, c: string, lit: string, roof: string, win: string): void {
  const g = x.createLinearGradient(cx - tw, 0, cx + tw, 0);
  g.addColorStop(0, mix(c, lit, 0.32));
  g.addColorStop(0.55, c);
  g.addColorStop(1, mix(c, '#000000', 0.42));
  poly(x, [[cx - tw * 0.86, top], [cx - tw * 0.78, (top + base) / 2], [cx - tw * 1.2, base], [cx + tw * 1.2, base], [cx + tw * 0.78, (top + base) / 2], [cx + tw * 0.86, top]], g);
  for (let i = 0; i < 9; i++) { const a = cx + (r() - 0.5) * tw * 1.5; line(x, [[a, top + 10], [a + (r() - 0.5) * 10, (top + base) / 2], [a + (a - cx) * 0.2, base]], i % 2 ? rgba('#000000', 0.24) : rgba(lit, 0.16), 2.4); }
  poly(x, [[cx - tw * 1.08, top], [cx + tw * 1.08, top], [cx + tw * 0.96, top + 20], [cx - tw * 0.96, top + 20]], mix(c, lit, 0.18));
  for (let k = -2; k <= 2; k++) poly(x, [[cx + k * tw * 0.44 - tw * 0.14, top + 1], [cx + k * tw * 0.44 - tw * 0.12, top - 17], [cx + k * tw * 0.44 + tw * 0.12, top - 17], [cx + k * tw * 0.44 + tw * 0.14, top + 1]], mix(c, lit, 0.18));
  blob(x, [[cx - tw * 1.12, top - 10], [cx - tw * 0.6, top - tw * 0.9], [cx - tw * 0.2, top - tw * 2.3], [cx - tw * 0.5, top - tw * 2.8], [cx + tw * 0.06, top - tw * 2.65], [cx + tw * 0.55, top - tw], [cx + tw * 1.12, top - 10]], vgrad(x, top - tw * 2.8, top, mix(roof, '#ffffff', 0.16), mix(roof, '#000000', 0.45)));
  for (let yy = top + 44; yy < base - 60; yy += 92) { blob(x, [[cx - 9, yy + 30], [cx - 9, yy + 6], [cx, yy - 7], [cx + 9, yy + 6], [cx + 9, yy + 30]], win); line(x, [[cx, yy - 4], [cx, yy + 28]], '#3a2418', 2.4); glow(x, cx, yy + 12, 50, win, 0.4); }
}

function castle(scene: Phaser.Scene, T: Theme, lv: number): void {
  const r = rng(lv * 19);
  const inside = lv >= 22;
  const bark = '#7a5638';
  const f = mk(W, WORLD_H, 0.7);
  let x = f.x;
  if (!inside) {
    // the Great Tree itself, far off: a castle grown out of one trunk
    for (let i = 0; i < 16; i++) wrap(x, W, r() * W, 200, i + 9, (q) => { const h = 210 + q() * 120; trunk(x, q, BASE, h, 18, mix(T.far, T.mist, 0.3)); for (let k = 0; k < 3; k++) foliage(x, q, (q() - 0.5) * 120, BASE - h, 90, 50, mix(T.far, T.mist, 0.34), 26); });
    const c = mix(bark, T.mist, 0.36);
    const cx = W * 0.42;
    for (let k = 0; k < 40; k++) { const a = Math.PI * (1.02 + r() * 0.96); const q = 230 + r() * 260; foliage(x, r, cx + Math.cos(a) * q * 1.45, 330 + Math.sin(a) * q * 0.62, 120, 52, mix('#8a7a3a', T.mist, 0.36 + r() * 0.2), 42); }
    for (const s of [-1, 1]) { line(x, [[cx + s * 60, 470], [cx + s * 220, 380], [cx + s * 420, 300]], c, 44); line(x, [[cx + s * 200, 390], [cx + s * 300, 270]], c, 24); }
    poly(x, [[cx - 150, 260], [cx - 135, 520], [cx - 200, 700], [cx - 420, 860], [cx + 430, 860], [cx + 210, 700], [cx + 140, 520], [cx + 155, 260]], vgrad(x, 260, 860, mix(c, T.moon, 0.2), mix(c, '#000000', 0.2)));
    for (let i = 0; i < 30; i++) { const a = (r() - 0.5) * 250; line(x, [[cx + a, 270], [cx + a * 0.95, 540], [cx + a * 1.7, 850]], i % 2 ? rgba('#000000', 0.18) : rgba(T.moon, 0.14), 3); }
    for (const [dx, tp, tw] of [[-170, 330, 44], [170, 350, 44], [-80, 210, 40], [84, 220, 40], [0, 130, 54], [-300, 560, 38], [310, 570, 38]]) turret(x, r, cx + dx, tp, tp + 260, tw, c, T.moon, mix('#a83a4a', T.mist, 0.25), '#ffd88a');
    stained(x, cx, 400, 90, 150, 4);
    blob(x, [[cx - 64, 800], [cx - 64, 660], [cx, 600], [cx + 64, 660], [cx + 64, 800]], '#2a1a14');
    glow(x, cx, 740, 110, '#ffb04a', 0.6);
    for (const s of [-1, 1]) banner(x, cx + s * 100, 420, 34, 110);
    mistFade(x, W, 470, BASE, T.mist, 0.7);
  } else {
    poly(x, [[0, 0], [W, 0], [W, 900], [0, 900]], vgrad(x, 100, 860, mix(T.far, T.moon, 0.12), mix(T.far, '#000000', 0.35)));
    for (let i = 0; i < 160; i++) { const a = r() * W; const b = r() * 500; wrap(x, W, a, 20, i, (q) => line(x, [[0, b], [(q() - 0.5) * 24, b + 160], [(q() - 0.5) * 30, b + 330]], i % 2 ? rgba('#000000', 0.2) : rgba(T.moon, 0.1), 2 + q() * 5)); }
    for (let i = 0; i < 6; i++) wrap(x, W, ((i + 0.5) / 6) * W, 190, i, () => stained(x, 0, 330, 120, 290, i + lv * 7));
    mistFade(x, W, 560, 880, T.mist, 0.4);
  }
  put(scene, 'layer0', f.c);

  const m = mk(W, WORLD_H, 1);
  x = m.x;
  const mc = mix(bark, T.mid, 0.45);
  const n = 4;
  if (!inside) {
    const top = 560;
    poly(x, [[0, top], [W, top], [W, 900], [0, 900]], vgrad(x, top, 880, mix(mc, T.moon, 0.14), mix(mc, '#000000', 0.45)));
    for (let k = 0; k < W; k += 45) poly(x, [[k + 6, top + 3], [k + 8, top - 28], [k + 32, top - 32], [k + 35, top + 3]], mix(mc, T.moon, 0.15));
    for (let i = 0; i < 90; i++) { const b = top + 10 + r() * 60; wrap(x, W, r() * W, 60, i, (q) => line(x, [[0, b], [(q() - 0.5) * 40, b + 110], [(q() - 0.5) * 60, b + 260]], i % 2 ? rgba('#000000', 0.25) : rgba(T.moon, 0.13), 2 + q() * 5)); }
    for (let i = 0; i < n; i++) wrap(x, W, ((i + 0.5) / n) * W, 330, i + lv, (q) => {
      turret(x, q, 0, 400 - (i % 2) * 60, 880, 62, mc, T.moon, i % 2 ? '#a83a4a' : '#3a5a9a', '#ffd070');
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 46, 640); x.bezierCurveTo(s * 120, 600, s * 150, 700, s * 190, 880); x.strokeStyle = mix(mc, '#000000', 0.2); x.lineWidth = 24; x.stroke(); }
      if (i % 2) stained(x, 222, 610, 66, 130, i + 3); else banner(x, 222, 590, 54, 150);
      foliage(x, q, -150, 530, 70, 26, mix(T.moss, T.mid, 0.3), 30);
    });
  } else {
    for (let i = 0; i < n; i++) wrap(x, W, ((i + 0.5) / n) * W, 330, i + lv, (q) => {
      giant(x, q, 44, mix(mc, T.mid, 0.3), T.moon);
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 30, 430); x.quadraticCurveTo(s * 60, 250, s * 226, 210); x.strokeStyle = mix(mc, '#000000', 0.25); x.lineWidth = 34; x.stroke(); x.strokeStyle = rgba(T.moon, 0.13); x.lineWidth = 4; x.stroke(); }
      banner(x, 0, 400, 62, 180);
      line(x, [[225, 210], [225, 370]], '#2a1a10', 3);
      x.beginPath(); x.ellipse(225, 384, 66, 15, 0, 0, TAU); x.strokeStyle = '#c89a4a'; x.lineWidth = 6; x.stroke();
      for (let k = -2; k <= 2; k++) { line(x, [[225 + k * 30, 380], [225 + k * 30, 364]], '#f4ead0', 6); oval(x, 225 + k * 30, 356, 4, 8, '#ffe08a'); glow(x, 225 + k * 30, 356, 46, '#ffb04a', 0.5); }
    });
    mistFade(x, W, 620, 880, T.mist, 0.3);
  }
  put(scene, 'layer1', m.c);

  const e = mk(W, WORLD_H, 1);
  x = e.x;
  for (let i = 0; i < (inside ? 2 : 3); i++) wrap(x, W, ((i + 0.2 + r() * 0.3) / (inside ? 2 : 3)) * W, 330, i + 5, (q) => {
    for (const s of [-1, 1]) {
      x.beginPath(); x.moveTo(s * 130, 900); x.bezierCurveTo(s * 170, 600, s * 120, 460, 0, 430); x.strokeStyle = T.near; x.lineWidth = 42; x.stroke();
      x.beginPath(); x.moveTo(s * 158, 900); x.bezierCurveTo(s * 186, 600, s * 130, 450, s * 10, 408); x.strokeStyle = mix(T.near, T.moon, 0.14); x.lineWidth = 5; x.stroke();
      branch(x, q, s * 140, 560, s > 0 ? -0.6 : -2.5, 70, 12, T.near, 2);
    }
    for (let k = 0; k < 5; k++) { const a = (q() - 0.5) * 200; line(x, [[a, 450], [a + 5, 490 + q() * 60]], T.near, 3); }
  });
  x.fillStyle = vgrad(x, BASE + 10, BASE + 70, rgba(T.near, 0), T.near);
  x.fillRect(0, BASE + 10, W, 200);
  put(scene, 'layer2', e.c);
}


function trolls(scene: Phaser.Scene, T: Theme, lv: number): void {
  const r = rng(lv * 41 + 7);
  const f = mk(W, WORLD_H, 0.7);
  // distant craggy mountain peaks & rain-swept silhouettes
  for (let i = 0; i < 8; i++) wrap(f.x, W, ((i + r() * 0.5) / 8) * W, 240, i + 11, (q) => {
    const h = 240 + q() * 240;
    const wd = 150 + q() * 110;
    poly(f.x, [[-wd, BASE + 40], [-wd * 0.55, BASE - h * 0.65], [-wd * 0.1, BASE - h], [wd * 0.35, BASE - h * 0.7], [wd, BASE + 40]], mix(T.far, T.mist, 0.28 + q() * 0.3));
  });
  mistFade(f.x, W, 420, 860, T.mist, 0.75);
  put(scene, 'layer0', f.c);
  const m = mk(W, WORLD_H, 1);
  // mossy monoliths, stone arches, bone totems
  for (let i = 0; i < 6; i++) wrap(m.x, W, ((i + 0.3 + r() * 0.4) / 6) * W, 220, i + 90 + lv, (q) => {
    const h = 260 + q() * 180;
    poly(m.x, [[-44, BASE + 40], [-36, BASE - h], [10, BASE - h - 22], [40, BASE - h + 18], [48, BASE + 40]], vgrad(m.x, BASE - h, BASE + 40, mix(T.mid, T.moon, 0.16), T.mid));
    for (let k = 0; k < 5; k++) line(m.x, [[-24 + k * 12, BASE - h + 30], [-18 + k * 12, BASE - 40]], rgba('#000000', 0.22), 2.5);
    // bone totem crossbars & hanging skull
    if (i % 2 === 0) {
      line(m.x, [[-56, BASE - h + 58], [56, BASE - h + 46]], '#b8b29c', 7);
      oval(m.x, 0, BASE - h + 74, 16, 18, '#cfc9b0');
      oval(m.x, -5, BASE - h + 72, 4, 4, '#12181c');
      oval(m.x, 6, BASE - h + 72, 4, 4, '#12181c');
    }
    if (i % 3 === 1) {
      // glowing eyes in a dark crevice
      oval(m.x, -10, BASE - 90, 4, 3, '#ffe878');
      oval(m.x, 6, BASE - 90, 4, 3, '#ffe878');
      glow(m.x, -2, BASE - 90, 26, '#ffe060', 0.45);
    }
  });
  mistFade(m.x, W, 620, 880, T.mist, 0.5);
  put(scene, 'layer1', m.c);
  const e = mk(W, WORLD_H, 1);
  for (let i = 0; i < 6; i++) wrap(e.x, W, ((i + r() * 0.6) / 6) * W, 180, i + 400, (q) => {
    poly(e.x, [[-60, BASE + 60], [-30, BASE - 80 - q() * 70], [34, BASE - 50 - q() * 60], [66, BASE + 60]], T.near);
  });
  e.x.fillStyle = T.near; e.x.fillRect(0, BASE + 30, W, 200);
  put(scene, 'layer2', e.c);
}

function orcs(scene: Phaser.Scene, T: Theme, lv: number): void {
  const r = rng(lv * 47 + 13);
  const f = mk(W, WORLD_H, 0.7);
  // volcanic ridges & smoke plumes
  for (let i = 0; i < 7; i++) wrap(f.x, W, ((i + r() * 0.5) / 7) * W, 260, i + 17, (q) => {
    const h = 210 + q() * 210;
    const wd = 160 + q() * 120;
    poly(f.x, [[-wd, BASE + 40], [-wd * 0.35, BASE - h], [wd * 0.3, BASE - h * 0.85], [wd, BASE + 40]], mix(T.far, T.mist, 0.25 + q() * 0.3));
    if (i % 3 === 0) glow(f.x, 0, BASE - h + 10, 120, '#ff6a2a', 0.32);
  });
  mistFade(f.x, W, 440, 860, T.mist, 0.72);
  put(scene, 'layer0', f.c);
  const m = mk(W, WORLD_H, 1);
  // iron palisades, war banners, burning braziers
  for (let i = 0; i < 8; i++) wrap(m.x, W, ((i + 0.2 + r() * 0.4) / 8) * W, 180, i + 120 + lv, (q) => {
    const h = 180 + q() * 120;
    for (let k = -2; k <= 2; k++) {
      const sh = h - Math.abs(k) * 24;
      poly(m.x, [[k * 24 - 10, BASE + 40], [k * 24 - 7, BASE - sh + 26], [k * 24, BASE - sh], [k * 24 + 7, BASE - sh + 26], [k * 24 + 10, BASE + 40]], mix(T.mid, '#4a2820', 0.35));
    }
    if (i % 2 === 0) {
      line(m.x, [[68, BASE + 40], [68, BASE - 210]], '#3c261c', 7);
      poly(m.x, [[72, BASE - 200], [126, BASE - 186], [116, BASE - 110], [92, BASE - 134], [72, BASE - 104]], '#9c241e');
    } else {
      // burning brazier
      poly(m.x, [[44, BASE - 100], [82, BASE - 100], [74, BASE - 76], [52, BASE - 76]], '#241a18');
      line(m.x, [[63, BASE - 76], [63, BASE + 40]], '#241a18', 8);
      glow(m.x, 63, BASE - 116, 86, '#ff7a2a', 0.65);
      oval(m.x, 63, BASE - 112, 14, 18, '#ffd06a');
    }
  });
  mistFade(m.x, W, 640, 880, T.mist, 0.45);
  put(scene, 'layer1', m.c);
  const e = mk(W, WORLD_H, 1);
  for (let i = 0; i < 14; i++) wrap(e.x, W, r() * W, 80, i + 700, (q) => {
    const h = 60 + q() * 90;
    poly(e.x, [[-12, BASE + 60], [0, BASE - h], [12, BASE + 60]], T.near);
  });
  e.x.fillStyle = T.near; e.x.fillRect(0, BASE + 30, W, 200);
  put(scene, 'layer2', e.c);
}

function elves(scene: Phaser.Scene, T: Theme, lv: number): void {
  const r = rng(lv * 53 + 19);
  const f = mk(W, WORLD_H, 0.7);
  // silver-barked ancient oaks & sunlit canopy
  for (let i = 0; i < 11; i++) wrap(f.x, W, ((i + r() * 0.6) / 11) * W, 200, i + 23, (q) => {
    const w = 22 + q() * 20;
    poly(f.x, [[-w, 0], [-w * 0.9, 600], [-w * 1.4, BASE + 40], [w * 1.4, BASE + 40], [w * 0.9, 600], [w, 0]], mix(T.far, '#dce8e6', 0.32));
    foliage(f.x, q, 0, 160 + q() * 140, 130, 54, mix(T.moss, T.mist, 0.42), 36);
  });
  mistFade(f.x, W, 420, 860, T.mist, 0.74);
  put(scene, 'layer0', f.c);
  const m = mk(W, WORLD_H, 1);
  // marble arches & golden hanging lanterns
  for (let i = 0; i < 5; i++) wrap(m.x, W, ((i + 0.5) / 5) * W, 260, i + 160 + lv, (q) => {
    giant(m.x, q, 40, mix(T.mid, '#c8d6d2', 0.45), '#ffffff');
    // marble arch beside the trunk
    const ax = 150;
    m.x.beginPath(); m.x.arc(ax, 540, 74, Math.PI, 0); m.x.lineTo(ax + 74, BASE + 40); m.x.lineTo(ax + 54, BASE + 40); m.x.lineTo(ax + 54, 540); m.x.arc(ax, 540, 54, 0, Math.PI, true); m.x.lineTo(ax - 54, BASE + 40); m.x.lineTo(ax - 74, BASE + 40); m.x.closePath();
    m.x.fillStyle = mix('#d6ded8', T.mist, 0.35); m.x.fill();
    // hanging golden lantern
    line(m.x, [[ax, 486], [ax, 545]], '#d8b45c', 2.5);
    oval(m.x, ax, 558, 10, 15, '#ffe89a');
    glow(m.x, ax, 558, 56, '#ffd86a', 0.55);
  });
  for (let i = 0; i < 18; i++) wrap(m.x, W, r() * W, 180, i + 800, (q) => foliage(m.x, q, 0, 120 + q() * 140, 140, 48, mix(T.moss, '#e8f4d0', 0.16), 44));
  mistFade(m.x, W, 620, 880, T.mist, 0.42);
  put(scene, 'layer1', m.c);
  const e = mk(W, WORLD_H, 1);
  for (let i = 0; i < 70; i++) wrap(e.x, W, r() * W, 30, i + 900, (q) => line(e.x, [[0, BASE + 40], [(q() - 0.5) * 26, BASE - 20 - q() * 44]], T.near, 3.5));
  e.x.fillStyle = T.near; e.x.fillRect(0, BASE + 34, W, 200);
  put(scene, 'layer2', e.c);
}

function dwarves(scene: Phaser.Scene, T: Theme, lv: number): void {
  const f = mk(W, WORLD_H, 0.7);
  // subterranean cavern ceiling + distant magma glow
  f.x.fillStyle = vgrad(f.x, 540, BASE + 60, rgba('#ff6a22', 0), rgba('#ff6a22', 0.42));
  f.x.fillRect(0, 540, W, 360);
  for (let i = 0; i < 9; i++) wrap(f.x, W, ((i + 0.3) / 9) * W, 160, i + 31, (q) => {
    poly(f.x, [[-34, 0], [-28, BASE + 40], [28, BASE + 40], [34, 0]], mix(T.far, T.mist, 0.25));
    // carved amber rune diamond
    const ry = 360 + (i % 3) * 110;
    line(f.x, [[-12, ry], [0, ry - 20], [12, ry], [0, ry + 20], [-12, ry]], T.accent, 3);
    glow(f.x, 0, ry, 40, T.accent, 0.4);
  });
  mistFade(f.x, W, 520, 880, T.mist, 0.55);
  put(scene, 'layer0', f.c);
  const m = mk(W, WORLD_H, 1);
  // colossal granite pillars, iron chains, glowing forge arches
  for (let i = 0; i < 5; i++) wrap(m.x, W, ((i + 0.5) / 5) * W, 240, i + 210 + lv, (q) => {
    poly(m.x, [[-56, 0], [-48, BASE + 40], [48, BASE + 40], [56, 0]], vgrad(m.x, 0, BASE, mix(T.mid, '#807878', 0.28), T.mid));
    poly(m.x, [[-68, 220], [68, 220], [60, 260], [-60, 260]], mix(T.mid, '#9a8c84', 0.32));
    for (const ry of [360, 500, 640]) {
      line(m.x, [[-18, ry], [0, ry - 24], [18, ry], [0, ry + 24], [-18, ry]], '#ffb84a', 3.5);
      glow(m.x, 0, ry, 44, '#ff9830', 0.45);
    }
    // hanging iron chain to the next pillar
    m.x.beginPath(); m.x.moveTo(54, 248); m.x.quadraticCurveTo(180, 340, 310, 248); m.x.strokeStyle = '#3a3c42'; m.x.lineWidth = 7; m.x.stroke();
  });
  put(scene, 'layer1', m.c);
  const e = mk(W, WORLD_H, 1);
  for (let i = 0; i < 8; i++) wrap(e.x, W, ((i + 0.5) / 8) * W, 120, i + 600, (q) => spike(e.x, q, 0, 90 + q() * 110, 36 + q() * 24, 1, T.near, T.accent));
  e.x.fillStyle = vgrad(e.x, BASE + 10, BASE + 70, rgba('#ff6a22', 0), T.near);
  e.x.fillRect(0, BASE + 10, W, 200);
  put(scene, 'layer2', e.c);
}

function mancastle(scene: Phaser.Scene, T: Theme, lv: number): void {
  const inside = lv >= 47;
  const f = mk(W, WORLD_H, 0.7);
  if (!inside) {
    // grand stone citadel spires on the skyline
    for (let i = 0; i < 6; i++) wrap(f.x, W, ((i + 0.4) / 6) * W, 240, i + 41, (q) => {
      const h = 300 + q() * 180;
      poly(f.x, [[-50, BASE + 40], [-46, BASE - h], [46, BASE - h], [50, BASE + 40]], mix(T.far, T.mist, 0.3));
      poly(f.x, [[-58, BASE - h], [0, BASE - h - 90], [58, BASE - h]], mix('#6a2834', T.mist, 0.4));
      oval(f.x, 0, BASE - h + 60, 14, 24, '#ffd878');
      glow(f.x, 0, BASE - h + 60, 48, '#ffb84a', 0.45);
    });
    mistFade(f.x, W, 440, 860, T.mist, 0.72);
  } else {
    // cathedral interior stained glass & vaulting
    f.x.fillStyle = vgrad(f.x, 0, BASE, T.skyTop, mix(T.far, '#241828', 0.4));
    f.x.fillRect(0, 0, W, WORLD_H);
    for (let i = 0; i < 5; i++) stained(f.x, ((i + 0.5) / 5) * W, 220, 110, 320, i + 50);
  }
  put(scene, 'layer0', f.c);
  const m = mk(W, WORLD_H, 1);
  for (let i = 0; i < 5; i++) wrap(m.x, W, ((i + 0.5) / 5) * W, 260, i + 260 + lv, (q) => {
    // stone castle buttresses, battlements, royal crimson banners
    poly(m.x, [[-52, 180], [-46, BASE + 40], [46, BASE + 40], [52, 180]], vgrad(m.x, 180, BASE, mix(T.mid, '#a8a2ac', 0.3), T.mid));
    for (let k = -2; k <= 2; k += 2) poly(m.x, [[k * 20 - 10, 182], [k * 20 - 10, 152], [k * 20 + 10, 152], [k * 20 + 10, 182]], mix(T.mid, '#b8b0bc', 0.35));
    banner(m.x, 0, 340, 58, 170);
    if (inside) {
      // golden candelabra glow
      line(m.x, [[180, 180], [180, 330]], '#3a2a1c', 4);
      glow(m.x, 180, 340, 74, '#ffd068', 0.55);
      oval(m.x, 180, 340, 18, 10, '#ffe89a');
    }
  });
  mistFade(m.x, W, 620, 880, T.mist, 0.4);
  put(scene, 'layer1', m.c);
  const e = mk(W, WORLD_H, 1);
  for (let i = 0; i < 4; i++) wrap(e.x, W, ((i + 0.25) / 4) * W, 220, i + 700, () => {
    poly(e.x, [[-34, BASE + 60], [-30, 540], [30, 540], [34, BASE + 60]], T.near);
  });
  e.x.fillStyle = T.near; e.x.fillRect(0, BASE + 30, W, 200);
  put(scene, 'layer2', e.c);
}

export function buildWorld(scene: Phaser.Scene, T: Theme, lv: number): void {
  [buildForest, caves, swamp, fairy, village, castle, trolls, orcs, elves, dwarves, mancastle][T.world](scene, T, lv);
}

/* ---------- things you stand on ---------- */
export function ledgeCanvas(w: number, T: Theme, seed: number, drop: number | null = null): HTMLCanvasElement {
  const rooted = drop != null && drop > 28 && drop <= 460;
  const base = T.world === 3 ? 150 : T.world === 2 ? 120 : 96;
  const tall = rooted ? Math.max(base, drop! + 18) : base;
  const { c, x } = mk(w + PAD * 2, tall + PAD, 1.5);
  const r = rng(seed);
  x.translate(PAD, PAD);
  const kind = seed % 3;
  if (T.world === 1) {
    // cavern shelf: layered rock with a lit lip, crystal clusters hanging underneath
    const pts: P[] = [[-4, 3], [w + 4, 3], [w + 1, 16]];
    for (let i = 8; i >= 0; i--) pts.push([(w / 8) * i + (r() - 0.5) * 10, 22 + r() * 16 + (i % 2) * 8]);
    pts.push([-2, 18]);
    poly(x, pts, vgrad(x, 0, 52, mix(T.soil, '#a8b4d8', 0.42), mix(T.soil, '#000000', 0.62)));
    for (let i = 0; i < w / 34; i++) { const a = 16 + r() * (w - 32); line(x, [[a, 7], [a + 7, 18], [a - 4, 30]], rgba('#000000', 0.38), 1.6); }
    line(x, [[-3, 2], [w + 3, 2]], mix(T.moss, '#ffffff', 0.35), 4);
    for (let i = 0; i < w / 9; i++) oval(x, r() * w, 4, 7, 3, mix(T.moss, '#0a1018', r() * 0.4));
    crystals(x, r, w * 0.22, 30, 22, T.accent, true);
    crystals(x, r, w * 0.74, 30, 28, T.accent, true);
    // stone buttress down to the dark, so the shelf reads as part of the cave
    if (kind !== 1) { const bx = kind === 0 ? w * 0.5 : w * 0.32; poly(x, [[bx - 16, 30], [bx + 16, 30], [bx + 10, tall - 4], [bx - 11, tall - 4]], mix(T.soil, '#000000', 0.35)); }
  } else if (T.world === 2) {
    if (kind === 2) {
      // mossy bog hummock: a mound of peat and roots rising out of the mire
      blob(x, [[-8, 16], [6, 2], [w * 0.5, -3], [w - 6, 2], [w + 8, 16], [w - 10, 34], [w * 0.55, 46], [12, 34]], vgrad(x, -3, 46, '#5a5230', '#1a1a0e'));
      for (let i = 0; i < w / 16; i++) { const a = 8 + r() * (w - 16); line(x, [[a, 30], [a + (r() - 0.5) * 14, 52 + r() * 40]], '#2a2214', 3); }
      for (let i = 0; i < w / 7; i++) { const a = r() * w; line(x, [[a, 4], [a + (r() - 0.5) * 6, -4 - r() * 8]], mix(T.moss, '#c8dc8a', r() * 0.3), 1.6); }
      line(x, [[6, 2], [w * 0.5, -2], [w - 6, 2]], rgba('#d8f08a', 0.35), 2);
    } else {
      // plank jetty on sunken pilings, moss hanging off the boards
      const pile = rooted ? drop! + 8 : tall - 6;
      for (const a of [16, w - 24]) { line(x, [[a + 4, 12], [a + 6, pile]], '#241f16', 9); line(x, [[a + 2, 12], [a + 3, pile - 2]], rgba('#8a7a50', 0.35), 2); }
      poly(x, [[2, 13], [w - 2, 13], [w - 5, 22], [5, 22]], '#241f16');
      for (let a = 0; a < w - 4; a += 19) poly(x, [[a + 0.5, 0], [Math.min(w, a + 18), r() * 2], [Math.min(w, a + 18), 14 + r() * 2], [a + 0.5, 14]], mix('#6a5c40', r() > 0.5 ? '#000000' : '#c8c090', r() * 0.22));
      line(x, [[0, 1], [w, 1]], rgba('#e8f0b0', 0.22), 2);
      for (let i = 0; i < w / 7; i++) { const a = r() * w; line(x, [[a, 14], [a + (r() - 0.5) * 6, 22 + r() * 40]], mix(T.moss, '#0c1408', r() * 0.4), 2.4); }
    }
  } else if (T.world === 3) {
    if (kind === 1 || !rooted) {
      // twisted fae branch, curling up at the tips, hung with vines
      x.lineCap = 'round';
      line(x, [[-6, 12], [w * 0.3, 4], [w * 0.7, 5], [w + 6, 10]], '#3a2248', 16);
      line(x, [[-6, 8], [w * 0.3, 1], [w * 0.7, 2], [w + 6, 6]], '#6a4a7a', 5);
      line(x, [[-4, 14], [-16, -4]], '#3a2248', 7);
      line(x, [[w + 4, 12], [w + 16, -6]], '#3a2248', 7);
      for (let i = 0; i < w / 26; i++) { const a = 14 + r() * (w - 28); const h = 40 + r() * 80; line(x, [[a, 12], [a + 6, 12 + h * 0.5], [a - 2, 12 + h]], '#3f7a52', 2.6); oval(x, a - 2, 14 + h, 4, 6, '#7ad89a'); }
      for (let i = 0; i < 4; i++) oval(x, 20 + r() * (w - 40), 2, 5, 3, '#ff9ae0');
    } else {
      // broad glowing toadstool cap on a pale stalk rooted into the ground below
      const foot = drop! + 8;
      line(x, [[w / 2, 24], [w / 2 - 3, foot]], '#c8a8d8', 20);
      line(x, [[w / 2 - 5, 30], [w / 2 - 7, foot - 4]], rgba('#ffffff', 0.25), 3);
      oval(x, w / 2, foot, 28, 10, '#3a2450');
      oval(x, w / 2, foot - 2, 18, 6, '#6a4a78');
      blob(x, [[-12, 14], [4, 0], [w * 0.5, -5], [w - 4, 0], [w + 12, 14], [w * 0.8, 32], [w * 0.2, 32]], vgrad(x, -4, 32, seed % 2 ? '#e870b8' : '#8a7af0', seed % 2 ? '#6a2060' : '#352a7a'));
      for (let i = 1; i < w / 15; i++) line(x, [[i * 15, 22], [w / 2 + (i * 15 - w / 2) * 0.72, 32]], rgba('#ffffff', 0.18), 1.6);
      for (let i = 0; i < w / 26; i++) oval(x, 14 + r() * (w - 28), 5 + r() * 9, 6 + r() * 4, 3 + r() * 2, '#fff0fa');
      line(x, [[4, 2], [w * 0.5, -3], [w - 4, 2]], rgba('#ffffff', 0.55), 2.4);
      glow(x, w / 2, 26, 34, '#ff9ae0', 0.4);
    }
  } else if (T.world === 4) {
    // upper tree-house walkway: planks on brackets, rope rail beneath, lantern hook
    const post = rooted ? drop! + 6 : 50;
    for (const a of [14, w - 22]) { line(x, [[a + 4, 14], [a + 4, post]], '#4e3018', 8); line(x, [[a + 4, Math.min(post, 48)], [a + (a < w / 2 ? 30 : -22), 16]], '#4e3018', 6); }
    poly(x, [[2, 13], [w - 2, 13], [w - 5, 22], [5, 22]], '#4e3018');
    for (let a = 0; a < w - 4; a += 19) poly(x, [[a + 0.5, 0], [Math.min(w, a + 18), 0], [Math.min(w, a + 18), 14 + r() * 2], [a + 0.5, 14]], mix('#b88a54', r() > 0.5 ? '#000000' : '#ffe0a0', r() * 0.24));
    line(x, [[0, 1], [w, 1]], rgba('#fff0c8', 0.55), 2);
    line(x, [[-4, 22], [w * 0.3, 34], [w * 0.7, 28], [w + 4, 20]], '#5a4028', 8);
    line(x, [[-4, 20], [w * 0.3, 31], [w * 0.7, 25], [w + 4, 18]], '#8a6844', 2.2);
    for (let i = 0; i < w / 13; i++) { const a = r() * w; line(x, [[a, 22], [a + (r() - 0.5) * 6, 30 + r() * 16]], mix(T.moss, '#0c1408', r() * 0.4), 2.2); }
    if (kind === 0) { line(x, [[w * 0.5, 22], [w * 0.5, 40]], '#3a2a1a', 2); oval(x, w * 0.5, 46, 6, 8, '#ffd27a'); glow(x, w * 0.5, 46, 26, '#ffb84a', 0.55); }
  } else {
    // castle ledge: carved bark rampart outside, timber-and-stone gallery inside the halls
    const hall = T.world === 5 && seed % 2 === 0;
    poly(x, [[-3, 0], [w + 3, 0], [w + 1, 20], [-1, 20]], vgrad(x, 0, 20, hall ? '#8a7a6a' : '#7a5636', hall ? '#2a2420' : '#2a1a10'));
    for (let a = 10; a < w - 6; a += 26) line(x, [[a, 2], [a, 19]], rgba('#000000', 0.35), 1.6);
    line(x, [[-2, 1], [w + 2, 1]], rgba('#ffe0b0', 0.45), 2);
    if (hall) {
      for (const a of [18, w - 26]) poly(x, [[a, 20], [a + 9, 20], [a + 7, 70], [a + 2, 70]], '#3a3028');
      poly(x, [[0, 20], [w, 20], [w - 4, 30], [4, 30]], '#2e2620');
    } else {
      for (let i = 0; i < 3; i++) { const a = w * (0.2 + i * 0.3); poly(x, [[a - 14, 20], [a - 8, 44 + r() * 20], [a + 2, 30], [a + 10, 56 + r() * 24], [a + 14, 20]], '#3e2a1a'); }
      for (let i = 0; i < w / 12; i++) { const a = r() * w; line(x, [[a, 4], [a + (r() - 0.5) * 5, -3 - r() * 6]], mix(T.moss, '#b8c86a', r() * 0.3), 1.5); }
    }
  }
  return c;
}

/** Walkway drawn with 70px of railing above the walking line. */
export const RAIL = 70;
export function walkCanvas(w: number, bridge: boolean, T: Theme, seed: number): HTMLCanvasElement {
  const { c, x } = mk(w + PAD * 2, 150 + RAIL, 1.5);
  const r = rng(seed);
  x.translate(PAD, RAIL);
  const castle = T.world === 5;
  const bog = T.world === 2;
  const fae = T.world === 3;
  const t = castle ? '#8a6a48' : bog ? '#766848' : fae ? '#6a4a78' : '#c0925a';
  const d = castle ? '#2e2018' : bog ? '#2a2418' : fae ? '#2a1636' : '#54341c';
  if (bridge) {
    const sag = Math.min(30, w * 0.06);
    const at = (q: number, up: number, s: number): P => [q * w, Math.sin(q * Math.PI) * s - up];
    const rope = castle ? '#6a5238' : bog ? '#4a4028' : fae ? '#4f8a5a' : '#8a6238';
    for (const [s, up, c2, lw] of [[sag, 6, d, 5], [sag * 0.8, 52, rope, 4]] as [number, number, string, number][]) line(x, Array.from({ length: 25 }, (_, i) => at(i / 24, up - (up < 10 ? 18 : 0), s)), c2, lw);
    for (let i = 1; i < w / 44; i++) { const q = (i * 44) / w; line(x, [[q * w, 2], at(q, 52, sag * 0.8)], rope, 2.4); }
    for (let a = 0; a < w - 5; a += 17) poly(x, [[a + 1, 0], [a + 14.5, r() * 1.5], [a + 14.5, 11], [a + 1, 12]], mix(t, r() > 0.5 ? '#000000' : '#ffe0a0', r() * 0.28));
    line(x, [[0, 1], [w, 1]], rgba('#fff0c8', bog ? 0.2 : 0.45), 1.8);
    for (const a of [5, w - 5]) { line(x, [[a, 26], [a, -62]], d, 10); line(x, [[a - 2, 24], [a - 2, -60]], mix(t, '#ffffff', 0.1), 2); oval(x, a, -63, 7, 5, t); }
    if (fae) for (let i = 0; i < w / 30; i++) { const q = r(); const [px, py] = at(q, 52, sag * 0.8); oval(x, px, py + 4, 5, 3, r() > 0.5 ? '#ff9ae0' : '#9affc8'); }
    if (castle) for (let a = 30; a < w - 20; a += 90) { const q = a / w; line(x, [[a, 12], [a, 12 + 30 + Math.sin(q * Math.PI) * 20]], '#3a2618', 5); }
  } else {
    for (let a = 40; a < w - 20; a += 150) { line(x, [[a, 20], [a, 140]], d, 14); line(x, [[a - 3, 20], [a - 3, 138]], mix(d, t, 0.4), 3); if (!bog) { line(x, [[a, 92], [a + 54, 24]], d, 9); line(x, [[a, 92], [a - 54, 24]], d, 9); } }
    poly(x, [[-6, 15], [w + 6, 15], [w + 2, 32], [-2, 32]], vgrad(x, 15, 32, mix(d, t, 0.45), d));
    for (let a = -6; a < w + 4; a += 25) poly(x, [[a + 0.5, 0], [Math.min(w + 6, a + 24), bog ? r() * 2 : 0], [Math.min(w + 6, a + 24), 17], [a + 0.5, 17]], mix(t, r() > 0.5 ? '#000000' : '#ffe0a0', r() * 0.24));
    line(x, [[-5, 1], [w + 5, 1]], rgba('#fff0c8', bog ? 0.22 : 0.55), 2.2);
    if (!bog) {
      for (let a = 8; a < w; a += 46) if (Math.abs(a - w / 2) > 64) line(x, [[a, 0], [a, -30]], mix(d, t, 0.35), 5);
      for (const [a, b] of [[4, w / 2 - 66], [w / 2 + 66, w - 4]]) line(x, [[a, -30], [b, -30]], mix(t, d, 0.25), 5);
    }
    for (let i = 0; i < w / 9; i++) { const a = r() * w; line(x, [[a, 30], [a + (r() - 0.5) * 8, 40 + r() * (bog ? 60 : 34)]], mix(T.moss, '#0c1408', r() * 0.4), 2.4); }
  }
  return c;
}

export function buildWorldProps(scene: Phaser.Scene): void {
  for (let i = 0; i < 4; i++) prop(scene, 'house' + i, 200, 250, (x) => house(x, 0, 0, 0.98, i));
  prop(scene, 'bole', 330, 900, (x, r) => { x.translate(0, -900); giant(x, r, 74, '#6e4e34', '#f4dc9a'); });
  prop(scene, 'crown', 560, 230, (x, r) => { for (let k = 0; k < 6; k++) foliage(x, r, (k - 2.5) * 72, -115 + (r() - 0.5) * 60, 90, 48, '#6f8f3c', 70); });
  prop(scene, 'crystal1', 110, 100, (x, r) => crystals(x, r, 0, 0, 62, '#5a8aff'));
  prop(scene, 'crystal2', 110, 100, (x, r) => crystals(x, r, 0, 0, 54, '#a05aff'));
  prop(scene, 'glowcap', 100, 110, (x) => { shroom(x, -10, 0, 66, '#3ad8c8'); shroom(x, 26, 0, 36, '#5a9aff'); });
  prop(scene, 'reeds', 80, 110, (x, r) => { for (let i = 0; i < 11; i++) { const a = (r() - 0.5) * 44; const h = 40 + r() * 54; line(x, [[a * 0.6, 2], [a, -h]], mix('#4a5c26', '#9ab04a', r()), 2.4); if (i % 3 === 0) line(x, [[a, -h + 4], [a * 1.03, -h - 14]], '#6b4424', 7); } });
  prop(scene, 'lily', 90, 40, (x) => { blob(x, [[-30, -3], [-18, -10], [20, -10], [32, -3], [0, 2]], '#6a9a3a'); for (let i = 0; i < 5; i++) blob(x, [[0, -7], [-14 + i * 7 - 4, -20], [-14 + i * 7, -27], [-14 + i * 7 + 4, -20]], '#ffe0ee'); });
  for (const [k, c] of [['flower1', '#ff6ac0'], ['flower2', '#9a6aff'], ['flower3', '#5ac8ff']] as [string, string][]) prop(scene, k, 120, 130, (x, r) => { const [a, b] = curl(x, r, 2, 76, 6, '#3a6a4a', '#8a3a6a'); blossom(x, a, b, 30, c, 0.72); });
  prop(scene, 'fairylamp', 50, 130, (x) => { x.beginPath(); x.moveTo(-6, 0); x.bezierCurveTo(-14, -60, 0, -120, 14, -98); x.strokeStyle = '#4a2a5a'; x.lineWidth = 4; x.stroke(); oval(x, 14, -84, 7, 10, '#ffe6a0'); glow(x, 14, -84, 34, '#ff9ae0', 0.7); });
  prop(scene, 'barrel', 60, 60, (x) => { blob(x, [[-18, 2], [-23, -22], [-18, -46], [18, -46], [23, -22], [18, 2]], vgrad(x, -46, 0, '#a87844', '#5a3a1c')); for (const q of [-36, -10]) line(x, [[-21, q], [21, q]], '#4a4a50', 4); for (const q of [-8, 4]) line(x, [[q, -44], [q, 0]], rgba('#000000', 0.3), 1.6); });
  prop(scene, 'planter', 80, 60, (x, r) => { poly(x, [[-28, -18], [28, -18], [23, 2], [-23, 2]], '#8a5a30'); for (let i = 0; i < 22; i++) { const a = -26 + r() * 52; const b = -22 - r() * 20; line(x, [[a * 0.8, -18], [a, b]], '#5a8a3a', 2); oval(x, a, b, 4, 4, ['#ff7a9a', '#ffd84a', '#ffffff', '#b07aff'][i % 4]); } });
  prop(scene, 'stained', 90, 180, (x) => stained(x, 0, -168, 62, 156, 9));
  prop(scene, 'arch', 220, 240, (x, r) => { for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(s * (70 + k * 9), 4); x.bezierCurveTo(s * (92 + k * 5), -130, s * (60 - k * 6), -190 - k * 7, 0, -204 - k * 7); x.strokeStyle = k % 2 ? '#8a6844' : '#5a4028'; x.lineWidth = 13 - k * 2; x.stroke(); } for (let i = 0; i < 26; i++) { const a = Math.PI * (1 + r()); oval(x, Math.cos(a) * 78, -110 + Math.sin(a) * 104, 8, 5, r() > 0.5 ? '#7a8f3a' : '#a8a040'); } });
  const thorns = (k: string, fn: (x: C, r: Rng) => void): void => prop(scene, k, 60, 52, fn);
  thorns('thorns0', (x, r) => { for (let i = 0; i < 9; i++) { const a = -24 + i * 6; poly(x, [[a - 4, 2], [a + (r() - 0.5) * 12, -26 - r() * 18], [a + 4, 2]], i % 2 ? '#6a5240' : '#3f3026'); } });
  thorns('thorns1', (x, r) => { for (let i = 0; i < 6; i++) { const a = -23 + i * 9; const h = 26 + r() * 20; const q = (r() - 0.5) * 12; poly(x, [[a - 6, 2], [a + q, -h], [a + 6, 2]], '#4a5ae0'); poly(x, [[a - 6, 2], [a + q, -h], [a - 1, 2]], '#c0d0ff'); } });
  thorns('thorns3', (x, r) => { for (const k of [0, 1]) { x.beginPath(); x.moveTo(-32, -4 - k * 6); x.bezierCurveTo(-14, -34, 10, 14 - k * 30, 32, -8 - k * 5); x.strokeStyle = k ? '#7a2a5a' : '#4a1a40'; x.lineWidth = 7; x.stroke(); } for (let i = 0; i < 9; i++) { const a = -26 + i * 6.4; const b = -10 - r() * 10; poly(x, [[a - 3.4, b], [a + (r() - 0.5) * 10, b - 21], [a + 3.4, b]], '#ff8ac0'); } });
  thorns('thorns5', (x, r) => { for (let i = 0; i < 6; i++) { const a = -24 + i * 9.6; line(x, [[a, 2], [a + (i % 2 ? 5 : -5), -30]], '#5a3a20', 4); poly(x, [[a + (i % 2 ? 5 : -5) - 5, -28], [a + (i % 2 ? 7 : -7), -47], [a + (i % 2 ? 5 : -5) + 5, -28]], '#dce4ea'); void r; } line(x, [[-30, -12], [30, -14]], '#5a3a20', 5); });
  prop(scene, 'arrow', 50, 14, (x) => { line(x, [[-20, -7], [14, -7]], '#d8b070', 2.6); poly(x, [[12, -12], [24, -7], [12, -2]], '#f0f4f6'); poly(x, [[-23, -12], [-13, -7], [-23, -2]], '#e04a4a'); });
  prop(scene, 'bubble', 44, 44, (x) => { glow(x, 0, -22, 22, '#8aff4a', 0.7); oval(x, 0, -22, 12, 12, rgba('#5ac83a', 0.9)); oval(x, -4, -27, 4, 3, '#f0ffd8'); });
  prop(scene, 'petal', 40, 30, (x) => { glow(x, 0, -15, 15, '#ff6ad8', 0.7); blob(x, [[-15, -15], [-4, -24], [15, -15], [-4, -6]], '#ff8ad8'); line(x, [[-10, -15], [10, -15]], '#fff0fa', 2); });
  prop(scene, 'royal', 44, 44, (x) => { glow(x, 0, -22, 22, '#ffd04a', 0.9); poly(x, [[-10, -15], [-12, -30], [-5, -23], [0, -34], [5, -23], [12, -30], [10, -15]], '#fff0b0'); });
  prop(scene, 'rockfall', 50, 60, (x) => { poly(x, [[-18, -44], [2, -54], [19, -42], [12, -18], [2, 0], [-10, -20]], vgrad(x, -54, 0, '#8a96b8', '#363e58')); line(x, [[-6, -46], [2, -30], [-4, -14]], '#232838', 2); });
  prop(scene, 'rootspike', 70, 170, (x, r) => { for (const [a, h, c] of [[-14, 100, '#4a3220'], [13, 118, '#3a2618'], [0, 158, '#6e4c30']] as [number, number, string][]) poly(x, [[a - 13, 6], [a - 6 + (r() - 0.5) * 8, -h * 0.5], [a + (r() - 0.5) * 14, -h], [a + 7, -h * 0.5], [a + 14, 6]], c); line(x, [[-4, 0], [-3, -80], [0, -150]], '#a8845a', 2.4); });
  prop(scene, 'water', 512, 100, (x, r) => { x.fillStyle = vgrad(x, -100, 0, 'rgba(88,140,54,.85)', 'rgba(10,22,10,.98)'); x.fillRect(-256, -96, 512, 96); for (let i = 0; i < 46; i++) { const a = -230 + r() * 420; const b = -92 + r() * 74; line(x, [[a, b], [a + 18 + r() * 44, b]], rgba('#d8ff8a', 0.32 * (1 + b / 100) + 0.05), 1.6); } line(x, [[-256, -95], [256, -95]], rgba('#e8ffa0', 0.6), 2.4); });

  prop(scene, 'chest', 76, 62, (x) => {
    // closed ornate shard chest
    poly(x, [[-30, 0], [-32, -34], [32, -34], [30, 0]], vgrad(x, -34, 0, '#7a4a24', '#381e0e'));
    blob(x, [[-34, -32], [-30, -52], [0, -58], [30, -52], [34, -32]], vgrad(x, -58, -32, '#9a6030', '#4a2812'));
    line(x, [[-32, -32], [32, -32]], '#e8c058', 5);
    for (const bx of [-22, 22]) line(x, [[bx, -52], [bx, -2]], '#d8aa42', 4.5);
    poly(x, [[-7, -38], [7, -38], [6, -24], [-6, -24]], '#ffe07a');
    glow(x, 0, -32, 34, '#4fc4e8', 0.45);
  });
  prop(scene, 'chestOpen', 76, 68, (x) => {
    poly(x, [[-30, 0], [-32, -34], [32, -34], [30, 0]], vgrad(x, -34, 0, '#6a3e1c', '#2e180c'));
    poly(x, [[-32, -34], [-26, -60], [26, -60], [32, -34]], '#3a1e0e');
    line(x, [[-32, -34], [32, -34]], '#d8aa42', 4);
    for (const bx of [-22, 22]) line(x, [[bx, -34], [bx, -2]], '#c89a38', 4);
  });
  prop(scene, 'fairyChest', 96, 86, (x) => {
    glow(x, 0, -40, 64, '#64f2c8', 0.65);
    poly(x, [[-36, 0], [-38, -40], [38, -40], [36, 0]], vgrad(x, -40, 0, '#5a326e', '#261036'));
    blob(x, [[-40, -38], [-34, -64], [0, -72], [34, -64], [40, -38]], vgrad(x, -72, -38, '#7a4496', '#361a4c'));
    line(x, [[-38, -38], [38, -38]], '#ffe28a', 6);
    for (const bx of [-26, 0, 26]) line(x, [[bx, -66], [bx, -2]], '#ffd060', 4.5);
    oval(x, 0, -38, 9, 10, '#7affea');
    glow(x, 0, -38, 28, '#64f2c8', 0.9);
  });
  prop(scene, 'fairyChestOpen', 96, 92, (x) => {
    glow(x, 0, -52, 70, '#64f2c8', 0.45);
    poly(x, [[-36, 0], [-38, -40], [38, -40], [36, 0]], vgrad(x, -40, 0, '#4a285c', '#1e0c2a'));
    poly(x, [[-38, -40], [-32, -74], [32, -74], [38, -40]], '#2c143c');
    line(x, [[-38, -40], [38, -40]], '#ffe28a', 5);
  });
}