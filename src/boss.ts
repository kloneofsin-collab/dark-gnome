import { sfx } from './audio';
import { Attack, BOSSES, FOES, TAUNTS } from './data';
import type { Foe, Play } from './game';
import { ui } from './ui';

const WIND: Record<Attack, number> = { slam: 0.85, barrage: 0.7, summon: 0.8, charge: 0.8, leap: 0.7, roots: 0.75, volley: 0.65, bloom: 0.85, blink: 0.35, pincer: 1.0 };
const CRY: Record<Attack, string> = { slam: 'JUMP!', barrage: 'LOOK UP!', summon: 'TO ME!', charge: 'CHARGE!', leap: 'MOVE!', roots: 'WATCH THE GROUND!', volley: 'TAKE THIS!', bloom: 'BLOOM!', blink: '', pincer: 'NO ESCAPE!' };

/** One brain for all six bosses. Their attack lists live in data.ts; every attack is telegraphed. */
const bossAttacks = (s: Play, b: Foe): Attack[] => {
  const phase = BOSSES[b.t]!.phases[b.phase - 1];
  return s.mode.extraBossAttack ? [...phase, 'pincer'] : phase;
};
const bossWind = (s: Play, a: Attack, rage: boolean): number => {
  const base = WIND[a] * (rage ? 0.84 : 1);
  if (s.mode.bossWind === 1 || a === 'blink') return base;
  return Math.max(Math.min(base, 0.48), base * s.mode.bossWind);
};
/** Hard-only pincer: alternating waves leave gaps to move into, and both waves are marked in advance. */
function pincer(s: Play, x: number): void {
  const at = (v: number): number => Math.max(70, Math.min(s.L.length - 70, v));
  for (const o of [-380, -190, 0, 190, 380]) s.mark(at(x + o), 1.35, 13, 'rootspike', true);
  for (const o of [-285, -95, 95, 285]) s.mark(at(x + o), 2.25, 13, 'rootspike', true);
}

