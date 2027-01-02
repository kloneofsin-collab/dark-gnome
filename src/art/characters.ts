import Phaser from 'phaser';
import { CREATURES } from './creatures';
import { blob, C, glow, hem, line, mix, mk, oval, P, poly, rgba, rng, TAU, vgrad } from './util';

export interface Pose {
  ph: number; // walk cycle 0..1
  mv: number; // stride amount
  a1: number; // near arm angle (0 = forward, + = down)
  a2: number; // far arm angle
  w1?: number; // near weapon tilt relative to the arm
  w2?: number;
  br?: number;
  lean?: number;
  air?: number;
  fire?: number;
  reach?: number;
}

interface Folk {
  scale: number;
  broad: number;
  robe: string;
  robe2: string;
  trim: string;
  cloak?: string;
  hat: 'crook' | 'cone' | 'cap' | 'helm' | 'hood' | 'grand' | 'king';
  hatC: string;
  skin: string;
  beard: string;
  beardLen: number;
  eye: string;
  near?: 'fire' | 'dagger' | 'spear' | 'mace' | 'staff' | 'lantern' | 'bow' | 'hammer';
  far?: 'wand';
  shield?: boolean;
  armor?: string;
  moss?: boolean;
  wings?: string;
  ermine?: boolean;
}

const RES = 2;

function item(x: C, kind: string, pass: number): void {
  if (pass === 0) {
    if (kind === 'dagger') {
      line(x, [[-3, 0], [6, 0]], '#3a2a1c', 3.4);
      line(x, [[6, -4], [6, 4]], '#8d7a4a', 2.4);
      poly(x, [[7, -2.6], [22, -1.4], [27, 1], [7, 2.6]], '#c3ccd2');
    } else if (kind === 'spear') {
      line(x, [[-26, 0], [40, 0]], '#5b4128', 3);
      line(x, [[-26, -0.8], [40, -0.8]], '#8a6640', 1);
      poly(x, [[38, -5], [58, 0], [38, 5], [42, 0]], '#d5dde2');
      poly(x, [[34, 1], [38, 1], [33, 13], [29, 11]], '#8e2430');
    } else if (kind === 'mace') {
      line(x, [[-4, 0], [18, 0]], '#4b3524', 3.4);
      oval(x, 23, 0, 7, 7, '#8f9aa3');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        line(x, [[23 + Math.cos(a) * 6, Math.sin(a) * 6], [23 + Math.cos(a) * 10, Math.sin(a) * 10]], '#c5ced5', 2.4);
      }
    } else if (kind === 'hammer') {
      line(x, [[-14, 0], [40, 0]], '#3f2b1b', 4.6);
      line(x, [[-14, -1.4], [40, -1.4]], '#7a5836', 1.4);
      const g = x.createLinearGradient(0, -20, 0, 20);
      g.addColorStop(0, '#aab4bb');
      g.addColorStop(0.5, '#68737b');
      g.addColorStop(1, '#343b42');
      poly(x, [[31, -20], [51, -22], [54, -16], [54, 16], [51, 22], [31, 20], [34, 0]], g);
      line(x, [[32, -12], [53, -13]], '#c9a24a', 2.4);
      line(x, [[32, 12], [53, 13]], '#c9a24a', 2.4);
      oval(x, 43, 0, 4.5, 4.5, '#3f8f5a');
    } else if (kind === 'wand') {
      line(x, [[-7, 1], [2, 0], [9, -2.4], [16, 0.6], [23, -1.6]], '#1d140e', 4.6);
      line(x, [[-7, 1], [2, 0], [9, -2.4], [16, 0.6], [23, -1.6]], '#6b5138', 2.6);
      line(x, [[14, 0], [18, -5]], '#5a432e', 1.8);
      line(x, [[23, -1], [27, -6]], '#6b5138', 1.8);
      line(x, [[23, -1], [27, 4]], '#6b5138', 1.8);
      poly(x, [[24, -1], [28, -5.4], [35, -1], [28, 3.4]], '#a9f0dd');
      poly(x, [[24, -1], [28, -5.4], [35, -1]], '#eafff8');
    }
  } else if (kind === 'wand') {
    glow(x, 29, -1, 17, '#64f2c8', 0.75);
  } else if (kind === 'hammer') {
    glow(x, 43, 0, 12, '#5df08c', 0.6);
  }
}

/** Upright props that should not spin with the arm. */
function upright(x: C, kind: string, pass: number, tilt: number): void {
  x.save();
  x.rotate(tilt);
  if (kind === 'staff') {
    if (pass === 0) {
      line(x, [[0, 24], [0, -38]], '#54436b', 3);
      line(x, [[-0.8, 24], [-0.8, -38]], '#9583b3', 1);
      line(x, [[0, -36], [-6, -43]], '#c9a24a', 2.4);
      line(x, [[0, -36], [6, -43]], '#c9a24a', 2.4);
      poly(x, [[-5, -47], [0, -61], [5, -47], [0, -39]], '#7ecbff');
      poly(x, [[-5, -47], [0, -61], [0, -39]], '#e2f6ff');
    } else glow(x, 0, -49, 22, '#66c4ff', 0.8);
  } else if (kind === 'lantern') {
    if (pass === 0) {
      line(x, [[0, 24], [0, -44], [12, -50], [18, -46]], '#4a3522', 3);
      line(x, [[18, -46], [18, -40]], '#a08a5a', 1.4);
      poly(x, [[12, -40], [24, -40], [26, -36], [25, -22], [11, -22], [10, -36]], '#2d2416');
      poly(x, [[13, -36], [23, -36], [22, -24], [14, -24]], '#ffd27a');
      line(x, [[18, -37], [18, -23]], '#2d2416', 1.6);
    } else glow(x, 18, -30, 32, '#ffb347', 0.85);
  } else if (kind === 'bow' && pass === 0) {
    x.beginPath();
    x.arc(-6, 0, 19, -1.15, 1.15);
    x.strokeStyle = '#7d5a34';
    x.lineWidth = 3.4;
    x.stroke();
    line(x, [[1.8, -17], [-3, 0], [1.8, 17]], '#d8d2bd', 0.9);
    line(x, [[-5, 0], [17, 0]], '#caa36a', 1.6);
    oval(x, 17, 0, 3.4, 2.8, '#c6e36a');
  }
  x.restore();
}

