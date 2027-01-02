import type { Pose } from './characters';
import { blob, C, glow, line, mix, oval, P, poly, rgba, rng, TAU, vgrad } from './util';

type Draw = (x: C, p: Pose, pass: number) => void;
export interface Creature { w: number; h: number; fx: number; fy: number; rim: string; draw: Draw; sleep?: boolean }

const shard = (x: C, px: number, py: number, a: number, l: number, wd: number, c: string): void => {
  x.save();
  x.translate(px, py);
  x.rotate(a);
  poly(x, [[-wd, 0], [-wd * 0.8, -l * 0.7], [0, -l], [wd * 0.8, -l * 0.7], [wd, 0]], c);
  poly(x, [[-wd, 0], [-wd * 0.8, -l * 0.7], [0, -l], [-wd * 0.1, 0]], mix(c, '#ffffff', 0.45));
  x.restore();
};

const bat: Draw = (x, p, pass) => {
  const f = Math.sin(p.ph * TAU) * (p.a1 ? 0.3 : 1);
  if (pass) {
    glow(x, 6, -27, 7, '#ff5a4a', 0.9);
    glow(x, 13, -27, 7, '#ff5a4a', 0.9);
    return;
  }
  for (const k of [-1, 1]) {
    const c = k < 0 ? '#2c2440' : '#4a3a66';
    const ty = -34 - f * 20;
    poly(x, [[k * 4, -28], [k * 18, ty - 6], [k * 40, ty], [k * 34, ty + 14], [k * 27, ty + 9], [k * 21, ty + 20], [k * 14, ty + 13], [k * 7, -16]], c);
    for (const q of [[40, 0], [27, 9], [14, 13]]) line(x, [[k * 5, -27], [k * 18, ty - 5], [k * q[0], ty + q[1]]], mix(c, '#c0a8e0', 0.35), 1.4);
  }
  blob(x, [[-8, -26], [2, -38], [14, -34], [17, -25], [8, -11], [-4, -10]], vgrad(x, -36, -10, '#6a5688', '#2a2038'));
  poly(x, [[0, -34], [-3, -49], [7, -37]], '#5a4878');
  poly(x, [[9, -36], [14, -49], [15, -33]], '#5a4878');
  oval(x, 6, -27, 2.4, 2.4, '#ffd0a0');
  oval(x, 13, -27, 2.2, 2.2, '#ffd0a0');
  poly(x, [[7, -21], [9, -15], [11, -21]], '#f4ecd8');
  poly(x, [[12, -21], [13.5, -16], [15, -21]], '#f4ecd8');
};

const crawler: Draw = (x, p, pass) => {
  const s = Math.sin(p.ph * TAU) * p.mv;
  const up = p.a1 > 0 ? -7 : 0;
  if (pass) {
    glow(x, -10, -38 + up, 34, '#5a9aff', 0.55);
    glow(x, 28, -19 + up, 8, '#ff9ad8', 1);
    return;
  }
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) {
    const bx = -20 + i * 14;
    const m = Math.sin(p.ph * TAU + i * 1.7 + (k > 0 ? 0 : Math.PI)) * p.mv * 6;
    line(x, [[bx, -16 + up], [bx + (i - 1.5) * 8 + m, -29 + k * 2 + up], [bx + (i - 1.5) * 15 + m, 0]], k < 0 ? '#1c2238' : '#46527e', k < 0 ? 4 : 5);
  }
  for (const [a, b, l, wd, c] of [[-0.7, -24, 26, 6, '#4a5ae0'], [-0.3, -14, 40, 8, '#4a8cff'], [0.15, -4, 31, 7, '#7a5aff'], [0.55, 6, 22, 6, '#4ac8ff']] as [number, number, number, number, string][]) shard(x, b, -21 + up, a, l, wd, c);
  blob(x, [[-32, -12], [-28, -26], [-6, -32], [18, -27], [32, -18], [28, -8], [0, -5]], vgrad(x, -32, -5, '#56649a', '#1c2238'));
  oval(x, 22, -20 + up * 0.4, 12, 10, '#5a689c');
  for (const [a, b] of [[22, -24], [28, -22], [25, -17], [31, -17]]) oval(x, a, b + up * 0.4, 2, 2, '#ffd0f0');
  line(x, [[29, -13], [38 + s, -10], [34, -4]], '#a8b4e0', 3);
};

