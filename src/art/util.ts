export type C = CanvasRenderingContext2D;
export type P = [number, number];
export type Rng = () => number;
export const TAU = Math.PI * 2;

export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mk(w: number, h: number, s = 1): { c: HTMLCanvasElement; x: C } {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * s);
  c.height = Math.ceil(h * s);
  const x = c.getContext('2d')!;
  x.scale(s, s);
  x.lineCap = 'round';
  x.lineJoin = 'round';
  return { c, x };
}

const ch = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function rgba(c: string, a: number): string {
  const [r, g, b] = ch(c);
  return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
}
export function mix(a: string, b: string, t: number): string {
  const A = ch(a);
  const B = ch(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

export function poly(x: C, pts: P[], fill: string | CanvasGradient): void {
  x.beginPath();
  pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
  x.closePath();
  x.fillStyle = fill;
  x.fill();
}

/** Closed smooth shape through the midpoints of pts. */
export function blob(x: C, pts: P[], fill: string | CanvasGradient): void {
  const n = pts.length;
  x.beginPath();
  x.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  }
  x.closePath();
  x.fillStyle = fill;
  x.fill();
}

export function line(x: C, pts: P[], color: string, w: number): void {
  x.beginPath();
  pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
  x.strokeStyle = color;
  x.lineWidth = w;
  x.stroke();
}

export function oval(x: C, cx: number, cy: number, rx: number, ry: number, fill: string | CanvasGradient, rot = 0): void {
  x.beginPath();
  x.ellipse(cx, cy, rx, ry, rot, 0, TAU);
  x.fillStyle = fill;
  x.fill();
}

export function glow(x: C, cx: number, cy: number, r: number, color: string, a = 1): void {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, rgba(color, a));
  g.addColorStop(0.4, rgba(color, a * 0.35));
  g.addColorStop(1, rgba(color, 0));
  x.fillStyle = g;
  x.fillRect(cx - r, cy - r, r * 2, r * 2);
}

export function vgrad(x: C, y0: number, y1: number, a: string, b: string): CanvasGradient {
  const g = x.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}

/** Ragged hem running from (x0,y0) to (x1,y1). */
export function hem(x0: number, y0: number, x1: number, y1: number, n: number, depth: number, r: Rng): P[] {
  const out: P[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + (i % 2 ? depth * (0.4 + r() * 0.8) : 0)]);
  }
  return out;
}

/** Shared scene sizes. They live here because scenery.ts and worlds.ts import each other. */
export const LAYER_W = 1800;
export const WORLD_H = 900;
export const PAD = 24;