function hatShape(x: C, o: Folk, bx: number, by: number, sway: number): void {
  const c = o.hatC;
  const dk = mix(c, '#000000', 0.5);
  const lt = mix(c, '#ffffff', 0.18);
  const r = rng(77);
  if (o.hat === 'crook') {
    // tall, slumped cone whose tip curls over, as in the reference painting
    const g = x.createLinearGradient(bx - 16, 0, bx + 16, 0);
    g.addColorStop(0, lt);
    g.addColorStop(0.55, c);
    g.addColorStop(1, dk);
    const s = sway;
    blob(x, [
      [bx - 17, by + 3], [bx - 15, by - 8], [bx - 12, by - 20], [bx - 12 + s * 0.4, by - 34],
      [bx - 14 + s * 0.7, by - 46], [bx - 20 + s, by - 53], [bx - 27 + s, by - 51], [bx - 29 + s, by - 45],
      [bx - 26 + s, by - 57], [bx - 17 + s, by - 61], [bx - 7 + s * 0.8, by - 53], [bx + 2 + s * 0.4, by - 36],
      [bx + 10, by - 18], [bx + 17, by - 3], [bx + 17, by + 4],
    ], g);
    for (let i = 0; i < 7; i++) {
      const yy = by - 5 - i * 6.5;
      const w = 13 - i * 1.5;
      line(x, [[bx - w - i * 0.4, yy + 2], [bx - 2, yy + 4 + (i % 2)], [bx + w - 3 - i, yy - 1]], rgba(i % 2 ? '#000000' : '#b9b39a', i % 2 ? 0.5 : 0.22), 1.1);
    }
    poly(x, [[bx - 2, by - 27], [bx + 4, by - 25], [bx + 3, by - 17], [bx - 4, by - 19]], mix(c, '#5f6b32', 0.45));
    line(x, [[bx - 3, by - 27], [bx - 5, by - 19]], '#9d9470', 0.7);
    const brim: P[] = [[bx - 23, by + 2], [bx - 12, by - 5], [bx + 4, by - 6], [bx + 20, by - 1], ...hem(bx + 25, by + 3, bx - 25, by + 5, 14, 5, r)];
    poly(x, brim, vgrad(x, by - 6, by + 8, lt, dk));
    line(x, [[bx - 17, by - 3], [bx, by - 6], [bx + 16, by - 4]], '#1a120c', 3);
    oval(x, bx + 7, by - 5.6, 2.6, 2.2, '#8a7a4c');
  } else if (o.hat === 'cone') {
    const g = x.createLinearGradient(bx - 14, 0, bx + 14, 0);
    g.addColorStop(0, lt);
    g.addColorStop(1, dk);
    blob(x, [[bx - 15, by + 3], [bx - 12, by - 12], [bx - 8 + sway * 0.5, by - 28], [bx - 11 + sway, by - 39], [bx - 5 + sway, by - 41], [bx + 5 + sway * 0.4, by - 26], [bx + 12, by - 9], [bx + 16, by + 3]], g);
    poly(x, [[bx - 16, by - 2], [bx + 16, by - 3], [bx + 17, by + 4], [bx - 17, by + 4]], o.trim);
    line(x, [[bx - 16, by - 1], [bx + 16, by - 2]], rgba('#ffffff', 0.35), 1);
    // scout feather
    line(x, [[bx - 10, by - 2], [bx - 20, by - 18]], '#d9d2b0', 1.2);
    blob(x, [[bx - 11, by - 4], [bx - 20, by - 10], [bx - 22, by - 22], [bx - 14, by - 13]], '#d9c06a');
  } else if (o.hat === 'cap') {
    // toadstool cap
    blob(x, [[bx - 27, by + 4], [bx - 26, by - 10], [bx - 12, by - 24], [bx + 6, by - 25], [bx + 24, by - 12], [bx + 28, by + 4], [bx, by + 8]], vgrad(x, by - 25, by + 6, lt, dk));
    for (const [dx, dy, s] of [[-15, -8, 4], [-3, -18, 3.4], [10, -9, 4.6], [19, -3, 2.6], [-4, -5, 2.4]]) oval(x, bx + dx, by + dy, s, s * 0.75, '#e9dfc0');
    poly(x, [[bx - 24, by + 3], [bx + 25, by + 3], [bx + 14, by + 8], [bx - 14, by + 8]], '#b8a785');
    for (let i = -4; i <= 4; i++) line(x, [[bx + i * 5, by + 3.5], [bx + i * 3, by + 7]], '#6e6048', 0.8);
  } else if (o.hat === 'hood') {
    blob(x, [[bx - 19, by + 20], [bx - 21, by], [bx - 14, by - 17], [bx - 8 + sway, by - 27], [bx + 2, by - 18], [bx + 14, by - 9], [bx + 14, by - 2], [bx + 2, by - 5], [bx - 7, by + 6], [bx - 9, by + 20]], vgrad(x, by - 26, by + 18, lt, dk));
    line(x, [[bx + 13, by - 4], [bx + 1, by - 6], [bx - 8, by + 5], [bx - 9, by + 17]], o.trim, 1.8);
  } else if (o.hat === 'king') {
    // towering royal gnome hat rising out of a golden oak-leaf crown
    const g = x.createLinearGradient(bx - 18, 0, bx + 18, 0);
    g.addColorStop(0, lt);
    g.addColorStop(0.5, c);
    g.addColorStop(1, dk);
    blob(x, [[bx - 17, by + 2], [bx - 14, by - 16], [bx - 9 + sway * 0.5, by - 38], [bx - 14 + sway, by - 55], [bx - 4 + sway, by - 59], [bx + 6 + sway * 0.4, by - 38], [bx + 14, by - 14], [bx + 18, by + 2]], g);
    for (let i = 0; i < 4; i++) line(x, [[bx - 12 + i * 2, by - 17 - i * 8], [bx + 12 - i * 2.4, by - 19 - i * 8]], '#e2b850', 1.8);
    oval(x, bx - 10 + sway, by - 58, 4.6, 5.4, '#e8b04a');
    poly(x, [[bx - 15 + sway, by - 60], [bx - 5 + sway, by - 60], [bx - 10 + sway, by - 68]], '#7a5a2a');
    for (const [dx, h] of [[-17, 15], [-9, 21], [1, 25], [11, 21], [18, 14]]) {
      poly(x, [[bx + dx - 5, by], [bx + dx, by - h], [bx + dx + 5, by]], '#f0c85a');
      poly(x, [[bx + dx - 5, by], [bx + dx, by - h], [bx + dx - 1, by]], '#fff0b0');
    }
    poly(x, [[bx - 21, by - 5], [bx + 22, by - 6], [bx + 23, by + 4], [bx - 22, by + 5]], vgrad(x, by - 6, by + 5, '#ffe28a', '#a8742a'));
    for (const [dx, q] of [[-12, '#3fbf6a'], [2, '#e03a50'], [15, '#4a8cff']] as [number, string][]) oval(x, bx + dx, by - 0.6, 2.6, 2.8, q);
  } else if (o.hat === 'helm' || o.hat === 'grand') {
    const grand = o.hat === 'grand';
    blob(x, [[bx - 17, by + 7], [bx - 17, by - 7], [bx - 8, by - 18], [bx + 5, by - 19], [bx + 16, by - 8], [bx + 18, by + 3], [bx + 6, by - 1], [bx - 6, by + 3], [bx - 9, by + 11]], vgrad(x, by - 19, by + 8, '#d4dde2', '#525d66'));
    line(x, [[bx - 16, by - 1], [bx, by - 4], [bx + 17, by - 1]], '#c9a24a', 3);
    line(x, [[bx + 8, by - 3], [bx + 11, by + 8]], '#b9c4ca', 3.4);
    if (grand) {
      for (const [dx, h] of [[-13, 12], [-5, 18], [4, 20], [13, 13]]) poly(x, [[bx + dx - 4, by - 10], [bx + dx + 1, by - 13 - h], [bx + dx + 5, by - 10]], '#dcb24c');
      oval(x, bx + 4, by - 13, 2.6, 3, '#d8364a');
      // bramble antlers
      for (const s of [-1, 1]) {
        const ox = bx + s * 14;
        line(x, [[ox, by - 8], [ox + s * 11, by - 17], [ox + s * 14, by - 33], [ox + s * 9, by - 42]], '#3d2a1b', 4);
        line(x, [[ox + s * 11, by - 17], [ox + s * 23, by - 23]], '#3d2a1b', 3);
        line(x, [[ox + s * 14, by - 31], [ox + s * 23, by - 39]], '#3d2a1b', 2.6);
        line(x, [[ox, by - 9], [ox + s * 11, by - 18], [ox + s * 13, by - 32]], '#7e6040', 1.2);
      }
    } else {
      poly(x, [[bx - 5, by - 17], [bx + 1, by - 38 + sway], [bx + 6, by - 17]], o.hatC);
      poly(x, [[bx - 5, by - 17], [bx + 1, by - 38 + sway], [bx, by - 17]], lt);
      line(x, [[bx - 6, by - 17], [bx + 7, by - 17]], '#c9a24a', 2.6);
    }
  }
}

