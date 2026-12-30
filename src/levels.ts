import type { FoeType, LevelDef } from './data';

/**
 * Each level is a hand-written route. Offsets are measured from the start of the current stretch.
 *   g900 solid ground   d500 deck, b400 bridge (both can be jumped up through)   _170 gap   u70 / n70 step up / down
 *   p300:130:200 platform (offset : height above the stretch : width)
 *   scout@600 enemy on the stretch   scout^ enemy on the last platform   bat@400:210 flyer at a height
 *   * shards on the last platform   *@400 shards on the stretch   + heart on the last platform
 *   c@200 rune stone   t@300:110 thorns
 */
function route(name: string, place: string, src: string): LevelDef {
  const L: LevelDef = { name, place, length: 0, ground: [], plats: [], foes: [], shards: [], hearts: [], checkpoints: [], thorns: [], exit: -1 };
  let x = 0;
  let y = 760;
  let sx = 0;
  let pl: [number, number, number] = [0, 0, 0];
  for (const t of src.trim().split(/\s+/)) {
    const n = Number(t.slice(1));
    const at = t.match(/^([a-z]+)@(\d+)(?::(\d+))?$/);
    if (/^[gdb]\d+$/.test(t)) {
      sx = x;
      L.ground.push(t[0] === 'g' ? [x, x + n, y] : [x, x + n, y, t[0] === 'd' ? 'deck' : 'bridge']);
      x += n;
    } else if (/^_\d+$/.test(t)) x += n;
    else if (/^u\d+$/.test(t)) y -= n;
    else if (/^n\d+$/.test(t)) y += n;
    else if (/^p-?\d+:/.test(t)) {
      const [o, h, pw] = t.slice(1).split(':').map(Number);
      pl = [sx + o, L.ground[L.ground.length - 1][2] - h, pw];
      L.plats.push(pl);
    } else if (t === '*') L.shards.push([pl[0] + pl[2] / 2 - 51, pl[1] - 40, 4]);
    else if (t.startsWith('*@')) L.shards.push([sx + Number(t.slice(2)), L.ground[L.ground.length - 1][2] - 45, 4]);
    else if (t === '+') L.hearts.push([pl[0] + pl[2] / 2, pl[1] - 12]);
    else if (t.endsWith('^')) L.foes.push([t.slice(0, -1) as FoeType, pl[0] + pl[2] / 2, pl[1]]);
    else if (at) {
      const gy = L.ground[L.ground.length - 1][2];
      if (at[1] === 'c') L.checkpoints.push(sx + Number(at[2]));
      else if (at[1] === 't') L.thorns.push([sx + Number(at[2]), Number(at[3]), gy]);
      else L.foes.push([at[1] as FoeType, sx + Number(at[2]), at[3] ? gy - Number(at[3]) : undefined]);
    } else throw new Error(name + ': ' + t);
  }
  L.length = x;
  L.exit = x - 200;
  return L;
}

function arena(name: string, place: string, boss: FoeType, plats: [number, number, number][], kind?: 'deck'): LevelDef {
  return {
    name, place, length: 1900, ground: [kind ? [0, 1900, 760, kind] : [0, 1900, 760]], plats, foes: [[boss, 1330]],
    shards: plats.map(([x, y, pw]) => [x + pw / 2 - 51, y - 40, 4]), hearts: [[plats[plats.length - 1][0] + 40, plats[plats.length - 1][1] - 12]], checkpoints: [], thorns: [], exit: -1,
  };
}


/** Raise a whole level so its lowest floor stays inside the phone-landscape view. */
function lift(L: LevelDef, dy: number): LevelDef {
  for (const g of L.ground) g[2] -= dy;
  for (const q of L.plats) q[1] -= dy;
  for (const f of L.foes) if (f[2] != null) f[2] -= dy;
  for (const q of L.shards) q[1] -= dy;
  for (const q of L.hearts) q[1] -= dy;
  for (const q of L.thorns) q[2] -= dy;
  return L;
}


/**
 * Spread encounters: no two spawns within 132px, none on the opening stretch or beside a checkpoint,
 * and no long empty run. Enemies keep their kind of perch (ground, platform, or air) and move to
 * the valid spot that leaves the most room around them, preferring to stay near where they were.
 */