const rocky = (body: string, eye: string, crown: 'crystal' | 'moss'): Draw => (x, p, pass) => {
  const r = rng(12);
  const zz = p.a1 === 2;
  const up = p.a1 === 1;
  const hit = p.a1 === -1;
  const lift = zz ? 0 : 14 + Math.abs(Math.sin(p.ph * TAU) * p.mv) * 2;
  if (pass) {
    if (!zz) for (const e of [10, 22]) glow(x, e, -40 - lift, 11, eye, 0.9);
    else glow(x, 14, -36, 6, eye, 0.5);
    return;
  }
  if (!zz) {
    const s = Math.sin(p.ph * TAU) * p.mv * 7;
    for (const k of [-1, 1]) blob(x, [[k * 14 - 11 + s * k, -18], [k * 14 + 11 + s * k, -18], [k * 14 + 14 + s * k, 0], [k * 14 - 13 + s * k, 1]], mix(body, '#000000', 0.45));
  }
  const pts: P[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    pts.push([Math.cos(a) * 35 * (0.88 + r() * 0.24), -31 - lift + Math.sin(a) * 31 * (0.88 + r() * 0.22)]);
  }
  poly(x, pts, vgrad(x, -66 - lift, -lift, mix(body, '#ffffff', 0.25), mix(body, '#000000', 0.6)));
  line(x, [[-20, -48 - lift], [-6, -36 - lift], [-12, -16 - lift]], rgba('#000000', 0.45), 2);
  line(x, [[-6, -36 - lift], [6, -30 - lift]], rgba('#000000', 0.45), 1.6);
  if (crown === 'crystal') for (const [a, b, l] of [[-0.5, -16, 20], [0, -4, 27], [0.45, 9, 17]]) shard(x, b, -56 - lift, a, l, 5, '#4ac8e8');
  else for (let i = 0; i < 26; i++) oval(x, -26 + r() * 52, -58 - lift + r() * 12, 3 + r() * 5, 2 + r() * 3, r() > 0.5 ? '#5f7434' : '#83994a');
  if (zz) { line(x, [[8, -36], [22, -36]], '#0a0d12', 3); return; }
  poly(x, [[2, -46 - lift], [30, -44 - lift], [28, -32 - lift], [4, -33 - lift]], '#0a0d12');
  oval(x, 10, -40 - lift, 3.2, 3.2, mix(eye, '#ffffff', 0.5));
  oval(x, 22, -40 - lift, 3.2, 3.2, mix(eye, '#ffffff', 0.5));
  for (let i = 0; i < 4; i++) poly(x, [[5 + i * 6, -26 - lift], [8 + i * 6, -19 - lift], [11 + i * 6, -26 - lift]], '#c8d0cc');
  const hy = up ? -86 : hit ? -8 : -26;
  const hx = up ? 24 : 42;
  for (const k of [-1, 1]) {
    line(x, [[k * 24, -36 - lift], [k * 34 + (up ? -4 : 5), (hy - 36) / 2 - 8], [hx - (k < 0 ? 36 : 0) - (k < 0 && !up ? 32 : 0), hy]], mix(body, '#000000', 0.35), 11);
    oval(x, hx - (k < 0 ? 36 : 0) - (k < 0 && !up ? 32 : 0), hy, 13, 11, mix(body, '#ffffff', 0.08));
  }
};

const toad: Draw = (x, p, pass) => {
  const sq = p.a1 === 1 ? 0.78 : p.a1 === -1 ? 1.18 : 1 + Math.sin(p.ph * TAU) * 0.03;
  x.save();
  x.scale(1 / Math.sqrt(sq), sq);
  if (pass) {
    glow(x, 12, -43, 10, '#ffd24a', 0.7);
    glow(x, -3, -45, 10, '#ffd24a', 0.7);
  } else {
    const r = rng(5);
    if (p.a1 === -1) for (const k of [0, 1]) line(x, [[-18, -14], [-36 - k * 5, -4], [-46 - k * 6, 8 + k * 3]], k ? '#5f7a38' : '#3a4c22', 8);
    else blob(x, [[-32, 0], [-34, -20], [-18, -24], [-4, -8], [-2, 1]], '#4a6030');
    blob(x, [[-31, -8], [-30, -28], [-8, -44], [18, -40], [34, -24], [32, -6], [0, 1]], vgrad(x, -44, 0, '#8aa84a', '#33431e'));
    blob(x, [[2, -20], [33, -20], [30, -4], [6, -1]], '#c8c88a');
    line(x, [[4, -20], [20, -16], [34, -21]], '#1a2010', 2.6);
    for (let i = 0; i < 13; i++) { const a = -26 + r() * 44; const b = -35 + r() * 22; oval(x, a, b, 2 + r() * 2.6, 1.8 + r() * 2, '#a8c060'); oval(x, a - 0.6, b - 0.8, 1, 0.8, '#dcec9a'); }
    for (const e of [-3, 13]) { oval(x, e, -43, 8, 8, '#7a963e'); oval(x, e + 1.5, -43, 5.4, 5.4, '#ffd24a'); oval(x, e + 3, -43, 1.7, 4.4, '#14180a'); }
    line(x, [[16, -6], [25, 0], [33, 0]], '#5f7a38', 7);
  }
  x.restore();
};