function folk(x: C, o: Folk, p: Pose, pass: number): void {
  const r = rng(9);
  const s = Math.sin(p.ph * TAU) * p.mv;
  const co = Math.cos(p.ph * TAU);
  const air = p.air || 0;
  const bob = -Math.abs(co) * 2.4 * p.mv + (p.br || 0);
  const B = o.broad;
  const sy = -51 + bob; // shoulder
  const hy = -62 + bob; // head
  x.save();
  x.scale(o.scale, o.scale);
  x.rotate(p.lean || 0);

  const arm = (ox: number, oy: number, ang: number, near: boolean): P => {
    const L = near ? 22 + (p.reach || 0) : 24;
    const hx = ox + Math.cos(ang) * L;
    const hyy = oy + Math.sin(ang) * L;
    if (pass === 0) {
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      const c = o.armor || (near ? o.robe2 : mix(o.robe, '#000000', 0.35));
      poly(x, [
        [ox - nx * 5 * B, oy - ny * 5 * B], [hx - nx * 5 - Math.cos(ang) * 4, hyy - ny * 5 - Math.sin(ang) * 4],
        [hx - nx * 2 + Math.cos(ang) * 1, hyy - ny * 2 + Math.sin(ang) * 2],
        [hx + nx * 9 - Math.cos(ang) * 4, hyy + ny * 9 - Math.sin(ang) * 4], [hx + nx * 5 - Math.cos(ang) * 8, hyy + ny * 5 - Math.sin(ang) * 8], [ox + nx * 6 * B, oy + ny * 6 * B],
      ], c);
      line(x, [[ox - nx * 4, oy - ny * 4], [hx - nx * 4 - Math.cos(ang) * 4, hyy - ny * 4 - Math.sin(ang) * 4]], rgba('#ffffff', near ? 0.2 : 0.08), 1.2);
      oval(x, hx, hyy, 4.4, 4, near ? o.skin : mix(o.skin, '#000000', 0.3));
      line(x, [[hx, hyy], [hx + Math.cos(ang) * 4.4, hyy + Math.sin(ang) * 4.4 - 1]], near ? mix(o.skin, '#ffffff', 0.12) : o.skin, 2);
    }
    return [hx, hyy];
  };

  if (pass === 0 && o.wings) for (const k of [-1, 1]) {
    const f = s * 6 + (p.br || 0);
    blob(x, [[-6, sy + 4], [-26, sy - 26 - f], [-56, sy - 34 - f + k * 3], [-50, sy - 6 - f], [-16, sy + 12]], rgba(k < 0 ? mix(o.wings, '#000000', 0.35) : o.wings, 0.8));
    blob(x, [[-6, sy + 8], [-34, sy + 12 + f], [-46, sy + 30 + f], [-22, sy + 30], [-8, sy + 18]], rgba(o.wings, 0.7));
  }
  if (pass === 0) {
    if (o.cloak) {
      const sway = air ? -13 : -p.mv * 8 - s * 3;
      const lift = air ? -9 : 0;
      poly(x, [[-13 * B, sy - 4], [7 * B, sy - 5], [13 * B, -28], [15 * B, -9], ...hem(12 * B, -7, -27 * B + sway, -5 + lift, 12, 8, r), [-21 * B + sway * 0.6, -28 + lift * 0.4]], vgrad(x, sy, 0, mix(o.cloak, '#ffffff', 0.07), mix(o.cloak, '#000000', 0.45)));
    }
    // boots
    for (const k of [-1, 1]) {
      const bx = air ? k * 7 - 2 : k * 6.5 * B + s * k * 9;
      const by = air ? -5 - (k > 0 ? 5 : 0) : -Math.max(0, co * k) * 6 * p.mv;
      const c = k < 0 ? '#17110c' : '#2c2118';
      line(x, [[bx, by - 13], [bx, by - 4]], c, 7 * Math.min(1.3, B));
      blob(x, [[bx - 6, by - 8], [bx + 4, by - 8], [bx + 11, by - 7], [bx + 14, by - 9], [bx + 12, by], [bx - 6, by + 1]], c);
      line(x, [[bx - 3, by - 7], [bx + 9, by - 5.6]], rgba('#c0b090', 0.25), 1);
    }
  }
  // far arm
  // Shield bearers still have a far arm: it shows on the back side, opposite the shield.
  {
    const h2 = arm(5 * B, sy + 4, p.a2, false);
    if (o.far) {
      x.save();
      x.translate(h2[0], h2[1]);
      x.rotate(p.a2 + (p.w2 || 0));
      item(x, o.far, pass);
      x.restore();
    }
  }
  if (pass === 0) {
    // robe
    const g = x.createLinearGradient(-18 * B, 0, 20 * B, 0);
    g.addColorStop(0, mix(o.robe, '#ffffff', 0.12));
    g.addColorStop(0.45, o.robe);
    g.addColorStop(1, mix(o.robe, '#000000', 0.5));
    const hs = s * 3;
    poly(x, [[-13 * B, sy - 3], [11 * B, sy - 3], [15 * B, sy + 8], [15 * B, -26], ...hem(20 * B + hs, -9, -20 * B + hs, -9, 14, 6, r), [-15 * B, -26], [-16 * B, sy + 8]], g);
    for (let i = -2; i <= 2; i++) line(x, [[i * 5 * B, -28], [i * 7.6 * B + hs, -9]], rgba('#000000', 0.32), 1.4);
    if (o.armor) {
      const ag = vgrad(x, sy - 4, -22, mix(o.armor, '#ffffff', 0.35), mix(o.armor, '#000000', 0.45));
      blob(x, [[-14 * B, sy - 4], [12 * B, sy - 4], [16 * B, sy + 12], [13 * B, -25], [-13 * B, -25], [-17 * B, sy + 12]], ag);
      line(x, [[0, sy - 1], [1, -26]], rgba('#ffffff', 0.25), 1.4);
      line(x, [[-13 * B, -31], [13 * B, -31]], rgba('#000000', 0.4), 1.2);
      oval(x, -13 * B, sy + 1, 8 * B, 7, ag);
      line(x, [[-20 * B, sy + 3], [-7 * B, sy + 4]], '#c9a24a', 1.8);
    }
    if (o.ermine) {
      poly(x, [[-16 * B, sy - 5], [13 * B, sy - 5], [18 * B, sy + 9], [4 * B, sy + 14], [-19 * B, sy + 11]], '#efe8d8');
      for (let i = 0; i < 9; i++) poly(x, [[-15 * B + i * 5.4, sy + (i % 2) * 6], [-14 * B + i * 5.4, sy + 5 + (i % 2) * 6], [-13 * B + i * 5.4, sy + (i % 2) * 6]], '#2a2020');
    }
    line(x, [[-15 * B, -27], [15 * B, -27]], '#1b120b', 5);
    line(x, [[-15 * B, -28.6], [15 * B, -28.6]], rgba('#caa56a', 0.35), 1);
    poly(x, [[1, -31], [8, -31], [8, -23.5], [1, -23.5]], o.trim);
    if (o.moss) {
      for (let i = 0; i < 17; i++) {
        const mx = -17 + r() * 33;
        const my = -46 + r() * 36;
        oval(x, mx, my, 1 + r() * 2.8, 0.7 + r() * 1.6, rgba(r() > 0.5 ? '#5d6b2c' : '#7b8440', 0.55));
      }
      for (let i = 0; i < 8; i++) {
        const mx = -15 + i * 4;
        line(x, [[mx, -12 - r() * 6], [mx + r() * 3, -2 + r() * 4]], '#4a4a30', 1);
      }
    }
    // head
    const hx = 3;
    blob(x, [[hx - 13, hy + 1], [hx - 12, hy - 10], [hx, hy - 14], [hx + 12, hy - 9], [hx + 13, hy + 3], [hx + 7, hy + 12], [hx - 8, hy + 11]], vgrad(x, hy - 12, hy + 12, mix(o.skin, '#ffffff', 0.08), mix(o.skin, '#000000', 0.4)));
    // ear
    if (o.hat !== 'helm' && o.hat !== 'grand' && o.hat !== 'hood' && o.hat !== 'king') {
      poly(x, [[hx - 9, hy - 4], [hx - 24, hy - 9], [hx - 10, hy + 5]], mix(o.skin, '#000000', 0.12));
      line(x, [[hx - 11, hy - 1], [hx - 19, hy - 6]], rgba('#000000', 0.4), 1);
    }
    // beard
    const bl = o.beardLen;
    const bs = -s * 2 + (air ? -4 : 0);
    const bg = vgrad(x, hy, hy + bl + 8, mix(o.beard, '#ffffff', 0.12), mix(o.beard, '#000000', 0.35));
    poly(x, [[hx - 10, hy + 1], [hx + 2, hy + 5], [hx + 13, hy + 1], [hx + 15, hy + 9], [hx + 12 + bs * 0.4, hy + bl * 0.6], [hx + 8 + bs, hy + bl * 0.8], [hx + 6 + bs, hy + bl], [hx + 2 + bs, hy + bl * 0.88], [hx + bs, hy + bl * 1.08], [hx - 4 + bs, hy + bl * 0.84], [hx - 7 + bs, hy + bl * 0.92], [hx - 9, hy + bl * 0.55], [hx - 13, hy + 10]], bg);
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      const x0 = hx - 9 + t * 21;
      line(x, [[x0, hy + 5], [x0 + (r() - 0.5) * 4, hy + bl * 0.4], [hx - 6 + t * 13 + bs, hy + bl * (0.7 + r() * 0.25)]], rgba(i % 2 ? '#000000' : '#f3e6c4', i % 2 ? 0.32 : 0.26), 0.9);
    }
    // moustache + mouth
    blob(x, [[hx + 9, hy + 4], [hx, hy + 5], [hx - 7, hy + 11], [hx + 4, hy + 8], [hx + 15, hy + 11], [hx + 17, hy + 6]], mix(o.beard, '#ffffff', 0.2));
    // brow shadow and sockets
    oval(x, hx + 3, hy - 3.4, 4.6, 3.8, rgba('#000000', 0.55));
    oval(x, hx + 13, hy - 3.4, 3.4, 3.6, rgba('#000000', 0.55));
    // nose
    blob(x, [[hx + 7, hy - 5], [hx + 11, hy - 4], [hx + 17, hy + 3], [hx + 14, hy + 7], [hx + 7, hy + 5]], mix(o.skin, '#ffffff', 0.14));
    oval(x, hx + 3, hy - 3, 2.7, 2.1, o.eye);
    oval(x, hx + 13, hy - 3, 2, 2, o.eye);
    line(x, [[hx - 3, hy - 9], [hx + 7, hy - 5.4]], mix(o.beard, '#000000', 0.25), 2.6);
    line(x, [[hx + 10, hy - 5.6], [hx + 17, hy - 8.4]], mix(o.beard, '#000000', 0.25), 2.4);
    hatShape(x, o, hx + 1, hy - 9, air ? 5 : s * 1.6 + (p.br || 0));
  } else if (o.hat === 'crook' || o.hat === 'grand' || o.hat === 'king') {
    glow(x, 6, hy - 3, o.hat === 'crook' ? 9 : 8, o.eye, 0.7);
    glow(x, 16, hy - 3, o.hat === 'crook' ? 8 : 7, o.eye, 0.7);
  }
  // near arm
  const h1 = arm(-5 * B, sy + 5, p.a1, true);
  x.save();
  x.translate(h1[0], h1[1]);
  if (o.near === 'fire') {
    const k = 0.75 + (p.fire || 0) * 0.7;
    if (pass === 1) {
      glow(x, 3, -5, 24 * k, '#ff6a1c', 0.75);
      for (const [q, col] of [[1, '#ff5a14'], [0.68, '#ffab2e'], [0.36, '#fff3c0']] as [number, string][]) {
        blob(x, [[-6 * q * k + 3, 1], [-5 * q * k + 3, -8 * q * k], [1 + s, -19 * q * k], [5 * q * k + 3, -9 * q * k], [7 * q * k + 3, 0], [3, 4 * q]], col);
      }
    }
  } else if (o.near === 'staff' || o.near === 'lantern' || o.near === 'bow') {
    upright(x, o.near, pass, p.w1 || 0);
  } else if (o.near) {
    x.rotate(p.a1 + (p.w1 || 0));
    item(x, o.near, pass);
  }
  x.restore();
  if (o.shield && pass === 0) {
    x.save();
    x.translate(20 + (p.a2 < 0 ? 5 : 0), -30 + bob);
    blob(x, [[-11, -24], [12, -24], [15, -6], [9, 14], [0, 24], [-9, 14], [-13, -6]], '#c9a24a');
    blob(x, [[-9, -21], [10, -21], [12, -5], [7, 12], [0, 20], [-7, 12], [-10, -5]], vgrad(x, -22, 20, '#b3404a', '#4a1420'));
    line(x, [[0, -17], [0, 15]], '#e2c46c', 2.4);
    poly(x, [[0, -14], [6, 0], [0, 5], [-6, 0]], '#e2c46c');
    x.restore();
  }
  x.restore();
}