export function stepBoss(s: Play, b: Foe, dt: number): void {
  if (b.t === 'nightbloom') { stepNightbloom(s, b, dt); return; }
  const D = BOSSES[b.t]!;
  const p = s.p;
  const last = D.phases.length;
  if (b.slow > 0 && b.st !== 'intro') {
    b.slow -= dt;
    b.vx = 0;
    b.vy = 0;
    b.spr.setTexture(b.t, 'stone').clearTint();
    if (Math.random() < dt * 16) s.burst('dust', b.x + (Math.random() - 0.5) * b.d.w * 0.7, b.y - Math.random() * b.d.h * 0.85, 2);
    if (Math.random() < dt * 7) s.burst('stone', b.x + (Math.random() - 0.5) * b.d.w * 0.55, b.y - b.d.h * (0.25 + Math.random() * 0.55), 2);
    if (b.slow <= 0) {
      b.slow = 0;
      sfx('shatter');
      s.burst('stone', b.x, b.y - b.d.h * 0.5, 18);
      s.burst('dust', b.x, b.y - b.d.h * 0.4, 12);
      s.popup('BROKE FREE!', b.x, s.headY(b) - 36, '#d9e6e0', 26);
      b.st = 'walk';
      b.cd = Math.max(b.cd, 0.45);
    }
    return;
  }
  b.tm -= dt;
  b.cd -= dt;
  const dx = p.x - b.x;
  const ax = Math.abs(dx);
  const rage = b.phase === last;
  const reach = b.d.w * 0.5 + 45;
  const head = s.headY(b) - 40;
  const face = (): void => { b.dir = dx < 0 ? -1 : 1; };
  const tex = (f: string): void => { b.spr.setTexture(b.t + (rage ? 'Rage' : ''), f); };
  const walk = (): void => tex('walk' + (Math.floor(b.ph * 6) % 6));

  if (b.st === 'intro') {
    face();
    tex(b.tm < 1 ? 'wind' : 'walk0');
    if (b.tm < 1 && !b.hitDone) { b.hitDone = true; sfx('roar'); s.shake(800, 0.007); ui.toast(D.title, D.sub, 2000); s.time.delayedCall(2100, () => { const t = TAUNTS[b.t]; if (t && !b.dead && ui.screen === 'play') ui.say(D.title, t, 3800); }); }
    if (b.tm <= 0) { b.st = 'walk'; b.cd = 0.7; b.hitDone = false; }
    return;
  }

  const want = Math.min(last, Math.max(1, last - Math.ceil((b.hp / b.max) * last) + 1));
  if (want > b.phase && b.st !== 'phase' && b.y >= b.home) {
    b.phase = want;
    b.st = 'phase';
    b.tm = 1.3;
    b.slow = 0;
    b.vx = 0;
    sfx('roar');
    s.shake(900, 0.009);
    s.ring(b.x, b.y - 90, 330, want === last ? 0xff4a2a : 0xffb04a, 700);
    s.burst('stone', b.x, b.y - 100, 30);
    s.popup(D.turns[want - 2], b.x, head, want === last ? '#ff8a6a' : '#ffd08a', 40);
    s.drop('heart', b.x, b.y - 100, 1);
    for (let i = 0; i < 8; i++) s.drop('shard', b.x, b.y - 100, 1);
    if (ax < 230) s.p.vx = Math.sign(dx || 1) * 620;
  }

  if (b.st === 'phase') {
    tex('wind');
    if (b.tm <= 0) { b.st = 'walk'; b.cd = 0.35; b.lastAtk = D.phases[b.phase - 1].includes('summon') ? 'x' : ''; }
    return;
  }

  if (b.st === 'walk') {
    face();
    if (ax > reach + 65) b.x += b.dir * b.d.speed * (1 + b.phase * 0.16) * s.mode.speed * dt;
    b.ph = (b.ph + dt * (D.floats ? 0.8 : ax > reach + 65 ? 1.15 : 0.25)) % 1;
    walk();
    if (b.cd <= 0 && !s.over) {
      const adds = s.foes.filter((f) => f !== b && !f.dead).length;
      let opts: Attack[] = bossAttacks(s, b).filter((o) => o !== b.lastAtk && (o !== 'summon' || adds === 0));
      if (b.lastAtk === 'x' && adds === 0) opts = ['summon'];
      if (ax < 190 && opts.includes('slam')) opts.push('slam');
      const a = opts[Math.floor(Math.random() * opts.length)];
      b.lastAtk = a;
      b.st = 'wind';
      b.hitDone = false;
      b.tm = bossWind(s, a, rage);
      sfx(a === 'summon' ? 'roar' : 'warn');
      const cry = D.cries[a] ?? CRY[a];
      if (cry) s.popup(cry, b.x, head, '#ffb08a', 30);
      const at = (x: number): number => Math.max(70, Math.min(s.L.length - 70, x));
      if (a === 'barrage') {
        const n = 4 + b.phase * 2;
        for (let i = 0; i < n; i++) s.mark(at(i % 3 === 0 ? p.x + p.vx * 0.25 : p.x + (Math.random() - 0.5) * 760), 1.25 + i * 0.24, 13, D.drop);
      } else if (a === 'pincer') {
        pincer(s, p.x);
      } else if (a === 'roots') {
        // a line of spikes marching from the boss through the player, then one under the player's feet
        const n = 5 + b.phase;
        for (let i = 0; i < n; i++) s.mark(at(b.x + b.dir * (100 + i * 105)), 0.95 + i * 0.13, 14, 'rootspike', true);
        s.mark(at(p.x + p.vx * 0.3), 1.9, 14, 'rootspike', true);
        if (b.phase > 1) s.mark(at(p.x - b.dir * 120), 2.2, 14, 'rootspike', true);
      }
    }
  } else if (b.st === 'wind') {
    tex('wind');
    if ((b.lastAtk === 'charge' || b.lastAtk === 'leap') && Math.random() < 0.5) s.burst('dust', b.x - b.dir * 60, b.y, 2);
    if (b.tm <= 0) {
      b.st = 'hit';
      strike(s, b, dx);
    }
  } else if (b.st === 'hit') {
    if (b.lastAtk === 'charge') {
      b.x += b.vx * dt;
      b.ph = (b.ph + dt * 3) % 1;
      walk();
      s.burst('dust', b.x - b.dir * 50, b.y, 1);
      if (b.x < b.x0 || b.x > b.x1) { b.x = Math.max(b.x0, Math.min(b.x1, b.x)); b.tm = 0; s.shake(260, 0.01); sfx('slam'); s.burst('stone', b.x + b.dir * 60, b.y - 80, 18); }
    } else if (b.lastAtk === 'leap') {
      tex(b.vy < 0 ? 'wind' : 'hit');
      b.vy += 2300 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y >= b.home) {
        b.y = b.home;
        b.tm = 0;
        if (b.slow > 0) { s.burst('dust', b.x, b.y, 10); sfx('hit'); }
        else quake(s, b, b.x);
      }
    } else tex(b.lastAtk === 'slam' ? 'hit' : 'wind');
    if (b.tm <= 0 && b.y >= b.home) { b.st = 'walk'; b.vx = 0; b.vy = 0; b.cd = (b.lastAtk === 'blink' ? 0.35 : 1.4 - ((b.phase - 1) / (last - 1)) * 0.6) * (b.t === 'king' || b.t === 'manking' ? 0.92 : 1) * (b.phase > 1 ? 0.88 : 1) * s.mode.bossCd; }
  }
  b.x = Math.max(b.x0, Math.min(b.x1, b.x));
  if (b.st !== 'hit' && b.y < b.home) b.y = Math.min(b.home, b.y + 900 * dt);
  if (ax < b.d.w * 0.5 + 2 && p.y > b.y - b.d.h * 0.7 && p.y - 70 < b.y && !s.over) s.hurtPlayer(b.vx ? b.d.dmg : 10, b.x);
}

