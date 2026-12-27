// Real-input check of the built game. Usage: npm run build && node qa/verify.cjs  (URL=... tests a live address)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const out = (f) => path.join(__dirname, f);
const errs = [];
let bad = 0;
const ok = (name, v, extra = '') => { console.log((v ? 'PASS ' : 'FAIL ') + name + (extra !== '' ? '  ' + extra : '')); if (!v) bad++; };

(async () => {
  let srv;
  let url = process.env.URL;
  if (!url) {
    srv = spawn('npx', ['vite', 'preview', '--port', '4188', '--strictPort', '--host', '127.0.0.1'], { cwd: path.join(__dirname, '..'), detached: true });
    url = 'http://127.0.0.1:4188/';
    await new Promise((r) => setTimeout(r, 2500));
  }
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (opts) => {
    const c = await b.newContext(opts);
    const p = await c.newPage();
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    p.on('pageerror', (e) => errs.push(e.stack));
    p.on('requestfailed', (r) => errs.push('request failed ' + r.url()));
    await p.goto(url);
    await p.waitForFunction(() => document.body.classList.contains('ready'));
    await p.waitForFunction(() => { const i = document.querySelector('#title .art img'); return i && i.complete && i.naturalWidth > 900; });
    await p.waitForTimeout(500);
    return p;
  };
  const S = (p, f, a) => p.evaluate(f, a);
  const until = (p, f, a, t = 25000) => p.waitForFunction(f, a, { timeout: t, polling: 30 }).then(() => true, () => false);
  const overlaps = (p) => S(p, () => {
    const q = ['.vitals', '.tools', '.orbs', '#bossbar', '#prog', '.btn.jumpL', '[data-act=left]', '[data-act=right]', '.btn.fire', '.btn.wand', '.btn.jump'];
    const r = q.map((s) => [s, document.querySelector(s).getBoundingClientRect()]).filter((e) => e[1].width);
    const o = [];
    for (let i = 0; i < r.length; i++) {
      const [n, a] = r[i];
      if (a.left < 0 || a.top < 0 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) o.push(n + ' off screen');
      for (let j = i + 1; j < r.length; j++) { const c = r[j][1]; if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1) o.push(n + ' x ' + r[j][0]); }
    }
    return o;
  });

  const camOn = () => { const s = __dg.play(); const c = s.p.x - s.cameras.main.scrollX; return c > s.view.w * 0.3 && c < s.view.w * 0.5; };

  // ---- desktop ----
  console.log('Desktop 1280x720');
  let p = await open({ viewport: { width: 1280, height: 720 } });
  ok('title shows the artwork', await S(p, () => { const r = document.querySelector('#title .art img').getBoundingClientRect(); return r.width > 400 && r.height > 600; }));
  await p.screenshot({ path: out('title.png') });
  await p.click('#start');
  ok('prologue card', (await p.textContent('#card h2')) === 'The Exile Returns');
  await p.click('#go');
  ok('level 1 card', (await p.textContent('#card h2')) === 'The Whispering Mire');
  await p.click('#go');
  await until(p, () => __dg.play().foes.length > 5 && __dg.play().clock > 0.3);
  const x0 = await S(p, () => __dg.play().p.x);
  await p.keyboard.down('KeyD');
  ok('D moves right', await until(p, (x) => __dg.play().p.x > x + 120, x0));
  await p.keyboard.press('KeyW', { delay: 120 });
  ok('W jumps', await until(p, () => !__dg.play().p.ground || __dg.play().p.y < 755));
  await p.keyboard.up('KeyD');
  await p.keyboard.down('KeyJ');
  ok('J throws a fire orb', await until(p, () => __dg.play().orbs.length > 0));
  await p.keyboard.up('KeyJ');
  await p.keyboard.down('KeyD');
  await until(p, () => { const s = __dg.play(); return s.foes.some((f) => f.t === 'scout' && f.x - s.p.x < 330); });
  await p.keyboard.up('KeyD');
  await p.keyboard.down('KeyK');
  const st = await until(p, () => __dg.play().foes.some((f) => f.stone > 0));
  await p.keyboard.up('KeyK');
  ok('K turns an enemy to stone', st, await S(p, () => { const f = __dg.play().foes.find((q) => q.stone > 0); return f ? f.t + ' frame ' + f.spr.frame.name : ''; }));
  const frozen = await S(p, () => { const f = __dg.play().foes.find((q) => q.stone > 0); window.__f = f; return f.x; });
  await p.waitForTimeout(350);
  ok('statue stays frozen', await S(p, (x) => window.__f.stone > 0 && window.__f.x === x, frozen));
  const k0 = await S(p, () => __dg.G.run.kills);
  await p.keyboard.down('KeyJ');
  ok('fire shatters the statue', await until(p, (k) => __dg.G.run.kills > k, k0));
  await p.keyboard.up('KeyJ');
  ok('kill pays XP and shards', await until(p, () => __dg.G.run.xp >= 10 && __dg.G.run.shards >= 3), await S(p, () => 'xp ' + __dg.G.run.xp + ' shards ' + __dg.G.run.shards));
  await p.keyboard.press('2');
  ok('locked orb refused', await S(p, () => __dg.G.run.orb === 'ember'));
  // Shortcut: XP top-ups stand in for the rest of the level. qa/playthrough.cjs earns them by playing.
  for (const [i, id] of [[2, 'hellfire'], [3, 'seeker'], [4, 'nova']]) {
    await S(p, (lv) => { const s = __dg.play(); s.gainXp([0, 80, 330, 680][lv - 1] - __dg.G.run.xp); }, i);
    await p.keyboard.press('1');
    await p.keyboard.press(String(i));
    await p.waitForTimeout(80);
    const sel = await S(p, () => __dg.G.run.orb);
    await p.keyboard.down('KeyJ');
    const shot = await until(p, (d) => __dg.play().orbs.some((o) => o.d.id === d), id);
    await p.keyboard.up('KeyJ');
    ok('level ' + i + ' unlocks and fires ' + id, sel === id && shot);
  }
  await S(p, () => { __dg.G.run.shards = 90; });
  await p.keyboard.press('KeyU');
  await p.waitForSelector('#grimoire .book', { state: 'visible' });
  ok('upgrades pause the game', await S(p, () => __dg.play().paused));
  await p.click('[data-wand=wave]');
  await p.click('[data-stat=orb]');
  ok('bought Gorgon Wave and Orb Power', await S(p, () => __dg.G.run.wand === 'wave' && __dg.G.run.stats.orb === 1 && __dg.G.run.shards === 46), await S(p, () => 'shards left ' + __dg.G.run.shards));
  await p.screenshot({ path: out('grimoire.png') });
  await p.keyboard.press('KeyU');

  // staged combat picture: real casts against a real group
  await S(p, () => { const s = __dg.play(); s.p.x = 4180; s.p.y = 760; s.p.vx = 0; s.p.face = 1; s.p.inv = 0; s.p.wandCd = 0; s.p.inv = 6; s.p.hp = 118; __dg.G.run.orb = 'hellfire'; for (const f of s.foes) if (Math.abs(f.x - 4350) < 500) { f.spr.destroy(); f.dead = true; } for (const x of [4520, 4610]) s.spawn('scout', x); });
  await until(p, camOn);
  await S(p, () => { __dg.play().p.inv = 0; });
  await p.keyboard.down('KeyK');
  ok('Gorgon Wave petrifies a group', await until(p, () => __dg.play().foes.filter((f) => f.stone > 0).length >= 2), await S(p, () => __dg.play().foes.filter((f) => f.stone > 0).length + ' statues'));
  await p.keyboard.up('KeyK');
  await p.keyboard.down('KeyJ');
  await until(p, () => { const s = __dg.play(); if (s.orbs.length >= 3 && s.orbs[0].x > s.p.x + 90) { s.paused = true; return true; } return false; });
  await p.screenshot({ path: out('combat.png') });
  await S(p, () => { __dg.play().paused = false; });
  await p.keyboard.up('KeyJ');

  // finish level 3 through the real gate, then the real card
  await S(p, () => { __dg.game.scene.start('play', { level: 2 }); });
  await until(p, () => __dg.play().level === 2 && __dg.play().clock > 0.2 && __dg.play().clock < 5);
  await S(p, () => { const s = __dg.play(); s.foes.forEach((f) => { f.spr.destroy(); f.dead = true; }); s.foes = []; s.p.x = 8550; s.p.y = 760; });
  await p.keyboard.down('KeyD');
  ok('gate ends level 3', await until(p, () => document.body.dataset.screen === 'card'), await p.textContent('#card h2').catch(() => ''));
  await p.keyboard.up('KeyD');
  await p.click('#go');
  ok('boss arena loads', await until(p, () => __dg.play().level === 3 && !!__dg.play().boss));
  ok('boss wakes', await until(p, () => __dg.play().boss.st !== 'intro'));
  ok('boss bar visible', await p.isVisible('#bossbar'));
  await S(p, () => { __dg.G.run.wand = 'bolt'; __dg.G.run.orb = 'seeker'; __dg.play().p.x = 900; });
  const hits = await S(p, () => { const s = __dg.play(); const seen = new Set(); const o = s.hurtPlayer; let n = 0; s.hurtPlayer = function (d, f) { const h = this.p.hp; o.call(this, d, f); if (this.p.hp < h) n++; if (this.p.hp < 40) this.p.hp = 120; }; s.paused = true; for (let i = 0; i < 60 * 45; i++) { s.step(1 / 60); if (s.boss.st === 'wind') seen.add(s.boss.lastAtk); if (i === 1200) s.boss.hp = s.boss.max * 0.6; if (i === 1900) s.boss.hp = s.boss.max * 0.3; } s.hurtPlayer = o; s.paused = false; return { n, seen: [...seen], phase: s.boss.phase }; });
  ok('all four boss attacks occur and land', hits.n > 5 && hits.seen.length === 4 && hits.phase === 3, JSON.stringify(hits));
  await S(p, () => { __dg.game.scene.start('play', { level: 3 }); });
  await until(p, () => __dg.play().boss && __dg.play().boss.st === 'walk' && __dg.play().clock < 9);
  await S(p, () => { const s = __dg.play(); s.p.x = s.boss.x - 430; s.p.y = 760; s.p.face = 1; s.p.inv = 3; s.boss.hp = s.boss.max * 0.72; s.p.wandCd = 0; });
  await p.keyboard.down('KeyK');
  ok('wand staggers the boss', await until(p, () => __dg.play().boss.slow > 0));
  await p.keyboard.up('KeyK');
  await S(p, () => { __dg.play().p.inv = 0; __dg.play().boss.slow = 0; __dg.play().boss.cd = 0; __dg.play().boss.lastAtk = 'barrage'; });
  await p.keyboard.down('KeyJ');
  await until(p, () => __dg.play().shots.some((q) => q.kind === 'shock') && __dg.play().orbs.length > 0);
  await p.waitForTimeout(80);
  await p.screenshot({ path: out('boss.png') });
  await p.keyboard.up('KeyJ');
  await S(p, () => { const s = __dg.play(); s.p.inv = 0; s.hurtPlayer(9999, s.p.x + 10); });
  ok('defeat card', await until(p, () => document.querySelector('#card h2')?.textContent === 'The Hollow Waits' && document.body.dataset.screen === 'card'));
  await p.click('#go');
  ok('retry restarts the boss', await until(p, () => __dg.play().boss && __dg.play().boss.st === 'walk' && __dg.play().over === ''));
  await S(p, () => { const s = __dg.play(); s.boss.phase = 3; s.boss.hp = 20; s.p.x = s.boss.x - 350; s.p.face = 1; s.p.inv = 9; });
  await p.keyboard.down('KeyJ');
  ok('victory screen', await until(p, () => document.body.dataset.screen === 'end', null, 40000), await p.textContent('#card h2'));
  await p.keyboard.up('KeyJ');
  await p.screenshot({ path: out('victory.png') });
  await p.context().close();

  // ---- phone ----
  for (const [name, width, height] of [['landscape', 844, 390], ['portrait', 390, 844]]) {
    console.log('Phone ' + name + ' ' + width + 'x' + height);
    p = await open({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36' });
    await p.screenshot({ path: out('phone-' + name + '-title.png') });
    ok('title fits', await S(p, () => { const r = document.querySelector('#start').getBoundingClientRect(); const h = document.querySelector('#title h1').getBoundingClientRect(); return r.bottom <= innerHeight && h.top >= 0 && h.right <= innerWidth; }));
    await p.tap('#start'); await p.tap('#go'); await p.tap('#go');
    await until(p, () => __dg.play().clock > 0.3);
    ok('no HUD overlap', (await overlaps(p)).length === 0, (await overlaps(p)).join(', '));
    const cdp = await p.context().newCDPSession(p);
    const mid = async (s) => S(p, (q) => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, s);
    const R = await mid('[data-act=right]'), F = await mid('.btn.fire'), J = await mid('.btn.jump'), W = await mid('.btn.wand');
    const px = await S(p, () => __dg.play().p.x);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...R, id: 1 }, { ...F, id: 2 }] });
    ok('move and fire together', await until(p, (x) => __dg.play().p.x > x + 90 && __dg.play().orbs.length > 0, px));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...R, id: 1 }, { ...J, id: 2 }] });
    ok('slide to jump while moving', await until(p, () => !__dg.play().p.ground));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...R, id: 1 }, { ...W, id: 2 }] });
    ok('wand by touch', await until(p, () => __dg.play().p.wandCd > 0));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    ok('release stops input', await S(p, () => !__dg.input.held('right') && !__dg.input.held('wand')));
    await S(p, () => { const s = __dg.play(); s.gainXp(400); s.p.x = 4200; s.p.y = 760; s.p.wandCd = 0; s.p.face = 1; s.p.inv = 5; __dg.G.run.shards = 120; });
    await p.tap('[data-orb=seeker]');
    ok('orb switch by tap', await S(p, () => __dg.G.run.orb === 'seeker'));
    await until(p, camOn);
    await S(p, () => { __dg.play().p.inv = 0; document.querySelector('#toast').classList.remove('show'); });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...F, id: 1 }, { ...W, id: 2 }] });
    await until(p, () => __dg.play().foes.some((f) => f.stone > 0), null, 9000);
    await p.screenshot({ path: out('phone-' + name + '.png') });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.tap('#bUp');
    await p.waitForSelector('#grimoire .book', { state: 'visible' });
    await p.tap('[data-wand=wave]');
    ok('wand bought by tap', await S(p, () => __dg.G.run.owned.includes('wave')));
    await p.screenshot({ path: out('phone-' + name + '-grimoire.png') });
    await p.tap('#gclose');
    await S(p, () => { __dg.game.scene.start('play', { level: 3 }); });
    await until(p, () => __dg.play().boss && __dg.play().boss.st === 'walk');
    await S(p, () => { const s = __dg.play(); s.p.x = s.boss.x - 300; });
    await p.waitForTimeout(900);
    ok('no overlap with boss bar', (await overlaps(p)).length === 0, (await overlaps(p)).join(', '));
    await p.screenshot({ path: out('phone-' + name + '-boss.png') });
    if (name === 'portrait') {
      await p.setViewportSize({ width: 844, height: 390 });
      ok('rotating mid-game relays out', await until(p, () => !document.body.classList.contains('tall') && __dg.play().view.w > 1000));
    }
    await p.context().close();
  }
  ok('no console or page errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  await b.close();
  if (srv) try { process.kill(-srv.pid); } catch { /* already gone */ }
  console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