function spaceFoes(L: LevelDef): LevelDef {
  type Kind = 'ground' | 'plat' | 'fly';
  const floor = (x: number): number => {
    let best = 9999;
    for (const g of L.ground) if (x >= g[0] && x <= g[1]) best = Math.min(best, g[2]);
    if (best < 9000) return best;
    let near = L.ground[0];
    for (const g of L.ground) if (Math.abs((g[0] + g[1]) / 2 - x) < Math.abs((near[0] + near[1]) / 2 - x)) near = g;
    return near[2];
  };
  const fy = (f: [FoeType, number, number?]): number => f[2] ?? floor(f[1]);
  const kindOf = (f: [FoeType, number, number?]): Kind => {
    if (f[2] == null) return 'ground';
    const pl = L.plats.find((q) => f[1] >= q[0] && f[1] <= q[0] + q[2] && Math.abs(f[2]! - q[1]) < 3);
    return pl ? 'plat' : 'fly';
  };
  const kinds: Kind[] = L.foes.map(kindOf);
  const slots = (kind: Kind): { x: number; y?: number }[] => {
    const out: { x: number; y?: number }[] = [];
    if (kind === 'ground') {
      for (const g of L.ground) for (let x = g[0] + 40; x <= g[1] - 40; x += 10) {
        if (L.thorns.some(([tx, tw, ty]) => x > tx - 30 && x < tx + tw + 30 && Math.abs(ty - g[2]) < 2)) continue;
        out.push({ x });
      }
    } else if (kind === 'plat') {
      for (const q of L.plats) for (let x = q[0] + 24; x <= q[0] + q[2] - 24; x += 10) out.push({ x, y: q[1] });
    } else {
      for (let x = 80; x <= L.length - 120; x += 10) out.push({ x });
    }
    return out;
  };
  const MIN = 124;
  const zone = (x: number): boolean => x < 1220 || L.checkpoints.some((c) => Math.abs(x - c) < 290);
  const sep = (i: number, x: number, y: number): number => {
    let m = 1e9;
    for (let k = 0; k < L.foes.length; k++) {
      if (k === i) continue;
      m = Math.min(m, Math.hypot(L.foes[k][1] - x, fy(L.foes[k]) - y));
    }
    return m;
  };
  const move = (i: number, force: boolean): boolean => {
    const f = L.foes[i];
    const y0 = fy(f);
    let best: { x: number; y?: number } | null = null;
    let score = -1e9;
    for (const c of slots(kinds[i])) {
      if (zone(c.x)) continue;
      const y = kinds[i] === 'plat' && c.y != null ? c.y : kinds[i] === 'fly' ? y0 : floor(c.x);
      const d = sep(i, c.x, y);
      if (d < MIN) continue;
      const sc = Math.min(d, 420) - Math.abs(c.x - f[1]) * 0.15 - Math.abs(y - y0) * 0.05;
      if (sc > score) { score = sc; best = c; }
    }
    if (!best && (kinds[i] === 'plat' || kinds[i] === 'ground')) {
      // no room left on this kind of perch: step onto the other kind
      const alt: Kind = kinds[i] === 'plat' ? 'ground' : 'plat';
      for (const c of slots(alt)) {
        if (zone(c.x)) continue;
        const y = alt === 'plat' && c.y != null ? c.y : floor(c.x);
        const d = sep(i, c.x, y);
        if (d < MIN) continue;
        const sc = Math.min(d, 420) - Math.abs(c.x - f[1]) * 0.15;
        if (sc > score) { score = sc; best = { x: c.x, y: alt === 'plat' ? c.y : undefined }; }
      }
      if (best) {
        kinds[i] = alt;
        f[1] = best.x;
        if (alt === 'plat') f[2] = best.y;
        else delete f[2];
        return true;
      }
    }
    if (!best) return false;
    if (!force && Math.abs(best.x - f[1]) < 1) return false;
    f[1] = best.x;
    if (kinds[i] === 'plat' && best.y != null) f[2] = best.y;
    return true;
  };

  for (let pass = 0; pass < 12; pass++) {
    let changed = false;
    for (let i = 0; i < L.foes.length; i++) {
      const f = L.foes[i];
      const close = L.foes.some((_, k) => k !== i && Math.hypot(L.foes[k][1] - f[1], fy(L.foes[k]) - fy(f)) < MIN);
      if ((zone(f[1]) || close) && move(i, true)) changed = true;
    }
    if (!changed) break;
  }

  // leftovers: move a blocking neighbour out of the way, then place the stuck enemy
  const snapshot = (): { f: [FoeType, number, number?][]; k: Kind[] } => ({ f: L.foes.map((f) => [...f] as [FoeType, number, number?]), k: [...kinds] });
  const restore = (s0: { f: [FoeType, number, number?][]; k: Kind[] }): void => { s0.f.forEach((f, i) => { L.foes[i] = [...f] as [FoeType, number, number?]; }); s0.k.forEach((k, i) => { kinds[i] = k; }); };
  const problems = (): number => L.foes.filter((_, i) => zone(L.foes[i][1]) || L.foes.some((__, k) => k !== i && Math.hypot(L.foes[k][1] - L.foes[i][1], fy(L.foes[k]) - fy(L.foes[i])) < MIN)).length;
  const violating = (i: number): boolean => zone(L.foes[i][1]) || L.foes.some((_, k) => k !== i && Math.hypot(L.foes[k][1] - L.foes[i][1], fy(L.foes[k]) - fy(L.foes[i])) < MIN);
  for (let round = 0; round < 6; round++) {
    const stuck = L.foes.findIndex((_, i) => violating(i));
    if (stuck < 0) break;
    let solved = false;
    for (let j = 0; j < L.foes.length && !solved; j++) {
      if (j === stuck) continue;
      const snap = snapshot();
      const beforeCount = problems();
      move(j, true);
      if (violating(stuck)) move(stuck, true);
      if (problems() < beforeCount) solved = true;
      else restore(snap);
    }
    if (!solved) break;
  }

  // long empty runs between enemies, ignoring the deliberate quiet at the start and around checkpoints
  const emptyGap = (): { gap: number; at: number } => {
    const xs = L.foes.map((f) => f[1]).sort((a, b) => a - b);
    let gap = 0;
    let at = 0;
    for (let k = 1; k < xs.length; k++) {
      const mid = (xs[k] + xs[k - 1]) / 2;
      if (L.checkpoints.some((c) => mid > c - 520 && mid < c + 520)) continue;
      if (xs[k] - xs[k - 1] > gap) { gap = xs[k] - xs[k - 1]; at = mid; }
    }
    const tail = L.exit - xs[xs.length - 1];
    if (tail > gap) { gap = tail; at = (L.exit + xs[xs.length - 1]) / 2; }
    return { gap, at };
  };
  for (let pass = 0; pass < 8; pass++) {
    const { gap, at } = emptyGap();
    if (gap <= 760) break;
    let bestI = -1;
    let bestD = 1e9;
    for (let i = 0; i < L.foes.length; i++) {
      const d = Math.abs(L.foes[i][1] - at);
      if (d < bestD) { bestD = d; bestI = i; }
    }
    if (bestI < 0) break;
    const before = [...L.foes[bestI]] as [FoeType, number, number?];
    const kind = kinds[bestI];
    let pick: { x: number; y?: number } | null = null;
    let pd = 1e9;
    for (const c of slots(kind)) {
      if (zone(c.x)) continue;
      const y = kind === 'plat' && c.y != null ? c.y : kind === 'fly' ? fy(L.foes[bestI]) : floor(c.x);
      const ox = L.foes[bestI][1];
      const oy = L.foes[bestI][2];
      L.foes[bestI][1] = c.x;
      if (kind === 'plat' && c.y != null) L.foes[bestI][2] = c.y;
      const ok = sep(bestI, c.x, y) >= MIN;
      L.foes[bestI][1] = ox;
      L.foes[bestI][2] = oy;
      if (!ok) continue;
      const d = Math.abs(c.x - at);
      if (d < pd) { pd = d; pick = c; }
    }
    if (!pick || pd > 180) break;
    L.foes[bestI][1] = pick.x;
    if (kind === 'plat' && pick.y != null) L.foes[bestI][2] = pick.y;
    const after = emptyGap().gap;
    if (after >= gap - 10) { L.foes[bestI] = before; break; }
  }
  return L;
}