function golem(x: C, p: Pose, pass: number): void {
  const s = Math.sin(p.ph * TAU) * p.mv;
  const up = p.a1; // 0 rest, 1 raised, -1 slammed
  const r = rng(31);
  const rock = (cx: number, cy: number, w: number, h: number, sh: number): void => {
    const pts: P[] = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      const k = 0.86 + r() * 0.28;
      pts.push([cx + Math.cos(a) * w * k, cy + Math.sin(a) * h * k]);
    }
    poly(x, pts, vgrad(x, cy - h, cy + h, mix('#87907f', '#000000', sh), mix('#2e352f', '#000000', sh)));
    line(x, [[cx - w * 0.4, cy - h * 0.3], [cx, cy], [cx + w * 0.2, cy + h * 0.5]], rgba('#000000', 0.4), 1.4);
    for (let i = 0; i < 12; i++) {
      const mx = cx + (r() - 0.5) * w * 1.6;
      oval(x, mx, cy - h * (0.92 - Math.abs(mx - cx) / w * 0.4) + r() * 5, 3 + r() * 4, 2 + r() * 2.4, r() > 0.5 ? '#61762f' : '#829a40');
    }
  };
  const fy = up > 0 ? -92 : up < 0 ? -9 : -26;
  const fx = up > 0 ? 24 : 40;
  if (pass === 0) {
    rock(-15 + s * 7, -11, 13, 12, 0.35);
    rock(15 - s * 7, -11, 14, 12, 0.15);
    line(x, [[8, -62], [fx - 6, (fy - 62) / 2 - 4], [fx, fy]], '#39423a', 13);
    rock(0, -46 + Math.abs(s) * 2, 35, 30, 0.05);
    rock(9, -80, 17, 14, 0);
    line(x, [[-18, -60], [fx - 44, (fy - 58) / 2], [fx - 34, fy + 3]], '#4a544a', 14);
    rock(fx - 32, fy + 2, 15, 14, 0);
    rock(fx + 2, fy, 14, 13, 0.12);
    oval(x, 12, -80, 11, 6, rgba('#000000', 0.6));
    line(x, [[-14, -72], [-20, -90], [-15, -97]], '#4a3826', 3);
    line(x, [[-20, -88], [-28, -94]], '#4a3826', 2);
    oval(x, -16, -99, 5, 4, '#7f9b3c');
    oval(x, 8, -80, 2.8, 2.8, '#d9ff7a');
    oval(x, 18, -80, 2.8, 2.8, '#d9ff7a');
  } else {
    glow(x, 8, -80, 11, '#b9ff4a', 0.8);
    glow(x, 18, -80, 11, '#b9ff4a', 0.8);
  }
}

