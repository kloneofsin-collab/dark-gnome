// Real-input check of the built game. Usage: npm run build && node qa/verify.cjs  (URL=... tests a live address)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const out = (f) => path.join(__dirname, f);
const { audit } = require('./platforms.cjs');
const { blockAudio } = require('./blocked-audio.cjs');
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
  const enterSplash = async (p) => {
    await p.waitForFunction(() => document.body.classList.contains('ready'));
    if (await p.locator('#splash').count()) {
      // The rotate prompt stays above the splash; rotating first is itself an interaction.
      if (await p.isVisible('#splash')) {
        if (await p.evaluate(() => document.body.classList.contains('touch'))) await p.touchscreen.tap(12, 12);
        else await p.mouse.click(12, 12);
        await p.waitForSelector('#splash', { state: 'detached' });
      }
    }
  };
  const open = async (opts) => {
    const c = await b.newContext(opts);
    const p = await c.newPage();
    p.setDefaultTimeout(60000);
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    p.on('pageerror', (e) => errs.push(e.stack));
    p.on('requestfailed', (r) => errs.push('request failed ' + r.url()));
    await p.goto(url);
    await p.waitForFunction(() => document.body.classList.contains('ready'));
    await p.waitForFunction(() => { const i = document.querySelector('#title .art img'); return i && i.complete && i.naturalWidth > 900; });
    await p.waitForTimeout(500);
    await enterSplash(p);
    return p;
  };
  const S = (p, f, a) => p.evaluate(f, a);
  const until = (p, f, a, t = 60000) => p.waitForFunction(f, a, { timeout: t, polling: 30 }).then(() => true, () => false);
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

  // ---- entry splash ----
  {
    const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36';
    const c = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, userAgent: UA });
    await blockAudio(c);
    const sp = await c.newPage();
    sp.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    sp.on('pageerror', (e) => errs.push(e.stack));
    sp.on('requestfailed', (r) => errs.push('request failed ' + r.url()));
    await sp.goto(url);
    await sp.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 60000 });
    await until(sp, () => { const i = document.querySelector('#splash .art img'); return i && i.complete && i.naturalWidth > 900; }, null, 5000);
    const before = await sp.evaluate(() => ({
      visible: !!document.querySelector('#splash') && document.querySelector('#splash').getBoundingClientRect().width === innerWidth,
      text: document.querySelector('#splash')?.textContent || '',
      running: __dg.audio.running,
      context: window.__audioContexts[0]?.state
    }));
    ok('splash appears when audio is blocked', before.visible && before.text.includes('Tap anywhere to enter') && !before.running && before.context === 'suspended', JSON.stringify(before));
    await sp.waitForTimeout(200);
    await sp.screenshot({ path: out('splash.png') });

    // Tapping where a title button sits must only dismiss the splash.
    const box = await sp.locator('#start').boundingBox();
    await sp.touchscreen.tap(box ? box.x + box.width / 2 : 200, box ? box.y + box.height / 2 : 200);
    const entered = await until(sp, () => !document.querySelector('#splash') && document.body.dataset.screen === 'title' && __dg.audio.track === 'title' && __dg.audio.running && window.__audioContexts[0]?.state === 'running', null, 5000);
    await sp.waitForTimeout(150);
    const after = await sp.evaluate(() => ({ screen: document.body.dataset.screen, track: __dg.audio.track, running: __dg.audio.running }));
    ok('one tap starts title music and shows the title screen', entered && after.screen === 'title' && await sp.isVisible('#title'), JSON.stringify(after));

    // Saved mute preferences survive entering through the splash.
    await sp.evaluate(() => { localStorage.setItem('dark-gnome-music', '0'); localStorage.setItem('dark-gnome-muted', '1'); });
    await sp.reload();
    await sp.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 60000 });
    const silentSplash = await sp.isVisible('#splash');
    await sp.touchscreen.tap(200, 195);
    await until(sp, () => !document.querySelector('#splash'), null, 5000);
    const silent = await sp.evaluate(() => ({ splash: !!document.querySelector('#splash'), screen: document.body.dataset.screen, musicOn: __dg.audio.musicOn, muted: __dg.audio.muted }));
    ok('splash respects saved music and mute settings', silentSplash && !silent.splash && silent.screen === 'title' && !silent.musicOn && silent.muted, JSON.stringify(silent));
    await c.close();
  }

  {
    const ab = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
    try {
      const c = await ab.newContext({ viewport: { width: 1280, height: 720 } });
      const ap = await c.newPage();
      ap.on('pageerror', (e) => errs.push(e.stack));
      await ap.goto(url);
      await ap.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 60000 });
      const auto = await ap.evaluate(() => ({ splash: !!document.querySelector('#splash'), running: __dg.audio.running, track: __dg.audio.track, screen: document.body.dataset.screen }));
      ok('opening plays title music without splash when autoplay is allowed', auto.running && !auto.splash && auto.track === 'title' && auto.screen === 'title', JSON.stringify(auto));
    } finally { await ab.close(); }
  }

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
  ok('player starts without the wand', await S(p, () => !__dg.G.run.hasWand && document.body.classList.contains('no-wand')));
  await p.keyboard.down('KeyK');
  await p.waitForTimeout(160);
  await p.keyboard.up('KeyK');
  ok('K does nothing before wand is unlocked', await S(p, () => !__dg.play().foes.some((f) => f.stone > 0) && __dg.play().p.wandCd <= 0));
  const k0 = await S(p, () => __dg.G.run.kills);
  const sh0 = await S(p, () => __dg.G.run.shards);
  await p.keyboard.down('KeyJ');
  ok('fire kills enemy', await until(p, (k) => __dg.G.run.kills > k, k0));
  await p.keyboard.up('KeyJ');
  ok('regular enemy pays XP and 0 shards', await until(p, () => __dg.G.run.xp >= 10) && await S(p, (sh0) => __dg.G.run.shards === sh0, sh0));
  // Test shard chest pickup
  const chestRes = await S(p, () => {
    const s = __dg.play();
    const before = __dg.G.run.shards;
    const ch = s.chests.find((c) => !c.open);
    if (!ch) return { ok: false };
    s.p.x = ch.x; s.p.y = ch.y;
    for (let i = 0; i < 6; i++) s.step(1 / 60);
    return { ok: ch.open && __dg.G.run.shards >= before + ch.amt, gained: __dg.G.run.shards - before };
  });
  ok('shard chest grants shards on pickup', chestRes.ok, JSON.stringify(chestRes));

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
  // At low frame rates the game caps elapsed time per frame, so measure this jump in game time.
  const gameWait = async (seconds) => {
    const start = await S(p, () => __dg.play().clock);
    return until(p, ([start, seconds]) => __dg.play().clock >= start + seconds, [start, seconds], 60000);
  };
  await gameWait(0.2);
  await S(p, () => {
    const s = __dg.play();
    window.__jump = { start: s.clock, top: s.p.y, landed: null, left: false };
    const step = s.step;
    window.__jumpStep = step;
    s.step = function (dt) {
      const r = step.call(this, dt);
      const j = window.__jump;
      j.top = Math.min(j.top, this.p.y);
      if (this.p.ground && this.p.y === window.__py && j.landed === null) j.landed = this.clock;
      else if (j.landed !== null && (!this.p.ground || this.p.y !== window.__py)) j.left = true;
      return r;
    };
  });
  await p.keyboard.press('KeyW', { delay: 40 });
  await until(p, () => {
    const j = window.__jump;
    return j.landed !== null || __dg.play().clock - j.start > 3;
  }, null, 60000);
  const landed = await S(p, () => { const s = __dg.play(); return window.__jump.landed !== null && window.__jump.top < window.__py && s.p.ground && s.p.y === window.__py; });
  ok('quick tap of W lands on the platform', landed, JSON.stringify(await S(p, () => ({ ...window.__jump, y: __dg.play().p.y, target: window.__py, clock: __dg.play().clock }))));
  const stood = await until(p, () => window.__jump.left || (window.__jump.landed !== null && __dg.play().clock - window.__jump.landed >= 0.7), null, 60000);
  const stable = await S(p, () => {
    const s = __dg.play(), j = window.__jump;
    s.step = window.__jumpStep;
    return j.landed !== null && !j.left && s.clock - j.landed >= 0.7 && s.p.ground && s.p.y === window.__py;
  });
  ok('and stays standing on it', stood && stable);

  await S(p, () => { __dg.play().gainXp(700); __dg.G.run.shards = 400; });
  for (const [k, id] of [['2', 'hellfire'], ['3', 'seeker'], ['4', 'nova']]) {
    await p.keyboard.press(k);
    await p.keyboard.down('KeyJ');
    ok('orb ' + id + ' fires', await until(p, (d) => __dg.play().orbs.some((o) => o.d.id === d), id));
    await p.keyboard.up('KeyJ');
  }
  await p.keyboard.press('KeyU');
  await p.waitForSelector('#grimoire .book', { state: 'visible' });
  ok('grimoire hides wand powers before wand is unlocked', await S(p, () => document.querySelectorAll('[data-wand]').length === 0));
  await p.keyboard.press('KeyU');
  await S(p, () => { __dg.G.run.hasWand = true; document.body.classList.remove('no-wand'); });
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
  await enterSplash(p);
  ok('progress survives a reload', (await p.textContent('#resume')).includes('level 3'));
  await p.click('#levels');
  ok('level select shows 49, locks the rest', await S(p, () => document.querySelectorAll('[data-level]').length === 49 && document.querySelectorAll('[data-level]:not(:disabled)').length === 3));
  await p.click('[data-level="1"]');
  await p.click('#go');
  ok('level select starts the level', await until(p, () => __dg.play().level === 1 && document.body.dataset.screen === 'play'));

  // every level through the level select, everything unlocked (49 levels, 12 bosses)
  await S(p, () => { __dg.G.run.max = 48; __dg.G.run.hasWand = true; localStorage.setItem(Object.keys(localStorage).find((k) => localStorage[k].includes('"shards"')), JSON.stringify(__dg.G.run)); });
  await p.reload();
  await enterSplash(p);
  const loaded = [];
  const kinds = new Set();
  let actualMin = Infinity;
  const actualBad = [];
  const WORLD_STARTS = new Set([1, 5, 9, 13, 17, 21, 25, 30, 35, 40, 45]);
  const BOSS_LVLS = new Set([4, 8, 12, 16, 20, 24, 29, 34, 39, 44, 47, 49]);
  for (let l = 1; l <= 49; l++) {
    if (l === 1) await p.click('#levels'); else { await p.click('#bPause'); await p.click('#quit'); }
    if (l === 1) await p.screenshot({ path: out('levels.png') });
    await p.click('[data-level="' + (l - 1) + '"]');
    if (WORLD_STARTS.has(l)) {
      const wh = await p.textContent('#card h2');
      if (!(await p.textContent('#card .kick')).includes('World')) console.log('  world card missing for level ' + l + ': ' + wh);
      await p.click('#go');
    }
    const kick = await p.textContent('#card .kick');
    await p.click('#go');
    const up = await until(p, (l) => { const s = __dg.play(); return s.level === l - 1 && document.body.dataset.screen === 'play' && s.clock > 0.2 && s.foes.length > 0; }, l, 60000);
    const r = await S(p, () => {
      const s = __dg.play();
      s.foes.forEach((f) => { if (!(__dg.SHEETS[f.t].top > 10)) throw new Error('no head height for ' + f.t); });
      let min = Infinity;
      if (!s.boss) {
        // Spawn positions from the level data: live enemies start walking as soon as the level begins.
        const fl = (x) => { let best = 9999; for (const g of s.L.ground) if (x >= g[0] && x <= g[1]) best = Math.min(best, g[2]); return best; };
        const fs = s.L.foes.map((f) => [f[1], f[2] ?? fl(f[1])]);
        for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) min = Math.min(min, Math.hypot(fs[i][0] - fs[j][0], fs[i][1] - fs[j][1]));
      }
      return { boss: s.boss && s.boss.t, types: s.foes.map((f) => f.t), min };
    });
    if (Number.isFinite(r.min)) { actualMin = Math.min(actualMin, r.min); if (r.min < 120) actualBad.push('L' + l + ' ' + Math.round(r.min)); }
    r.types.forEach((t) => kinds.add(t));
    const isBoss = BOSS_LVLS.has(l);
    if (up && !!r.boss === isBoss && kick.includes(isBoss ? 'boss' : 'level ' + l)) loaded.push(l);
  }
  ok('all 49 levels load, 12 bosses on schedule', loaded.length === 49, loaded.length + ' levels, ' + kinds.size + ' enemy types');
  ok('enemies stay at least 120px apart when non-boss levels start', Number.isFinite(actualMin) && actualBad.length === 0, 'closest pair ' + Math.round(actualMin) + 'px' + (actualBad.length ? '; ' + actualBad.join(', ') : ''));

  const jumps = await audit(p);
  const n = jumps.reduce((a, l) => a + l.plats, 0);
  ok('every platform in all 49 levels can be jumped on', jumps.every((l) => !l.bad.length), n + ' platforms, ' + jumps.reduce((a, l) => a + l.single, 0) + ' with one jump, tallest step ' + Math.max(...jumps.map((l) => l.rise)) + ' of ' + Math.round(900 * 900 / 4000) + '; ' + jumps.filter((l) => l.bad.length).map((l) => l.level + ': ' + l.bad).join(' '));

  // all 12 bosses: force every attack in turn, then petrify and verify ground bosses freeze in place
  for (const l of [4, 8, 12, 16, 20, 24, 29, 34, 39, 44, 47, 49]) {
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
      b.air = false; b.vy = 0; b.vx = 0;
      s.petrify(b, true);
      const slow = b.slow > 0;
      const x0 = b.x, y0 = b.y;
      let maxMove = 0;
      for (let i = 0; i < 60; i++) {
        s.step(1 / 60);
        if (b.slow > 0) maxMove = Math.max(maxMove, Math.hypot(b.x - x0, b.y - y0));
      }
      s.paused = false;
      return { name: b.d.name, attacks: [...seen], phases, hits, slow, frozen: maxMove < 1 };
    });
    ok('boss level ' + l, r.attacks.length >= 4 && r.phases === (l === 24 || l === 49 ? 4 : 3) && r.hits > 3 && r.slow && r.frozen, JSON.stringify(r));
  }

  // Death FX: orb-colored bursts for each orb type, and a rock shatter with the big boom for petrified enemies
  await load(p, 25);
  const fx = await S(p, () => {
    const s = __dg.play();
    s.paused = true;
    const clear = () => { s.foes.forEach((f) => { f.spr.destroy(); f.dead = true; }); s.foes = []; for (const k in s.em) s.em[k].killAll(); };
    const alive = () => Object.fromEntries(Object.keys(s.em).map((k) => [k, s.em[k].getAliveParticleCount()]).filter((e) => e[1] > 0));
    const res = {};
    for (const oid of ['ember', 'hellfire', 'seeker', 'nova']) {
      clear();
      const f = s.spawn('tbrute', s.p.x + 220);
      f.hp = 5;
      s.hurtFoe(f, 50, 1, 'orb', oid);
      res[oid] = { dead: f.dead, particles: alive() };
    }
    clear();
    const st = s.spawn('tbrute', s.p.x + 220);
    s.petrify(st, false);
    const wasStone = st.stone > 0;
    st.hp = 5;
    s.hurtFoe(st, 50, 1, 'orb', 'ember');
    res.petrified = { wasStone, dead: st.dead, particles: alive() };
    s.paused = false;
    return res;
  });
  const orbOk = ['ember', 'hellfire', 'seeker', 'nova'].every((k) => fx[k].dead && fx[k].particles[k] >= 10);
  ok('enemy killed by a fire orb bursts in that orb type\'s colors', orbOk, JSON.stringify(fx));
  ok('petrified enemy shatters into rock chunks', fx.petrified.wasStone && fx.petrified.dead && fx.petrified.particles.stone >= 20, JSON.stringify(fx.petrified));

  // Fairy Chest wand unlock at L16 + Nightbloom fire-orb stagger + wand cooldown 9s & Quick Wand scaling
  await load(p, 16);
  const nbUnlock = await S(p, async () => {
    const s = __dg.play();
    __dg.G.run.hasWand = false;
    __dg.G.run.stats.cool = 0;
    s.paused = true;
    const b = s.boss;
    // Test fire-orb stagger during dip
    b.st = 'walk'; b.man = 'dipHold'; b.tm = 1.5; b.slow = 0; b.dipHits = 0;
    s.hurtFoe(b, 45, 1, 'orb', 'ember');
    const staggered = b.slow > 2;
    // Defeat Nightbloom -> spawns Fairy Chest
    b.hp = 10;
    s.hurtFoe(b, 50, 1, 'orb', 'ember');
    // The chest appears 1.8s after the queen falls.
    s.paused = false;
    await new Promise((r) => setTimeout(r, 2600));
    s.paused = true;
    const chestSpawned = s.over === 'chest' && !!s.fairyChest && !s.fairyChest.open;
    // Walk up to Fairy Chest -> opens and grants wand!
    if (s.fairyChest) { s.p.x = s.fairyChest.x; s.p.y = s.fairyChest.y; }
    for (let i = 0; i < 6; i++) s.step(1 / 60);
    const opened = !!s.fairyChest && s.fairyChest.open;
    s.paused = false;
    await new Promise((r) => setTimeout(r, 1400));
    s.paused = true;
    const unlocked = opened && __dg.G.run.hasWand && s.fairyChest.open;
    const cdBase = __dg.wandCd();
    __dg.G.run.stats.cool = 5;
    const cdUpgraded = __dg.wandCd();
    __dg.G.run.stats.cool = 0;
    s.paused = false;
    return { staggered, chestSpawned, unlocked, cdBase: Math.round(cdBase * 10) / 10, cdUpgraded: Math.round(cdUpgraded * 10) / 10 };
  });
  ok('Nightbloom staggers from fire orbs, drops Fairy Chest, unlocks wand with 9s cooldown', nbUnlock.staggered && nbUnlock.chestSpawned && nbUnlock.unlocked && nbUnlock.cdBase === 9 && nbUnlock.cdUpgraded < 5.2, JSON.stringify(nbUnlock));
  // Nightbloom flies: most of the fight airborne, inside the arena, clear of platforms, and reachable
  await load(p, 16);
  const nb = await S(p, () => {
    const s = __dg.play();
    s.paused = true;
    const b = s.boss;
    const blocked = (x, feet) => {
      const hw = b.d.w * 0.5, h = b.d.h, top = feet - h;
      for (const [px, py, pw] of s.L.plats) {
        if (x + hw > px - 6 && x - hw < px + pw + 6 && feet > py - 4 && top < py + 36) return true;
        const cx = px + pw / 2;
        const fl = s.floorAt(cx, py + 4);
        if (fl - py > 28 && fl - py <= 460 && Math.abs(x - cx) < hw + 16 && feet > py + 24 && top < fl + 4) return true;
      }
      return false;
    };
    let n = 0, air = 0, out = 0, clip = 0, low = 0, dive = 0;
    const mans = new Set();
    for (let i = 0; i < 60 * 90; i++) {
      s.p.hp = 900; s.p.inv = 2;
      if (i % 300 === 0) s.p.x = 280 + ((i / 300) % 6) * 240;
      s.step(1 / 60);
      if (b.st === 'intro') continue;
      n++;
      if (b.y < b.home - 60) air++;
      if (b.y > b.home - 90) low++;
      if (b.x < b.x0 - 1 || b.x > b.x1 + 1 || b.y > b.home + 1 || b.y < 280) out++;
      if (blocked(b.x, b.y)) clip++;
      mans.add(b.man);
      if (b.man === 'diving' || b.man === 'low') dive++;
      if (i % 1200 === 1199) b.hp = Math.max(b.max * 0.08, b.hp - b.max * 0.3);
    }
    // wand petrify: she freezes in place (shuddering), then flies again once it wears off
    b.man = 'bob'; b.st = 'walk'; b.phase = 1; b.hp = b.max; b.slow = 0; b.cd = 99;
    b.x = 750; b.y = 470; b.ax = 750;
    for (let i = 0; i < 30; i++) { b.cd = 99; b.x = 750; s.step(1 / 60); }
    b.st = 'walk'; b.cd = 99; b.slow = 0;
    const before = b.y;
    s.petrify(b, true);
    let sunk = before, moved = 0;
    const sx0 = b.x;
    for (let i = 0; i < 60 * 2.5; i++) { b.cd = 99; s.step(1 / 60); sunk = Math.max(sunk, b.y); if (b.slow > 0) moved = Math.max(moved, Math.hypot(b.x - sx0, b.y - before)); }
    for (let i = 0; i < 60 * 3.5; i++) { b.cd = 99; if (b.slow <= 0 && b.y > 540 && b.man !== 'rise') { b.man = 'rise'; b.manT = 0.9; } if (b.man === 'dive' || b.man === 'diving' || b.man === 'low') b.man = 'bob'; s.step(1 / 60); }
    const back = b.y;
    // reachable: seekers and embers fired from the floor, and the wand, while she cruises
    const reach = (orb) => {
      b.man = 'bob'; b.st = 'walk'; b.cd = 99; b.hp = b.max; b.phase = 1; b.slow = 0;
      for (let i = 0; i < 120; i++) s.step(1 / 60);
      b.cd = 99;
      s.p.x = Math.max(220, Math.min(s.L.length - 220, b.x - 280)); s.p.y = s.floorAt(s.p.x, 0); s.p.face = b.x >= s.p.x ? 1 : -1; s.p.vx = 0;
      __dg.G.run.orb = orb;
      const hp0 = b.hp;
      let hits = 0;
      for (let k = 0; k < 8; k++) {
        s.p.face = b.x >= s.p.x ? 1 : -1;
        s.shoot();
        for (let i = 0; i < 80; i++) { b.cd = 99; s.p.hp = 900; s.step(1 / 60); }
      }
      hits = hp0 - b.hp;
      return Math.round(hits);
    };
    const seeker = reach('seeker');
    const ember = reach('ember');
    // The wave travels level with the caster, so cruise height is reached from a high platform.
    // Isolate the wand check from summoned minions that could intercept the curse.
    for (const f of s.foes) if (f !== b) { f.dead = true; f.spr.destroy(); }
    s.foes = s.foes.filter((f) => f === b);
    b.man = 'bob'; b.st = 'walk'; b.cd = 99; b.slow = 0; b.hp = b.max;
    const high = s.L.plats.filter((q) => q[1] <= 520).sort((a, c) => a[0] - c[0])[0];
    s.p.x = high[0] + high[2] / 2;
    s.p.y = high[1];
    b.x = Math.min(b.x1 - 20, s.p.x + 260);
    b.y = 470;
    s.p.face = 1;
    s.p.wandCd = 0;
    __dg.G.run.hasWand = true;
    const holdX = b.x, holdY = b.y;
    s.castWand();
    let wand = false;
    for (let i = 0; i < 80; i++) { b.x = holdX; b.y = holdY; b.cd = 99; s.step(1 / 60); if (b.slow > 0) wand = true; }
    s.paused = false;
    return { air: +(air / n).toFixed(2), low: +(low / n).toFixed(2), out, clip, dive, mans: [...mans], sunkBy: Math.round(sunk - before), moved: Math.round(moved), back: Math.round(back), seeker, ember, wand };
  });
  ok('Nightbloom is airborne most of the fight', nb.air >= 0.7 && nb.dive > 0, JSON.stringify({ air: nb.air, lowShare: nb.low, diveFrames: nb.dive, mans: nb.mans }));
  ok('Nightbloom stays inside the arena and out of platforms', nb.out === 0 && nb.clip <= 6, 'out ' + nb.out + ', clip frames ' + nb.clip);
  ok('wand petrify freezes Nightbloom in place, then she flies again', nb.moved < 1 && nb.back < 560, 'moved ' + nb.moved + 'px while petrified, back to y ' + nb.back);
  ok('Nightbloom stays reachable by seeker, ember and wand', nb.seeker > 0 && nb.ember > 0 && nb.wand, JSON.stringify({ seeker: nb.seeker, ember: nb.ember, wand: nb.wand }));

  // spacing: no two enemy spawns within 120px, none on the opening screen or beside a checkpoint
  const sp = await S(p, () => {
    const bad = [];
    let minD = 1e9, minCp = 1e9, minStart = 1e9;
    __dg.LEVELS.forEach((L, li) => {
      if (li % 4 === 3) return;
      const floor = (x) => { let best = 9999; for (const g of L.ground) if (x >= g[0] && x <= g[1]) best = Math.min(best, g[2]); return best; };
      const fs = L.foes.map((f) => ({ t: f[0], x: f[1], y: f[2] ?? floor(f[1]) }));
      for (let a = 0; a < fs.length; a++) for (let c = a + 1; c < fs.length; c++) {
        const d = Math.hypot(fs[a].x - fs[c].x, fs[a].y - fs[c].y);
        minD = Math.min(minD, d);
        if (d < 120) bad.push('L' + (li + 1) + ' ' + fs[a].t + '~' + fs[c].t + ' ' + Math.round(d));
      }
      for (const f of fs) {
        minStart = Math.min(minStart, f.x);
        if (f.x < 1100) bad.push('L' + (li + 1) + ' ' + f.t + ' on opening screen @' + Math.round(f.x));
        for (const cp of L.checkpoints) { minCp = Math.min(minCp, Math.abs(f.x - cp)); if (Math.abs(f.x - cp) < 260) bad.push('L' + (li + 1) + ' ' + f.t + ' by checkpoint ' + cp); }
      }
    });
    return { bad, minD: Math.round(minD), minCp: Math.round(minCp), minStart: Math.round(minStart) };
  });
  ok('enemy spawns are spaced, off the first screen and off checkpoints', sp.bad.length === 0, 'closest pair ' + sp.minD + 'px, nearest to a checkpoint ' + sp.minCp + 'px, first spawn at ' + sp.minStart + (sp.bad.length ? '; ' + sp.bad.join(', ') : ''));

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
  ok('defeating Alderheart shows the march-on-Man card', await until(p, () => document.body.dataset.screen === 'card' && document.querySelector('#card h2')?.textContent === 'Greed Beyond the Hollow', null, 40000), await p.textContent('#card h2'));
  await p.keyboard.up('KeyJ');
  await load(p, 49);
  await S(p, () => { const s = __dg.play(); s.boss.phase = 4; s.boss.hp = 20; s.p.x = s.boss.x - 350; s.p.face = 1; s.p.inv = 9; });
  await p.keyboard.down('KeyJ');
  ok('victory screen at L49', await until(p, () => document.body.dataset.screen === 'end' && document.querySelector('#card h2')?.textContent === 'Sovereign of All Realms', null, 40000), await p.textContent('#card h2'));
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
    // Unlock wand so touch-wand and grimoire wand purchase can be verified
    await S(p, () => { __dg.G.run.hasWand = true; document.body.classList.remove('no-wand'); });
    const R = await mid('[data-act=right]'), F = await mid('.btn.fire'), J = await mid('.btn.jump'), W = await mid('.btn.wand');
    const px = await S(p, () => __dg.play().p.x);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...R, id: 1 }, { ...F, id: 2 }] });
    ok('move and fire together', await until(p, (x) => __dg.play().p.x > x + 90 && __dg.play().orbs.length > 0, px));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...R, id: 1 }, { ...J, id: 2 }] });
    ok('slide to jump while moving', await until(p, () => !__dg.play().p.ground));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...R, id: 1 }, { ...W, id: 2 }] });
    ok('wand by touch & cooldown indicator shows', await until(p, () => __dg.play().p.wandCd > 0 && document.querySelector('#wandCdTxt').textContent.includes('s')));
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
    bad1 = await fits('#mback', '#mgrim', '.world.w1', '.world.w3');
    const has49 = await S(p, () => document.querySelectorAll('[data-level]').length === 49);
    const small = await S(p, () => Math.min(...[...document.querySelectorAll('#map button')].map((b) => { const r = b.getBoundingClientRect(); return Math.min(r.width, r.height); })));
    ok('level select has 49 buttons, 44px or more', !bad1 && has49 && small >= 44, bad1 || Math.round(small) + 'px');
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
      // Capture phone-size (844x390) screenshots of the 5 new lands, Fairy Chest, King of Man, Orb Burst, and Rock Shatter
      for (const [lv, k, fname] of [
        [25, 0.25, 'world7-trolls.png'],
        [30, 0.25, 'world8-orcs.png'],
        [35, 0.25, 'world9-elves.png'],
        [40, 0.25, 'world10-dwarves.png'],
        [45, 0.25, 'world11-man.png'],
      ]) {
        await load(p, lv);
        await S(p, (k) => { const s = __dg.play(); const x = s.L.length * k; const g = s.L.ground.find((g) => g[1] > x + 60) || s.L.ground[0]; s.p.x = Math.max(g[0] + 60, Math.min(x, g[1] - 60)); s.p.y = g[2]; s.p.inv = 0; }, k);
        await until(p, camOn, null, 4000);
        await S(p, () => { document.querySelector('#toast').classList.remove('show'); __dg.play().p.inv = 0; });
        await p.waitForTimeout(350);
        await p.screenshot({ path: out(fname) });
      }
      // Fairy Chest screenshot
      await load(p, 16);
      await until(p, () => __dg.play().boss && __dg.play().boss.st !== 'intro');
      await S(p, () => {
        const s = __dg.play();
        __dg.G.run.hasWand = false;
        s.boss.hp = 10; s.hurtFoe(s.boss, 50, 1, 'orb', 'ember');
      });
      await p.waitForFunction(() => !!__dg.play().fairyChest, null, { timeout: 15000 });
      await S(p, () => {
        const s = __dg.play();
        s.p.x = s.fairyChest.x - 140; s.p.y = s.fairyChest.y; s.p.face = 1;
        document.querySelector('#toast').classList.remove('show');
      });
      await until(p, camOn, null, 4000);
      await p.waitForTimeout(300);
      await p.screenshot({ path: out('fairy-chest.png') });
      // King of Man fight screenshot
      await load(p, 49);
      await until(p, () => __dg.play().boss.st !== 'intro');
      await S(p, () => { document.querySelector('#toast').classList.remove('show'); __dg.G.run.hasWand = true; document.body.classList.remove('no-wand'); });
      await p.waitForTimeout(450);
      await p.screenshot({ path: out('king-of-man.png') });
      // Orb-color burst screenshot (hellfire blue-violet burst)
      await load(p, 25);
      await S(p, () => {
        const s = __dg.play();
        s.paused = true;
        s.foes.forEach((f) => { f.spr.destroy(); f.dead = true; });
        s.foes = [];
        s.p.x = 500; s.p.y = s.floorAt(500, 0); s.p.face = 1;
        const f = s.spawn('tbrute', 680);
        f.hp = 10;
        s.hurtFoe(f, 50, 1, 'orb', 'hellfire');
        for (let i = 0; i < 4; i++) s.step(1 / 60);
        document.querySelector('#toast').classList.remove('show');
      });
      await p.waitForTimeout(100);
      await p.screenshot({ path: out('orb-burst.png') });
      // Petrified rock shatter screenshot
      await S(p, () => {
        const s = __dg.play();
        const f = s.spawn('tbrute', 680);
        s.petrify(f, false);
        f.hp = 10;
        s.hurtFoe(f, 50, 1, 'orb', 'ember');
        for (let i = 0; i < 5; i++) s.step(1 / 60);
        document.querySelector('#toast').classList.remove('show');
      });
      await p.waitForTimeout(100);
      await p.screenshot({ path: out('rock-shatter.png') });
      await S(p, () => { __dg.play().paused = false; });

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