export const LEVELS: LevelDef[] = [
  // ---- World 1: Dark Forest. Rolling floor, root stairways, hollow logs, a climb into the canopy and back down. ----
  route('The Whispering Mire', 'Dark forest outskirts', [
    'g900 p420:120:210 * scout@640 p700:230:180 *',
    'u50 g420 scout@240 _150 g520 sprite@60:220 p160:125:200 * scout@360',
    'u60 g380 scout@220 u60 g420 p120:130:190 scout^ * _170 n120 g760 c@100 scout@260 p300:130:200 sprite@440:270 p540:250:190 * +',
    'u70 g460 scout@260 _160 g520 p140:125:200 scout^ * n70 g1100 p260:125:210 scout@220 p540:240:190 * sprite@460:290 scout@620 scout@860',
    '_170 u60 g620 c@110 p220:125:200 scout^ * scout@420 n60 g560 p180:125:200 + sprite@120:280 scout@380',
    '_170 g1100 p240:125:210 * scout@320 scout@520 scout@760 scout@940',
  ].join(' ')),
  route('Hollowroot Thicket', 'The deep, haunted woods', [
    'g820 p380:125:200 * scout@560 archer@740 _150 u70 g520 p160:125:200 archer^ * golem@360',
    'u70 g400 sprite@80:240 archer@280 _160 n140 g700 p200:125:200 * warden@320 p460:245:190 + scout@560',
    '_170 u60 g460 c@90 archer@240 golem@360 u80 g380 sprite@60:250 archer@260 _170 n140 g900 sprite@0:300 p240:130:200 warden@340 p520:245:200 archer^ * golem@740',
    'u80 g440 c@80 sprite@80:250 archer@320 _170 n80 g1200 p260:125:200 + warden@320 p540:245:190 archer^ * golem@620 warden@820',
    '_170 u70 g600 c@90 sprite@0:260 p240:125:200 archer^ * golem@440 u70 g380 archer@260 _170 n140 g1300 warden@300 p250:125:210 + p530:245:200 archer^ * golem@540 scout@760 golem@900',
  ].join(' ')),
  route('The Bone Road', 'Where the wardens bury their dead', [
    'g700 p240:125:190 * scout@400 warden@580 _160 u60 g420 p90:130:200 archer^ golem@300 _170 g640 c@90 scout@260 p280:130:190 sprite@400:300 warden@520',
    'u70 g420 p120:130:200 * archer@320 u70 g400 golem@260 _180 n140 g420 sprite@100:220 scout@260',
    '_180 p420:110:170 * g860 c@80 p240:130:190 archer^ p500:250:190 * + golem@440 warden@640 scout@760',
    '_180 u70 g360 scout@180 archer@280 u70 g340 p80:130:180 * warden@240 _180 n140 g1250 c@90 golem@320 p330:130:200 archer^ p600:250:200 * sprite@700:300 golem@660 warden@820 scout@940',
  ].join(' ')),
  arena('The Warden\'s Clearing', 'Mini-boss: Sir Brambleiron', 'boss', [[330, 630, 210], [1360, 630, 210], [845, 545, 210]]),

  // ---- World 2: Dark Caves. A descent under the roots, cavern shelves, stone bridges over chasms, a climb out. ----
  lift(route('Crystal Descent', 'The first dark below the roots', [
    'g640 p280:125:190 * bat@480:220 crawler@540 n70 g420 bat@180:230 crawler@320 n70 g520 crawler@240',
    '_170 g620 p160:130:190 * lurker@380 bat@500:250 _180 p640:120:170 * n60 g680 c@90 crawler@280 p260:130:190 p500:250:190 * + bat@420:300 crawler@560',
    'u80 g420 lurker@260 _190 p430:115:180 * g380 bat@180:230 crawler@280 _170 n80 g820 c@90 p240:130:200 crawler^ lurker@420 p520:250:190 * bat@650:250 crawler@700',
    '_180 u60 g420 t@180:90 crawler@340 _180 n60 g1150 p250:130:200 + bat@420:240 lurker@450 p520:250:200 * crawler@650 bat@700:300 lurker@830',
  ].join(' ')), 200),
  route('The Echoing Galleries', 'Ledge above ledge above ledge', [
    'g760 p220:130:200 * p470:255:200 bat@560:340 crawler@560 p170:380:190 * + lurker@660',
    '_190 p800:125:180 u60 g480 crawler@250 p140:130:200 crawler^ p380:255:180 * bat@240:320 _200 p500:125:190 * n60 g880 c@90 lurker@320 p250:130:200 p490:255:200 crawler^ p730:380:180 * bat@610:260 crawler@730',
    'u80 g360 bat@170:240 u80 g360 lurker@220 _190 p370:105:180 * n160 g600 c@80 t@240:100 p210:130:180 crawler@460 bat@400:260',
    '_180 p590:125:180 g1400 crawler@280 p240:130:200 * p500:255:210 crawler^ + p780:130:200 lurker@520 bat@700:310 crawler@800 lurker@980 bat@1050:240',
  ].join(' ')),
  route('Lurker Deep', 'Not every stone is asleep', [
    'g720 lurker@420 p200:130:190 * t@540:90 bat@620:230 _180 u70 g360 lurker@230 u70 g360 p70:130:200 crawler^ bat@150:280 lurker@260',
    '_200 p370:-10:190 * n140 g880 c@90 t@240:110 p210:130:190 crawler@430 p450:250:190 * + lurker@590 bat@600:280 crawler@760',
    '_180 g460 lurker@180 crawler@330 _180 u80 g540 c@80 p150:130:200 * t@200:100 bat@330:230 lurker@430 n80 g500 crawler@180 crawler@340',
    '_210 p500:115:200 * bat@600:230 u50 g420 lurker@250 _190 n50 g1300 c@80 p240:130:200 crawler^ t@500:120 p490:140:180 p740:255:200 * + lurker@760 bat@800:300 crawler@900 lurker@1000',
  ].join(' ')),
  arena('Gloomfang\'s Den', 'Mini-boss: Gloomfang', 'troll', [[250, 630, 190], [560, 520, 190], [1150, 520, 190], [1460, 630, 190]]),

  // ---- World 3: Dark Swamps. Boardwalks and rope-hung plank bridges over the mire, hummocks between them. ----
  route('Bogwater Boardwalk', 'Planks laid by drowned men', [
    'g600 p240:125:190 * toad@460 _150 d400 toad@250 _150 b420 stalker@240 p90:130:200 *',
    '_160 b500 sprite@250:200 toad@380 _140 g700 c@90 stalker@320 p250:130:200 witch^ + p500:250:180 * toad@560',
    '_160 u60 d360 witch@240 _160 u50 d340 p80:130:200 * toad@220 _170 n110 g640 c@80 stalker@270 toad@400 p220:130:200 archer^ stalker@530',
    '_160 b460 sprite@220:210 toad@300 _160 g1100 stalker@280 p250:130:200 * witch@460 p510:250:200 + toad@600 stalker@760 witch@840',
  ].join(' ')),
  route('Witchlight Fen', 'Green lamps no one lit', [
    'g680 p220:125:200 * witch@470 toad@590 _180 u40 d320 toad@180 _180 u40 d320 witch@210 _180 u40 d320 p60:130:200 * stalker@210',
    '_190 n120 g740 c@90 witch@330 p230:130:200 toad^ p490:250:190 * + stalker@520 toad@640 _170 b540 sprite@180:210 toad@250 sprite@410:250',
    '_170 g520 stalker@200 p150:130:200 witch^ toad@400 _190 p500:115:180 * g460 c@80 stalker@230 witch@360 _170 b420 toad@220',
    '_170 g1150 toad@260 p230:130:210 * stalker@420 p520:250:200 witch^ + toad@650 stalker@760 sprite@700:310 witch@900',
  ].join(' ')),
  route('The Drowned Cypress', 'Roots thick as houses', [
    'g600 p200:125:190 * stalker@450 u80 g380 witch@240 u80 g360 p80:130:200 toad^ * stalker@250 _190 n50 d340 toad@190',
    '_190 n50 d340 witch@200 p80:130:190 * _180 n60 g820 c@90 t@230:100 stalker@420 p250:130:200 p490:250:200 witch^ + toad@560 stalker@720',
    '_170 b480 sprite@160:230 toad@240 sprite@380:200 _170 u60 g440 c@80 witch@210 stalker@350 _190 p450:105:180 * d380 toad@200 _180 n60 g1240 stalker@260 p240:130:200 toad^ witch@420 p500:250:210 * + p780:130:200 witch^ t@600:110 stalker@800 toad@930 stalker@1020',
  ].join(' ')),
  arena('Muckroot\'s Pool', 'Mini-boss: Bogmother Muckroot', 'bogmother', [[200, 640, 230], [830, 610, 240], [1470, 640, 230]]),

  // ---- World 4: Deadly Fairy Forest. Toadstool caps, twisted branches, vine bridges, high and low paths through the thorns. ----
  route('Petalfall', 'It is only beautiful from a distance', [
    'g700 p230:125:190 * thorn@420:210 pixie@590:250 _160 g420 lancer@260 p90:130:200 * _170 u60 g480 t@180:100 thorn@300:230 lancer@390',
    '_180 p480:115:170 * n60 g740 c@90 pixie@330:260 p240:130:200 lancer^ p490:250:200 * + thorn@520:200 lancer@620',
    'u80 g380 pixie@200:240 u70 g360 lancer@230 _190 p370:90:180 * n150 g700 c@90 t@250:110 thorn@380:220 p300:130:190 pixie@520:280 lancer@580',
    '_180 g1120 lancer@270 p240:130:200 * thorn@420:220 p500:250:200 lancer^ + pixie@640:300 thorn@760:200 lancer@820',
  ].join(' ')),
  route('The Thorn Maze', 'Every path bites', [
    'g740 t@270:120 p230:125:200 * thorn@450:200 lancer@610 _170 u70 g500 t@170:90 p130:130:180 lancer^ pixie@360:260 t@380:80 _190 p490:115:180 * u60 g380 lancer@240 thorn@180:240',
    '_190 n130 g840 c@80 t@220:120 p200:130:200 p430:250:200 * + pixie@400:330 t@500:120 lancer@700 thorn@640:210',
    '_180 g420 lancer@240 pixie@300:240 _180 u80 g460 c@70 t@180:110 p160:130:180 * lancer@370 _190 n80 g440 thorn@200:220 lancer@310',
    '_180 g1200 t@230:120 p210:130:200 lancer^ pixie@420:270 p460:250:200 * p710:130:200 + t@600:130 thorn@760:220 lancer@860 pixie@900:270 lancer@980',
  ].join(' ')),
  route('Lantern Revel', 'The fair folk dance on graves', [
    'g620 witch@450 p210:125:200 pixie@380:270 * _170 b340 lancer@210 _170 u60 b340 pixie@200:230 thorn@280:200 _170 u60 d360 p80:130:200 lancer^ *',
    '_190 n120 g800 c@90 lancer@320 p240:130:200 witch^ p500:250:200 * + pixie@480:320 thorn@560:210 lancer@680 _170 b520 thorn@180:210 pixie@300:250 thorn@430:210',
    '_170 u50 g520 c@80 t@210:100 lancer@390 pixie@330:240 p190:130:180 * n50 g420 witch@210 lancer@320 _190 p430:125:180 * g1180 pixie@280:240 p250:130:200 lancer^ p520:250:210 witch^ + thorn@520:200 lancer@620 t@740:110 p720:130:190 * pixie@820:260 lancer@950',
  ].join(' ')),
  arena('The Queen\'s Bower', 'Mini-boss: Queen Nightbloom', 'nightbloom', [[230, 620, 200], [540, 500, 200], [850, 620, 200], [1160, 500, 200], [1470, 620, 200]]),

  // ---- World 5: Gnome Kingdom tree houses. Decks and porches joined by rope bridges, upper walkways between the crowns. ----
  route('Lowbranch Landing', 'First doors of the Gnome Kingdom', [
    'g540 p210:125:200 * rscout@420 u60 d500 rscout@300 canopy@420 b440 rscout@220 d540 p160:130:200 canopy^ * guard@400',
    '_170 d440 c@80 rscout@230 guard@340 b460 canopy@330 d540 p180:130:200 * + shield@330 rscout@470',
    '_170 u60 d420 canopy@280 b420 rscout@140 rscout@300 d520 c@80 p180:130:200 canopy^ guard@390 _170 n60 d440 shield@260 p110:130:200 * b440 rscout@220 d860 guard@270 p260:130:210 + canopy^ rscout@430 guard@560',
  ].join(' ')),
  route('The Rope Road', 'A hundred bridges, one way in', [
    'd600 rscout@400 p200:125:200 * canopy@520 b520 rscout@200 guard@380 d440 canopy@300 p90:130:200 * _170 u70 b400 rscout@210',
    '_170 d520 c@80 p170:130:200 canopy^ p380:250:190 * + shield@330 b480 guard@240 rscout@390 _170 n70 d420 mage@270 _190 p430:100:180 * d380 rscout@200',
    'b540 canopy@200 guard@420 u70 d480 c@80 shield@300 p160:130:200 canopy^ * _180 u50 b440 rscout@240 _180 n120 d960 guard@260 p240:130:200 mage^ p500:250:200 * + canopy@430 shield@560 rscout@680',
  ].join(' ')),
  route('Canopy Market', 'The kingdom sells acorns and arrows', [
    'd700 guard@430 p200:125:200 canopy^ p430:250:200 * rscout@580 b420 shield@240 d460 mage@320 p110:130:200 * _180 u70 d400 rscout@170 canopy@310 _180 u60 d400 p90:130:200 canopy^ + guard@270',
    'b500 rscout@170 shield@370 _180 n130 d620 c@80 mage@350 p190:130:200 guard^ p410:250:190 * rscout@500 b440 guard@230 canopy@350',
    '_180 d440 c@80 shield@280 p120:130:200 canopy^ * u70 d380 mage@240 _190 p390:-10:190 * n70 d380 guard@220 b440 rscout@140 rscout@300 d980 shield@280 p240:130:200 canopy^ p500:250:210 mage^ + guard@480 rscout@600 guard@700',
  ].join(' ')),
  arena('Oakshield\'s Deck', 'Mini-boss: Captain Oakshield', 'oakshield', [[260, 630, 230], [620, 510, 200], [1080, 510, 200], [1410, 630, 230]], 'deck'),

  // ---- World 6: Great Tree Castle. Root gates, bark ramparts climbing the wall, timber bridges, halls rising to the throne. ----
  route('The Rootgate', 'Outer wall of the Great Tree Castle', [
    'g740 guard@430 p220:125:200 canopy^ * shield@610 _170 g440 mage@290 guard@200 _180 u70 g480 p140:130:200 canopy^ + shield@330 b460 rscout@180 rscout@320',
    'g620 c@80 guard@280 p210:130:200 mage^ p420:250:200 * shield@490 _190 p610:115:180 * n70 g520 t@190:100 guard@370 golem@450',
    'u80 g420 c@80 canopy@240 shield@330 u80 g400 mage@260 _190 n80 b440 guard@230 _180 n80 g1100 golem@280 p250:130:200 canopy^ p510:250:200 * + guard@460 mage@620 shield@740 guard@860',
  ].join(' ')),
  route('Bark Battlements', 'Up the living wall', [
    'g620 shield@420 p200:125:200 canopy^ * u70 g380 guard@240 u70 g380 p90:130:200 mage^ * shield@270 _190 b460 rscout@150 guard@320 _180 g420 canopy@280 rscout@200',
    '_190 p430:105:180 * n70 g640 c@80 golem@330 p200:130:200 mage^ p410:250:200 canopy^ + guard@520 _180 n70 g460 t@170:110 p150:130:180 * shield@370',
    '_180 u70 b480 guard@180 mage@350 u70 g460 c@80 shield@250 canopy@370 _190 n70 g420 guard@180 golem@310 _180 n70 g1240 mage@300 p240:130:200 canopy^ p500:250:210 mage^ * p780:130:200 + t@560:110 guard@520 shield@740 golem@880 guard@980',
  ].join(' ')),
  route('Hall of Stained Light', 'Inside the heart of the tree', [
    'g680 guard@380 guard@500 p220:125:200 mage^ * shield@600 _190 p700:120:180 * g480 golem@220 mage@370 _180 u70 g480 c@80 t@200:100 p170:130:190 canopy^ shield@390 b460 guard@180 mage@330',
    'g460 golem@250 p110:130:200 canopy^ * shield@350 _190 p470:105:180 + n70 g720 c@80 guard@300 p210:130:200 mage^ p450:250:200 canopy^ * shield@440 golem@590',
    '_190 u80 g440 mage@200 guard@330 _190 u60 g440 c@80 p110:130:200 canopy^ + shield@250 golem@360 _190 n140 g1350 guard@300 p240:130:200 mage^ p500:250:200 canopy^ * p770:130:200 + shield@500 t@600:120 golem@800 guard@900 mage@1000 shield@1080',
  ].join(' ')),
  arena('The Oaken Throne', 'Main boss: The Gnome King', 'king', [[210, 630, 200], [500, 515, 190], [855, 610, 200], [1210, 515, 190], [1490, 630, 200]]),
];