function wisp(x: C, p: Pose, pass: number): void {
  const f = Math.sin(p.ph * TAU);
  if (pass === 1) {
    glow(x, 0, -24, 34, '#6cf5a6', 0.5);
    return;
  }
  for (const k of [-1, 1]) {
    const c = k < 0 ? '#3f8a5f' : '#7fdca0';
    blob(x, [[-2, -28], [-14, -42 - f * 13], [-32, -45 - f * 15 + k * 3], [-28, -30 - f * 5 + k * 4], [-10, -22]], rgba(c, 0.85));
    line(x, [[-3, -28], [-26, -40 - f * 13 + k * 3]], '#d5ffe2', 0.8);
  }
  line(x, [[-2, -16], [-7, -4]], '#4b3b26', 2.4);
  line(x, [[3, -16], [1, -3]], '#4b3b26', 2.4);
  blob(x, [[-7, -26], [0, -31], [7, -26], [6, -14], [0, -10], [-6, -14]], '#79603d');
  line(x, [[4, -24], [14, -20 + p.a1 * 4]], '#5e492d', 2.4);
  oval(x, 4, -35, 9.5, 8.5, '#c0d8a0');
  poly(x, [[-5, -36], [-9, -51], [1, -43], [5, -55], [9, -42], [16, -46], [13, -36]], '#3f7a45');
  oval(x, 4, -34, 2.5, 3.2, '#10251a');
  oval(x, 10, -34, 2.2, 3.2, '#10251a');
  oval(x, 4.6, -35, 1, 1, '#eaffea');
  oval(x, 10.6, -35, 1, 1, '#eaffea');
  line(x, [[5, -29.5], [8, -28.6], [11, -30]], '#10251a', 1.2);
}

