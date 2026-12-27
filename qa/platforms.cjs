// Jumps onto every platform and across every gap in all 24 levels with the real physics and real button input.
// Usage: node qa/platforms.cjs [url]. Also used by verify.cjs.
async function audit(p) {
  const all = [];
  for (let lv = 0; lv < 24; lv++) {
    await p.evaluate((l) => { document.body.dataset.screen = 'play'; __dg.play().cp = -1; __dg.game.scene.start('play', { level: l }); }, lv);
    await p.waitForFunction((l) => __dg.play().level === l && __dg.play().clock > 0.05 && __dg.play().foes.length > 0, lv, { timeout: 60000 });
    all.push(await p.evaluate((lv) => {
      const s = __dg.play();
      s.paused = true;
      for (const f of s.foes) f.dead = true;
      s.boss = null;
      s.cp = 0;
      const q = s.p;
      const press = (...a) => __dg.input.setTouch(new Set(a));
      const land = () => { q.hp = 9999; q.inv = 9; for (const k of s.shots) k.life = 0; };
      // One try: stand at x on "from", jump with a quick two-frame tap, steer to "to". Returns true if standing on it for half a second.
      const hop = (from, to, x, dbl, on) => {
        q.x = x; q.y = from.y; q.vx = 0; q.vy = 0; q.ground = true; q.jumps = 0; q.coyote = 0.1; q.buf = 0;
        press(); s.step(1 / 60);
        // across a gap, landing on a platform on the way is fine: walk on from it
        const lo = to.a + on, hi = to.b - 26;
        const steer = () => (q.x < lo ? ['right'] : q.x > hi ? ['left'] : []);
        let second = false, still = 0;
        for (let i = 0; i < 260; i++) {
          land();
          const a = steer();
          if (i < 2) a.push('jump');
          if (dbl && !second && i > 4 && q.vy > -40) { second = i; }
          if (second && i - second < 2) a.push('jump');
          press(...a);
          s.step(1 / 60);
          if (q.ground && i > 4) { if (Math.abs(q.y - to.y) < 0.5 && q.x > to.a - 16 && q.x < to.b + 16) { if (++still > 30) { press(); return true; } } else if (!to.main || q.y > to.y) return false; }
          else if (still) return false;
          if (q.y > from.y + 420 && q.y > to.y + 60) return false;
        }
        return false;
      };
      const reach = (from, to) => {
        const near = Math.max(from.a + 20, Math.min(from.b - 20, (to.a + to.b) / 2));
        const xs = [near, Math.max(from.a + 20, to.a - 60), Math.min(from.b - 20, to.b + 60)].filter((x) => x >= from.a && x <= from.b);
        for (const dbl of [false, true]) for (const x of xs) for (const on of to.main ? [30, 150] : [26]) if (hop(from, to, x, dbl, on)) return dbl ? 2 : 1;
        return 0;
      };
      const main = s.slabs.filter((g) => g.main);
      const plats = s.slabs.filter((g) => !g.main);
      const bad = [];
      let single = 0, double = 0, rise = 0;
      for (let i = 1; i < main.length; i++) if (!reach(main[i - 1], main[i])) bad.push('gap to ' + main[i].a);
      const done = [...main];
      let todo = plats;
      for (let round = 0; round < 6 && todo.length; round++) {
        const next = [];
        for (const t of todo) {
          let best = 0, from = null;
          for (const f of done.filter((f) => f.b > t.a - 420 && f.a < t.b + 420).sort((m, n) => m.y - n.y)) { const r = reach(f, t); if (r && (!best || r < best)) { best = r; from = f; } if (best === 1) break; }
          if (best) { best === 1 ? single++ : double++; rise = Math.max(rise, from.y - t.y); done.push(t); } else next.push(t);
        }
        todo = next;
      }
      for (const t of todo) bad.push('platform ' + t.a + ',' + t.y);
      press();
      s.paused = false;
      return { level: lv + 1, name: s.L.name, plats: plats.length, single, double, rise, gaps: main.length - 1, bad };
    }, lv));
  }
  return all;
}
module.exports = { audit };
if (require.main === module) (async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  p.on('pageerror', (e) => console.log(e.stack));
  await p.goto(process.argv[2] || 'http://127.0.0.1:4179/');
  await p.waitForFunction(() => document.body.classList.contains('ready'));
  const r = await audit(p);
  for (const l of r) console.log(JSON.stringify(l));
  await b.close();
  process.exit(r.some((l) => l.bad.length) ? 1 : 0);
})();
