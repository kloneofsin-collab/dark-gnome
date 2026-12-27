// Dev aid: node qa/look.cjs <url> <outDir> [levels 1-24, comma separated] [x fractions]
const { chromium } = require('playwright');
(async () => {
  const [, , url, dir, which = '1,5,9,13,17,21', at = '0.15,0.5,0.8'] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
  p.on('pageerror', (e) => console.log(e.stack));
  await p.goto(url);
  await p.waitForFunction(() => document.body.classList.contains('ready'));
  for (const l of which.split(',').map(Number)) {
    for (const f of at.split(',').map(Number)) {
      await p.evaluate((l) => { document.body.dataset.screen = 'play'; __dg.play().cp = -1; __dg.game.scene.start('play', { level: l - 1 }); }, l);
      await p.waitForFunction((l) => __dg.play().level === l - 1 && __dg.play().clock > 0.1 && __dg.play().clock < 5, l, { timeout: 60000 });
      await p.evaluate((f) => { const s = __dg.play(); let x = s.L.length * f; const g = s.L.ground.find((g) => g[1] > x + 60) || s.L.ground[s.L.ground.length - 1]; x = Math.max(g[0] + 60, Math.min(x, g[1] - 60)); s.p.x = x; s.p.y = g[2] - 4; s.p.inv = 999; s.paused = true; __dg.input.clear(); for (let i = 0; i < 90; i++) s.step(1 / 60); s.paused = false; }, f);
      await p.waitForTimeout(700);
      await p.screenshot({ path: dir + '/l' + l + '_' + Math.round(f * 100) + '.png' });
    }
  }
  await b.close();
})();
