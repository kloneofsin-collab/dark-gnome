import { sfx } from './audio';
import type { Foe, Play } from './game';
import { ui } from './ui';

/** Sir Brambleiron: three phases, every attack telegraphed. */
export function stepBoss(s: Play, b: Foe, dt: number): void {
  const p = s.p;
  if (b.slow > 0) { b.slow -= dt; dt *= 0.45; }
  b.tm -= dt;
  b.cd -= dt;
  const dx = p.x - b.x;
  const ax = Math.abs(dx);
  const face = (): void => { b.dir = dx < 0 ? -1 : 1; };
  const tex = (f: string): void => { b.spr.setTexture(b.phase === 3 ? 'bossRage' : 'boss', f); };

  if (b.st === 'intro') {
    face();
    tex(b.tm < 1 ? 'wind' : 'walk0');
    if (b.tm < 1 && !b.hitDone) { b.hitDone = true; sfx('roar'); s.shake(800, 0.007); ui.toast('Sir Brambleiron', 'Grand Warden of the Gnome Kingdom'); }
    if (b.tm <= 0) { b.st = 'walk'; b.cd = 0.7; b.hitDone = false; }
    return;
  }

  const want = b.hp < b.max * 0.34 ? 3 : b.hp < b.max * 0.67 ? 2 : 1;
  if (want > b.phase && b.st !== 'phase') {
    b.phase = want;
    b.st = 'phase';
    b.tm = 1.3;
    b.slow = 0;
    b.vx = 0;
    sfx('roar');
    s.shake(900, 0.009);
    s.ring(b.x, b.y - 90, 330, want === 3 ? 0xff4a2a : 0xffb04a, 700);
    s.burst('stone', b.x, b.y - 100, 30);
    s.popup(want === 3 ? 'ENRAGED!' : 'ARMOR CRACKED!', b.x, b.y - 215, want === 3 ? '#ff8a6a' : '#ffd08a', 40);
    s.drop('heart', b.x, b.y - 100, 1);
    for (let i = 0; i < 8; i++) s.drop('shard', b.x, b.y - 100, 1);
    if (ax < 230) s.p.vx = Math.sign(dx || 1) * 620;
  }

  if (b.st === 'phase') {
    tex('wind');
    if (b.tm <= 0) { b.st = 'walk'; b.cd = 0.35; b.lastAtk = b.phase === 2 ? 'x' : ''; }
    return;
  }

  if (b.st === 'walk') {
    face();
    if (ax > 175) {
      b.x += b.dir * b.d.speed * (1 + b.phase * 0.18) * dt;
      b.ph = (b.ph + dt * 1.15) % 1;
    }
    tex('walk' + Math.floor(b.ph * 6));
    if (b.cd <= 0 && !s.over) {
      const adds = s.foes.filter((f) => f.t === 'scout' && !f.dead).length;
      let opts = ['slam', 'barrage'];
      if (b.phase >= 2 && adds === 0) opts.push('summon');
      if (b.phase >= 3) opts.push('charge', 'slam');
      if (b.lastAtk === 'x') opts = ['summon'];
      opts = opts.filter((o) => o !== b.lastAtk);
      if (ax < 200) opts.push('slam');
      b.lastAtk = opts[Math.floor(Math.random() * opts.length)];
      b.st = 'wind';
      b.hitDone = false;
      b.tm = { slam: 0.85, barrage: 0.7, summon: 0.8, charge: 0.8 }[b.lastAtk]! * (b.phase === 3 ? 0.82 : 1);
      sfx(b.lastAtk === 'summon' ? 'roar' : 'warn');
      const label = { slam: 'JUMP!', barrage: 'ROYAL ACORNS!', summon: 'TO ME, SCOUTS!', charge: 'CHARGE!' }[b.lastAtk]!;
      s.popup(label, b.x, b.y - 215, '#ffb08a', 30);
      if (b.lastAtk === 'barrage') {
        const n = 4 + b.phase * 2;
        for (let i = 0; i < n; i++) {
          const x = i % 3 === 0 ? p.x + p.vx * 0.25 : p.x + (Math.random() - 0.5) * 760;
          s.mark(Math.max(70, Math.min(s.L.length - 70, x)), 1.25 + i * 0.24, 13);
        }
      }
    }
  } else if (b.st === 'wind') {
    tex('wind');
    if (b.lastAtk === 'charge' && Math.random() < 0.5) s.burst('dust', b.x - b.dir * 60, b.y, 2);
    if (b.tm <= 0) {
      b.st = 'hit';
      if (b.lastAtk === 'slam') {
        b.tm = 0.6;
        sfx('slam');
        s.shake(320, 0.012);
        const hx = b.x + b.dir * 105;
        s.burst('dust', hx, b.y, 26);
        s.burst('stone', hx, b.y - 6, 14);
        s.ring(hx, b.y - 10, 130, 0xffa04a, 320);
        const v = 370 + b.phase * 35;
        s.fire('shock', hx, b.y + 2, v * b.dir, 0, 15, 2.4);
        s.fire('shock', b.x - b.dir * 40, b.y + 2, -v * b.dir, 0, 15, 2.4);
        if (Math.abs(p.x - hx) < 85 && p.y > b.y - 120) s.hurtPlayer(b.d.dmg, b.x);
      } else if (b.lastAtk === 'summon') {
        b.tm = 0.5;
        for (const k of [-1, 1]) {
          const x = Math.max(150, Math.min(s.L.length - 150, p.x + k * 330));
          s.burst('dust', x, 740, 20);
          s.ring(x, 720, 80, 0xffb04a, 340);
          const f = s.spawn('scout', x);
          f.x0 = 60; f.x1 = s.L.length - 60; f.seen = true; f.cd = 1;
        }
      } else if (b.lastAtk === 'charge') {
        b.tm = 1.05;
        b.vx = b.dir * 640;
        sfx('roar');
      } else b.tm = 0.7;
    }
  } else if (b.st === 'hit') {
    if (b.lastAtk === 'charge') {
      b.x += b.vx * dt;
      b.ph = (b.ph + dt * 3) % 1;
      tex('walk' + Math.floor(b.ph * 6));
      s.burst('dust', b.x - b.dir * 50, b.y, 1);
      if (b.x < b.x0 || b.x > b.x1) { b.x = Math.max(b.x0, Math.min(b.x1, b.x)); b.tm = 0; s.shake(260, 0.01); sfx('slam'); s.burst('stone', b.x + b.dir * 60, b.y - 80, 18); }
    } else if (b.lastAtk === 'slam') tex('hit');
    else tex('wind');
    if (b.tm <= 0) { b.st = 'walk'; b.vx = 0; b.cd = [1.35, 1.05, 0.75][b.phase - 1]; }
  }
  b.x = Math.max(b.x0, Math.min(b.x1, b.x));
  // Low enough that the high ledge is always safe.
  if (ax < 62 && p.y > b.y - 125 && !s.over) s.hurtPlayer(b.vx ? b.d.dmg : 10, b.x);
}
