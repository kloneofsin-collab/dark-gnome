// Checks that recorded music files play for the title, every world and the bosses.
// Usage: npm run build && node qa/verify-music.cjs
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
    srv = spawn('npx', ['vite', 'preview', '--port', '4189', '--strictPort', '--host', '127.0.0.1'], { cwd: path.join(__dirname, '..'), detached: true });
    url = 'http://127.0.0.1:4189/';
    await new Promise((r) => setTimeout(r, 2500));
  }
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const p = await c.newPage();
  p.setDefaultTimeout(60000);
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('pageerror', (e) => errs.push(e.stack));
  p.on('requestfailed', (r) => errs.push('request failed ' + r.url()));
  const musicResponses = [];
  p.on('response', (r) => { if (r.url().includes('/music/')) musicResponses.push(r.url().split('/').pop() + ' ' + r.status()); });
  await p.goto(url);
  await p.waitForFunction(() => document.body.classList.contains('ready'));
  if (await p.locator('#splash').count() && await p.isVisible('#splash')) {
    await p.touchscreen.tap(12, 12);
    await p.waitForSelector('#splash', { state: 'detached' });
  }
  const state = () => p.evaluate(() => ({ track: __dg.audio.track, source: __dg.audio.musicSource, playing: __dg.audio.musicPlaying, running: __dg.audio.running, musicOn: __dg.audio.musicOn }));
  const waitTrack = (id) => p.waitForFunction((id) => __dg.audio.track === id && __dg.audio.musicSource === 'file' && __dg.audio.musicPlaying, id, { timeout: 20000 }).then(() => true, () => false);

  ok('title plays its recorded track', await waitTrack('title'), JSON.stringify(await state()));

  // Credits from the title screen.
  await p.click('#tCredits');
  await p.waitForFunction(() => document.body.dataset.screen === 'credits');
  const cred = await p.evaluate(() => ({ items: document.querySelectorAll('#credits .clist li').length, links: [...document.querySelectorAll('#credits a')].length, text: document.querySelector('#credits').textContent }));
  ok('credits screen lists all 17 tracks with links', cred.items === 17 && cred.links === 34 && cred.text.includes('Kevin MacLeod (incompetech.com)') && cred.text.includes('CC0'), JSON.stringify({ items: cred.items, links: cred.links }));
  await p.screenshot({ path: out('credits.png') });
  await p.click('#cclose');
  await p.waitForFunction(() => document.body.dataset.screen === 'title');
  ok('closing credits returns to the title screen', await p.isVisible('#title'));

  const startLevel = async (level) => {
    await p.evaluate((l) => { document.body.dataset.screen = 'play'; __dg.play().cp = -1; __dg.game.scene.start('play', { level: l }); }, level);
    await p.waitForFunction((l) => __dg.play().level === l && __dg.play().clock > 0.05, level, { timeout: 60000 });
  };
  const cases = [[0, 'forest'], [4, 'caves'], [8, 'swamps'], [12, 'fairy'], [16, 'village'], [20, 'castle'], [24, 'trolls'], [29, 'orcs'], [34, 'elves'], [39, 'dwarves'], [44, 'mancastle'], [3, 'miniboss'], [28, 'miniboss'], [46, 'miniboss'], [23, 'king'], [48, 'manking']];
  for (const [level, track] of cases) {
    await startLevel(level);
    ok('level ' + (level + 1) + ' plays recorded ' + track, await waitTrack(track), JSON.stringify(await state()));
  }

  for (const id of ['victory', 'defeat']) {
    await p.evaluate((id) => __dg.audio.scene(id), id);
    ok(id + ' sting plays its recorded track', await waitTrack(id), JSON.stringify(await state()));
  }

  // Music toggle in the pause menu.
  await startLevel(0);
  await waitTrack('forest');
  await p.evaluate(() => __dg.audio.scene('forest'));
  await p.click('#bPause');
  await p.waitForFunction(() => document.body.dataset.screen === 'pause');
  const label0 = await p.textContent('#music');
  await p.click('#music');
  const off = await p.evaluate(() => ({ on: __dg.audio.musicOn, saved: localStorage.getItem('dark-gnome-music'), label: document.querySelector('#music').textContent }));
  await p.click('#music');
  const on = await p.evaluate(() => ({ on: __dg.audio.musicOn, saved: localStorage.getItem('dark-gnome-music'), label: document.querySelector('#music').textContent }));
  ok('Music toggle turns music off and on and saves the choice', label0.includes('On') && !off.on && off.saved === '0' && off.label.includes('Off') && on.on && on.saved === '1' && on.label.includes('On'), JSON.stringify({ label0, off, on }));
  await p.click('#pCredits');
  const pc = await p.evaluate(() => document.body.dataset.screen);
  await p.click('#cclose');
  const backTo = await p.evaluate(() => document.body.dataset.screen);
  ok('credits open from the pause menu and return to pause', pc === 'credits' && backTo === 'pause', pc + ' -> ' + backTo);
  const after = await state();
  ok('music still the recorded forest track after toggling', after.track === 'forest' && after.source === 'file', JSON.stringify(after));

  console.log('music responses: ' + [...new Set(musicResponses)].join(', '));
  ok('no console errors', errs.length === 0, errs.join(' | ').slice(0, 500));
  await b.close();
  
  console.log(bad ? bad + ' FAILED' : 'ALL PASSED');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