function quake(s: Play, b: Foe, hx: number): void {
  const p = s.p;
  sfx('slam');
  s.shake(320, 0.012);
  s.burst('dust', hx, b.y, 26);
  s.burst('stone', hx, b.y - 6, 14);
  s.ring(hx, b.y - 10, 130, 0xffa04a, 320);
  const v = 370 + b.phase * 30;
  s.fire('shock', hx + 30, b.y + 2, v, 0, 15, 2.4);
  s.fire('shock', hx - 30, b.y + 2, -v, 0, 15, 2.4);
  if (Math.abs(p.x - hx) < 85 && p.y > b.y - 120) s.hurtPlayer(b.d.dmg, b.x);
}

export function strike(s: Play, b: Foe, dx: number): void {
  const D = BOSSES[b.t]!;
  const p = s.p;
  const mid = b.y - b.d.h * 0.62;
  switch (b.lastAtk as Attack) {
    case 'slam': b.tm = 0.6; quake(s, b, b.x + b.dir * 105); break;
    case 'summon':
      b.tm = 0.5;
      [-1, 1].forEach((k, i) => {
        const t = D.adds[i];
        const x = Math.max(150, Math.min(s.L.length - 150, p.x + k * 330));
        const air = FOES[t].ai === 'fly' || FOES[t].ai === 'flyshoot';
        s.burst('dust', x, air ? 520 : 740, 20);
        s.ring(x, air ? 520 : 720, 80, 0xffb04a, 340);
        const f = s.spawn(t, x, air ? 520 : undefined);
        f.x0 = 60; f.x1 = s.L.length - 60; f.seen = true; f.cd = 1;
      });
      break;
    case 'charge': b.tm = 1.05; b.vx = b.dir * 640; sfx('roar'); break;
    case 'leap': b.tm = 2; b.vy = -980; b.vx = Math.max(-820, Math.min(820, dx / 0.85)); s.burst('dust', b.x, b.y, 18); sfx('jump'); break;
    case 'volley': {
      b.tm = 0.55;
      const lob = D.shot === 'bubble';
      const n = (lob ? 2 : 3) + b.phase;
      const a0 = Math.atan2(p.y - 45 - mid, dx);
      for (let i = 0; i < n; i++) {
        const q = i - (n - 1) / 2;
        if (lob) s.fire('bubble', b.x + b.dir * 40, mid, (dx + q * 130) / 1.05, (p.y - 40 - mid) / 1.05 - 378, 12, 2.6, 720);
        else s.fire(D.shot as 'petal', b.x + b.dir * 40, mid, Math.cos(a0 + q * 0.2) * 350, Math.sin(a0 + q * 0.2) * 350, 12, 3);
      }
      sfx('seeker');
      break;
    }
    case 'bloom': {
      b.tm = 0.6;
      const n = 12;
      const o = Math.random() * 0.5;
      for (let i = 0; i < n; i++) s.fire(D.shot as 'petal', b.x, mid, Math.cos(o + (i / n) * 6.283) * 235, Math.sin(o + (i / n) * 6.283) * 235, 12, 4);
      s.ring(b.x, mid, 160, 0xff8ad8, 380);
      sfx('nova');
      break;
    }
    case 'blink': {
      b.tm = 0.15;
      s.burst('seeker', b.x, mid, 26);
      const side = p.x > s.L.length / 2 ? -1 : 1;
      b.x = Math.max(b.x0, Math.min(b.x1, p.x + side * (330 + Math.random() * 160)));
      b.dir = p.x < b.x ? -1 : 1;
      s.burst('seeker', b.x, mid, 26);
      s.ring(b.x, mid, 110, 0xc04aff, 300);
      sfx('wand');
      break;
    }
    default: b.tm = 0.7; // barrage and roots were queued during the wind-up
  }
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** Feet height of her cruise: above every platform top in the bower (the highest sits at 500). */
const CRUISE = 470;

/**
 * True when a body standing at (x, feet) would overlap a bower platform or a rooted toadstool stalk.
 * The cap is a slab under its top; a rooted stalk is a narrow column from the cap down to the floor.
 */
function blocked(s: Play, x: number, feet: number, hw: number, h: number): boolean {
  const top = feet - h;
  for (const [px, py, pw] of s.L.plats) {
    if (x + hw > px - 6 && x - hw < px + pw + 6 && feet > py - 4 && top < py + 36) return true;
    const cx = px + pw / 2;
    const floor = s.floorAt(cx, py + 4);
    if (floor - py > 28 && floor - py <= 460 && Math.abs(x - cx) < hw + 16 && feet > py + 24 && top < floor + 4) return true;
  }
  return false;
}

/** Move toward (tx, ty) at up to spd, sliding around platforms and stalks instead of passing through them. */
function flyTo(s: Play, b: Foe, tx: number, ty: number, spd: number, dt: number, descend = false): void {
  const dx = tx - b.x;
  const dy = ty - b.y;
  const l = Math.hypot(dx, dy);
  if (l < 1) return;
  const step = Math.min(l, spd * dt);
  const nx = b.x + (dx / l) * step;
  const ny = b.y + (dy / l) * step;
  const hw = b.d.w * 0.5;
  const h = b.d.h;
  if (!blocked(s, nx, ny, hw, h)) { b.x = nx; b.y = ny; return; }
  // blocked: try the horizontal part alone, then climb over (unless diving down), then slip sideways
  if (!blocked(s, nx, b.y, hw, h)) { b.x = nx; return; }
  if (!descend) {
    const up = b.y - Math.max(60, spd * dt);
    if (up > 300 && !blocked(s, b.x, up, hw, h)) { b.y = up; return; }
  } else {
    const down = b.y + spd * dt;
    if (!blocked(s, b.x, down, hw, h)) { b.y = down; return; }
  }
  for (const k of [1, -1]) {
    const sx = b.x + k * spd * dt;
    if (!blocked(s, sx, b.y, hw, h)) { b.x = sx; return; }
  }
}

/** Lowest feet height at x that still clears the floor and anything solid there. */
function lowAt(s: Play, b: Foe, x: number): number {
  let y = b.home - 6;
  const hw = b.d.w * 0.5;
  while (y > 340 && blocked(s, x, y, hw, b.d.h)) y -= 8;
  return y;
}

/** A spot near the player where a dive can reach low ground, preferring the player's own x. */
function diveSpot(s: Play, b: Foe, x: number): number {
  const want = clamp(x, b.x0, b.x1);
  let best = want;
  let bestScore = 1e9;
  for (let k = -8; k <= 8; k++) {
    const cx = clamp(want + k * 40, b.x0, b.x1);
    const low = lowAt(s, b, cx);
    const score = (b.home - low) * 2 + Math.abs(cx - want);
    if (score < bestScore) { bestScore = score; best = cx; }
  }
  return best;
}

/** A clear column beside the player where Nightbloom can hover within easy ember range. */
function hoverSpot(s: Play, b: Foe): [number, number] {
  const p = s.p;
  const hw = b.d.w * 0.5;
  let best: [number, number] = [b.x, b.y];
  let bestScore = Infinity;
  const limit = Math.floor((b.x1 - b.x0) / 10);
  for (let k = 0; k <= limit; k++) {
    const x = b.x0 + k * 10;
    let y = Math.min(b.y, CRUISE - 26);
    if (blocked(s, x, y, hw, b.d.h)) continue;
    const bottom = b.home - 76; // Stay well above the floor while remaining within ember range.
    while (y < bottom) {
      const next = Math.min(bottom, y + 4);
      if (blocked(s, x, next, hw, b.d.h)) break;
      y = next;
    }
    if (y < CRUISE + 100) continue;
    const apart = Math.abs(x - p.x);
    // Prefer the deeper gaps, but stay close enough for the player to take the opening.
    const score = Math.abs(apart - 240) + Math.abs(x - b.x) * 0.18 + (bottom - y) * 0.65 + (apart < 145 ? 700 : 0);
    if (score < bestScore) { bestScore = score; best = [x, y]; }
  }
  return best;
}

const dipping = (b: Foe): boolean => b.man === 'dip' || b.man === 'dipHold';

function stepDip(s: Play, b: Foe, dt: number): void {
  const hw = b.d.w * 0.5;
  const h = b.d.h;
  b.dir = s.p.x < b.x ? -1 : 1;
  b.manT -= dt;
  const move = (axis: 'x' | 'y', target: number, speed: number): void => {
    const d = target - b[axis];
    const v = b[axis] + Math.sign(d) * Math.min(Math.abs(d), speed * dt);
    if (axis === 'x') { if (!blocked(s, v, b.y, hw, h)) b.x = v; }
    else if (!blocked(s, b.x, v, hw, h)) b.y = v;
  };
  if (b.man === 'dip') {
    if (Math.abs(b.x - b.ax) > 1) {
      // Travel across the top of the bower before descending straight through the chosen gap.
      const high = Math.min(b.y, CRUISE - 26);
      if (Math.abs(b.x - b.ax) > 1 && (b.y > CRUISE - 20)) move('y', high, 520);
      const nx = b.x + Math.sign(b.ax - b.x) * Math.min(Math.abs(b.ax - b.x), 620 * dt);
      if (!blocked(s, nx, b.y, hw, h)) b.x = nx;
      else move('y', high, 520);
    } else {
      move('y', b.ay, 460);
      if (Math.abs(b.y - b.ay) <= 2) {
        b.man = 'dipHold';
        b.manT = 1.6;
        s.popup('STRIKE!', b.x, s.headY(b) - 40, '#a9ffe2', 28);
      }
    }
    if (b.man === 'dip' && b.manT <= 0) { b.man = 'rise'; b.manT = 0.9; b.dipWait = 0; }
  } else if (b.man === 'dipHold') {
    move('y', b.ay - 3 + Math.sin(b.fly * 4) * 3, 80);
    if (b.manT <= 0) { b.man = 'rise'; b.manT = 0.9; b.dipWait = 0; }
  }
}

function pickManeuver(b: Foe): void {
  const pool = b.phase >= 3 ? ['swoop', 'eight', 'dash', 'dive', 'swoop', 'dash']
    : b.phase === 2 ? ['swoop', 'eight', 'dash', 'dive', 'bob']
    : ['bob', 'swoop', 'eight', 'dive', 'bob'];
  let m = pool[Math.floor(Math.random() * pool.length)];
  if (m === b.man && pool.length > 1) m = pool[(pool.indexOf(m) + 1) % pool.length];
  b.man = m;
  b.manT = m === 'bob' ? 1.5 : m === 'dash' ? 0.7 : m === 'dive' ? 0.8 : 3.2;
  b.ax = b.x;
  b.ay = b.y;
  b.hitDone = false;
}

/**
 * Queen Nightbloom flies. She cruises above the bower platforms on bobs, swooping arcs, figure-eights
 * and quick dashes, casts her attacks from the air, and dives at the player before climbing back up.
 * The wand's stagger makes her sink; when it wears off she rises back to her cruise.
 */
function stepNightbloom(s: Play, b: Foe, dt: number): void {
  const D = BOSSES[b.t]!;
  const p = s.p;
  const last = D.phases.length;
  const staggered = b.slow > 0;
  if (staggered) { b.slow -= dt; dt *= 0.45; }
  b.tm -= dt;
  b.cd -= dt;
  b.fly += dt;
  const dx = p.x - b.x;
  const ax = Math.abs(dx);
  const rage = b.phase === last;
  const head = s.headY(b) - 40;
  const face = (): void => { b.dir = dx < 0 ? -1 : 1; };
  const tex = (f: string): void => { b.spr.setTexture(b.t + (rage ? 'Rage' : ''), f); };
  const spd = (150 + b.phase * 55) * s.mode.speed;
  const bob = Math.sin(b.fly * (2.2 + b.phase * 0.5)) * (16 + b.phase * 3);
  const cruise = CRUISE + bob;
  const hw = b.d.w * 0.5;

  if (b.st === 'intro') {
    face();
    tex(b.tm < 1 ? 'wind' : 'walk0');
    // she lifts off the floor as the fight begins
    b.y += (cruise - b.y) * Math.min(1, dt * 1.6);
    if (b.tm < 1 && !b.hitDone) { b.hitDone = true; sfx('roar'); s.shake(800, 0.007); ui.toast(D.title, D.sub, 2000); s.time.delayedCall(2100, () => { const t = TAUNTS[b.t]; if (t && !b.dead && ui.screen === 'play') ui.say(D.title, t, 3800); }); }
    if (b.tm <= 0) { b.st = 'walk'; b.cd = 0.7; b.hitDone = false; b.man = 'bob'; b.manT = 1.2; b.ax = b.x; b.ay = b.y; }
    return;
  }

  const want = Math.min(last, Math.max(1, last - Math.ceil((b.hp / b.max) * last) + 1));
  if (want > b.phase && b.st !== 'phase') {
    b.phase = want;
    b.st = 'phase';
    b.tm = 1.3;
    b.slow = 0;
    b.vx = 0;
    b.man = 'bob';
    sfx('roar');
    s.shake(900, 0.009);
    s.ring(b.x, b.y - 90, 330, want === last ? 0xff4a2a : 0xffb04a, 700);
    s.burst('stone', b.x, b.y - 100, 30);
    s.popup(D.turns[want - 2], b.x, head, want === last ? '#ff8a6a' : '#ffd08a', 40);
    s.drop('heart', b.x, b.y - 100, 1);
    for (let i = 0; i < 8; i++) s.drop('shard', b.x, b.y - 100, 1);
    if (ax < 230 && Math.abs(p.y - b.y) < 160) s.p.vx = Math.sign(dx || 1) * 620;
  }

  if (staggered) {
    // A stagger interrupts every maneuver; when it ends she climbs back to her cruise.
    b.dipWait = 0;
    b.man = 'rise';
    b.manT = 0.9;
    b.ax = b.x;
  }
  if (!staggered && b.st !== 'phase' && !s.over) {
    if (!dipping(b) && b.man !== 'rise') b.dipWait += dt;
    const canDip = b.y <= CRUISE + 60 && b.man !== 'dive' && b.man !== 'diving' && b.man !== 'low' && b.man !== 'rise' && !dipping(b);
    const blinking = (b.st === 'wind' || b.st === 'hit') && b.lastAtk === 'blink';
    if (b.dipWait >= 4.2 && canDip && !blinking) {
      const [x, y] = hoverSpot(s, b);
      b.man = 'dip';
      b.manT = 3.2;
      b.ax = x;
      b.ay = y;
      b.dipWait = 0;
    }
  }

  if (staggered) {
    // Petrified: she hangs frozen in place, shuddering and cracking as she tries to break out.
    b.vx = 0;
    b.vy = 0;
    if (b.st === 'wind' || b.st === 'hit') b.st = 'walk';
    b.spr.setTexture(b.t, 'stone').clearTint();
    if (Math.random() < dt * 16) s.burst('dust', b.x + (Math.random() - 0.5) * b.d.w * 0.7, b.y - b.d.h * 0.5 - Math.random() * b.d.h * 0.4, 2);
    if (Math.random() < dt * 7) s.burst('stone', b.x + (Math.random() - 0.5) * b.d.w * 0.55, b.y - b.d.h * (0.3 + Math.random() * 0.5), 2);
    if (b.slow <= 0) {
      b.slow = 0;
      sfx('shatter');
      s.burst('stone', b.x, b.y - b.d.h * 0.5, 18);
      s.popup('BROKE FREE!', b.x, s.headY(b) - 36, '#d9e6e0', 26);
      b.man = 'rise';
      b.manT = 0.9;
    }
  } else if (b.st === 'phase') {
    tex('wind');
    flyTo(s, b, b.x, cruise, 220, dt);
    b.dipWait = 0;
    if (b.tm <= 0) { b.st = 'walk'; b.cd = 0.35; b.lastAtk = D.phases[b.phase - 1].includes('summon') ? 'x' : ''; b.manT = 0.6; }
  } else if (b.st === 'walk') {
    face();
    b.ph = (b.ph + dt * (1.6 + b.phase * 0.4)) % 1;
    tex('walk' + (Math.floor(b.ph * 6) % 6));
    if (dipping(b)) stepDip(s, b, dt);
    else {
    b.manT -= dt;
    if (b.man === 'dive' && b.manT <= 0) {
      b.man = 'diving';
      b.manT = 1.3;
      b.hitDone = false;
      b.ax = diveSpot(s, b, p.x + p.vx * 0.2);
      sfx('jump');
    } else if (b.man === 'diving' && b.manT <= 0) {
      b.man = 'low';
      b.manT = 1.15 - b.phase * 0.12;
    } else if (b.man === 'low' && b.manT <= 0) {
      b.man = 'rise';
      b.manT = 0.9;
    }
    if (!b.man || (b.manT <= 0 && b.man !== 'diving' && b.man !== 'low') || b.man === 'rise') {
      if (b.man === 'rise' && b.y > CRUISE + 30 && b.manT > -1.6) flyTo(s, b, b.x, cruise, 380, dt);
      else pickManeuver(b);
    }
    const m = b.man;
    if (m === 'bob') {
      const hx = b.ax + Math.sin(b.fly * 1.1) * 40;
      flyTo(s, b, hx, cruise, spd * 0.7, dt);
    } else if (m === 'swoop') {
      // a long arc across the bower, dipping and rising
      const dir = b.ax < s.L.length / 2 ? 1 : -1;
      const u = 1 - Math.max(0, b.manT) / 3.2;
      const tx = b.ax + dir * u * 1100;
      const ty = cruise + Math.sin(u * Math.PI) * 70;
      flyTo(s, b, tx, Math.min(ty, CRUISE + 80), spd * 1.25, dt);
      if ((dir > 0 && b.x > b.x1 - 30) || (dir < 0 && b.x < b.x0 + 30)) b.manT = 0;
    } else if (m === 'eight') {
      const u = b.fly * (0.9 + b.phase * 0.25);
      const cx = clamp(b.ax, 520, s.L.length - 520);
      flyTo(s, b, cx + Math.sin(u) * 380, cruise + Math.sin(u * 2) * 46, spd * 1.6, dt);
    } else if (m === 'dash') {
      // quick fae dash to the far side of the player, trailing petals
      if (b.manT > 0.62 && !b.hitDone) { b.hitDone = true; b.vx = p.x >= b.x ? 1 : -1; s.burst('seeker', b.x, b.y - 80, 14); }
      const tx = clamp(p.x + (b.vx || 1) * 380, b.x0, b.x1);
      flyTo(s, b, tx, cruise - 10, 620 + b.phase * 90, dt);
      if (Math.random() < 0.6) s.burst('seeker', b.x, b.y - 70, 1);
    } else if (m === 'dive') {
      // telegraph: she hangs, flashes, and cries before dropping
      tex('wind');
      flyTo(s, b, b.x, CRUISE - 26, 200, dt);
      if (b.manT > 0.7 && !b.hitDone) { b.hitDone = true; sfx('warn'); s.popup('DIVE!', b.x, head, '#ffb08a', 30); }
      if (b.manT <= 0) {
        b.man = 'diving';
        b.manT = 1.3;
        b.hitDone = false;
        b.ax = diveSpot(s, b, p.x + p.vx * 0.2);
        sfx('jump');
      }
    } else if (m === 'diving') {
      tex('hit');
      const low = lowAt(s, b, b.ax);
      flyTo(s, b, b.ax, low, 560 + b.phase * 60, dt, true);
      if (!b.hitDone && Math.abs(p.x - b.x) < hw + 22 && p.y > b.y - b.d.h * 0.8 && p.y - 60 < b.y + 10) { b.hitDone = true; s.hurtPlayer(b.d.dmg, b.x); }
      if (b.y >= low - 6 || b.manT <= 0) {
        b.man = 'low';
        b.manT = 1.15 - b.phase * 0.12;
        s.burst('leaf', b.x, b.y, 10);
      }
    } else if (m === 'low') {
      // an opening: she hovers low, tired, easy to hit
      tex('walk' + (Math.floor(b.ph * 6) % 6));
      flyTo(s, b, b.x + Math.sin(b.fly * 3) * 20, lowAt(s, b, b.x) - 4, 120, dt, true);
      if (b.manT <= 0) { b.man = 'rise'; b.manT = 0.9; }
    }

    }
    if (b.cd <= 0 && !s.over && b.man !== 'dive' && b.man !== 'diving' && !dipping(b)) {
      const adds = s.foes.filter((f) => f !== b && !f.dead).length;
      let opts: Attack[] = bossAttacks(s, b).filter((o) => o !== b.lastAtk && (o !== 'summon' || adds === 0));
      if (b.lastAtk === 'x' && adds === 0) opts = ['summon'];
      if (!opts.length) opts = D.phases[b.phase - 1].filter((o) => o !== 'summon' || adds === 0);
      const a = opts[Math.floor(Math.random() * opts.length)];
      b.lastAtk = a;
      b.st = 'wind';
      b.hitDone = false;
      b.tm = bossWind(s, a, rage);
      sfx(a === 'summon' ? 'roar' : 'warn');
      const cry = D.cries[a] ?? CRY[a];
      if (cry) s.popup(cry, b.x, head, '#ffb08a', 30);
      const at = (x: number): number => Math.max(70, Math.min(s.L.length - 70, x));
      if (a === 'barrage') {
        const n = 4 + b.phase * 2;
        for (let i = 0; i < n; i++) s.mark(at(i % 3 === 0 ? p.x + p.vx * 0.25 : p.x + (Math.random() - 0.5) * 760), 1.25 + i * 0.24, 13, D.drop);
      } else if (a === 'pincer') {
        pincer(s, p.x);
      } else if (a === 'roots') {
        const n = 5 + b.phase;
        for (let i = 0; i < n; i++) s.mark(at(b.x + b.dir * (100 + i * 105)), 0.95 + i * 0.13, 14, 'rootspike', true);
        s.mark(at(p.x + p.vx * 0.3), 1.9, 14, 'rootspike', true);
        if (b.phase > 1) s.mark(at(p.x - b.dir * 120), 2.2, 14, 'rootspike', true);
      }
    }
  } else if (b.st === 'wind') {
    face();
    tex('wind');
    // She can also descend during a wind-up, giving the player a chance to hit her.
    if (dipping(b)) stepDip(s, b, dt);
    else if (b.man !== 'low') flyTo(s, b, b.x, cruise, 160, dt);
    if (b.tm <= 0) {
      b.st = 'hit';
      strike(s, b, dx);
      if (b.lastAtk === 'blink') {
        // blink to a new perch in the air, on the far side of the player
        if (b.man !== 'low') {
          b.y = clamp(CRUISE + (Math.random() - 0.5) * 40, 380, CRUISE + 30);
          if (blocked(s, b.x, b.y, hw, b.d.h)) b.y = CRUISE - 20;
        }
      }
    }
  } else if (b.st === 'hit') {
    tex(b.lastAtk === 'blink' ? 'wind' : b.lastAtk === 'bloom' ? 'hit' : 'wind');
    if (dipping(b)) stepDip(s, b, dt);
    else if (b.man !== 'low') flyTo(s, b, b.x + Math.sin(b.fly * 2) * 30, cruise, 140, dt);
    if (b.tm <= 0) {
      b.st = 'walk';
      b.cd = (b.lastAtk === 'blink' ? 0.45 : 1.35 - ((b.phase - 1) / (last - 1)) * 0.55) * (b.phase > 1 ? 0.88 : 1) * s.mode.bossCd;
      if (b.man === 'diving' || b.man === 'dive') { b.man = 'rise'; b.manT = 0.8; }
    }
  }

  // recover from a stagger: climb back to the cruise
  if (!staggered && b.slow <= 0 && b.st !== 'intro' && b.y > CRUISE + 90 && b.man !== 'diving' && b.man !== 'low' && b.man !== 'dive' && !dipping(b)) {
    flyTo(s, b, b.x, cruise, 380, dt);
  }

  b.x = clamp(b.x, b.x0, b.x1);
  b.y = clamp(b.y, 330, b.home - 4);
  if (blocked(s, b.x, b.y, hw, b.d.h)) {
    // last resort: lift out of whatever she drifted into
    for (let k = 0; k < 12 && blocked(s, b.x, b.y, hw, b.d.h); k++) b.y -= 8;
  }
  if (ax < hw + 2 && p.y > b.y - b.d.h * 0.7 && p.y - 70 < b.y && !s.over) s.hurtPlayer(b.d.dmg, b.x);
}