/** A few more enemies in worlds 2-6, placed in the largest gaps and then spaced like the rest. */
function reinforce(L: LevelDef, extra: number): void {
  const pool = L.foes.filter((f) => f[2] == null);
  if (!pool.length) return;
  for (let k = 0; k < extra; k++) {
    const xs = L.foes.map((f) => f[1]).sort((a, b) => a - b);
    let gap = 0;
    let at = 0;
    for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] > gap) { gap = xs[i] - xs[i - 1]; at = (xs[i] + xs[i - 1]) / 2; }
    if (L.exit - xs[xs.length - 1] > gap) at = (L.exit + xs[xs.length - 1]) / 2;
    const src = pool[k % pool.length];
    // Stand on solid ground: the gap between enemies may be a pit, so use the nearest ground spot.
    let x = Math.round(at);
    if (!L.ground.some((g) => x >= g[0] + 40 && x <= g[1] - 40)) {
      let best = Infinity;
      for (const g of L.ground) for (const c of [g[0] + 40, g[1] - 40, (g[0] + g[1]) / 2]) {
        if (c < g[0] + 40 || c > g[1] - 40) continue;
        if (Math.abs(c - at) < best) { best = Math.abs(c - at); x = Math.round(c); }
      }
    }
    L.foes.push([src[0], x]);
  }
  spaceFoes(L);
  // If the level is too crowded to space everyone, drop the extras that break the spacing rules.
  const floor = (x: number): number => {
    let best = 9999;
    for (const h of L.ground) if (x >= h[0] && x <= h[1]) best = Math.min(best, h[2]);
    return best;
  };
  const bad = (i: number): boolean => {
    const f = L.foes[i];
    if (f[1] < 1220 || L.checkpoints.some((c) => Math.abs(f[1] - c) < 290)) return true;
    return L.foes.some((o, k) => k !== i && Math.hypot(o[1] - f[1], (o[2] ?? floor(o[1])) - (f[2] ?? floor(f[1]))) < 124);
  };
  for (let guard = 0; guard < extra + 2; guard++) {
    const idx = L.foes.findIndex((_, i) => bad(i));
    if (idx < 0 || L.foes.length <= pool.length) break;
    // remove an added enemy involved in the problem, preferring the offender itself
    const added = L.foes.length - pool.length;
    if (idx >= pool.length) L.foes.splice(idx, 1);
    else L.foes.splice(L.foes.length - 1, 1);
    void added;
    spaceFoes(L);
  }
}

LEVELS.forEach((L, i) => {
  if (i % 4 === 3) return;
  const world = Math.floor(i / 4);
  if (world >= 1) reinforce(L, world >= 3 ? 3 : 2);
  spaceFoes(L);
});
