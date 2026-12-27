const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ channel: process.env.CH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const logs = [];
  const mk = async (o) => { const c = await b.newContext(o); const p = await c.newPage(); p.on('console', m => m.type()==='error' && logs.push(m.text())); p.on('pageerror', e => logs.push('PE ' + e.stack)); await p.goto('http://127.0.0.1:4179/'); await p.waitForFunction(() => document.body.classList.contains('ready')); return p; };
  const p = await mk({ viewport: { width: 1280, height: 720 } });
  await p.waitForTimeout(500);
  await p.screenshot({ path: '/tmp/dg/title.png' });
  for (let i = 0; i < 4; i++) {
    await p.evaluate((i) => { __dg.ui.init; document.body.dataset.screen='play'; __dg.game.scene.start('play', { level: i }); }, i);
    await p.waitForTimeout(1500);
    await p.evaluate((i) => { const s = __dg.play(); if(i<3){s.p.x = [1700,1500,1500][i]; s.p.y = 600;} s.p.inv = 99; }, i);
    await p.waitForTimeout(1300);
    await p.screenshot({ path: '/tmp/dg/l' + (i+1) + '.png' });
  }
  // contact sheet
  const url = await p.evaluate(() => { const T = __dg.game.textures; const keys = ['player','scout','sprite','golem','archer','warden','guard','shield','mage','boss','bossRage']; const c = document.createElement('canvas'); c.width = 1800; c.height = 1500; const x = c.getContext('2d'); x.fillStyle = '#3c4a5c'; x.fillRect(0,0,1800,1500); let px=0,py=0;
    for (const k of keys) { if(!T.exists(k)) continue; for (const f of (k==='player'?['idle0','run2','idleC','idleW','jump','hurt']:k.startsWith('boss')?['walk0','wind','hit','stone']:['walk0','wind','hit','stone'])) { const fr = T.getFrame(k,f); const s=k==='player'?1:k.startsWith('boss')?.5:.75; if(px+fr.width*s>1800){px=0;py+=k.startsWith('boss')?335:(k==='scout'?320:215);} x.drawImage(fr.source.image, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, px, py, fr.cutWidth*s, fr.cutHeight*s); px += fr.cutWidth*s; } } return c.toDataURL('image/png'); });
  require('fs').writeFileSync('/tmp/dg/sheet.png', Buffer.from(url.split(',')[1], 'base64'));
  console.log(logs.join('\n') || 'clean');
  await b.close();
})();
