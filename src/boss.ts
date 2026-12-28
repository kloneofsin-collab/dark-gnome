import { sfx } from './audio';
import { Attack, BOSSES, FOES, TAUNTS } from './data';
import type { Foe, Play } from './game';
import { ui } from './ui';

const WIND: Record<Attack, number> = { slam: 0.85, barrage: 0.7, summon: 0.8, charge: 0.8, leap: 0.7, roots: 0.75, volley: 0.65, bloom: 0.85, blink: 0.35 };
const CRY: Record<Attack, string> = { slam: 'JUMP!', barrage: 'LOOK UP!', summon: 'TO ME!', charge: 'CHARGE!', leap: 'MOVE!', roots: 'WATCH THE GROUND!', volley: 'TAKE THIS!', bloom: 'BLOOM!', blink: '' };

/** One brain for all six bosses. Their attack lists live in data.ts; every attack is telegraphed. */
export function stepBoss(s: Play, b: Foe, dt: number): void {
  const D = BOSSES[b.t]!;
  const p = s.p;
  const last = D.phases.length;
  if (b.slow > 0) {
    b.slow -= dt;
    dt *= 0.45;
    // a staggered leap loses its menace: it drops straight down and lands without a shockwave
    if (b.st === 'hit' && b.lastAtk === 'leap') { b.vx = 0; b.vy = Math.max(b.vy, 200); }
    if (b.st === 'hit' && b.lastAtk === 'charge') b.vx *= 0.9;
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
    if (ax > reach + 65) b.x += b.dir * b.d.speed * (1 + b.phase * 0.16) * dt;
    b.ph = (b.ph + dt * (D.floats ? 0.8 : ax > reach + 65 ? 1.15 : 0.25)) % 1;
    walk();
    if (b.cd <= 0 && !s.over) {
      const adds = s.foes.filter((f) => f !== b && !f.dead).length;
      let opts: Attack[] = D.phases[b.phase - 1].filter((o) => o !== b.lastAtk && (o !== 'summon' || adds === 0));
      if (b.lastAtk === 'x' && adds === 0) opts = ['summon'];
      if (ax < 190 && opts.includes('slam')) opts.push('slam');
      const a = opts[Math.floor(Math.random() * opts.length)];
      b.lastAtk = a;
      b.st = 'wind';
      b.hitDone = false;
      b.tm = WIND[a] * (rage ? 0.84 : 1);
      sfx(a === 'summon' ? 'roar' : 'warn');
      const cry = D.cries[a] ?? CRY[a];
      if (cry) s.popup(cry, b.x, head, '#ffb08a', 30);
      const at = (x: number): number => Math.max(70, Math.min(s.L.length - 70, x));
      if (a === 'barrage') {
        const n = 4 + b.phase * 2;
        for (let i = 0; i < n; i++) s.mark(at(i % 3 === 0 ? p.x + p.vx * 0.25 : p.x + (Math.random() - 0.5) * 760), 1.25 + i * 0.24, 13, D.drop);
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
    if (b.tm <= 0 && b.y >= b.home) { b.st = 'walk'; b.vx = 0; b.vy = 0; b.cd = (b.lastAtk === 'blink' ? 0.35 : 1.4 - ((b.phase - 1) / (last - 1)) * 0.6) * (b.t === 'king' ? 0.92 : 1); }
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

function strike(s: Play, b: Foe, dx: number): void {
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
