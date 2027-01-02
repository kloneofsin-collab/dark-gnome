// Checks that enemies chase across surfaces: frogs leap onto platforms, walkers step down to lower ground,
// nobody steps off into a pit, and no enemy ends up below the world, inside geometry, or stuck.
// Usage: npm run build && node qa/verify-chase.cjs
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
    srv = spawn('npx', ['vite', 'preview', '--port', '4191', '--strictPort', '--host', '127.0.0.1'], { cwd: path.join(__dirname, '..'), detached: true });
    url = 'http://127.0.0.1:4191/';
    await new Promise((r) => setTimeout(r, 2500));
  }
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const p = await c.newPage();
  p.setDefaultTimeout(60000);
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('pageerror', (e) => errs.push(e.stack));
  await p.goto(url);
  await p.waitForFunction(() => document.body.classList.contains('ready'));
  if (await p.locator('#splash').count() && await p.isVisible('#splash')) {
    await p.touchscreen.tap(12, 12);
    await p.waitForSelector('#splash', { state: 'detached' });
  }
  const load = async (lv) => {
    await p.evaluate(async (lv) => { document.body.dataset.screen = 'play'; __dg.game.scene.start('play', { level: lv }); await new Promise((r) => setTimeout(r, 350)); }, lv);
    await p.waitForFunction((lv) => __dg.play().level === lv && __dg.play().foes.length > 0, lv);
  };

  // 1. Frog jumps from the ground onto the platform where the player stands (Bogwater Boardwalk).
  await load(8);
  const frog = await p.evaluate(async () => {
    const s = __dg.play();
    s.paused = true;
    const f = s.foes.filter((f) => f.t === 'toad').sort((a, b) => Math.abs(a.x - 1490) - Math.abs(b.x - 1490))[0];
    for (const o of s.foes) if (o !== f) o.dead = true;
    const plat = s.L.plats.find((q) => 1490 >= q[0] && 1490 <= q[0] + q[2]);
    const start = { x: Math.round(f.x), y: Math.round(f.y) };
    let mid = null, landedAt = null, apex = f.y;
    for (let i = 0; i < 60 * 8; i++) {
      s.p.x = 1490; s.p.y = plat[1]; s.p.vx = 0; s.p.vy = 0; s.p.inv = 999; s.p.hp = 9999;
      s.step(1 / 60);
      if (f.y < f.home - 20 && !mid && f.y < plat[1] + 40) mid = i;
      if (!landedAt && Math.abs(f.home - plat[1]) < 2 && Math.abs(f.y - plat[1]) < 2 && f.st === 'walk') landedAt = +(i / 60).toFixed(2);
    }
    return { start, plat: plat.map(Math.round), landedAt, end: { x: Math.round(f.x), y: Math.round(f.y), home: Math.round(f.home) }, onPlat: f.x >= plat[0] && f.x <= plat[0] + plat[2] };
  });
  ok('frog jumps from the ground onto the platform where the player stands', frog.landedAt !== null && frog.onPlat && frog.end.home === frog.plat[1], JSON.stringify(frog));

  // Screenshot: frog mid-leap.
  await load(8);
  const shotFrog = await p.evaluate(async () => {
    const s = __dg.play();
    s.paused = true;
    const f = s.foes.filter((f) => f.t === 'toad').sort((a, b) => Math.abs(a.x - 1490) - Math.abs(b.x - 1490))[0];
    for (const o of s.foes) if (o !== f) o.dead = true;
    const plat = s.L.plats.find((q) => 1490 >= q[0] && 1490 <= q[0] + q[2]);
    for (let i = 0; i < 60 * 8; i++) {
      s.p.x = 1490; s.p.y = plat[1]; s.p.inv = 999; s.p.hp = 9999;
      s.step(1 / 60);
      if (f.y < plat[1] - 10 && f.vy < 0 && f.x > plat[0] - 60) break;
    }
    s.paused = false;
    return { x: Math.round(f.x), y: Math.round(f.y), st: f.st };
  });
  await p.waitForTimeout(120);
  await p.evaluate(() => { __dg.play().paused = true; });
  await p.screenshot({ path: out('frog-jump.png') });
  console.log('frog mid-leap at ' + JSON.stringify(shotFrog));

  // 2. A walker steps down onto lower ground to chase the player (Hollowroot Thicket: ledge y620 beside ground y690).
  await load(1);
  const step = await p.evaluate(async () => {
    const s = __dg.play();
    s.paused = true;
    const f = s.foes.filter((f) => f.t === 'scout').sort((a, b) => Math.abs(a.x - 1540) - Math.abs(b.x - 1540))[0];
    for (const o of s.foes) if (o !== f) o.dead = true;
    const start = { x: Math.round(f.x), y: Math.round(f.y) };
    let hesitated = false, fell = false, arrived = null;
    for (let i = 0; i < 60 * 8; i++) {
      s.p.x = 1420; s.p.y = 690; s.p.inv = 999; s.p.hp = 9999;
      s.step(1 / 60);
      if (f.edge > 0) hesitated = true;
      if (f.air) fell = true;
      if (fell && !f.air && Math.abs(f.y - 690) < 2) { arrived = +(i / 60).toFixed(2); break; }
    }
    for (let i = 0; i < 90; i++) { s.p.x = 1420; s.p.y = 690; s.p.inv = 999; s.step(1 / 60); }
    return { start, hesitated, fell, arrived, end: { x: Math.round(f.x), y: Math.round(f.y), home: Math.round(f.home), x0: Math.round(f.x0), x1: Math.round(f.x1) } };
  });
  ok('enemy steps down onto lower ground to chase the player', step.start.y === 620 && step.hesitated && step.fell && step.arrived !== null && step.end.home === 690, JSON.stringify(step));
  ok('after stepping down it keeps chasing on the new surface', step.end.x < 1456 && step.end.y === 690, JSON.stringify(step.end));

  // Screenshot: enemy stepping down.
  await load(1);
  await p.evaluate(async () => {
    const s = __dg.play();
    s.paused = true;
    const f = s.foes.filter((f) => f.t === 'scout').sort((a, b) => Math.abs(a.x - 1540) - Math.abs(b.x - 1540))[0];
    for (const o of s.foes) if (o !== f) o.dead = true;
    for (let i = 0; i < 60 * 8; i++) {
      s.p.x = 1420; s.p.y = 690; s.p.inv = 999; s.p.hp = 9999;
      s.step(1 / 60);
      if (f.air || f.edge > 0.1) break;
    }
    s.paused = false;
  });
  await p.waitForTimeout(100);
  await p.evaluate(() => { __dg.play().paused = true; });
  await p.screenshot({ path: out('enemy-stepdown.png') });

  // 3. An enemy at a pit edge does not step off (same-height gap, player across it).
  const pit = [];
  for (const [lv, edge] of [[0, 1320], [2, 1280], [8, 1150], [4, 1580], [5, 4020]]) {
    await load(lv);
    pit.push(await p.evaluate(async ([lv, edge]) => {
      const s = __dg.play();
      s.paused = true;
      const mains = s.slabs.filter((q) => q.main).sort((a, b) => a.a - b.a);
      const g = mains.find((q) => Math.abs(q.b - edge) < 2);
      const n = mains.find((q) => q.a > g.b + 10);
      let f = s.foes.filter((f) => !['fly', 'flyshoot', 'boss'].includes(f.d.ai) && Math.abs(f.y - g.y) < 2 && f.x > g.a && f.x < g.b).sort((a, b) => Math.abs(a.x - g.b) - Math.abs(b.x - g.b))[0];
      if (!f) {
        const t = s.foes.find((f) => !['fly', 'flyshoot', 'boss'].includes(f.d.ai));
        f = s.spawn(t.t, g.b - 120);
      }
      for (const o of s.foes) if (o !== f) o.dead = true;
      f.x = g.b - 90;
      let worst = f.y, minX = f.x, maxX = f.x, fell = false;
      const px = Math.min(n.a + 80, n.b - 20);
      for (let i = 0; i < 60 * 10; i++) {
        s.p.x = px; s.p.y = n.y; s.p.inv = 999; s.p.hp = 9999;
        s.step(1 / 60);
        worst = Math.max(worst, f.y);
        minX = Math.min(minX, f.x); maxX = Math.max(maxX, f.x);
        if (f.y > g.y + 30) fell = true;
      }
      return { level: lv + 1, t: f.t, edge: g.b, gapTo: n.a, y: g.y, nextY: n.y, fell, worstY: Math.round(worst), maxX: Math.round(maxX), end: [Math.round(f.x), Math.round(f.y)] };
    }, [lv, edge]));
  }
  // Walkers must stay on their side. Frogs may hop across a small gap, but only if they never drop into it and finish on the far surface.
  const pitOk = pit.every((r) => !r.fell && (r.maxX <= r.edge + 2 || (r.t === 'toad' && r.end[0] >= r.gapTo && Math.abs(r.end[1] - r.nextY) < 2)));
  ok('enemy at a pit edge does not step off into the gap', pitOk, JSON.stringify(pit));

  // 4. Soak: every level runs with the player walking through it; enemies stay on surfaces.
  const soak = [];
    // Pit-edge turn-around & petrified flying fairy dropping down a hole
  await load(0);
  const pitRes = await p.evaluate(() => {
    const s = __dg.play();
    s.paused = true;
    s.foes.forEach((f) => { f.spr.destroy(); f.dead = true; });
    s.foes = [];
    const gi = s.L.ground.findIndex((g, i) => s.L.ground[i + 1] && s.L.ground[i + 1][0] - g[1] > 80);
    const edge = s.L.ground[gi][1];
    const f = s.spawn('scout', edge - 28);
    f.dir = 1; f.seen = true;
    s.p.x = edge + 600;
    s.p.y = s.floorAt(s.p.x, 0);
    let turnedAway = false, fell = false, minX = f.x, log0 = null, maxAwayX = -Infinity, stayedAway = true;
    for (let i = 0; i < 60 * 3; i++) {
      s.step(1 / 60);
      if (f.dir === -1) turnedAway = true;
      minX = Math.min(minX, f.x);
      if (f.y > 900 || f.dead) fell = true;
    }
        log0 = { x: Math.round(f.x), retreat: f.retreat };
    // Player comes close, standing on the far side of the hole near its edge.
    s.p.x = edge + 150; s.p.y = s.floorAt(s.p.x, 0);
    let approached = false;
    const xBeforeApproach = f.x;
    let maxCloseX = f.x;
    for (let i = 0; i < 60 * 3; i++) {
      s.step(1 / 60);
      maxCloseX = Math.max(maxCloseX, f.x);
      if (f.x > xBeforeApproach + 20 && f.x > edge - 40) approached = true;
      if (f.y > 900 || f.dead) fell = true;
    }
    s.paused = false;
    return { turnedAway, movedAway: edge - 28 - minX > 30, beforeClose: log0, backToEdgeWhileFar: Math.round(maxAwayX), approached, closestToEdge: Math.round(maxCloseX), fell };
  });
  ok('ground enemy turns around at hole edge, approaches when player is close, never falls', pitRes.turnedAway && pitRes.movedAway && pitRes.approached && !pitRes.fell, JSON.stringify(pitRes));

  await load(12);
  const fairyDrop = await p.evaluate(() => {
    const s = __dg.play();
    s.paused = true;
    const holeX = s.L.ground[0][1] + 70;
    const fairy = s.spawn('pixie', holeX, 560);
    s.petrify(fairy, false);
    let dropped = false, maxY = fairy.y;
    for (let i = 0; i < 60 * 3; i++) {
      s.step(1 / 60);
      maxY = Math.max(maxY, fairy.y);
      if (fairy.dead || fairy.y > 950) { dropped = true; break; }
    }
    s.paused = false;
    return { dropped, maxY: Math.round(maxY), dead: fairy.dead };
  });
  ok('petrified flying fairy drops down a hole', fairyDrop.dropped, JSON.stringify(fairyDrop));

  for (let lv = 0; lv < 49; lv++) {
    await load(lv);
    soak.push(await p.evaluate(async (lv) => {
      const s = __dg.play();
      s.paused = true;
      const issues = [];
      const last = new Map();
      const moved = new Map();
      const L = s.L;
      for (let i = 0; i < 60 * 40; i++) {
        // Player tours the level, hopping now and then, and stays alive.
        const q = s.p;
        q.hp = 9999;
        if (i % 600 < 420) __dg.input.setTouch(new Set(['right'])); else __dg.input.setTouch(new Set(['left']));
        if (i % 50 < 2) __dg.input.setTouch(new Set([...(i % 600 < 420 ? ['right'] : ['left']), 'jump']));
        if (q.x > L.length - 200) q.x = 300;
        s.step(1 / 60);
        if (i % 10) continue;
        for (const f of s.foes) {
          if (f.dead || f.d.ai === 'boss') continue;
          const wings = f.d.ai === 'fly' || f.d.ai === 'flyshoot';
          if (!Number.isFinite(f.x) || !Number.isFinite(f.y)) { issues.push(f.t + ' not finite'); continue; }
          if (f.y > 1000) issues.push(f.t + ' below world y=' + Math.round(f.y));
          if (!wings && !f.air && f.stone <= 0 && f.daze <= 0 && !(f.d.ai === 'hop' && f.st === 'hit')) {
            const on = s.slabs.some((q2) => f.x >= q2.a - 3 && f.x <= q2.b + 3 && Math.abs(q2.y - f.y) < 3);
            if (!on) issues.push(f.t + ' off surface at ' + Math.round(f.x) + ',' + Math.round(f.y));
          }
          if (!wings && s.slabs.some((q2) => q2.solid && f.x > q2.a + 4 && f.x < q2.b - 4 && f.y > q2.y + 12 && f.y - f.d.h < q2.y + 200 && f.y > q2.y + 12)) issues.push(f.t + ' inside ground at ' + Math.round(f.x) + ',' + Math.round(f.y));
          const prev = last.get(f);
          if (prev) moved.set(f, (moved.get(f) || 0) + Math.hypot(f.x - prev[0], f.y - prev[1]));
          last.set(f, [f.x, f.y]);
        }
      }
      __dg.input.setTouch(new Set());
      return { level: lv + 1, issues: [...new Set(issues)].slice(0, 5), foes: s.foes.length };
    }, lv));
  }
  const badSoak = soak.filter((r) => r.issues.length);
  ok('no enemy ends up below the world, off its surface, or inside geometry in any level', badSoak.length === 0, badSoak.length ? JSON.stringify(badSoak) : soak.length + ' levels, 40s each');

  // 5. Spawn spacing from the level data: no clumps, nothing on the opening stretch or beside a checkpoint.
  const spacing = await p.evaluate(() => {
    const bad = [];
    let minD = 1e9;
    __dg.LEVELS.forEach((L, li) => {
      if (L.foes.length <= 1) return;
      const floor = (x) => { let best = 9999; for (const g of L.ground) if (x >= g[0] && x <= g[1]) best = Math.min(best, g[2]); return best < 9000 ? best : L.ground[0][2]; };
      const fs = L.foes.map((f) => ({ t: f[0], x: f[1], y: f[2] ?? floor(f[1]) }));
      for (let a = 0; a < fs.length; a++) for (let c = a + 1; c < fs.length; c++) {
        const d = Math.hypot(fs[a].x - fs[c].x, fs[a].y - fs[c].y);
        minD = Math.min(minD, d);
        if (d < 145) bad.push('L' + (li + 1) + ' ' + fs[a].t + '~' + fs[c].t + ' ' + Math.round(d));
      }
      for (const f of fs) {
        if (f.x < 1200) bad.push('L' + (li + 1) + ' ' + f.t + ' at start @' + f.x);
        for (const cp of L.checkpoints) if (Math.abs(f.x - cp) < 270) bad.push('L' + (li + 1) + ' ' + f.t + ' by checkpoint ' + cp);
      }
      const xs = fs.map((f) => f.x).sort((a, b) => a - b);
      for (let k = 1; k < xs.length; k++) {
        const mid = (xs[k] + xs[k - 1]) / 2;
        if (L.checkpoints.some((c) => mid > c - 520 && mid < c + 520)) continue;
        if (xs[k] - xs[k - 1] > 800) bad.push('L' + (li + 1) + ' empty stretch ' + Math.round(xs[k] - xs[k - 1]) + ' @' + xs[k - 1]);
      }
    });
    return { bad, minD: Math.round(minD) };
  });
  ok('enemy spawns keep minimum spacing, no clumps, none at the start or checkpoints, no long empty stretches', spacing.bad.length === 0, 'closest pair ' + spacing.minD + 'px' + (spacing.bad.length ? '; ' + spacing.bad.join(', ') : ''));

  // 6. Petrified ground enemy at a pit edge falls in as a statue and dies; one on solid ground stays; an awake one turns around.
  await load(0);
  const stonePit = await p.evaluate(() => {
    const s = __dg.play();
    s.paused = true;
    s.foes.forEach((f) => { f.spr.destroy(); f.dead = true; });
    s.foes = [];
    const gi = s.L.ground.findIndex((g, i) => s.L.ground[i + 1] && s.L.ground[i + 1][0] - g[1] > 80);
    const edge = s.L.ground[gi][1];
    const f = s.spawn('scout', edge - 14);
    s.p.x = Math.max(200, edge - 600); s.p.inv = 999;
    s.petrify(f, false);
    const kills0 = __dg.G.run.kills;
    let maxY = f.y;
    for (let i = 0; i < 60 * 5 && !f.dead; i++) { s.p.hp = 999; s.step(1 / 60); maxY = Math.max(maxY, f.y); }
    const fell = f.dead && maxY > 900;
    const killCounted = __dg.G.run.kills > kills0;
    const g = s.spawn('scout', edge - 220);
    s.petrify(g, false);
    const gx = g.x, gy = g.y;
    for (let i = 0; i < 60 * 2; i++) { s.p.hp = 999; s.step(1 / 60); }
    const solidStays = !g.dead && g.stone > 0 && Math.hypot(g.x - gx, g.y - gy) < 2;
    const a = s.spawn('scout', edge - 30);
    a.dir = 1; a.seen = true;
    s.p.x = edge + 520; s.p.y = s.floorAt(s.p.x, 0);
    let awakeFell = false, turned = false;
    for (let i = 0; i < 60 * 4; i++) { s.p.hp = 999; s.step(1 / 60); if (a.y > 900 || a.dead) awakeFell = true; if (a.dir === -1) turned = true; }
    s.paused = false;
    return { edge, fell, killCounted, maxY: Math.round(maxY), solidStays, awakeFell, turned };
  });
  ok('petrified ground enemy at a pit edge falls in and dies, petrified enemy on solid ground stays, awake enemy turns around', stonePit.fell && stonePit.killCounted && stonePit.solidStays && !stonePit.awakeFell && stonePit.turned, JSON.stringify(stonePit));

  // 7. Attack-slot cap, ranged spacing, chase separation, stuck detector: every level, 30s, player touring.
  const ai = [];
  for (let lv = 0; lv < 49; lv++) {
    await load(lv);
    ai.push(await p.evaluate(() => {
      const s = __dg.play();
      s.paused = true;
      const L = s.L;
      const hist = new Map();
      const stuck = [];
      let maxBusy = 0, closeFrames = 0, samples = 0, rangedNear = 0, rangedTotal = 0, flankFrames = 0;
      for (let i = 0; i < 60 * 30; i++) {
        const q = s.p;
        q.hp = 9999;
        const dir = i % 900 < 600 ? 1 : -1;
        __dg.input.setTouch(new Set(i % 50 < 2 ? [dir > 0 ? 'right' : 'left', 'jump'] : [dir > 0 ? 'right' : 'left']));
        if (q.x > L.length - 260) q.x = 300;
        q.x = Math.max(200, q.x + dir * 3.2);
        if (q.ground) q.y = s.floorAt(q.x, q.y);
        s.step(1 / 60);
        if (i % 6) continue;
        samples++;
        const live = s.foes.filter((f) => !f.dead && f.d.ai !== 'boss');
        const busy = live.filter((f) => f.stone <= 0 && (f.st === 'wind' || f.st === 'hit') && Math.abs(f.x - q.x) < 760).length;
        maxBusy = Math.max(maxBusy, busy);
        const walkers = live.filter((f) => !f.air && f.stone <= 0 && !(f.d.ai === 'fly' || f.d.ai === 'flyshoot'));
        let close = false;
        for (let a = 0; a < walkers.length; a++) for (let c = a + 1; c < walkers.length; c++) {
          if (Math.abs(walkers[a].y - walkers[c].y) > 12) continue;
          if (Math.abs(walkers[a].x - walkers[c].x) < 36) close = true;
        }
        if (close) closeFrames++;
        if (live.some((f) => f.flank)) flankFrames++;
        for (const f of live) {
          const wings = f.d.ai === 'fly' || f.d.ai === 'flyshoot';
          const ranged = f.d.ai === 'lob' || f.d.ai === 'aim' || f.d.ai === 'fan';
          const ddx = Math.abs(q.x - f.x);
          if (ranged && f.stone <= 0 && f.seen && Math.abs(f.y - q.y) < 36 && f.pitAway === 0) {
            rangedTotal++;
            if (ddx < 110) rangedNear++;
          }
          const hunting = f.seen && f.lost < 3.2;
          let wants = true;
          if (hunting) {
            if (wings) wants = ddx > (f.d.ai === 'fly' ? 190 : 300);
            else if (ranged) wants = ddx < 210 || ddx > f.d.range * 0.78 || Math.abs(q.y - f.y) > 36;
            else wants = ddx > f.d.range * 0.62 || Math.abs(q.y - f.y) > 36;
          }
          if (f.d.ai === 'hop') wants = false;
          const eligible = wants && f.st === 'walk' && f.stone <= 0 && f.daze <= 0 && !f.air && f.edge <= 0 && f.wait <= 0 && ddx < 1300;
          let h = hist.get(f);
          if (!h) { h = { x: f.x, y: f.y, t: 0 }; hist.set(f, h); }
          if (!eligible) { h.x = f.x; h.y = f.y; h.t = 0; continue; }
          h.t += 0.1;
          if (Math.hypot(f.x - h.x, f.y - h.y) > 10) { h.x = f.x; h.y = f.y; h.t = 0; continue; }
          if (h.t > 2.0) { stuck.push(f.t + '@' + Math.round(f.x) + ',' + Math.round(f.y)); h.t = 0; }
        }
      }
      __dg.input.setTouch(new Set());
      s.paused = false;
      return { level: s.level + 1, maxBusy, closeShare: +(closeFrames / samples).toFixed(3), stuck: stuck.slice(0, 4), nStuck: stuck.length, rangedNear, rangedTotal, flankFrames };
    }));
  }
  const busyBad = ai.filter((r) => r.maxBusy > 3);
  ok('at most 3 enemies attack at once in every level', busyBad.length === 0, busyBad.length ? JSON.stringify(busyBad.map((r) => 'L' + r.level + ':' + r.maxBusy)) : 'max ' + Math.max(...ai.map((r) => r.maxBusy)));
  const rNear = ai.reduce((a, r) => a + r.rangedNear, 0), rTot = ai.reduce((a, r) => a + r.rangedTotal, 0);
  ok('ranged enemies keep their distance from the player', rTot > 0 && rNear / rTot < 0.15, 'within 110px ' + rNear + ' of ' + rTot + ' samples');
  const pile = ai.filter((r) => r.closeShare > 0.08);
  ok('chasing walkers do not stack on top of each other', pile.length === 0, pile.length ? JSON.stringify(pile.map((r) => 'L' + r.level + ':' + r.closeShare)) : 'worst share ' + Math.max(...ai.map((r) => r.closeShare)));
  const stuckBad = ai.filter((r) => r.nStuck > 0);
  ok('no walking or chasing enemy makes near-zero progress for more than 2s in any level', stuckBad.length === 0, stuckBad.length ? JSON.stringify(stuckBad.map((r) => 'L' + r.level + ' ' + r.stuck.join(' '))) : '49 levels, 30s each');
  console.log('flank samples', ai.reduce((a, r) => a + r.flankFrames, 0));

  ok('no console errors', errs.length === 0, errs.join(' | ').slice(0, 500));
  await b.close();
  if (srv) { try { process.kill(-srv.pid); } catch (e) { } }
  console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
