// Checks touch button layout, removal of left jump button, and Move Buttons edit mode.
// Usage: npm run build && node qa/verify-controls.cjs  (URL=... tests a live address)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const out = (f) => path.join(__dirname, f);
const errs = [];
let bad = 0;
const ok = (name, v, extra = '') => {
  console.log((v ? 'PASS ' : 'FAIL ') + name + (extra !== '' ? '  ' + extra : ''));
  if (!v) bad++;
};

(async () => {
  let srv;
  let url = process.env.URL;
  if (!url) {
    srv = spawn('npx', ['vite', 'preview', '--port', '4189', '--strictPort', '--host', '127.0.0.1'], {
      cwd: path.join(__dirname, '..'),
      detached: true,
    });
    url = 'http://127.0.0.1:4189/';
    await new Promise((r) => setTimeout(r, 2500));
  }

  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });

  const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36';
  const S = (p, f, a) => p.evaluate(f, a);
  const until = (p, f, a, t = 60000) => p.waitForFunction(f, a, { timeout: t, polling: 30 }).then(() => true, () => false);

  const overlaps = (p) => S(p, () => {
    const q = ['.vitals', '.tools', '.orbs', '#bossbar', '#prog', '[data-act=left]', '[data-act=right]', '.btn.fire', '.btn.wand', '.btn.jump'];
    const r = q.map((s) => [s, document.querySelector(s).getBoundingClientRect()]).filter((e) => e[1].width);
    const o = [];
    for (let i = 0; i < r.length; i++) {
      const [n, a] = r[i];
      if (a.left < -1 || a.top < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) o.push(n + ' off screen');
      for (let j = i + 1; j < r.length; j++) {
        const c = r[j][1];
        if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1) {
          o.push(n + ' x ' + r[j][0]);
        }
      }
    }
    return o;
  });

  const rect = (p, sel) => S(p, (q) => {
    const r = document.querySelector(q).getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), cx: Math.round(r.x + r.width / 2), cy: Math.round(r.y + r.height / 2) };
  }, sel);

  for (const [width, height] of [[844, 390], [915, 412]]) {
    console.log('Phone ' + width + 'x' + height);
    const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA });
    const p = await ctx.newPage();
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    p.on('pageerror', (e) => errs.push(e.stack));
    p.on('requestfailed', (r) => errs.push('request failed ' + r.url()));

    await p.goto(url);
    await p.waitForFunction(() => document.body.classList.contains('ready'));
    if (await p.isVisible('#splash')) {
      await p.touchscreen.tap(12, 12);
      await p.waitForSelector('#splash', { state: 'detached' });
    }

    // Title screen Move Buttons entry works
    ok('title has Move Buttons button', await p.isVisible('#tPads'));
    await p.tap('#tPads');
    ok('title opens edit controls mode', await until(p, () => document.body.dataset.screen === 'controls'));
    await p.tap('#cdone');
    ok('save from title returns to title', await until(p, () => document.body.dataset.screen === 'title'));

    // Enter level 1
    await p.tap('#start'); await p.waitForTimeout(80);
    await p.tap('#go'); await p.waitForTimeout(80);
    await p.tap('#go'); await p.waitForTimeout(80);
    await p.tap('#go');
    await until(p, () => document.body.dataset.screen === 'play' && __dg.play().clock > 0.3);
    await S(p, () => { document.querySelector('#toast').classList.remove('show'); });
    await p.waitForTimeout(200);

    // Check no left jump button
    const jumpInfo = await S(p, () => {
      const jumps = [...document.querySelectorAll('[data-act=jump]')];
      const left = document.querySelector('[data-act=left]').getBoundingClientRect();
      const j = jumps[0]?.getBoundingClientRect();
      return { count: jumps.length, hasJumpL: !!document.querySelector('.jumpL'), jumpCx: j ? Math.round(j.x + j.width / 2) : 0, leftCx: Math.round(left.x + left.width / 2), w: innerWidth };
    });
    ok('only one jump button, on the right side (no jump above d-pad)', jumpInfo.count === 1 && !jumpInfo.hasJumpL && jumpInfo.jumpCx > jumpInfo.w * 0.5, JSON.stringify(jumpInfo));
    ok('default layout has no HUD/button overlap', (await overlaps(p)).length === 0, (await overlaps(p)).join(', '));

    const defJump = await rect(p, '.btn.jump');
    const defFire = await rect(p, '.btn.fire');

    if (width === 844) {
      await p.screenshot({ path: out('phone-controls-default.png') });
    }

    // Open Pause -> Move buttons
    await p.tap('#bPause');
    await until(p, () => document.body.dataset.screen === 'pause');
    ok('pause menu has Move buttons', await p.isVisible('#editPads'));
    await p.tap('#editPads');
    ok('edit mode opens and game stays paused', await until(p, () => document.body.dataset.screen === 'controls' && __dg.play().paused));

    // Drag Jump button to a clearly new spot (middle-right, higher up) and make it 110%
    const cdp = await ctx.newCDPSession(p);
    const dragBtn = async (sel, toX, toY) => {
      const r = await rect(p, sel);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.cx, y: r.cy, id: 1 }] });
      const steps = 8;
      for (let i = 1; i <= steps; i++) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: r.cx + ((toX - r.cx) * i) / steps, y: r.cy + ((toY - r.cy) * i) / steps, id: 1 }],
        });
        await p.waitForTimeout(15);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await p.waitForTimeout(50);
    };

    const targetJumpX = Math.round(width * 0.62);
    const targetJumpY = Math.round(height * 0.65);
    await dragBtn('.btn.jump', targetJumpX, targetJumpY);
    await p.tap('#cplus');
    const movedJump = await rect(p, '.btn.jump');
    ok('dragging jump moves it and + resizes it', Math.abs(movedJump.cx - targetJumpX) < 12 && Math.abs(movedJump.cy - targetJumpY) < 12 && movedJump.w > defJump.w, JSON.stringify({ defJump, movedJump }));

    // Try dragging Fire off the bottom-right corner to verify clamping
    await dragBtn('.btn.fire', width + 100, height + 100);
    const clampedFire = await rect(p, '.btn.fire');
    ok('dragging past edge clamps button fully on screen', clampedFire.x + clampedFire.w <= width && clampedFire.y + clampedFire.h <= height, JSON.stringify(clampedFire));

    // Move Fire to a distinct reachable spot
    const targetFireX = Math.round(width * 0.90);
    const targetFireY = Math.round(height * 0.64);
    await dragBtn('.btn.fire', targetFireX, targetFireY);

    if (width === 844) {
      await p.screenshot({ path: out('phone-controls-edit.png') });
    }

    // Save -> Resume
    await p.tap('#cdone');
    ok('save returns to pause', await until(p, () => document.body.dataset.screen === 'pause'));
    await p.tap('#res');
    ok('resume returns to play', await until(p, () => document.body.dataset.screen === 'play' && !__dg.play().paused));

    // Test tapping moved Jump and Fire buttons
    const curJump = await rect(p, '.btn.jump');
    const curFire = await rect(p, '.btn.fire');
    const curRight = await rect(p, '[data-act=right]');
    const x0 = await S(p, () => __dg.play().p.x);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: curRight.cx, y: curRight.cy, id: 1 }, { x: curJump.cx, y: curJump.cy, id: 2 }],
    });
    ok('moved jump + right work together by touch', await until(p, (x) => !__dg.play().p.ground && __dg.play().p.x > x + 30, x0));
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: curRight.cx, y: curRight.cy, id: 1 }, { x: curFire.cx, y: curFire.cy, id: 2 }],
    });
    ok('moved fire throws orb by touch', await until(p, () => __dg.play().orbs.length > 0));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

    // Reload and verify layout persists
    await p.reload();
    await p.waitForFunction(() => document.body.classList.contains('ready'));
    if (await p.isVisible('#splash')) {
      await p.touchscreen.tap(12, 12);
      await p.waitForSelector('#splash', { state: 'detached' });
    }
    await p.tap('#resume'); await p.waitForTimeout(80);
    await p.tap('#go'); await p.waitForTimeout(80);
    await p.tap('#go');
    await until(p, () => document.body.dataset.screen === 'play' && __dg.play().clock > 0.3);
    const afterReloadJump = await rect(p, '.btn.jump');
    const afterReloadFire = await rect(p, '.btn.fire');
    ok('moved positions & size persist across reload', Math.abs(afterReloadJump.cx - curJump.cx) <= 2 && Math.abs(afterReloadJump.cy - curJump.cy) <= 2 && afterReloadJump.w === curJump.w && Math.abs(afterReloadFire.cx - curFire.cx) <= 2, JSON.stringify({ afterReloadJump, curJump }));

    // Open Edit Controls -> Reset -> Save -> verify defaults restored
    await p.tap('#bPause');
    await until(p, () => document.body.dataset.screen === 'pause');
    await p.tap('#editPads');
    await until(p, () => document.body.dataset.screen === 'controls');
    await p.tap('#creset');
    await p.tap('#cdone');
    await until(p, () => document.body.dataset.screen === 'pause');
    await p.tap('#res');
    await until(p, () => document.body.dataset.screen === 'play');
    const resetJump = await rect(p, '.btn.jump');
    const resetFire = await rect(p, '.btn.fire');
    ok('reset restores default positions & sizes', Math.abs(resetJump.cx - defJump.cx) <= 2 && Math.abs(resetJump.cy - defJump.cy) <= 2 && resetJump.w === defJump.w && Math.abs(resetFire.cx - defFire.cx) <= 2 && Math.abs(resetFire.cy - defFire.cy) <= 2, JSON.stringify({ resetJump, defJump }));

    await ctx.close();
  }

  ok('no console or page errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  await b.close();
  if (srv) try { process.kill(-srv.pid); } catch { /* already gone */ }
  console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