const stalker: Draw = (x, p, pass) => {
  const s = Math.sin(p.ph * TAU) * p.mv;
  const r = rng(8);
  if (pass) {
    glow(x, 27, -58, 10, '#c8ff5a', 0.9);
    glow(x, 35, -56, 8, '#c8ff5a', 0.9);
    return;
  }
  for (const k of [-1, 1]) line(x, [[-9, -30], [-12 + s * k * 10, -15], [-4 + s * k * 14, 0], [6 + s * k * 14, 0]], k < 0 ? '#1f2c1c' : '#3a4e30', 7);
  line(x, [[-14, -34], [-34, -26 + s * 3], [-48, -36 + s * 6]], '#2f4028', 8);
  blob(x, [[-20, -28], [-22, -48], [-4, -66], [18, -64], [22, -46], [6, -28]], vgrad(x, -66, -26, '#6b8450', '#26351f'));
  for (let i = 0; i < 5; i++) poly(x, [[-20 + i * 8, -52 - i * 3.4], [-18 + i * 8, -66 - i * 3], [-12 + i * 8, -55 - i * 3]], '#a3ad6a');
  blob(x, [[10, -64], [24, -72], [42, -62], [52, -52], [38, -46], [18, -50]], '#5f7848');
  poly(x, [[24, -50], [52, -52], [44, -43], [26, -43]], '#1c2616');
  for (let i = 0; i < 5; i++) poly(x, [[28 + i * 4.6, -50], [30 + i * 4.6, -44], [32 + i * 4.6, -50]], '#ece6c8');
  oval(x, 27, -59, 3, 2.6, '#eaffb0');
  oval(x, 35, -57.5, 2.4, 2.2, '#eaffb0');
  const a = p.a1 === 1 ? -1.9 : p.a1 === -1 ? 0.15 : 0.9 + s * 0.2;
  for (const k of [1, 0]) {
    const hx = 8 - k * 6 + Math.cos(a) * 33;
    const hy = -48 + Math.sin(a) * 33;
    line(x, [[8 - k * 6, -50], [(8 + hx) / 2, (-46 + hy) / 2 + 6], [hx, hy]], k ? '#26351f' : '#55703f', 7);
    for (const q of [-0.4, 0, 0.4]) line(x, [[hx, hy], [hx + Math.cos(a + q) * 15, hy + Math.sin(a + q) * 15]], '#ece6c8', 2.6);
  }
  for (let i = 0; i < 15; i++) { const mx = -20 + r() * 38; line(x, [[mx, -56 + r() * 8], [mx - 2, -38 + r() * 16]], i % 2 ? '#7d9440' : '#4a5c26', 2.2); }
};

export const fae = (skin: string, wing: string, hair: string, thorns: boolean): Draw => (x, p, pass) => {
  const f = Math.sin(p.ph * TAU);
  if (pass) { glow(x, 2, -28, 36, wing, 0.5); if (p.a1 === 1) glow(x, 20, -26, 20, wing, 1); return; }
  for (const k of [-1, 1]) {
    const c = rgba(k < 0 ? mix(wing, '#000000', 0.35) : wing, 0.82);
    blob(x, [[-2, -30], [-16, -50 - f * 12], [-36, -54 - f * 15 + k * 3], [-34, -36 - f * 5], [-10, -24]], c);
    blob(x, [[-2, -26], [-20, -26 + f * 5], [-30, -12 + f * 8], [-14, -12 + f * 3]], c);
    line(x, [[-3, -30], [-31, -48 - f * 13]], mix(wing, '#ffffff', 0.7), 0.9);
  }
  line(x, [[-2, -16], [-9, -3]], mix(skin, '#000000', 0.3), 2.6);
  line(x, [[3, -16], [-2, 0]], skin, 2.6);
  poly(x, [[-6, -28], [6, -28], [12, -11], [6, -13], [2, -8], [-3, -13], [-10, -10]], hair);
  line(x, [[4, -25], [15, -24 + (p.a1 === 1 ? -9 : 4)]], skin, 2.6);
  oval(x, 4, -37, 9, 9, skin);
  poly(x, [[-3, -38], [-14, -45], [-3, -33]], skin);
  blob(x, [[-7, -34], [-9, -48], [3, -52], [15, -45], [11, -41], [1, -42], [-3, -32]], hair);
  if (thorns) for (const [a, b, c2, d] of [[-4, -47, -10, -58], [3, -50, 3, -63], [10, -47, 16, -58]]) { line(x, [[a, b], [c2, d]], '#5a2440', 3.4); line(x, [[a, b], [c2, d]], '#c04a80', 1.2); }
  oval(x, 5, -36, 2.4, 3.2, '#1a0818');
  oval(x, 11, -36, 2.1, 3.2, '#1a0818');
  oval(x, 5.6, -37, 1, 1, '#ff9ae0');
  oval(x, 11.6, -37, 1, 1, '#ff9ae0');
  line(x, [[2, -41.5], [7, -39.5]], '#1a0818', 1.5);
  line(x, [[5, -31], [9, -30], [12, -32]], '#1a0818', 1.3);
};


/** A troll arm: shoulder, upper arm, forearm and a knuckled fist, optionally gripping a club or boulder. */
const trollArm = (x: C, sx: number, sy: number, ex: number, ey: number, hx: number, hy: number, col: string, w: number): void => {
  oval(x, sx, sy, w * 0.72, w * 0.66, mix(col, '#ffffff', 0.06));
  line(x, [[sx, sy], [ex, ey]], col, w);
  line(x, [[ex, ey], [hx, hy]], mix(col, '#ffffff', 0.06), w * 0.84);
  oval(x, ex, ey, w * 0.46, w * 0.42, mix(col, '#000000', 0.08));
  const fr = w * 0.62;
  oval(x, hx, hy, fr, fr * 0.9, mix(col, '#ffffff', 0.14));
  for (const k of [-1, 0, 1]) oval(x, hx + k * fr * 0.5, hy + fr * 0.45, fr * 0.26, fr * 0.22, mix(col, '#000000', 0.18));
};

const trollClub = (x: C, hx: number, hy: number, ang: number, len: number, wd: number): void => {
  x.save();
  x.translate(hx, hy);
  x.rotate(ang);
  poly(x, [[-len * 0.22, -wd * 0.35], [len * 0.45, -wd * 0.55], [len * 0.9, -wd], [len, -wd * 0.6], [len, wd * 0.6], [len * 0.9, wd], [len * 0.45, wd * 0.55], [-len * 0.22, wd * 0.35]], vgrad(x, -wd, wd, '#8a6844', '#33241a'));
  for (const [q, r2] of [[0.55, -0.85], [0.78, -1], [0.92, -0.7], [0.66, 0.85], [0.88, 0.95]]) poly(x, [[len * q - wd * 0.3, r2 * wd * 0.9], [len * q, r2 * wd * 1.7], [len * q + wd * 0.3, r2 * wd * 0.9]], '#d8d4c0');
  x.restore();
};

