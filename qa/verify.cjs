// Real-input check of the built game. Usage: npm run build && node qa/verify.cjs  (URL=... tests a live address)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const out = (f) => path.join(__dirname, f);
const { audit } = require('./platforms.cjs');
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
    const q = ['.vitals', '.tools', '.orbs', '#bossbar', '#prog', '[data-act=left]', '[data-act=right]', '.btn.fire', '.btn.wand', '.btn.jump'];
    const r = q.map((s) => [s, document.querySelector(s).getBoundingClientRect()]).filter((e) => e[1].width);
    const o = [];
    for (let i = 0; i < r.length; i++) {
      const [n, a] = r[i];
      if (a.left < 0 || a.top < 0 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) o.push(n + ' off screen');
      for (let j = i + 1; j < r.length; j++) { const c = r[j][1]; if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1) o.push(n + ' x ' + r[j][0]); }
    }
    return o;
  });

  const load = async (p, l) => {
    await S(p, (l) => { document.body.dataset.screen = 'play'; __dg.play().cp = -1; __dg.game.scene.start('play', { level: l - 1 }); }, l);
    return until(p, (l) => { const s = __dg.play(); return s.level === l - 1 && s.clock > 0.05 && s.foes.length > 0 && s.over === ''; }, l, 60000);
  };
  /** Stand the wizard somewhere and let the scene settle before a picture. */
  const pose = (p, x, y) => S(p, ([x, y]) => { const s = __dg.play(); s.p.x = x; s.p.y = y || s.floorAt(x, 0); s.p.vx = 0; s.p.face = 1; s.p.inv = 0; s.p.wandCd = 0; document.querySelector('#toast').classList.remove('show'); }, [x, y]);

  const camOn = () => { const s = __dg.play(); const c = s.p.x - s.cameras.main.scrollX; return c > s.view.w * 0.3 && c < s.view.w * 0.5; };

  // ---- desktop ----
  console.log('Desktop 1280x720');
  let p = await open({ viewport: { width: 1280, height: 720 } });
  ok('title shows the artwork', await S(p, () => { const r = document.querySelector('#title .art img').getBoundingClientRect(); return r.width > 400 && r.height > 600; }));
  await p.screenshot({ path: out('title.png') });
  await p.click('#start');
  ok('prologue card', (await p.textContent('#card h2')) === 'The Exile Returns');
  await p.click('#go');
  ok('world 1 story card', (await p.textContent('#card h2')) === 'The Dark Forest');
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
  ok('K turns an enemy to stone', st);
  const k0 = await S(p, () => __dg.G.run.kills);
  await p.keyboard.down('KeyJ');
  ok('fire shatters the statue', await until(p, (k) => __dg.G.run.kills > k, k0));
  await p.keyboard.up('KeyJ');
  ok('kill pays XP and shards', await until(p, () => __dg.G.run.xp >= 10 && __dg.G.run.shards >= 3));

  // health bars: read the numbers the bars are drawn from, hit with a real orb
  await load(p, 2);
  await S(p, () => { const s = __dg.play(); s.foes.forEach((f) => { f.spr.destroy(); f.dead = true; }); s.foes = []; __dg.G.run.orb = 'ember'; const f = s.spawn('golem', 420); f.cd = 9; window.__f = f; });
  await pose(p, 170);
  const bar = await S(p, () => { const f = window.__f; const s = __dg.play(); return { bar: s.headY(f) - 17, hat: f.y - __dg.SHEETS[f.t].top, body: f.y - f.d.h, hp: f.hp, max: f.max }; });
  ok('health bar sits above the head, hat included', bar.bar + 8 < bar.hat && bar.bar < bar.body, JSON.stringify(bar));
  await p.keyboard.down('KeyJ');
  ok('an orb hit drains it, white lag follows', await until(p, () => window.__f.hp < window.__f.max && window.__f.lag > window.__f.hp), await S(p, () => window.__f.hp + '/' + window.__f.max + ' lag ' + Math.round(window.__f.lag)));
  await p.keyboard.up('KeyJ');
  const everyBar = await S(p, () => Object.keys(__dg.FOES).length);
  ok('enemy types in the game', everyBar >= 20, everyBar);

  // a real tap of the jump key onto the first raised platform
  await load(p, 1);
  await S(p, () => { const s = __dg.play(); s.foes.forEach((f) => { f.spr.destroy(); f.dead = true; }); s.foes = []; const [x, y, w] = s.L.plats[0]; s.p.x = x + w / 2; s.p.y = s.floorAt(s.p.x, 0); window.__py = y; });
  await p.waitForTimeout(200);
  await p.keyboard.press('KeyW', { delay: 40 });
  ok('quick tap of W lands on the platform', await until(p, () => __dg.play().p.ground && __dg.play().p.y === window.__py, null, 5000));
  await p.waitForTimeout(700);
  ok('and stays standing on it', await S(p, () => __dg.play().p.ground && __dg.play().p.y === window.__py));

  await S(p, () => { __dg.play().gainXp(700); __dg.G.run.shards = 400; });
  for (const [k, id] of [['2', 'hellfire'], ['3', 'seeker'], ['4', 'nova']]) {
    await p.keyboard.press(k);
    await p.keyboard.down('KeyJ');
    ok('orb ' + id + ' fires', await until(p, (d) => __dg.play().orbs.some((o) => o.d.id === d), id));
    await p.keyboard.up('KeyJ');
  }
  await p.keyboard.press('KeyU');
  await p.waitForSelector('#grimoire .book', { state: 'visible' });
  await p.click('[data-wand=wave]');
  await p.click('[data-stat=orb]');
  await p.click('[data-wand=gaze]');
  ok('grimoire sells powers', await S(p, () => __dg.G.run.wand === 'gaze' && __dg.G.run.stats.orb === 1 && __dg.play().paused), await S(p, () => 'shards left ' + __dg.G.run.shards));
  await p.screenshot({ path: out('grimoire.png') });
  await p.keyboard.press('KeyU');

  // combat picture: hurt, whole and petrified foes together
  await load(p, 2);
  await S(p, () => { const s = __dg.play(); s.foes.forEach((f) => { f.spr.destroy(); f.dead = true; }); s.foes = []; __dg.G.run.orb = 'hellfire'; __dg.G.run.wand = 'wave';
    [['scout', 330, 1], ['golem', 440, 0.45], ['archer', 545, 0.7]].forEach(([t, x, k]) => { const f = s.spawn(t, x); f.hp = f.lag = f.max * k; f.cd = 9; f.seen = true; });
    const b = s.spawn('sprite', 480, 520); b.cd = 9; b.hp = b.lag = b.max * 0.6; });
  await pose(p, 130);
  await p.waitForTimeout(300);
  await p.keyboard.down('KeyJ');
  await until(p, () => __dg.play().foes.some((f) => f.lag > f.hp + 3));
  await S(p, () => { const s = __dg.play(); s.petrify(s.foes[2], true); });
  await p.waitForTimeout(120);
  await S(p, () => { __dg.play().paused = true; document.querySelector('#toast').classList.remove('show'); });
  await p.waitForTimeout(350);
  await p.keyboard.up('KeyJ');
  await p.screenshot({ path: out('combat-hp-bars.png') });
  await S(p, () => { __dg.play().paused = false; });

  // level flow: gate, next card, map, continue
  await load(p, 2);
  await S(p, () => { const s = __dg.play(); s.foes.forEach((f) => { f.spr.destroy(); f.dead = true; }); s.foes = []; s.p.x = s.L.exit - 200; s.p.y = s.floorAt(s.p.x, 0); });
  await p.keyboard.down('KeyD');
  ok('gate opens level 3', await until(p, () => document.body.dataset.screen === 'card') && (await p.textContent('#card h2')) === 'The Bone Road');
  await p.keyboard.up('KeyD');
  await p.reload();
  await p.waitForFunction(() => document.body.classList.contains('ready'));
  ok('progress survives a reload', (await p.textContent('#resume')).includes('level 3'));
  await p.click('#levels');
  ok('level select shows 24, locks the rest', await S(p, () => document.querySelectorAll('[data-level]').length === 24 && document.querySelectorAll('[data-level]:not(:disabled)').length === 3));
  await p.click('[data-level="1"]');
  await p.click('#go');
  ok('level select starts the level', await until(p, () => __dg.play().level === 1 && document.body.dataset.screen === 'play'));

  // every level through the level select, everything unlocked
  await S(p, () => { __dg.G.run.max = 23; localStorage.setItem(Object.keys(localStorage).find((k) => localStorage[k].includes('"shards"')), JSON.stringify(__dg.G.run)); });
  await p.reload();
  await p.waitForFunction(() => document.body.classList.contains('ready'));
  const loaded = [];
  const kinds = new Set();
  for (let l = 1; l <= 24; l++) {
    if (l === 1) await p.click('#levels'); else { await p.click('#bPause'); await p.click('#quit'); }
    if (l === 1) await p.screenshot({ path: out('levels.png') });
    await p.click('[data-level="' + (l - 1) + '"]');
    if (l % 4 === 1) {
      const wh = await p.textContent('#card h2');
      if (!/^The |^Gnome/.test(wh) || !(await p.textContent('#card .kick')).includes('World')) console.log('  world card missing for level ' + l + ': ' + wh);
      await p.click('#go');
    }
    const kick = await p.textContent('#card .kick');
    await p.click('#go');
    const up = await until(p, (l) => { const s = __dg.play(); return s.level === l - 1 && document.body.dataset.screen === 'play' && s.clock > 0.2 && s.foes.length > 0; }, l, 60000);
    const r = await S(p, () => { const s = __dg.play(); s.foes.forEach((f) => { if (!(__dg.SHEETS[f.t].top > 10)) throw new Error('no head height for ' + f.t); }); return { boss: s.boss && s.boss.t, types: s.foes.map((f) => f.t) }; });
    r.types.forEach((t) => kinds.add(t));
    if (up && !!r.boss === (l % 4 === 0) && kick.includes(l === 24 ? 'main boss' : l % 4 === 0 ? 'mini-boss' : 'level ' + l)) loaded.push(l);
  }
  ok('all 24 levels load, bosses on every 4th', loaded.length === 24, loaded.length + ' levels, ' + kinds.size + ' enemy types');

  const jumps = await audit(p);
  const n = jumps.reduce((a, l) => a + l.plats, 0);
  ok('every platform in all 24 levels can be jumped on', jumps.every((l) => !l.bad.length), n + ' platforms, ' + jumps.reduce((a, l) => a + l.single, 0) + ' with one jump, tallest step ' + Math.max(...jumps.map((l) => l.rise)) + ' of ' + Math.round(900 * 900 / 4000) + '; ' + jumps.filter((l) => l.bad.length).map((l) => l.level + ': ' + l.bad).join(' '));

  // bosses: force every attack in turn, then the wand
  for (const l of [4, 8, 12, 16, 20, 24]) {
    await load(p, l);
    const r = await S(p, () => {
      const s = __dg.play();
      s.paused = true;
      const b = s.boss;
      const o = s.hurtPlayer;
      let hits = 0;
      s.hurtPlayer = function (d, f) { const h = this.p.hp; this.p.inv = 0; o.call(this, d, f); if (this.p.hp < h) hits++; this.p.hp = 900; };
      const seen = new Set();
      let phases = 0;
      for (let i = 0; i < 60 * 80; i++) { s.step(1 / 60); s.p.hp = 900; if (b.st === 'wind') seen.add(b.lastAtk); phases = Math.max(phases, b.phase); if (i % 1200 === 1199) b.hp = Math.max(b.max * 0.1, b.hp - b.max * 0.3); }
      s.hurtPlayer = o;
      s.petrify(b, true);
      const slow = b.slow > 0;
      s.paused = false;
      return { name: b.d.name, attacks: [...seen], phases, hits, slow };
    });
    ok('boss level ' + l, r.attacks.length >= 4 && r.phases === (l === 24 ? 4 : 3) && r.hits > 3 && r.slow, JSON.stringify(r));
  }
  await load(p, 24);
  ok('main boss banner reads The Gnome King', await until(p, () => document.querySelector('#toast').classList.contains('show') && document.querySelector('#toast').textContent.includes('The Gnome King') && document.querySelector('#toast').textContent.includes('Alderheart')));
  ok('boss bar names him', (await p.textContent('#bname')) === 'Gnome King Alderheart');
  await until(p, () => __dg.play().boss.st === 'wind');
  await p.screenshot({ path: out('boss.png') });
  await S(p, () => { const s = __dg.play(); s.p.inv = 0; s.hurtPlayer(9999, s.p.x + 10); });
  ok('defeat card', await until(p, () => document.querySelector('#card h2')?.textContent === 'The Hollow Waits' && document.body.dataset.screen === 'card'));
  await p.click('#go');
  ok('retry restarts the boss', await until(p, () => __dg.play().boss && __dg.play().boss.st !== 'intro' && __dg.play().over === ''));
  await S(p, () => { const s = __dg.play(); s.boss.phase = 4; s.boss.hp = 20; s.p.x = s.boss.x - 350; s.p.face = 1; s.p.inv = 9; });
  await p.keyboard.down('KeyJ');
  ok('victory screen', await until(p, () => document.body.dataset.screen === 'end', null, 40000), await p.textContent('#card h2'));
  await p.keyboard.up('KeyJ');
  await p.screenshot({ path: out('victory.png') });
  await p.click('#go');
  ok('victory returns to level select', await until(p, () => document.body.dataset.screen === 'map'));

  // pictures of the two gnome kingdom worlds
  for (const [l, x, f] of [[17, 0.5, 'world5-treehouses.png'], [21, 0.12, 'world6-treecastle.png']]) {
    await load(p, l);
    await S(p, (k) => { const s = __dg.play(); let x = s.L.length * k; const g = s.L.ground.find((g) => g[1] > x + 60); s.p.x = Math.max(g[0] + 60, Math.min(x, g[1] - 60)); s.p.y = g[2]; s.p.inv = 0; }, x);
    await until(p, camOn, null, 4000);
    await S(p, () => { document.querySelector('#toast').classList.remove('show'); __dg.play().p.inv = 0; });
    await p.waitForTimeout(450);
    await p.screenshot({ path: out(f) });
  }
  await p.context().close();

  // ---- phone ----
  const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36';
  for (const [width, height, sideways] of [[844, 390, 0], [915, 412, 0], [390, 844, 1]]) {
    console.log('Phone ' + width + 'x' + height + (sideways ? ' upright, turned by the button' : ''));
    p = await open({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA });
    if (sideways) {
      ok('upright phone asks to rotate', await p.isVisible('#rotate') && (await p.textContent('#rotate h2')) === 'Rotate Phone to Landscape');
      ok('game is held while upright', await S(p, () => __dg.Play.hold === true));
      await p.screenshot({ path: out('phone-rotate.png') });
      await p.tap('#turn');
      ok('button plays it sideways', await until(p, () => !__dg.Play.hold && getComputedStyle(document.querySelector('#rotate')).display === 'none' && __dg.Play.dims.w > __dg.Play.dims.h), await S(p, () => JSON.stringify(__dg.Play.dims)));
      await p.waitForTimeout(300);
    }
    const box = (s) => S(p, (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, innerWidth, innerHeight]; }, s);
    const fits = async (...s) => { for (const q of s) { const r = await box(q); if (r[0] < -1 || r[1] < -1 || r[2] > r[4] + 1 || r[3] > r[5] + 1) return q + ' ' + r.map(Math.round); } return ''; };
    if (width === 844) await p.screenshot({ path: out('phone-title.png') });
    let bad1 = await fits('#start', '#title h1');
    ok('title fits', !bad1, bad1);
    await p.tap('#start'); await p.waitForTimeout(100); await p.tap('#go'); await p.waitForTimeout(100); await p.tap('#go'); await p.waitForTimeout(100); await p.tap('#go');
    await until(p, () => __dg.play().clock > 0.3 && document.body.dataset.screen === 'play');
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
    await S(p, () => { __dg.play().gainXp(700); __dg.G.run.shards = 300; });
    await p.tap('[data-orb=seeker]');
    ok('orb switch by tap', await S(p, () => __dg.G.run.orb === 'seeker'));
    await p.tap('#bUp');
    await p.waitForSelector('#grimoire .book', { state: 'visible' });
    bad1 = await fits('#grimoire .book', '#gclose');
    await p.tap('[data-wand=wave]');
    ok('grimoire fits, wand bought by tap', !bad1 && await S(p, () => __dg.G.run.owned.includes('wave')), bad1);
    await p.screenshot({ path: out('phone-grimoire' + (sideways ? '-sideways' : '') + '.png') });
    await p.tap('#gclose');
    await p.tap('#bPause'); await p.waitForTimeout(80); await p.tap('#quit');
    await p.waitForSelector('#map .worlds', { state: 'visible' });
    bad1 = await fits('#mback', '#mgrim', '.world.w1', '.world.w3', '.world.w6', '[data-level="23"]');
    const small = await S(p, () => Math.min(...[...document.querySelectorAll('#map button')].map((b) => { const r = b.getBoundingClientRect(); return Math.min(r.width, r.height); })));
    ok('level select fits, buttons 44px or more', !bad1 && small >= 44, bad1 || Math.round(small) + 'px');
    if (width === 844) await p.screenshot({ path: out('phone-levels.png') });
    await load(p, 24);
    await until(p, () => __dg.play().boss.st !== 'intro');
    ok('no overlap with boss bar', (await overlaps(p)).length === 0, (await overlaps(p)).join(', '));
    await p.screenshot({ path: out('phone-boss' + (sideways ? '-sideways' : '') + '.png') });
    if (width === 844) {
      await load(p, 18);
      await S(p, () => { const s = __dg.play(); s.p.x = 1230; s.p.y = 760; s.p.inv = 0; s.p.wandCd = 0; __dg.G.run.orb = 'hellfire'; });
      await until(p, camOn, null, 4000);
      await S(p, () => { __dg.play().p.inv = 0; document.querySelector('#toast').classList.remove('show'); });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...F, id: 1 }] });
      await p.waitForTimeout(700);
      await p.screenshot({ path: out('phone-landscape-v2.png') });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      const c0 = await S(p, () => __dg.play().clock);
      await S(p, () => document.fullscreenElement && document.exitFullscreen());
      await p.waitForTimeout(300);
      await p.setViewportSize({ width: 390, height: 844 });
      ok('turning upright mid-level pauses', await until(p, () => __dg.Play.hold) && await p.isVisible('#rotate'));
      await p.setViewportSize({ width: 844, height: 390 });
      ok('turning back resumes', await until(p, (c) => !__dg.Play.hold && __dg.play().clock > c + 0.3, c0));
    }
    await p.context().close();
  }
  ok('no console or page errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  await b.close();
  if (srv) try { process.kill(-srv.pid); } catch { /* already gone */ }
  console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