export const FOLK: Record<string, Folk> = {
  player: { scale: 0.98, broad: 1.08, robe: '#3b3730', robe2: '#4d473c', trim: '#7c6a44', cloak: '#2f2c29', hat: 'crook', hatC: '#4f473a', skin: '#a08a70', beard: '#a3936f', beardLen: 38, eye: '#f2f7ff', near: 'fire', far: 'wand', moss: true },
  scout: { scale: 0.8, broad: 0.95, robe: '#3f6a3c', robe2: '#558a4e', trim: '#c8a552', hat: 'cone', hatC: '#a43a32', skin: '#d8a27c', beard: '#d3b27a', beardLen: 22, eye: '#241a12', near: 'dagger' },
  archer: { scale: 0.82, broad: 1, robe: '#6b5638', robe2: '#8a7048', trim: '#a8ba5c', hat: 'cap', hatC: '#a03a4c', skin: '#cfae8a', beard: '#d8d2ba', beardLen: 20, eye: '#241a12', near: 'bow' },
  warden: { scale: 0.92, broad: 1, robe: '#33506a', robe2: '#46708e', trim: '#ffcf70', cloak: '#263b52', hat: 'hood', hatC: '#35566f', skin: '#c99a76', beard: '#cfcabb', beardLen: 30, eye: '#ffd98a', near: 'lantern' },
  guard: { scale: 0.92, broad: 1.1, robe: '#7a2733', robe2: '#8f3340', trim: '#d9b75a', cloak: '#54202c', hat: 'helm', hatC: '#a83040', skin: '#d8a27c', beard: '#b0713c', beardLen: 25, eye: '#241a12', near: 'spear', armor: '#87939c' },
  shield: { scale: 0.98, broad: 1.22, robe: '#3a4c74', robe2: '#4d6394', trim: '#d9b75a', hat: 'helm', hatC: '#3d5c9c', skin: '#d29a74', beard: '#7a5232', beardLen: 23, eye: '#241a12', near: 'mace', shield: true, armor: '#76838e' },
  mage: { scale: 0.92, broad: 0.98, robe: '#584380', robe2: '#7258a4', trim: '#e2c46c', cloak: '#3c2f60', hat: 'cone', hatC: '#5b4aa0', skin: '#d8b092', beard: '#e4e6ee', beardLen: 34, eye: '#a5e2ff', near: 'staff' },
  boss: { scale: 1.95, broad: 1.45, robe: '#4e1f2c', robe2: '#6a2b3a', trim: '#e2b850', cloak: '#701f30', hat: 'grand', hatC: '#a83040', skin: '#c8936c', beard: '#a85a2a', beardLen: 34, eye: '#ffe08a', near: 'hammer', armor: '#8b979f' },
  witch: { scale: 0.9, broad: 0.96, robe: '#3a4a30', robe2: '#4f6440', trim: '#b8d04a', cloak: '#26301f', hat: 'crook', hatC: '#4a3f5a', skin: '#93ab62', beard: '#6f7f5a', beardLen: 14, eye: '#eaff8a', near: 'staff', moss: true },
  lancer: { scale: 0.92, broad: 0.94, robe: '#5a2a6a', robe2: '#7a3c8c', trim: '#ff9ad8', hat: 'helm', hatC: '#e060a8', skin: '#d0b8e0', beard: '#e8d8f4', beardLen: 14, eye: '#ff8ae0', near: 'spear', armor: '#8a78b8', wings: '#c07aff' },
  rscout: { scale: 0.82, broad: 0.95, robe: '#2f5a8a', robe2: '#4478b0', trim: '#ffd870', cloak: '#8a2c3a', hat: 'cone', hatC: '#2f62a8', skin: '#e0ac86', beard: '#c08a4a', beardLen: 22, eye: '#241a12', near: 'dagger' },
  canopy: { scale: 0.86, broad: 0.96, robe: '#4a6a2c', robe2: '#66883c', trim: '#e8c860', cloak: '#35501f', hat: 'hood', hatC: '#5a7d30', skin: '#e0ac86', beard: '#d8b878', beardLen: 24, eye: '#241a12', near: 'bow' },
  oakshield: { scale: 1.95, broad: 1.4, robe: '#2c4a7a', robe2: '#3c62a0', trim: '#ffd870', cloak: '#27406a', hat: 'helm', hatC: '#e8c04a', skin: '#d89a74', beard: '#e0d0a8', beardLen: 34, eye: '#241a12', near: 'mace', shield: true, armor: '#a0885a' },
  king: { scale: 2.1, broad: 1.4, robe: '#5a1f6a', robe2: '#7a2c8c', trim: '#ffe28a', cloak: '#9a1f34', hat: 'king', hatC: '#a81f3a', skin: '#dba27c', beard: '#f0ead8', beardLen: 44, eye: '#ffe08a', near: 'hammer', armor: '#d0a84a', ermine: true },
  // Campaign 2 humanoid enemies & bosses
  oraider: { scale: 0.96, broad: 1.24, robe: '#4a241c', robe2: '#683024', trim: '#c87038', hat: 'helm', hatC: '#3a221c', skin: '#6a8244', beard: '#2a221c', beardLen: 12, eye: '#ff7a3a', near: 'mace', armor: '#584c48' },
  oshaman: { scale: 0.94, broad: 1.04, robe: '#3e1e22', robe2: '#5c2a2e', trim: '#e8b85a', cloak: '#2a1416', hat: 'hood', hatC: '#58241e', skin: '#647c40', beard: '#c8c0a8', beardLen: 26, eye: '#ffb04a', near: 'staff' },
  eranger: { scale: 0.92, broad: 0.88, robe: '#265c4a', robe2: '#387e66', trim: '#f0d878', cloak: '#1c4438', hat: 'hood', hatC: '#2f6c56', skin: '#eed4be', beard: '#f0e8c8', beardLen: 6, eye: '#9affd8', near: 'bow' },
  eblade: { scale: 0.94, broad: 0.9, robe: '#344c6e', robe2: '#4c6c98', trim: '#f4e08a', cloak: '#22344e', hat: 'helm', hatC: '#cfd8e0', skin: '#f0d8c2', beard: '#eef2f6', beardLen: 6, eye: '#a8e8ff', near: 'spear', armor: '#cbd6e0' },
  dguard: { scale: 0.94, broad: 1.32, robe: '#46342c', robe2: '#60483c', trim: '#e8a848', hat: 'helm', hatC: '#7e7874', skin: '#d89c78', beard: '#b85a2a', beardLen: 36, eye: '#ffe08a', near: 'mace', shield: true, armor: '#7c7878' },
  dsmith: { scale: 1.02, broad: 1.36, robe: '#5a2c1c', robe2: '#7a3c24', trim: '#ffc058', hat: 'helm', hatC: '#6a5c54', skin: '#d49670', beard: '#d87a30', beardLen: 38, eye: '#ffb84a', near: 'hammer', armor: '#6c6260' },
  dbomb: { scale: 0.86, broad: 1.18, robe: '#4a382c', robe2: '#684e3c', trim: '#ff9a4a', hat: 'cap', hatC: '#68422c', skin: '#d69a74', beard: '#c8b8a0', beardLen: 30, eye: '#ffd080', near: 'lantern' },
  mfoot: { scale: 0.96, broad: 1.06, robe: '#7a2630', robe2: '#9a3440', trim: '#e8c860', cloak: '#521a22', hat: 'helm', hatC: '#98a2ac', skin: '#e4b490', beard: '#6a4830', beardLen: 14, eye: '#241a12', near: 'spear', armor: '#96a0aa' },
  mknight: { scale: 1.02, broad: 1.24, robe: '#283c68', robe2: '#3a548e', trim: '#f0cc60', cloak: '#7c1f2e', hat: 'helm', hatC: '#b0bac4', skin: '#e0b08c', beard: '#583e2a', beardLen: 12, eye: '#241a12', near: 'mace', shield: true, armor: '#b2bcc6' },
  mcross: { scale: 0.94, broad: 0.98, robe: '#5e2c32', robe2: '#7e3c44', trim: '#e0be5a', hat: 'helm', hatC: '#808a94', skin: '#e4b490', beard: '#7c5838', beardLen: 14, eye: '#241a12', near: 'bow', armor: '#848e98' },
  mcleric: { scale: 0.96, broad: 0.98, robe: '#4a3468', robe2: '#64488c', trim: '#ffe078', cloak: '#7a2234', hat: 'hood', hatC: '#5a3e7c', skin: '#e6b896', beard: '#ece8dc', beardLen: 30, eye: '#ffe898', near: 'staff' },
  orcboss: { scale: 2.02, broad: 1.5, robe: '#3c1814', robe2: '#5c241c', trim: '#ff9a4a', cloak: '#6c1814', hat: 'grand', hatC: '#4a2a24', skin: '#5c763a', beard: '#241c18', beardLen: 18, eye: '#ff7030', near: 'hammer', armor: '#5a4e4a' },
  elfboss: { scale: 1.94, broad: 1.08, robe: '#1f5446', robe2: '#2e7662', trim: '#ffe88a', cloak: '#183e36', hat: 'grand', hatC: '#e2ece8', skin: '#f2dac4', beard: '#f4f0dc', beardLen: 10, eye: '#a8fff0', near: 'spear', armor: '#d4e0e4' },
  dwarfboss: { scale: 1.92, broad: 1.62, robe: '#522618', robe2: '#763620', trim: '#ffd058', cloak: '#6e2418', hat: 'grand', hatC: '#8e847e', skin: '#d89872', beard: '#e07a2a', beardLen: 46, eye: '#ffc858', near: 'hammer', armor: '#8a8280' },
  gateboss: { scale: 1.98, broad: 1.44, robe: '#263864', robe2: '#38528e', trim: '#f4d060', cloak: '#8c1e2e', hat: 'grand', hatC: '#bcc6d0', skin: '#e0b08c', beard: '#7a5838', beardLen: 22, eye: '#ffe89a', near: 'mace', shield: true, armor: '#bcc6d0' },
  manking: { scale: 2.15, broad: 1.46, robe: '#7c1a2a', robe2: '#a42438', trim: '#ffe88a', cloak: '#22305a', hat: 'king', hatC: '#c42438', skin: '#e8bc98', beard: '#d8ccb4', beardLen: 36, eye: '#ffe898', near: 'hammer', armor: '#e0be58', ermine: true },
};

