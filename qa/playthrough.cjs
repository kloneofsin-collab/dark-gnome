// Plays the whole game with a simple bot, stepping the simulation faster than real time.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const errs = [];
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('pageerror', (e) => errs.push(e.stack));
  await p.goto(process.env.URL || 'http://127.0.0.1:4179/');
  await p.waitForFunction(() => document.body.classList.contains('ready'));
  let fail = 0;
  const first = Number(process.env.FROM || 1) - 1;
  if (first) await p.evaluate((n) => { const r = __dg.G.run; r.level = n; r.shards = n * 60; r.owned = ['curse', 'wave', 'shatter', 'chain', 'gaze'].slice(0, 1 + Math.floor(n / 4)); r.wand = r.owned[r.owned.length - 1]; for (const k of ['orb', 'hp', 'cool']) r.stats[k] = Math.min(9, Math.floor(n / 2)); r.stats.last = Math.min(5, Math.floor(n / 4)); }, first);
  for (let lv = first; lv < Number(process.env.TO || 24); lv++) {
    await p.evaluate((l) => { document.body.dataset.screen = 'play'; __dg.play().cp = -1; __dg.game.scene.start('play', { level: l }); }, lv);
    await p.waitForFunction((l) => __dg.play().level === l && __dg.play().clock > 0.05 && __dg.play().foes.length > 0 && __dg.play().over === '', lv, { timeout: 60000 });
    const r = await p.evaluate(async (lv) => {
      const G = __dg.G, s = __dg.play();
      s.paused = true;
      let deaths = 0, t = 0, hurt = 0, hp = s.p.hp, falls = 0, jumpHold = 0, stuck = 0, lastX = 0;
      const die = s.die;
      s.die = function () { deaths++; this.p.hp = 999; hp = 999; };
      const lvls = [[0, G.run.lv]];
      while (t < 60 * 240 && s.over === '') {
        const q = s.p, a = new Set(['fire']);
        const orbs = ['ember', 'hellfire', 'seeker', 'nova'];
        G.run.orb = orbs[(Math.floor(t / 400)) % Math.min(4, G.run.lv)];
        const ahead = s.foes.filter((f) => !f.dead && f.x - q.x > -40 && f.x - q.x < 430 && Math.abs(f.y - q.y) < 220);
        const near = ahead.sort((m, n) => m.x - n.x)[0];
        if (near) a.add('wand');
        let dir = 1;
        if (s.boss) { const dx = s.boss.x - q.x; dir = Math.abs(dx) < 300 ? -Math.sign(dx) : Math.abs(dx) > 480 ? Math.sign(dx) : 0;
          if (q.x < 90) dir = 1; if (q.x > 1810) dir = -1;
          if (dir === 0 && q.face !== Math.sign(dx)) dir = Math.sign(dx);
          const m = s.markers.find((m) => Math.abs(m.x - q.x) < 75 && m.tm < 0.9); if (m) dir = m.x > q.x ? -1 : 1;
        } else if (near && near.x - q.x < 170 && near.stone <= 0) dir = t % 50 < 8 ? 1 : (near.x - q.x < 120 ? -1 : 0);
        if (q.x > lastX + 30) { lastX = q.x; stuck = 0; } else if (!s.boss && ++stuck > 200) { dir = 1; if (stuck > 330) stuck = 0; }
        if (dir < 0 && !s.boss) dir = s.floorAt(q.x - 50, 0) > 900 || s.L.thorns.some((h) => h[0] + h[1] < q.x + 10 && h[0] + h[1] > q.x - 80) ? 0 : -1;
        if (dir) a.add(dir > 0 ? 'right' : 'left');
        const fl = s.floorAt(q.x + 55 * (dir || 1), 0);
        const shot = s.shots.some((k) => Math.abs(k.x - q.x) < 120 && Math.sign(k.vx) === Math.sign(q.x - k.x) && Math.abs(k.y - q.y) < 90);
        const spikes = s.L.thorns.some((h) => q.x + 75 * dir > h[0] - 12 && q.x < h[0] + h[1] + 14 && h[2] > q.y - 30 && h[2] < q.y + 260);
        const need = dir && (fl > q.y + 60 || fl < q.y - 10 || spikes);
        if (jumpHold <= 0 && ((q.ground && (need || shot)) || (!q.ground && q.vy > 60 && dir && (fl > q.y + 60 && fl > 900 || fl < q.y - 10 || (spikes && q.vy > 500)) && q.jumps < 1))) jumpHold = 20;
        if (jumpHold > 0) { if (jumpHold < 20) a.add('jump'); jumpHold--; }
        __dg.input.setTouch(a);
        s.step(1 / 60); t++;
        if (t > 14100 && t % 20 === 0) (window.__log = window.__log || []).push([t, Math.round(q.x), Math.round(q.y), Math.round(q.vx), dir, stuck, fl, q.ground, jumpHold, [...a].join('+'), near && near.t + Math.round(near.x) + '/' + Math.round(near.y) + '/' + near.stone.toFixed(1)].join(' '));
        if (s.p.hp < hp) hurt += hp - s.p.hp; hp = s.p.hp;
        if (G.run.lv !== lvls[lvls.length - 1][1]) lvls.push([Math.round(t / 60), G.run.lv]);
        if (t % 2400 === 0) await new Promise((r) => setTimeout(r, 30));
      }
      const out = { level: lv + 1, maxHp: 100 + G.run.stats.hp * 20 + (G.run.lv - 1) * 8, result: s.over || 'TIMEOUT', secs: Math.round(t / 60), x: Math.round(s.p.x), damageTaken: Math.round(hurt), deaths, lvls, xp: G.run.xp, shards: G.run.shards, kills: G.run.kills, stoned: G.run.stoned, bossHp: s.boss && Math.round(s.boss.hp) };
      s.die = die; __dg.input.setTouch(new Set()); s.paused = false;
      return out;
    }, lv);
    console.log(JSON.stringify(r));
    if (r.result !== 'won') { console.log((await p.evaluate(() => window.__log || [])).slice(-12).join('\n')); fail = 1; }
    await p.waitForFunction(() => ['card', 'end'].includes(document.body.dataset.screen), null, { timeout: 40000 }).catch(() => { fail = 1; console.log('no end card'); });
    console.log('  card:', await p.locator('#card h2').textContent());
    // spend like a player would
    console.log('  bought:', await p.evaluate(() => { const g = document.querySelector('#grim'); if (!g) return 'no grimoire'; g.click(); const o = []; for (const k of ['[data-wand=wave]', '[data-stat=orb]', '[data-stat=hp]', '[data-wand=shatter]', '[data-wand=chain]', '[data-wand=gaze]', '[data-stat=cool]', '[data-stat=orb]', '[data-stat=hp]', '[data-stat=last]']) { const e = document.querySelector(k); const before = __dg.G.run.shards; e.click(); if (__dg.G.run.shards < before) o.push(k + ' -' + (before - __dg.G.run.shards)); } document.querySelector('#gclose').click(); return o.join(' ') + ' left ' + __dg.G.run.shards; }));
  }
  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'no console errors');
  await b.close();
  process.exit(fail || errs.length ? 1 : 0);
})();