/* ---------------- bosses ---------------- */
const troll: Draw = (x, p, pass) => {
  const s = Math.sin(p.ph * TAU) * p.mv;
  const up = p.a1 === 1;
  const hit = p.a1 === -1;
  const b = -Math.abs(s) * 4;
  if (pass) {
    glow(x, 46, -152 + b, 14, '#ffd24a', 0.9);
    glow(x, 66, -150 + b, 12, '#ffd24a', 0.9);
    glow(x, -34, -176 + b, 60, '#5a7aff', 0.5);
    return;
  }
  const c = '#66758e';
  const ang = up ? -2.1 : hit ? 0.55 : 0.75 + s * 0.12;
  const arm = (ox: number, oy: number, a: number, col: string, club: boolean): void => {
    const ex = ox + Math.cos(a + 0.5) * 42;
    const ey = oy + Math.sin(a + 0.5) * 42;
    const hx = ex + Math.cos(a - 0.2) * 48;
    const hy = ey + Math.sin(a - 0.2) * 48;
    if (club) {
      x.save();
      x.translate(hx, hy);
      x.rotate(a + (up ? 0.3 : -0.65));
      poly(x, [[-22, -5], [40, -10], [84, -20], [100, -11], [102, 12], [84, 21], [40, 9], [-22, 6]], vgrad(x, -20, 20, '#8a6844', '#33241a'));
      for (const [q, r2] of [[56, -14], [78, -20], [94, -13], [66, 15], [88, 19]]) poly(x, [[q - 6, r2 * 0.9], [q + 2, r2 * 1.75], [q + 7, r2 * 0.9]], '#d8d4c0');
      x.restore();
    }
    line(x, [[ox, oy], [ex, ey]], col, 34);
    line(x, [[ex, ey], [hx, hy]], mix(col, '#ffffff', 0.08), 28);
    oval(x, hx, hy, 19, 17, mix(col, '#ffffff', 0.14));
  };
  for (const k of [-1, 1]) {
    line(x, [[k * 22 - 4, -56], [k * 26 + s * k * 16, -30], [k * 26 + s * k * 24, -6]], mix(c, '#000000', k < 0 ? 0.5 : 0.25), 34);
    blob(x, [[k * 26 + s * k * 24 - 20, -12], [k * 26 + s * k * 24 + 26, -13], [k * 26 + s * k * 24 + 32, 0], [k * 26 + s * k * 24 - 20, 1]], mix(c, '#000000', k < 0 ? 0.5 : 0.2));
  }
  for (const [a, px, l, wd, col] of [[-0.9, -52, 46, 11, '#4a5ae0'], [-0.5, -36, 74, 14, '#4a8cff'], [-0.15, -14, 58, 12, '#7a5aff'], [0.15, 6, 40, 9, '#4ac8ff']] as [number, number, number, number, string][]) shard(x, px, -146 + b, a, l, wd, col);
  blob(x, [[-62, -76], [-66, -126], [-36, -166], [18, -166], [54, -136], [52, -84], [28, -48], [-34, -46]], vgrad(x, -166 + b, -46, mix(c, '#ffffff', 0.15), mix(c, '#000000', 0.55)));
  blob(x, [[-8, -128], [42, -122], [46, -78], [16, -54], [-10, -66]], mix(c, '#c8c0a0', 0.4));
  poly(x, [[-46, -62], [42, -64], [48, -38], [34, -30], [22, -42], [8, -26], [-6, -40], [-22, -26], [-34, -40], [-50, -32]], '#5a4430');
  blob(x, [[20, -140 + b], [22, -172 + b], [50, -182 + b], [76, -166 + b], [82, -140 + b], [66, -120 + b], [34, -120 + b]], mix(c, '#ffffff', 0.1));
  poly(x, [[24, -164 + b], [-2, -178 + b], [22, -146 + b]], mix(c, '#000000', 0.1));
  blob(x, [[62, -154 + b], [86, -146 + b], [84, -134 + b], [64, -138 + b]], mix(c, '#b08a80', 0.5));
  poly(x, [[34, -134 + b], [80, -132 + b], [68, -118 + b], [42, -118 + b]], '#170f14');
  for (const q of [42, 68]) poly(x, [[q - 5, -120 + b], [q - 1, -148 + b], [q + 6, -121 + b]], '#ece6c8');
  oval(x, 46, -153 + b, 5, 4, '#ffe9a0');
  oval(x, 66, -151 + b, 4.4, 3.8, '#ffe9a0');
  line(x, [[36, -163 + b], [54, -158 + b], [74, -161 + b]], '#2c3446', 6);
  // far arm on the back side, drawn over the body so both arms are always visible
  arm(-50, -124 + b, hit ? 1.9 : up ? 2.6 : 1.55 - s * 0.18, mix(c, '#000000', 0.22), false);
  arm(-38, -126 + b, ang, c, true);
};