/** Painterly pass: moonlit gradient, brush grain, then a thin rim light behind the figure. */
function finish(src: HTMLCanvasElement, w: number, h: number, seed: number, rim: string, stone: boolean, cracks: number, crackC: string): HTMLCanvasElement {
  const { c, x } = mk(w, h, RES);
  x.drawImage(src, 0, 0, w, h);
  if (stone) {
    const d = x.getImageData(0, 0, c.width, c.height);
    const a = d.data;
    const rr = rng(seed + 5);
    for (let i = 0; i < a.length; i += 4) {
      if (!a[i + 3]) continue;
      const l = Math.min(255, (a[i] * 0.35 + a[i + 1] * 0.5 + a[i + 2] * 0.15) * 0.78 + 62) + (rr() - 0.5) * 24;
      a[i] = l * 0.96;
      a[i + 1] = l;
      a[i + 2] = l * 0.99;
    }
    x.putImageData(d, 0, 0);
  }
  x.globalCompositeOperation = 'source-atop';
  const r = rng(seed);
  for (let i = 0; i < 260; i++) {
    const px = r() * w;
    const py = r() * h;
    const l = 2 + r() * 5;
    line(x, [[px, py], [px + (r() - 0.5) * 2, py + l]], r() > 0.55 ? 'rgba(0,0,0,.13)' : 'rgba(225,225,190,.08)', 0.6 + r());
  }
  const g = x.createLinearGradient(0, 0, w * 0.35, h);
  g.addColorStop(0, 'rgba(190,215,255,.2)');
  g.addColorStop(0.5, 'rgba(120,140,170,0)');
  g.addColorStop(1, 'rgba(0,0,8,.42)');
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  for (let i = 0; i < cracks; i++) {
    let px = w * (0.25 + r() * 0.5);
    let py = h * (0.2 + r() * 0.6);
    const pts: P[] = [[px, py]];
    let an = r() * TAU;
    for (let k = 0; k < 6; k++) {
      an += (r() - 0.5) * 1.5;
      px += Math.cos(an) * w * 0.055;
      py += Math.sin(an) * w * 0.055;
      pts.push([px, py]);
    }
    line(x, pts, stone ? '#23282a' : crackC, stone ? 1.5 : 2);
    line(x, pts.map((q) => [q[0] + 0.9, q[1] + 0.9] as P), stone ? 'rgba(255,255,255,.4)' : '#ffe9a0', 0.7);
  }
  // rim
  const s = mk(w, h, RES);
  s.x.drawImage(src, 0, 0, w, h);
  s.x.globalCompositeOperation = 'source-in';
  s.x.fillStyle = rim;
  s.x.fillRect(0, 0, w, h);
  const out = mk(w, h, RES);
  for (const [dx, dy] of [[-1.3, -0.9], [0, -1.4], [1, -0.6], [-1.2, 0.4]]) out.x.drawImage(s.c, dx, dy, w, h);
  out.x.drawImage(c, 0, 0, w, h);
  return out.c;
}

type Draw = (x: C, p: Pose, pass: number) => void;
/** top is how far the drawn figure rises above its feet, hat and all. */
export interface SheetInfo { fw: number; fh: number; ox: number; oy: number; top: number }
export const SHEETS: Record<string, SheetInfo> = {};

