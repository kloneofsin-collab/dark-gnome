// Difficulty picker, persistence and tuning. Usage: npm run build && node qa/verify-difficulty.cjs
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
let bad = 0;
const errs = [];
const ok = (name, v, extra = '') => { console.log((v ? 'PASS ' : 'FAIL ') + name + (extra !== '' ? '  ' + extra : '')); if (!v) bad++; };

(async () => {
  let srv, b;
  try {
    let url = process.env.URL;
    if (!url) {
      srv = spawn('npx', ['vite', 'preview', '--port', '4193', '--strictPort', '--host', '127.0.0.1'], { cwd: path.join(__dirname, '..'), detached: true });
      url = 'http://127.0.0.1:4193/';
      await new Promise((r) => setTimeout(r, 2500));
    }
    b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const c = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await c.newPage();
    p.setDefaultTimeout(60000);
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    p.on('pageerror', (e) => errs.push(e.stack));
    const ready = async () => {
      await p.waitForFunction(() => document.body.classList.contains('ready'));
      if (await p.locator('#splash').count() && await p.isVisible('#splash')) {
        const v = p.viewportSize();
        if (v.width > v.height) await p.touchscreen.tap(12, 12);
        else await p.evaluate(() => {});
      }
      if (await p.locator('#splash').count()) {
        if (p.viewportSize().width > p.viewportSize().height) await p.waitForSelector('#splash', { state: 'detached' });
      }
    };
    const S = (f, a) => p.evaluate(f, a);
    const selected = () => S(() => [...document.querySelectorAll('[data-difficulty][aria-checked=true]')].map((e) => e.dataset.difficulty).join(','));
    const choose = async (d) => { await p.tap('[data-difficulty="' + d + '"]'); };
    const load = async (lv) => {
      await S((lv) => { __dg.game.scene.start('play', { level: lv }); }, lv);
      await p.waitForTimeout(350);
      await p.waitForFunction((lv) => { const s = __dg.play(); return s.scene.isActive() && s.level === lv && s.foes.length > 0 && s.clock > 0; }, lv);
      await S(() => { __dg.play().paused = true; });
    };
    const toTitle = async () => {
      await p.reload();
      await ready();
    };

    await p.goto(url);
    await ready();
    ok('new player defaults to Easy', await selected() === 'easy' && await S(() => localStorage.getItem('dark-gnome-difficulty') === null));
    const desc = await S(() => [...document.querySelectorAll('[data-difficulty]')].map((e) => {
      const s = e.querySelector('span');
      return { mode: e.dataset.difficulty, text: s.textContent, overflow: s.scrollWidth > e.clientWidth || s.getBoundingClientRect().right > e.getBoundingClientRect().right + 1 };
    }));
    ok('three modes each have a description', desc.length === 3 && desc.every((d) => d.text.length > 10 && !d.overflow), JSON.stringify(desc));

    // An existing save without a difficulty setting must remain Easy.
    await S(() => {
      const r = __dg.G.run;
      r.level = 2; r.max = 48;
      localStorage.setItem('dark-gnome-run', JSON.stringify(r));
    });
    await toTitle();
    ok('existing player defaults to Easy', await selected() === 'easy');

    const layout = () => S(() => {
      const els = [...document.querySelectorAll('#title .copy > *, #difficulty [data-difficulty], #difficulty .difflabel, #tPads')].filter((e) => e.getClientRects().length);
      const out = [];
      for (const e of els) {
        const r = e.getBoundingClientRect();
        if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push('offscreen ' + (e.id || e.dataset.difficulty || e.tagName));
      }
      const copy = document.querySelector('#title .copy').getBoundingClientRect();
      const diff = document.querySelector('#difficulty').getBoundingClientRect();
      if (Math.min(copy.right, diff.right) - Math.max(copy.left, diff.left) > 1 && Math.min(copy.bottom, diff.bottom) - Math.max(copy.top, diff.top) > 1) out.push('title overlaps difficulty picker');
      for (const e of document.querySelectorAll('[data-difficulty] span')) {
        const r = e.getBoundingClientRect(), q = e.parentElement.getBoundingClientRect();
        if (r.right > q.right + 1 || r.left < q.left - 1) out.push('description overflow ' + e.parentElement.dataset.difficulty);
      }
      return out;
    });
    for (const [w, h] of [[844, 390], [915, 412], [667, 375], [1280, 720]]) {
      await p.setViewportSize({ width: w, height: h });
      await p.waitForTimeout(200);
      const l = await layout();
      ok('title and picker fit ' + w + 'x' + h, l.length === 0, l.join(', '));
    }
    await p.setViewportSize({ width: 844, height: 390 });
    await p.waitForTimeout(200);

    const progress = await S(() => localStorage.getItem('dark-gnome-run'));
    for (const d of ['normal', 'hard', 'easy', 'hard']) {
      await choose(d);
      const saved = await S(() => localStorage.getItem('dark-gnome-difficulty'));
      const same = await S(() => localStorage.getItem('dark-gnome-run')) === progress;
      await toTitle();
      ok('picker saves ' + d + ' across reload and shares progress', saved === d && same && await selected() === d);
    }
    await p.screenshot({ path: path.join(__dirname, 'difficulty-picker.png') });

    const results = {};
    for (const d of ['easy', 'normal', 'hard']) {
      await choose(d);
      // Start from the real title screen so the pause menu works.
      await p.tap('#levels');
      await p.tap('[data-level="1"]');
      await p.tap('#go');
      await p.waitForFunction(() => document.body.dataset.screen === 'play' && __dg.play().level === 1 && __dg.play().clock > 0.05);
      await p.tap('#bPause');
      await p.waitForFunction(() => document.body.dataset.screen === 'pause');
      const paused = await S(() => {
        const e = document.querySelector('#pauseDifficulty');
        const issues = [...document.querySelectorAll('#pause .pausehead, #pause button')].filter((q) => {
          const r = q.getBoundingClientRect();
          return r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1;
        }).map((q) => q.id || q.className);
        return { text: e && e.textContent, issues };
      });
      ok('pause menu shows ' + d, paused.text === 'Difficulty: ' + d[0].toUpperCase() + d.slice(1) && paused.issues.length === 0, JSON.stringify(paused));

      const r = await S(() => {
        const s = __dg.play();
        const clear = () => { for (const f of s.foes) f.dead = true; s.foes = []; };
        clear();
        const g = s.L.ground.map((q) => q).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0];
        const x = g[0] + 120;
        const f = s.spawn('archer', x, undefined);
        f.x0 = g[0] + 26; f.x1 = g[1] - 26;
        const hp = f.max;
        s.p.x = f.x + 700; s.p.y = f.y; s.p.hp = 9999; s.p.inv = 0;
        s.hurtPlayer(f.d.dmg, f.x);
        const damage = 9999 - s.p.hp, inv = s.p.inv;

        const detect = (dist) => {
          s.p.x = f.x + dist; s.p.y = f.y;
          f.seen = false; f.lost = 0; f.st = 'walk'; f.cd = 99;
          s.stepFoe(f, 0.001);
          return f.seen;
        };
        const det700 = detect(700), det850 = detect(800), det980 = detect(900);

        // Walking movement on safe ground.
        const fx = f.x;
        s.p.x = fx + 1200; s.p.y = f.y;
        f.dir = 1; f.seen = false; f.lost = 5; f.st = 'walk'; f.wait = 0; f.cd = 99; f.unstickT = 0;
        const before = f.x;
        const orig = Math.random;
        Math.random = () => 0.99;
        try { s.stepFoe(f, 0.05); } finally { Math.random = orig; }
        const moved = Math.abs(f.x - before);

        // Attack cooldown after a shot.
        f.air = false; f.y = f.home; f.st = 'hit'; f.tm = 0; f.vx = 0; f.vy = 0;
        Math.random = () => 0.5;
        try { s.stepFoe(f, 0); } finally { Math.random = orig; }
        const cd = f.cd;

        clear();
        s.p.x = x + 100; s.p.y = s.floorAt(x + 100, 0);
        for (let i = 0; i < 6; i++) {
          const e = s.spawn('scout', x + i * 10);
          e.st = 'wind'; e.tm = 1;
        }
        s.capAttackers();
        const attackers = s.foes.filter((e) => !e.dead && (e.st === 'wind' || e.st === 'hit')).length;
        clear();

        let hearts = 0, shards = 0;
        const drop = s.drop;
        let sample = 0;
        s.drop = function (kind) { if (kind === 'heart') hearts++; if (kind === 'shard') shards++; };
        try {
          // Deterministic uniform samples of the death roll.
          for (let i = 0; i < 1000; i++) {
            const e = s.spawn('scout', x);
            sample = (i + 0.5) / 1000;
            Math.random = () => sample;
            s.kill(e);
            Math.random = orig;
          }
        } finally { Math.random = orig; s.drop = drop; }
        clear();
        s.stop = 0;
        return { hp, damage, inv, det700, det850, det980, moved, cd, attackers, hearts, shards, mode: s.mode.name };
      });

      await load(3);
      r.boss = await S(() => {
        const s = __dg.play(), bo = s.boss;
        const hp = bo.max;
        bo.st = 'walk'; bo.cd = 0;
        s.stepFoe(bo, 0.001);
        const first = bo.lastAtk, wind = bo.tm;
        const base = { slam: 0.85, barrage: 0.7, summon: 0.8, charge: 0.8, leap: 0.7, roots: 0.75, volley: 0.65, bloom: 0.85, blink: 0.35, pincer: 1 };
        bo.st = 'hit'; bo.lastAtk = 'volley'; bo.tm = 0; bo.y = bo.home;
        s.stepFoe(bo, 0.001);
        const cd = bo.cd;
        const attacks = new Set();
        for (let i = 0; i < 100; i++) {
          bo.st = 'walk'; bo.cd = 0;
          s.stepFoe(bo, 0.001);
          attacks.add(bo.lastAtk);
          for (const m of s.markers) s.killMarker(m);
          s.markers = [];
        }
        return { hp, first, windRatio: +(wind / base[first]).toFixed(3), cd, attacks: [...attacks] };
      });
      if (d === 'hard') {
        await load(15);
        r.fairy = await S(() => {
          const s = __dg.play(), bo = s.boss, attacks = new Set();
          for (let i = 0; i < 60 * 60; i++) {
            s.p.hp = 9999; s.p.inv = 999;
            s.stepFoe(bo, 1 / 60);
            attacks.add(bo.lastAtk);
            if (attacks.has('pincer')) break;
          }
          return { attacks: [...attacks], hp: bo.max, expected: Math.round(Math.round(__dg.FOES.nightbloom.hp * 1.2) * 1.6) };
        });
      }
      results[d] = r;
      console.log(d, JSON.stringify(r));
      await toTitle();
    }

    const { easy: e, normal: n, hard: h } = results;
    const near = (a, b, tol = 0.01) => Math.abs(a - b) <= tol;
    // Level 2 (index 1), world 1.
    const heat = 1 / 48;
    const easyHp = Math.round(38 * (1.25 + 0.19));
    const easyDamage = Math.round(10 * (1.05 * 1.25));
    const easyCd = 1.7 * (0.84 - heat * 0.30) * 1.02 * 0.8;
    ok('Easy matches the current original tuning', e.hp === easyHp && e.damage === easyDamage && e.inv === 1.05 && e.attackers === 3 &&
      near(e.cd, easyCd) && e.hearts === 80 && e.boss.hp === 4320 && near(e.moved, 70 * 0.45 * 0.05, 0.1) &&
      near(e.boss.cd, 1.4) && e.boss.windRatio === 1 && !e.boss.attacks.includes('pincer') && e.det700 && !e.det850,
      JSON.stringify({ hp: [e.hp, easyHp], damage: [e.damage, easyDamage], cd: [e.cd, easyCd] }));

    for (const [name, r, m] of [
      ['Normal', n, { hp: 1.3, dmg: 1.4, speed: 1.1, cd: 0.8, cap: 4, hearts: 48, inv: 1.05, bossCd: 0.9, wind: 1 }],
      ['Hard', h, { hp: 1.6, dmg: 1.8, speed: 1.2, cd: 0.65, cap: 5, hearts: 24, inv: 0.8, bossCd: 0.72, wind: 0.88 }],
    ]) {
      ok(name + ' scales enemy and boss health', r.hp === Math.round(38 * (1.25 + 0.19) * m.hp) && r.boss.hp === Math.round(4320 * m.hp), [e.hp, r.hp, e.boss.hp, r.boss.hp].join(', '));
      ok(name + ' scales enemy damage and invulnerability', r.damage === Math.round(10 * (1.05 * 1.25) * m.dmg) && r.inv === m.inv, [e.damage, r.damage, r.inv].join(', '));
      ok(name + ' scales speed, shooting, detection, attack slots and hearts',
        near(r.moved / e.moved, m.speed, 0.03) && near(r.cd / e.cd, m.cd, 0.01) && r.det850 &&
        r.det980 === (name === 'Hard') && r.attackers === m.cap && r.hearts === m.hearts,
        JSON.stringify({ speed: r.moved / e.moved, cd: r.cd / e.cd, attackers: r.attackers, hearts: r.hearts }));
      ok(name + ' scales boss attacks', near(r.boss.cd / e.boss.cd, m.bossCd, 0.01) && r.boss.windRatio === m.wind && r.boss.attacks.includes('pincer') === (name === 'Hard'));
    }
    ok('no regular enemy drops shards in any mode', [e, n, h].every((r) => r.shards === 0));
    ok('Nightbloom uses the Hard pincer attack', h.fairy.attacks.includes('pincer'), JSON.stringify(h.fairy));

    const spacing = await S(() => {
      const bad = [], added = [];
      __dg.LEVELS.forEach((L, i) => {
        const H = __dg.levelWithExtras(i, 2);
        added.push(H.foes.length - L.foes.length);
        if (H === L && L.foes.length !== H.foes.length) bad.push('same');
        if (H !== L) {
          const fl = (x) => { let v = 9999; for (const g of H.ground) if (x >= g[0] && x <= g[1]) v = Math.min(v, g[2]); return v; };
          H.foes.forEach((f, a) => {
            if (f[1] < 1100 || H.checkpoints.some((c) => Math.abs(c - f[1]) < 260)) bad.push('zone L' + (i + 1));
            if (f[2] == null && !H.ground.some((g) => f[1] >= g[0] && f[1] <= g[1])) bad.push('pit L' + (i + 1));
            H.foes.forEach((o, k) => { if (k > a && Math.hypot(o[1] - f[1], (o[2] ?? fl(o[1])) - (f[2] ?? fl(f[1]))) < 120) bad.push('spacing L' + (i + 1)); });
          });
        }
      });
      return { bad, added };
    });
    ok('Hard extra enemies keep spacing and safe ground', spacing.bad.length === 0 && spacing.added.reduce((a, b) => a + b, 0) > 0, JSON.stringify(spacing));

    await choose('hard');
    await load(0);
    ok('Hard level actually spawns extra enemies', await S(() => __dg.play().foes.length === __dg.LEVELS[0].foes.length + 2));
    await toTitle();
    await choose('easy');
    await load(0);
    ok('switching back to Easy restores original level', await S(() => __dg.play().mode.name === 'Easy' && __dg.play().L === __dg.LEVELS[0] && __dg.play().foes.length === __dg.LEVELS[0].foes.length));
    await S(() => localStorage.setItem('dark-gnome-difficulty', 'invalid'));
    await toTitle();
    ok('invalid saved difficulty falls back to Easy', await selected() === 'easy');
    ok('no console or page errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  } catch (e) {
    console.error(e);
    bad++;
  } finally {
    if (b) await b.close();
    if (srv) try { process.kill(-srv.pid); } catch {}
  }
  console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})();