const bogmother: Draw = (x, p, pass) => {
  const sq = p.a1 === 1 ? 0.88 : p.a1 === -1 ? 1.1 : 1 + Math.sin(p.ph * TAU) * 0.025;
  x.save();
  x.scale(1 / Math.sqrt(sq), sq);
  if (pass) {
    for (const [a, b, q] of [[26, -122, 20], [66, -118, 18]]) glow(x, a, b, q, '#d8ff4a', 0.9);
    if (p.a1) glow(x, 52, -72, 46, '#8aff4a', 0.6);
    x.restore();
    return;
  }
  const r = rng(6);
  for (const k of [-1, 1]) blob(x, [[k * 60 - 26, -34], [k * 60 + 22, -38], [k * 72 + 24, -4], [k * 72 - 40, 2]], k < 0 ? '#25341a' : '#3f5529');
  blob(x, [[-96, -20], [-98, -74], [-62, -130], [6, -148], [70, -130], [100, -78], [94, -16], [0, 4]], vgrad(x, -148, 0, '#7d9444', '#23301a'));
  blob(x, [[-10, -60], [92, -62], [86, -14], [16, -4]], '#a8a868');
  for (let i = 0; i < 5; i++) line(x, [[0 + i * 3, -46 + i * 9], [84 - i * 3, -46 + i * 9]], rgba('#3a3a1c', 0.35), 2);
  const open = p.a1 === 1 ? 34 : p.a1 === -1 ? 24 : 9;
  blob(x, [[2, -86], [50, -92], [100, -84], [90, -72 + open], [48, -68 + open], [10, -72 + open]], '#1c0f12');
  for (let i = 0; i < 7; i++) poly(x, [[12 + i * 12, -87], [16 + i * 12, -75], [21 + i * 12, -87]], '#e8e2b8');
  if (open > 20) blob(x, [[24, -64 + open], [50, -74 + open], [80, -64 + open], [50, -58 + open]], '#b04a5a');
  for (const [a, b, q] of [[26, -122, 19], [66, -118, 16]]) {
    oval(x, a, b, q, q, '#64783a');
    oval(x, a + 2, b, q * 0.7, q * 0.7, '#e4ff7a');
    oval(x, a + 5, b, q * 0.2, q * 0.56, '#10140a');
    line(x, [[a - q, b - q * 0.5], [a + q, b - q * 0.75]], '#3a4a20', 7);
  }
  for (let i = 0; i < 26; i++) oval(x, -84 + r() * 110, -112 + r() * 84, 3 + r() * 6, 3 + r() * 5, r() > 0.5 ? '#94ab52' : '#4f6630');
  for (let i = 0; i < 38; i++) {
    const a = -78 + r() * 118;
    const t = -146 + Math.abs(a) * 0.36 + r() * 12;
    line(x, [[a, t], [a - 7 - r() * 10, t + 24], [a - 12 - r() * 12, t + 40 + r() * 46]], i % 3 ? '#39491c' : '#72883a', 3);
  }
  for (const [a, h, k] of [[-54, 66, -0.28], [-32, 84, -0.1], [-8, 70, 0.14], [12, 50, 0.3]]) {
    line(x, [[a, -132], [a + k * h, -132 - h]], '#5d6a2c', 3);
    line(x, [[a + k * h * 0.7, -132 - h * 0.7], [a + k * h * 0.95, -132 - h * 0.95]], '#6b4424', 8);
  }
  for (const [a, b] of [[-58, -126], [-20, -142]]) for (let i = 0; i < 6; i++) oval(x, a + Math.cos(i * 1.05) * 7, b + Math.sin(i * 1.05) * 6, 5, 4, i % 2 ? '#f0c8dc' : '#fff0f6');
  x.restore();
};

const nightbloom: Draw = (x, p, pass) => {
  const f = Math.sin(p.ph * TAU);
  const up = p.a1 === 1;
  if (pass) {
    glow(x, 0, -110, 120, '#c04aff', 0.35);
    for (const e of [6, 17]) glow(x, e, -160, 9, '#ff8ae8', 1);
    if (up) { glow(x, 46, -178, 40, '#ff6ad8', 0.9); glow(x, -30, -176, 34, '#ff6ad8', 0.7); }
    return;
  }
  for (const k of [-1, 1]) {
    const c = rgba(k < 0 ? '#6a2a9a' : '#b45ae0', 0.86);
    blob(x, [[-4, -122], [-44, -184 - f * 14], [-104, -204 - f * 18 + k * 5], [-98, -146 - f * 8], [-36, -108]], c);
    blob(x, [[-4, -112], [-56, -108 + f * 8], [-88, -66 + f * 13], [-52, -46 + f * 9], [-14, -92]], c);
    for (const q of [[-90, -190, 18], [-86, -152, 9], [-74, -72, -12]]) line(x, [[-5, -118], [q[0], q[1] - f * q[2]]], '#f0b8ff', 1.4);
    oval(x, -80, -178 - f * 15, 8, 9, rgba('#ffd0f8', 0.6));
  }
  for (const [a, b, c] of [[-46, 6, '#5a1a5a'], [44, 6, '#7a2468'], [-28, 12, '#a03080'], [28, 12, '#c04090'], [0, 15, '#e060a8']] as [number, number, string][]) blob(x, [[-10, -92], [10, -92], [a + 19, -46], [a + 8 + f * 3, b - 8], [a - 8 + f * 3, b - 8], [a - 17, -46]], vgrad(x, -92, b, c, mix(c, '#1a0420', 0.6)));
  blob(x, [[-12, -94], [-14, -128], [12, -128], [13, -94]], '#5a1f5e');
  line(x, [[-12, -96], [13, -96]], '#ffcf7a', 3);
  const ay = up ? -174 : p.a1 === -1 ? -122 : -92 + f * 3;
  line(x, [[-9, -124], [-24, (ay - 122) / 2], [up ? -30 : -34, ay]], '#a894c0', 6);
  line(x, [[10, -124], [30, (ay - 126) / 2 - 4], [46, ay]], '#d8c4ec', 6);
  line(x, [[1, -128], [3, -142]], '#d8c4ec', 8);
  blob(x, [[-14, -146], [-24, -104 + f * 4], [-34, -78 + f * 6], [-20, -92], [-8, -126]], '#2c1040');
  blob(x, [[-9, -158], [-6, -174], [12, -177], [24, -164], [19, -147], [8, -140], [-4, -146]], '#e0ccf2');
  blob(x, [[-15, -146], [-17, -172], [2, -186], [24, -178], [22, -168], [4, -172], [-6, -160], [-7, -144]], '#2c1040');
  poly(x, [[-8, -158], [-28, -170], [-9, -150]], '#e0ccf2');
  for (const [a, b, c, d] of [[-10, -178, -22, -206], [0, -183, -4, -217], [11, -183, 15, -217], [20, -177, 32, -204]]) { line(x, [[a, b], [c, d]], '#4a1030', 5); line(x, [[a, b], [c, d]], '#e05aa0', 1.8); }
  for (let i = 0; i < 6; i++) oval(x, 5 + Math.cos(i * 1.05) * 8, -186 + Math.sin(i * 1.05) * 7, 6, 5, i % 2 ? '#ff7ac8' : '#ffb0e0');
  oval(x, 5, -186, 4, 4, '#ffe28a');
  poly(x, [[2, -162], [11, -159], [4, -157]], '#fff0ff');
  poly(x, [[14, -159], [22, -162], [20, -157]], '#fff0ff');
  line(x, [[0, -167], [11, -163]], '#2c1040', 2.4);
  line(x, [[14, -163], [23, -167]], '#2c1040', 2.4);
  line(x, [[8, -149], [14, -148], [19, -151]], '#8a1450', 2.4);
};