function sheet(scene: Phaser.Scene, key: string, w: number, h: number, fx: number, fy: number, frames: [string, Pose][], draw: Draw, rim: string, cracks = 0): void {
  if (scene.textures.exists(key)) return;
  const all: [string, Pose, boolean][] = frames.map((f) => [f[0], f[1], false]);
  if (key !== 'player') all.push(['stone', frames[0][1], true]);
  const cols = Math.max(1, Math.floor(2048 / (w * RES)));
  const rows = Math.ceil(all.length / cols);
  const A = mk(cols * w, rows * h, RES);
  let top = 0;
  all.forEach(([, p, stone], i) => {
    const b = mk(w, h, RES);
    b.x.translate(fx, fy);
    draw(b.x, p, 0);
    const f = finish(b.c, w, h, 41, stone ? '#c9d6d2' : rim, stone, stone ? 7 : cracks, '#ff6a2a');
    if (i === 0) {
      const d = f.getContext('2d')!.getImageData(0, 0, f.width, f.height).data;
      let k = 3;
      while (k < d.length && d[k] < 90) k += 4;
      top = fy - Math.floor(k / 4 / f.width) / RES;
    }
    const cx = (i % cols) * w;
    const cy = Math.floor(i / cols) * h;
    A.x.drawImage(f, cx, cy, w, h);
    if (!stone) {
      A.x.save();
      A.x.beginPath();
      A.x.rect(cx, cy, w, h);
      A.x.clip();
      A.x.translate(cx + fx, cy + fy);
      A.x.globalCompositeOperation = 'lighter';
      draw(A.x, p, 1);
      A.x.restore();
    }
  });
  const t = scene.textures.addCanvas(key, A.c)!;
  all.forEach(([name], i) => t.add(name, 0, (i % cols) * w * RES, Math.floor(i / cols) * h * RES, w * RES, h * RES));
  SHEETS[key] = { fw: w, fh: h, ox: fx / w, oy: fy / h, top };
}

export const SPRITE_SCALE = 1 / RES;

export function buildPlayer(scene: Phaser.Scene): void {
  const f: [string, Pose][] = [];
  const base = { a1: 0.75, a2: 0.35, w2: -0.95 };
  const cast = { a1: 0.12, a2: 0.75, w2: -0.6, fire: 1, lean: 0.05, reach: 17 };
  const wand = { a1: 1.15, a2: -0.12, w2: 0.05, lean: 0.07 };
  for (let i = 0; i < 4; i++) f.push(['idle' + i, { ph: 0, mv: 0, ...base, br: [0, -0.7, -1.2, -0.6][i], fire: [0, 0.15, 0.3, 0.12][i] }]);
  f.push(['idleC', { ph: 0, mv: 0, ...cast }], ['idleW', { ph: 0, mv: 0, ...wand }]);
  for (let i = 0; i < 8; i++) {
    const ph = i / 8;
    const q = Math.sin(ph * TAU) * 0.22;
    f.push(['run' + i, { ph, mv: 1, ...base, a1: 0.7 - q, a2: 0.45 + q, lean: 0.09 }]);
    f.push(['run' + i + 'C', { ph, mv: 1, ...cast, lean: 0.11 }]);
    f.push(['run' + i + 'W', { ph, mv: 1, ...wand, lean: 0.11 }]);
  }
  f.push(['jump', { ph: 0, mv: 0, ...base, a1: 0.2, air: 1 }], ['jumpC', { ph: 0, mv: 0, ...cast, air: 1 }], ['jumpW', { ph: 0, mv: 0, ...wand, air: 1 }]);
  f.push(['hurt', { ph: 0.25, mv: 0.6, a1: 1.5, a2: -0.6, w2: -0.5, lean: -0.22 }]);
  sheet(scene, 'player', 136, 156, 64, 146, f, (x, p, k) => folk(x, FOLK.player, p, k), '#9db9dc');
}

const REST: Record<string, [number, number]> = { dagger: [0.75, -1.1], spear: [0.75, -0.9], mace: [0.9, -1.9], staff: [0.55, 0.05], lantern: [0.55, 0.05], bow: [0.25, 0], hammer: [0.6, -1.15] };
const WIND: Record<string, [number, number]> = { dagger: [-2.2, -0.4], spear: [1.5, -1.5], mace: [-2, -0.5], staff: [-0.75, -0.25], lantern: [-0.75, -0.25], bow: [-0.1, -0.15], hammer: [-1.95, -0.25] };
const HIT: Record<string, [number, number]> = { dagger: [0.05, 0.05], spear: [0.05, -0.05], mace: [0.3, 0.15], staff: [0.05, 0.35], lantern: [0.05, 0.35], bow: [0.05, 0], hammer: [0.42, 0.2] };

export function buildFoe(scene: Phaser.Scene, type: string): void {
  const f: [string, Pose][] = [];
  const cr = CREATURES[type];
  if (cr) {
    const big = cr.w > 200;
    for (let i = 0; i < 6; i++) f.push(['walk' + i, { ph: i / 6, mv: 1, a1: 0, a2: 0 }]);
    f.push(['wind', { ph: 0, mv: 0, a1: 1, a2: 0 }], ['hit', { ph: 0.25, mv: 0.4, a1: -1, a2: 0 }]);
    if (cr.sleep) f.push(['sleep', { ph: 0, mv: 0, a1: 2, a2: 0 }]);
    sheet(scene, type, cr.w, cr.h, cr.fx, cr.fy, f, cr.draw, cr.rim);
    if (big) sheet(scene, type + 'Rage', cr.w, cr.h, cr.fx, cr.fy, f, cr.draw, '#ff8a5a', 9);
    return;
  }
  if (type === 'golem' || type === 'sprite') {
    for (let i = 0; i < 6; i++) f.push(['walk' + i, { ph: i / 6, mv: 1, a1: 0, a2: 0 }]);
    f.push(['wind', { ph: 0, mv: 0, a1: 1, a2: 0 }], ['hit', { ph: 0.25, mv: 0, a1: -1, a2: 0 }]);
    if (type === 'golem') sheet(scene, type, 130, 136, 60, 126, f, golem, '#a9c08a');
    else sheet(scene, type, 90, 84, 48, 70, f, wisp, '#b8ffd0');
    return;
  }
  const o = FOLK[type];
  const n = o.near!;
  const [a, b] = REST[n];
  for (let i = 0; i < 6; i++) f.push(['walk' + i, { ph: i / 6, mv: type === 'mage' ? 0.25 : 0.85, a1: a + Math.sin((i / 6) * TAU) * 0.12, w1: b, a2: 0.9 }]);
  f.push(['wind', { ph: 0.1, mv: 0.3, a1: WIND[n][0], w1: WIND[n][1], a2: 0.3, lean: -0.1 }]);
  f.push(['hit', { ph: 0.25, mv: 0.9, a1: HIT[n][0], w1: HIT[n][1], a2: -0.2, lean: 0.12 }]);
  const d: Draw = (x, p, k) => folk(x, o, p, k);
  if (o.scale > 1.5) {
    const h = type === 'king' || type === 'manking' ? 370 : 330;
    sheet(scene, type, 400, h, 190, h - 30, f, d, '#ffd9a0');
    sheet(scene, type + 'Rage', 400, h, 190, h - 30, f, d, '#ff8a5a', 9);
  } else sheet(scene, type, 150, 132, 66, 122, f, d, '#e8cf9c');
}
