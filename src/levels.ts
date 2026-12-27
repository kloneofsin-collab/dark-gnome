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

export const LEVELS: LevelDef[] = [
  // ---- World 1: Dark Forest ----
  route('The Whispering Mire', 'Dark forest outskirts', [
    'g1120 p540:125:200 * scout@720 p800:240:190 * scout@1010',
    '_150 p1110:125:180 g740 sprite@0:210 p310:125:200 * scout@210 scout@540',
    'u70 g510 sprite@90:200 scout@310 p200:130:190',
    '_170 n70 g810 c@110 scout@210 p270:135:210 sprite@420:270 p520:245:190 * + scout@610',
    'u90 g420 scout@240 _160 n90 g1300 p350:125:210 scout@240 p640:240:190 * sprite@500:290 scout@570 scout@800 scout@1080',
    '_170 u70 g670 c@110 p250:125:200 scout^ * scout@330 scout@540',
    'n70 g640 p200:125:200 + sprite@130:290 scout@340 scout@500 _170 g970 p230:125:200 * scout@300 scout@440 scout@550',
  ].join(' ')),
  route('Hollowroot Thicket', 'The deep, haunted woods', [
    'g900 p420:125:190 * scout@640 archer@820 _140 u60 g660 p210:125:200 archer^ * golem@370 sprite@600:230',
    'n60 g650 p180:125:200 * warden@300 p430:240:190 + scout@520 _170 u70 g480 c@90 archer@250 golem@380',
    '_160 n70 g940 sprite@0:300 p260:130:200 warden@320 p530:240:200 archer^ * golem@740',
    'u90 g460 c@80 sprite@100:250 archer@320 _170 n90 g1270 p270:125:200 + warden@300 p550:240:190 archer^ * golem@600 warden@790',
    '_170 u70 g630 c@90 sprite@0:260 p250:125:200 archer^ * golem@450 u80 g400 archer@300',
    '_170 n150 g1330 warden@310 p250:125:210 + p530:240:200 archer^ * golem@530 scout@730 golem@890',
  ].join(' ')),
  route('The Bone Road', 'Where the wardens bury their dead', [
    'g760 p260:130:180 * scout@420 warden@600 _170 g420 p90:135:200 archer^ golem@300 _170 p520:130:150 * g700 c@90 scout@300 p300:130:190 sprite@420:300 warden@540',
    'u80 g500 p150:130:200 * archer@380 u80 g420 golem@280 _190 n80 g380 sprite@120:220 scout@250',
    '_200 p400:120:160 * n80 g900 c@80 p260:130:190 archer^ p520:250:190 * + golem@450 warden@650 scout@780',
    '_180 u70 g360 scout@180 archer@290 _180 u70 g360 p90:130:180 * warden@230 _190 n140 g1200 c@90 golem@330 p330:130:200 archer^ p600:250:200 * sprite@700:300 golem@640 warden@800 scout@900',
  ].join(' ')),
  arena('The Warden\'s Clearing', 'Mini-boss: Sir Brambleiron', 'boss', [[330, 630, 210], [1360, 630, 210], [845, 545, 210]]),

  // ---- World 2: Dark Caves ----
  route('Crystal Descent', 'The first dark below the roots', [
    'u140 g700 p300:130:190 * bat@520:230 crawler@600 n70 g460 bat@200:240 crawler@330',
    '_170 n70 g640 p170:130:190 * lurker@380 bat@500:260 _190 p640:125:160 g700 c@90 crawler@280 p270:130:190 p500:250:190 * + bat@430:300 crawler@560',
    'u80 g420 lurker@270 _200 p430:120:180 * g380 bat@200:230 crawler@280 _170 n80 g820 c@90 p240:135:200 crawler^ lurker@420 p520:250:190 * bat@650:250 crawler@700',
    '_180 u60 g420 t@180:90 crawler@340 _180 n60 g1150 p250:130:200 + bat@420:240 lurker@450 p520:250:200 * crawler@650 bat@700:300 lurker@830',
  ].join(' ')),
  route('The Echoing Galleries', 'Ledge above ledge above ledge', [
    'g800 p220:130:200 * p470:255:200 bat@560:340 crawler@560 p180:385:200 * + lurker@690',
    '_200 p810:130:180 u60 g500 crawler@260 p150:130:200 crawler^ p390:255:180 * bat@250:320 _210 p510:130:190 * n60 g900 c@90 lurker@330 p260:130:200 p500:255:200 crawler^ p740:380:180 * bat@620:260 crawler@740',
    'u80 g360 bat@180:240 u80 g360 lurker@220 _200 p370:110:180 * n160 g600 c@80 t@240:100 p210:135:180 crawler@460 bat@400:260',
    '_190 p600:130:180 g1400 crawler@280 p240:130:200 * p500:255:210 crawler^ + p780:130:200 lurker@520 bat@700:310 crawler@800 lurker@980 bat@1050:240',
  ].join(' ')),
  route('Lurker Deep', 'Not every stone is asleep', [
    'g760 lurker@440 p200:130:190 * t@560:90 bat@640:230 _190 u70 g360 lurker@230 _190 u70 g360 p70:130:200 crawler^ bat@150:280 lurker@260',
    '_220 p370:-10:190 * n140 g900 c@90 t@240:110 p210:135:190 crawler@430 p450:250:190 * + lurker@590 bat@600:280 crawler@770',
    '_180 g460 lurker@180 crawler@330 _180 u80 g560 c@80 p150:130:200 * t@200:100 bat@330:230 lurker@440 n80 g500 crawler@180 crawler@340',
    '_230 p510:120:200 * bat@600:230 u50 g420 lurker@250 _190 n50 g1300 c@80 p240:130:200 crawler^ t@500:120 p490:140:180 p740:255:200 * + lurker@760 bat@800:300 crawler@900 lurker@1000',
  ].join(' ')),
  arena('Gloomfang\'s Den', 'Mini-boss: Gloomfang', 'troll', [[250, 630, 190], [560, 520, 190], [1150, 520, 190], [1460, 630, 190]]),

  // ---- World 3: Dark Swamps ----
  route('Bogwater Boardwalk', 'Planks laid by drowned men', [
    'g640 p260:130:190 * toad@470 _150 d420 toad@260 _150 d380 stalker@230 p90:130:200 *',
    '_170 b520 sprite@260:200 toad@390 _140 g720 c@90 stalker@330 p260:135:200 witch^ + p510:255:180 * toad@560',
    '_170 u70 d360 witch@240 _170 u50 d360 p80:130:200 * toad@220 _180 n120 g640 c@80 stalker@270 toad@400 p220:130:200 archer^ stalker@530',
    '_160 b460 sprite@230:210 toad@300 _160 g1100 stalker@280 p250:130:200 * witch@460 p510:250:200 + toad@600 stalker@760 witch@840',
  ].join(' ')),
  route('Witchlight Fen', 'Green lamps no one lit', [
    'g700 p230:130:200 * witch@480 toad@600 _190 u40 d300 toad@170 _190 u40 d300 witch@200 _190 u40 d320 p60:130:200 * stalker@200',
    '_200 n120 g760 c@90 witch@330 p240:130:200 toad^ p500:255:190 * + stalker@520 toad@650 _170 b560 sprite@180:210 toad@250 sprite@420:250',
    '_170 g520 stalker@200 p150:130:200 witch^ toad@400 _200 p510:120:180 * g460 c@80 stalker@230 witch@360 _170 b420 toad@220',
    '_170 g1150 toad@260 p230:130:210 * stalker@420 p520:250:200 witch^ + toad@650 stalker@760 sprite@700:310 witch@900',
  ].join(' ')),
  route('The Drowned Cypress', 'Roots thick as houses', [
    'g620 p200:130:190 * stalker@460 u90 g380 witch@240 u90 g360 p80:130:200 toad^ * stalker@250 _200 n60 d340 toad@190',
    '_210 n60 d340 witch@200 p80:130:190 * _190 n60 g820 c@90 t@230:100 stalker@420 p250:135:200 p490:255:200 witch^ + toad@560 stalker@720',
    '_170 b480 sprite@160:230 toad@240 sprite@380:200 _170 u60 g440 c@80 witch@210 stalker@350 _200 p450:110:180 * d380 toad@200 _190 n60 g1240 stalker@260 p240:130:200 toad^ witch@420 p500:250:210 * + p780:130:200 witch^ t@600:110 stalker@800 toad@930 stalker@1020',
  ].join(' ')),
  arena('Muckroot\'s Pool', 'Mini-boss: Bogmother Muckroot', 'bogmother', [[200, 640, 230], [830, 610, 240], [1470, 640, 230]]),

  // ---- World 4: Deadly Fairy Forest ----
  route('Petalfall', 'It is only beautiful from a distance', [
    'g720 p240:130:190 * thorn@430:210 pixie@600:250 _170 g420 lancer@260 p90:130:200 * _180 u60 g480 t@180:100 thorn@300:230 lancer@390',
    '_190 p490:120:170 * n60 g760 c@90 pixie@330:260 p240:130:200 lancer^ p490:255:200 * + thorn@520:200 lancer@620',
    'u80 g380 pixie@200:240 u70 g360 lancer@230 _210 p370:90:180 * n150 g700 c@90 t@250:110 thorn@380:220 p300:135:190 pixie@520:280 lancer@580',
    '_180 g1120 lancer@270 p240:130:200 * thorn@420:220 p500:255:200 lancer^ + pixie@640:300 thorn@760:200 lancer@820',
  ].join(' ')),
  route('The Thorn Maze', 'Every path bites', [
    'g760 t@280:120 p240:130:200 * thorn@460:200 lancer@620 _180 u70 g500 t@170:90 p130:130:180 lancer^ pixie@360:260 t@380:80 _200 p500:120:180 * u60 g380 lancer@240 thorn@180:240',
    '_210 n130 g860 c@80 t@220:120 p200:130:200 p430:255:200 * + pixie@400:330 t@500:120 lancer@700 thorn@640:210',
    '_180 g420 lancer@240 pixie@300:240 _190 u80 g460 c@70 t@180:110 p160:135:180 * lancer@370 _200 n80 g440 thorn@200:220 lancer@310',
    '_190 g1200 t@230:120 p210:130:200 lancer^ pixie@420:270 p460:255:200 * p710:130:200 + t@600:130 thorn@760:220 lancer@860 pixie@900:270 lancer@980',
  ].join(' ')),
  route('Lantern Revel', 'The fair folk dance on graves', [
    'g640 witch@460 p210:130:200 pixie@380:270 * _180 d340 lancer@210 _180 u60 d340 pixie@200:230 thorn@280:200 _180 u60 d360 p80:130:200 lancer^ *',
    '_210 n120 g820 c@90 lancer@320 p250:130:200 witch^ p510:255:200 * + pixie@480:320 thorn@560:210 lancer@680 _170 b540 thorn@180:210 pixie@300:250 thorn@430:210',
    '_170 u50 g520 c@80 t@210:100 lancer@390 pixie@330:240 p190:135:180 * n50 g420 witch@210 lancer@320 _200 p430:130:180 * g1180 pixie@280:240 p250:130:200 lancer^ p520:250:210 witch^ + thorn@520:200 lancer@620 t@740:110 p720:135:190 * pixie@820:260 lancer@950',
  ].join(' ')),
  arena('The Queen\'s Bower', 'Mini-boss: Queen Nightbloom', 'nightbloom', [[230, 620, 200], [540, 500, 200], [850, 620, 200], [1160, 500, 200], [1470, 620, 200]]),

  // ---- World 5: Gnome Kingdom tree houses ----
  route('Lowbranch Landing', 'First doors of the Gnome Kingdom', [
    'g560 p220:130:200 * rscout@430 u60 d520 rscout@300 canopy@430 b420 rscout@220 d560 p160:130:200 canopy^ * guard@400',
    '_170 d440 c@80 rscout@230 guard@340 b460 canopy@330 d560 p180:130:200 * + shield@330 rscout@470',
    '_180 u60 d420 canopy@280 b400 rscout@140 rscout@290 d540 c@80 p180:130:200 canopy^ guard@390 _180 n60 d440 shield@260 p110:130:200 * b420 rscout@210 d860 guard@270 p260:130:210 + canopy^ rscout@430 guard@560',
  ].join(' ')),
  route('The Rope Road', 'A hundred bridges, one way in', [
    'd620 rscout@400 p200:130:200 * canopy@530 b520 rscout@200 guard@380 d440 canopy@300 p90:130:200 * _180 u70 b380 rscout@200',
    '_170 d520 c@80 p170:130:200 canopy^ p380:255:190 * + shield@330 b480 guard@240 rscout@390 _180 n70 d420 mage@270 _200 p430:100:180 * d380 rscout@200',
    'b560 canopy@200 guard@420 u70 d480 c@80 shield@300 p160:130:200 canopy^ * _190 u50 b420 rscout@240 _180 n120 d960 guard@260 p240:130:200 mage^ p500:255:200 * + canopy@430 shield@560 rscout@680',
  ].join(' ')),
  route('Canopy Market', 'The kingdom sells acorns and arrows', [
    'd720 guard@430 p200:130:200 canopy^ p430:255:200 * rscout@580 b400 shield@240 d460 mage@320 p110:130:200 * _190 u70 d400 rscout@170 canopy@310 _190 u60 d400 p90:130:200 canopy^ + guard@270',
    'b500 rscout@170 shield@370 _190 n130 d620 c@80 mage@350 p190:130:200 guard^ p410:255:190 * rscout@500 b440 guard@230 canopy@350',
    '_180 d440 c@80 shield@280 p120:130:200 canopy^ * u70 d380 mage@240 _200 p390:-10:190 * n70 d380 guard@220 b420 rscout@130 rscout@290 d980 shield@280 p240:130:200 canopy^ p500:255:210 mage^ + guard@480 rscout@600 guard@700',
  ].join(' ')),
  arena('Oakshield\'s Deck', 'Mini-boss: Captain Oakshield', 'oakshield', [[260, 630, 230], [620, 510, 200], [1080, 510, 200], [1410, 630, 230]], 'deck'),

  // ---- World 6: Great Tree Castle ----
  route('The Rootgate', 'Outer wall of the Great Tree Castle', [
    'g760 guard@440 p230:130:200 canopy^ * shield@620 _180 g440 mage@290 guard@200 _190 u70 g480 p140:130:200 canopy^ + shield@330 b440 rscout@180 rscout@310',
    'g620 c@80 guard@280 p210:130:200 mage^ p420:255:200 * shield@490 _200 p620:120:180 * n70 g520 t@190:100 guard@370 golem@450',
    'u80 g420 c@80 canopy@240 shield@330 u80 g400 mage@260 _200 n80 b420 guard@230 _180 n80 g1100 golem@280 p250:130:200 canopy^ p510:255:200 * + guard@460 mage@620 shield@740 guard@860',
  ].join(' ')),
  route('Bark Battlements', 'Up the living wall', [
    'g640 shield@430 p200:130:200 canopy^ * u80 g380 guard@240 u80 g380 p90:130:200 mage^ * shield@270 _200 b460 rscout@150 guard@320 _190 g420 canopy@280 rscout@200',
    '_210 p430:110:180 * n80 g640 c@80 golem@330 p200:130:200 mage^ p410:255:200 canopy^ + guard@520 _190 n80 g460 t@170:110 p150:135:180 * shield@370',
    '_190 u70 b480 guard@180 mage@350 u70 g460 c@80 shield@250 canopy@370 _210 n70 g420 guard@180 golem@310 _190 n70 g1240 mage@300 p240:130:200 canopy^ p500:255:210 mage^ * p780:130:200 + t@560:110 guard@520 shield@740 golem@880 guard@980',
  ].join(' ')),
  route('Hall of Stained Light', 'Inside the heart of the tree', [
    'g700 guard@380 guard@500 p220:130:200 mage^ * shield@610 _200 p710:125:180 * g480 golem@220 mage@370 _190 u70 g480 c@80 t@200:100 p170:135:190 canopy^ shield@390 b460 guard@180 mage@330',
    'g460 golem@250 p110:130:200 canopy^ * shield@350 _210 p470:110:180 + n70 g720 c@80 guard@300 p210:130:200 mage^ p450:255:200 canopy^ * shield@440 golem@590',
    '_200 u80 g440 mage@200 guard@330 _200 u60 g440 c@80 p110:130:200 canopy^ + shield@250 golem@360 _200 n140 g1350 guard@300 p240:130:200 mage^ p500:255:200 canopy^ * p770:130:200 + shield@500 t@600:120 golem@800 guard@900 mage@1000 shield@1080',
  ].join(' ')),
  arena('The Oaken Throne', 'Main boss: The Gnome King', 'king', [[210, 630, 200], [500, 515, 190], [855, 610, 200], [1210, 515, 190], [1490, 630, 200]]),
];