const twhelp: Draw = (x, p, pass) => {
  const hop = p.a1 < 0 ? -12 : p.a1 > 0 ? 5 : 0;
  const sw = Math.sin(p.ph * TAU) * p.mv;
  if (pass) {
    glow(x, 12, -32 + hop, 7, '#ffe060', 0.9);
    glow(x, 20, -32 + hop, 7, '#ffe060', 0.9);
    return;
  }
  // crouching/leaping bog-troll pup
  for (const [bx, c] of [[-12, '#3a4a34'], [10, '#526846']] as [number, string][]) {
    line(x, [[bx, -16 + hop], [bx - 8, -8 + hop], [bx + 6, 0]], c, 8);
  }
  // far arm (behind the body), swinging opposite the legs
  if (p.a1 > 0) trollArm(x, -14, -34 + hop, -26, -42 + hop, -22, -52 + hop, '#3f5038', 6);
  else if (p.a1 < 0) trollArm(x, -14, -34 + hop, -30, -30 + hop, -38, -20 + hop, '#46583c', 7);
  else trollArm(x, -16, -35 + hop, -31 - sw * 2, -30 + hop, -34 - sw * 3, -19 + hop, '#46583c', 7);
  blob(x, [[-24, -14 + hop], [-20, -38 + hop], [4, -46 + hop], [24, -36 + hop], [26, -16 + hop], [0, -10 + hop]], vgrad(x, -46 + hop, -10 + hop, '#6c8456', '#2e3c28'));
  // mossy mane & tiny horns
  poly(x, [[-4, -42 + hop], [-10, -56 + hop], [2, -45 + hop]], '#cfc8a8');
  poly(x, [[10, -42 + hop], [16, -55 + hop], [18, -40 + hop]], '#cfc8a8');
  oval(x, 12, -32 + hop, 3, 3, '#fff080');
  oval(x, 20, -32 + hop, 2.8, 2.8, '#fff080');
  // tusked grin
  poly(x, [[10, -21 + hop], [13, -27 + hop], [16, -21 + hop]], '#f4eed8');
  poly(x, [[19, -21 + hop], [22, -26 + hop], [24, -21 + hop]], '#f4eed8');
  // near arm in front of the body
  if (p.a1 > 0) trollArm(x, 8, -33 + hop, 18, -40 + hop, 24, -48 + hop, '#6f885a', 6.5);
  else if (p.a1 < 0) trollArm(x, 8, -33 + hop, 24, -28 + hop, 36, -24 + hop, '#8aa86e', 7.5);
  else trollArm(x, 8, -34 + hop, 22 + sw * 2, -28 + hop, 29 + sw * 3, -17 + hop, '#8aa86e', 7.5);
};
const tbrute: Draw = (x, p, pass) => {
  const s = Math.sin(p.ph * TAU) * p.mv;
  const up = p.a1;
  if (pass) {
    glow(x, 12, -74, 9, '#ffdf6a', 0.9);
    glow(x, 22, -74, 9, '#ffdf6a', 0.9);
    return;
  }
  line(x, [[-16 + s * 6, -24], [-18 + s * 6, 0]], '#323c2c', 15);
  line(x, [[14 - s * 6, -24], [16 - s * 6, 0]], '#46543c', 16);
  // far arm on the back side, swinging as it walks; raised with the club on the wind-up
  if (up > 0) trollArm(x, -24, -66, -42, -82, -36, -102, '#3d4a34', 13);
  else if (up < 0) trollArm(x, -24, -66, -44, -56, -58, -40, '#3d4a34', 13);
  else trollArm(x, -24, -66, -38 - s * 4, -48, -40 - s * 9, -28, '#3d4a34', 13);
  blob(x, [[-34, -20], [-36, -64], [-14, -82], [20, -80], [34, -56], [28, -20]], vgrad(x, -82, -20, '#627252', '#263022'));
  blob(x, [[-2, -64], [2, -88], [24, -88], [30, -68], [16, -58]], vgrad(x, -88, -58, '#728460', '#34402c'));
  // bone shoulder
  poly(x, [[-28, -68], [-38, -86], [-18, -74]], '#d2ccb4');
  oval(x, 12, -74, 3.2, 3, '#fff080');
  oval(x, 22, -74, 3, 3, '#fff080');
  poly(x, [[10, -64], [13, -71], [16, -64]], '#f0ead4');
  poly(x, [[20, -64], [23, -70], [26, -64]], '#f0ead4');
  // near arm holding the heavy club
  const cy = up > 0 ? -98 : up < 0 ? -10 : -46;
  const cx = up > 0 ? 22 : 44;
  if (up > 0) trollArm(x, 16, -64, 8, -84, cx, cy, '#5d6e4c', 14);
  else if (up < 0) trollArm(x, 16, -64, 32, -50, cx, cy, '#5d6e4c', 14);
  else trollArm(x, 16, -64, 30 + s * 3, -56, cx, cy, '#5d6e4c', 14);
  trollClub(x, cx, cy, up > 0 ? -1.25 : up < 0 ? 0.95 : 0.55, 44, 12);
};
const thurler: Draw = (x, p, pass) => {
  const s = Math.sin(p.ph * TAU) * p.mv;
  if (pass) {
    glow(x, 10, -68, 8, '#ffe06a', 0.85);
    glow(x, 20, -68, 8, '#ffe06a', 0.85);
    return;
  }
  line(x, [[-12 + s * 6, -22], [-14 + s * 6, 0]], '#38403c', 12);
  line(x, [[12 - s * 6, -22], [14 - s * 6, 0]], '#4c5650', 13);
  const wind = p.a1 > 0;
  const thrown = p.a1 < 0;
  // far arm
  if (wind) trollArm(x, -16, -60, -28, -74, -12, -90, '#454e4a', 10);
  else if (thrown) trollArm(x, -16, -60, -30, -52, -36, -38, '#454e4a', 10);
  else trollArm(x, -16, -60, -28 - s * 3, -46, -30 - s * 7, -30, '#454e4a', 10);
  blob(x, [[-26, -20], [-28, -58], [-8, -74], [18, -72], [28, -48], [22, -20]], vgrad(x, -74, -20, '#6a746c', '#2c3230'));
  oval(x, 12, -68, 14, 13, '#7a847c');
  oval(x, 10, -68, 2.8, 2.6, '#fff080');
  oval(x, 20, -68, 2.6, 2.6, '#fff080');
  // near arm; both hands hold the boulder overhead on the wind-up
  if (wind) {
    trollArm(x, 12, -58, 30, -72, 22, -88, '#6a746c', 11);
    oval(x, 6, -96, 14, 13, '#808892');
    oval(x, 2, -100, 5, 4, '#9aa2ac');
  } else if (thrown) {
    trollArm(x, 12, -58, 28, -62, 44, -66, '#6a746c', 11);
  } else {
    trollArm(x, 12, -58, 26 + s * 3, -46, 32 + s * 5, -34, '#6a746c', 11);
    oval(x, 34 + s * 5, -32, 12, 11, '#808892');
  }
};
const owarg: Draw = (x, p, pass) => {
  if (pass) {
    glow(x, 24, -28, 7, '#ff6a2a', 0.95);
    return;
  }
  for (const [bx, ph, c] of [[-18, 0, '#2a1a16'], [-8, 1.5, '#422822'], [12, 3.1, '#2a1a16'], [20, 4.5, '#4a2c24']] as [number, number, string][]) {
    const m = Math.sin(p.ph * TAU + ph) * p.mv * 10;
    line(x, [[bx, -20], [bx + m, 0]], c, 6);
  }
  blob(x, [[-28, -22], [-22, -38], [6, -38], [28, -32], [32, -20], [8, -16], [-20, -16]], vgrad(x, -38, -16, '#5c362c', '#261410'));
  // spiky mane & snout
  for (let i = -16; i <= 12; i += 7) poly(x, [[i, -36], [i + 3, -46], [i + 6, -36]], '#381e18');
  poly(x, [[24, -30], [38, -26], [34, -18], [22, -20]], '#4c2c24');
  oval(x, 24, -28, 2.6, 2.6, '#ff9a3a');
  poly(x, [[28, -20], [30, -14], [32, -20]], '#f4eedc');
};

const ehawk: Draw = (x, p, pass) => {
  const f = Math.sin(p.ph * TAU);
  if (pass) {
    glow(x, 12, -28, 10, '#ffe88a', 0.9);
    glow(x, 0, -24, 26, '#a0e8ff', 0.35);
    return;
  }
  for (const k of [-1, 1]) {
    const ty = -34 - f * 18;
    poly(x, [[k * 4, -26], [k * 22, ty - 8], [k * 44, ty], [k * 36, ty + 14], [k * 20, ty + 12], [k * 6, -16]], k < 0 ? '#7a9ab0' : '#d8eef4');
  }
  blob(x, [[-10, -26], [2, -38], [16, -32], [18, -20], [4, -12], [-8, -14]], vgrad(x, -38, -12, '#eef8fa', '#68869a'));
  poly(x, [[14, -28], [24, -24], [14, -21]], '#e8b848');
  oval(x, 11, -28, 2.6, 2.6, '#ffe878');
};

const trollboss: Draw = (x, p, pass) => {
  const s = Math.sin(p.ph * TAU) * p.mv;
  const up = p.a1;
  if (pass) {
    glow(x, 16, -148, 18, '#ffe060', 0.95);
    glow(x, 38, -148, 18, '#ffe060', 0.95);
    return;
  }
  // Colossal Grimjaw the Bridge-Breaker
  line(x, [[-34 + s * 12, -48], [-38 + s * 12, 0]], '#2c3828', 28);
  line(x, [[30 - s * 12, -48], [34 - s * 12, 0]], '#42523a', 30);
  for (const k of [-1, 1]) blob(x, [[-38 + s * 12 * -k - 22 + (k > 0 ? 68 : 0), -10], [-38 + s * 12 * -k + 24 + (k > 0 ? 68 : 0), -10], [-38 + (k > 0 ? 68 : 0) + 28, 0], [-38 + (k > 0 ? 68 : 0) - 24, 1]], k < 0 ? '#2c3828' : '#42523a');
  // far arm behind the body: swings while walking, raised on the wind-up, flung forward on the strike
  if (up > 0) trollArm(x, -50, -132, -82, -158, -70, -196, '#34422e', 24);
  else if (up < 0) trollArm(x, -50, -132, -86, -112, -108, -80, '#34422e', 24);
  else trollArm(x, -50, -132, -76 - s * 8, -98, -80 - s * 16, -60, '#34422e', 24);
  blob(x, [[-66, -40], [-72, -124], [-28, -164], [38, -160], [68, -110], [54, -40]], vgrad(x, -164, -40, '#607450', '#242e20'));
  blob(x, [[-10, -130], [-2, -178], [46, -176], [56, -136], [28, -118]], vgrad(x, -178, -118, '#72885e', '#323e2a'));
  // bone crown & tusks
  for (const hx of [-2, 16, 36]) poly(x, [[hx - 6, -172], [hx, -200], [hx + 6, -172]], '#dcd6be');
  poly(x, [[14, -126], [19, -142], [24, -126]], '#f4eed8');
  poly(x, [[36, -126], [41, -140], [46, -126]], '#f4eed8');
  oval(x, 16, -148, 5, 4.5, '#fff080');
  oval(x, 38, -148, 4.8, 4.5, '#fff080');
  // near arm gripping the giant spiked bridge-timber club
  const cy = up > 0 ? -196 : up < 0 ? -18 : -88;
  const cx = up > 0 ? 44 : 84;
  if (up > 0) trollArm(x, 40, -128, 22, -164, cx, cy, '#566a48', 26);
  else if (up < 0) trollArm(x, 40, -128, 66, -104, cx, cy, '#566a48', 26);
  else trollArm(x, 40, -128, 62 + s * 4, -110, cx, cy, '#566a48', 26);
  trollClub(x, cx, cy, up > 0 ? -1.3 : up < 0 ? 0.9 : 0.5, 92, 22);
};
export const CREATURES: Record<string, Creature> = {
  bat: { w: 110, h: 90, fx: 52, fy: 72, rim: '#a8a0ff', draw: bat },
  crawler: { w: 124, h: 92, fx: 58, fy: 82, rim: '#9ac0ff', draw: crawler },
  lurker: { w: 140, h: 124, fx: 66, fy: 114, rim: '#8ac8e8', draw: rocky('#5a6478', '#5af0ff', 'crystal'), sleep: true },
  toad: { w: 130, h: 80, fx: 68, fy: 64, rim: '#d0f08a', draw: toad },
  stalker: { w: 140, h: 116, fx: 62, fy: 104, rim: '#c0e890', draw: stalker },
  thorn: { w: 90, h: 92, fx: 50, fy: 74, rim: '#ffb0e0', draw: fae('#b8d08a', '#e05aa8', '#7a2a5a', true) },
  pixie: { w: 90, h: 92, fx: 50, fy: 74, rim: '#d0b0ff', draw: fae('#c8b4e8', '#8a5aff', '#2c1a5a', false) },
  troll: { w: 380, h: 330, fx: 170, fy: 296, rim: '#a0b8ff', draw: troll },
  bogmother: { w: 330, h: 280, fx: 150, fy: 262, rim: '#d0f08a', draw: bogmother },
  nightbloom: { w: 300, h: 300, fx: 160, fy: 262, rim: '#ffb0f0', draw: nightbloom },
  twhelp: { w: 96, h: 92, fx: 48, fy: 84, rim: '#b8e090', draw: twhelp },
  tbrute: { w: 146, h: 142, fx: 66, fy: 132, rim: '#b8d090', draw: tbrute },
  thurler: { w: 120, h: 126, fx: 56, fy: 116, rim: '#c0d0c8', draw: thurler },
  owarg: { w: 110, h: 78, fx: 52, fy: 70, rim: '#ff9a6a', draw: owarg },
  ehawk: { w: 110, h: 88, fx: 55, fy: 72, rim: '#c8f0ff', draw: ehawk },
  trollboss: { w: 340, h: 290, fx: 150, fy: 268, rim: '#d0e8a0', draw: trollboss },
};
