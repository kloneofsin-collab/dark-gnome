import { audio, sfx } from './audio';
import { Card, CLAIMED, Difficulty, DIFFICULTIES, FINAL_LEVEL, isBossLevel, isWorldEnd, isWorldStart, LEVELS, ORBS, OrbDef, OrbId, PROLOGUE, STATS, StatId, STORY, VICTORY, WAND_CARD, WORLD_CARDS, WORLD_RANGES, WANDS, WandId, WORLDS, worldOf, XP_AT, MAX_LV } from './data';
import { Act, input } from './input';
import { MUSIC_CREDITS } from './credits';
import { buyStat, defaultPads, difficultyDef, fresh, G, getDifficulty, load, loadPads, orbUnlocked, PAD_BASE, PAD_NAME, PadId, PadLayout, resetPads, save, savePads, setDifficulty, statCost, takeWand, wipe } from './state';

export const ART = import.meta.env.BASE_URL + 'dark-gnome-art.jpg';
const I = (d: string): string => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
const ICON = {
  left: I('<path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
  right: I('<path d="m9 4 8 8-8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
  jump: I('<path d="M4 15l8-8 8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
  fire: I('<path d="M12.6 2c.7 3.600-4.700 5.700-4.700 10.700 0 .9.300 1.800.800 2.500C7.300 14.700 6.500 13.500 6.400 12 4.900 13.300 4 15.100 4 16.900 4 20 7.600 22.300 12 22.300s8-2.400 8-6.200c0-5.200-5.800-7.200-7.400-14.100Z" fill="currentColor"/>'),
  wand: I('<path d="M4 21 14 10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M17 1.500 19 6l4 1.500L19 9.500 17.300 14 15.300 9.500 11 7.700l4.300-1.700Z" fill="currentColor"/>'),
  lock: I('<path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.400"/><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/>'),
  pause: I('<path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/>'),
  sound: I('<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500Z" fill="currentColor"/><path class="on" d="M15.500 9a4 4 0 0 1 0 6M18 6.500a7.600 7.600 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="off" d="m16 9.500 5 5m0-5-5 5" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>'),
  book: I('<path d="M12 6C9.500 4.200 6 4 3 4.600V19c3-.6 6.500-.4 9 1.400 2.500-1.800 6-2 9-1.400V4.600C18 4 14.500 4.200 12 6Zm0 0v14" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linejoin="round"/>'),
  full: I('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>'),
  move: I('<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'),
  shard: '<svg viewBox="0 0 24 24" class="gem" aria-hidden="true"><path d="m12 1 7 10-7 12L5 11Z" fill="#4fc4e8"/><path d="m12 1 7 10-7 3-7-3Z" fill="#d8fbff"/></svg>',
};

const $ = <T extends HTMLElement = HTMLElement>(s: string): T => document.querySelector(s) as T;
let hooks: { play(level: number, cp?: number): void; quit(): void; pause(p: boolean): void; cp(): number; level(): number; heal(n: number): void; wide(force: boolean): void };
let screen: 'title' | 'map' | 'wait' | 'card' | 'play' | 'pause' | 'grimoire' | 'credits' | 'controls' | 'end' = 'title';
let padsLayout: PadLayout = defaultPads();
let draftPads: PadLayout | null = null;
let pickedPad: PadId = 'jump';
let back: () => void = () => undefined;
const seen = new Set<string>();
let cache: Record<string, string | number> = {};
let toastT = 0;
let bannerT = 0;
function banner(kind: 'story' | 'say', a: string, b: string, ms: number): void {
  let el = document.getElementById('story');
  if (!el) { el = document.createElement('div'); el.id = 'story'; el.setAttribute('role', 'status'); document.getElementById('stage')!.appendChild(el); }
  el.className = kind;
  el.innerHTML = '<b></b><span></span>';
  (el.firstChild as HTMLElement).textContent = a;
  (el.lastChild as HTMLElement).textContent = b;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  window.clearTimeout(bannerT);
  bannerT = window.setTimeout(() => el!.classList.remove('show'), ms);
}

export const isTouch = (): boolean => document.body.classList.contains('touch');

function setScreen(s: typeof screen): void {
  screen = s;
  document.body.dataset.screen = s;
}
function html(sel: string, h: string): void {
  const e = $(sel);
  e.innerHTML = h;
  e.scrollTop = 0;
}

function title(): void {
  audio.scene('title');
  const r = load();
  setScreen('title');
  html('#title', '<img class="wash" src="' + ART + '" alt=""><button class="icon tpads" id="tPads" aria-label="Move buttons">' + ICON.move + '<span>Buttons</span></button><div class="art"><img src="' + ART + '" alt="The Dark Wizard Gnome, white-eyed in a crooked hat, standing in a dead forest"></div><div class="mist"></div><div class="mist two"></div><div class="copy"><h1>Dark Gnome</h1><h2>Conquest of the Hollow</h2><p>Eleven worlds, 49 levels, one exiled wizard. Conquer every realm.</p><div class="row">' + (r ? '<button class="big" id="resume">Continue level ' + (r.level + 1) + '</button><button class="big ghost" id="levels">Levels</button><button class="big ghost" id="start">New game</button>' : '<button class="big" id="start">Begin the conquest</button>') + '</div><p class="keys">Move <kbd>A</kbd><kbd>D</kbd> Jump <kbd>W</kbd> Fire <kbd>J</kbd> Wand <kbd>K</kbd> Orbs <kbd>1</kbd>–<kbd>4</kbd> Upgrades <kbd>U</kbd></p><button class="linkish" id="tCredits">Music credits</button></div><section id="difficulty" aria-labelledby="difficultyLabel"><div class="difflabel" id="difficultyLabel">Difficulty</div><div class="diffopts" role="radiogroup" aria-labelledby="difficultyLabel">' +
    (Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => '<button type="button" role="radio" class="diffopt ' + d + '" data-difficulty="' + d + '" aria-checked="' + (getDifficulty() === d) + '"><b>' + DIFFICULTIES[d].name + '</b><span>' + DIFFICULTIES[d].note + '</span></button>').join('') +
    '</div></section>');
  document.querySelectorAll<HTMLButtonElement>('[data-difficulty]').forEach((e) => {
    e.onclick = () => {
      audio.unlock(); sfx('click');
      setDifficulty(e.dataset.difficulty as Difficulty);
      document.querySelectorAll<HTMLButtonElement>('[data-difficulty]').forEach((o) => o.setAttribute('aria-checked', String(o === e)));
    };
  });
  const begin = (): void => { wipe(); G.run = fresh(); seen.clear(); card(PROLOGUE, () => levelCard(0)); };
  $('#start').onclick = () => {
    wake();
    if (!r || (r.max === 0 && r.xp === 0)) begin();
    else {
      card({ kicker: 'New game', title: 'Start over?', text: ['This erases your unlocked levels, upgrades and shards.'], go: 'Erase and start over' }, begin, '', false, true);
    }
  };
  $('#tPads').onclick = () => { audio.unlock(); sfx('click'); editControls(() => title()); };
  $('#tCredits').onclick = () => { audio.unlock(); sfx('click'); credits(() => title()); };
  if (r) {
    $('#resume').onclick = () => { wake(); G.run = r; levelCard(r.level); };
    $('#levels').onclick = () => { wake(); G.run = r; map(); };
  }
}
/** First tap of a visit: start audio and ask the phone for landscape. */
function wake(): void { audio.unlock(); sfx('gate'); if (isTouch()) hooks.wide(false); }

function map(): void {
  audio.scene('title');
  setScreen('map');
  const r = G.run;
  html('#map', '<img class="wash" src="' + ART + '" alt=""><header><button class="icon" id="mback" aria-label="Back to title">' + ICON.left + '</button><h2>Choose a level</h2><button class="icon up" id="mgrim">' + ICON.book + '<span>Upgrades</span><b class="cost">' + ICON.shard + '<i id="mshards">' + r.shards + '</i></b></button></header><div class="worlds">' + WORLDS.map((w, i) => {
    const [a, b] = WORLD_RANGES[i];
    const shut = r.max < a;
    const nums = Array.from({ length: b - a + 1 }, (_, k) => a + k);
    return '<section class="world w' + (i + 1) + (shut ? ' shut' : '') + '"><h3>' + w + '</h3><div>' + nums.map((n) => {
      const lock = n > r.max;
      const boss = isBossLevel(n);
      const tag = n === FINAL_LEVEL ? 'King' : n === 23 ? 'Gnome' : n === 46 ? 'Gate' : 'Boss';
      return '<button data-level="' + n + '"' + (lock ? ' disabled' : '') + ' class="' + (n === r.level ? 'now ' : '') + (boss ? 'boss ' : '') + (n < r.max || r.won ? 'done' : '') + '" aria-label="Level ' + (n + 1) + ', ' + LEVELS[n].name + (lock ? ', locked' : '') + '">' + (lock ? ICON.lock : n + 1) + (boss ? '<small>' + tag + '</small>' : '') + '</button>';
    }).join('') + '</div></section>';
  }).join('') + '</div>');
  $('#mback').onclick = () => { sfx('click'); save(); title(); };
  $('#mgrim').onclick = () => { sfx('click'); grimoire(() => { setScreen('map'); $('#mshards').textContent = String(G.run.shards); }); };
  document.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((e) => { e.onclick = () => { sfx('click'); levelCard(Number(e.dataset.level)); }; });
}

function card(c: Card, go: () => void, extra = '', grim = false, cancel = false): void {
  setScreen('card');
  html('#card', '<img class="wash" src="' + (c.art ? import.meta.env.BASE_URL + c.art + '.jpg' : ART) + '" alt="">' + (c.art ? '<img class="scene" src="' + import.meta.env.BASE_URL + c.art + '.jpg' + '" alt="">' : '') + '<div class="mist"></div><div class="copy"><p class="kick">' + c.kicker + '</p><h2>' + c.title + '</h2>' + c.text.map((t) => '<p>' + t + '</p>').join('') + extra + '<div class="row"><button class="big" id="go">' + c.go + '</button>' + (grim ? '<button class="big ghost" id="grim">' + ICON.book + 'Grimoire <span class="cost">' + ICON.shard + '<b id="cardShards">' + G.run.shards + '</b></span></button>' : '') + (cancel ? '<button class="big ghost" id="cancel">Keep my game</button>' : '') + '</div></div>');
  if (cancel) $('#cancel').onclick = () => { sfx('click'); title(); };
  $('#go').onclick = () => { audio.unlock(); sfx('click'); go(); };
  const cardEl = $('#card');
  cardEl.classList.toggle('painted', !!c.art);
  cardEl.onclick = (e) => { const t = e.target as HTMLElement; if (cancel || t.closest('button') || t.closest('a') || document.body.dataset.screen !== 'card') return; audio.unlock(); sfx('click'); go(); };
  if (!cancel && !$('#card .tap')) { const hint = document.createElement('p'); hint.className = 'tap'; hint.textContent = 'Tap anywhere to continue'; $('#card .copy').appendChild(hint); }
  if (grim) $('#grim').onclick = () => grimoire(() => { setScreen('card'); $('#cardShards').textContent = String(G.run.shards); });
}
function levelCard(i: number, world = true): void {
  G.run.level = i;
  save();
  if (world && isWorldStart(i)) {
    card(WORLD_CARDS[worldOf(i)], () => levelCard(i, false));
    return;
  }
  const boss = isBossLevel(i);
  const role = i === FINAL_LEVEL ? ': final boss' : i === 23 ? ': main boss' : i === 46 ? ': gate boss' : boss ? ': mini-boss' : '';
  const kicker = WORLDS[worldOf(i)] + ', level ' + (i + 1) + role;
  card({ kicker, title: LEVELS[i].name, text: [STORY[i][0]], go: STORY[i][1] }, () => enter(i), '', G.run.shards > 0 || i > 0);
}
/** Building a level's art takes a moment on a phone, so say so first. */
function enter(i: number, cp?: number): void {
  setScreen('wait');
  $('#load').textContent = LEVELS[i].name;
  window.setTimeout(() => hooks.play(i, cp), 60);
}

function grimoire(done: () => void): void {
  back = done;
  setScreen('grimoire');
  drawGrimoire();
}
function drawGrimoire(): void {
  const r = G.run;
  const top = $('#grimoire .scroll')?.scrollTop ?? 0;
  const wands = WANDS.map((w) => {
    const own = r.owned.includes(w.id);
    const eq = r.wand === w.id;
    const poor = !own && r.shards < w.cost;
    return '<button class="spell' + (eq ? ' eq' : '') + (poor ? ' poor' : '') + '" data-wand="' + w.id + '" aria-pressed="' + eq + '"><i class="rune ' + w.id + '">' + ICON.wand + '</i><span><b>' + w.name + '</b><small>' + w.note + '</small></span><em>' + (eq ? 'Equipped' : own ? 'Equip' : ICON.shard + w.cost) + '</em></button>';
  }).join('');
  const stats = STATS.filter((s) => r.hasWand || !s.wand).map((s) => {
    const n = r.stats[s.id];
    const full = n >= s.max;
    const c = statCost(s.id);
    return '<button class="spell' + (full || r.shards < c ? ' poor' : '') + '" data-stat="' + s.id + '"><span><b>' + s.name + '</b><small>' + s.note + '</small><u>' + Array.from({ length: s.max }, (_, i) => '<i class="' + (i < n ? 'on' : '') + '"></i>').join('') + '</u></span><em>' + (full ? 'Maxed' : ICON.shard + c) + '</em></button>';
  }).join('');
  const wandSection = r.hasWand
    ? '<section><h3>Wand powers</h3>' + wands + '</section>'
    : '<section class="wand-locked"><h3>Wand powers</h3><p class="locknote">Defeat Queen Nightbloom in the Deadly Fairy Forest (World 4) to claim the Wand of Stone from her chest.</p></section>';
  html('#grimoire', '<div class="book"><header><h2>Grimoire</h2><span class="purse">' + ICON.shard + '<b>' + r.shards + '</b></span><button class="icon" id="gclose" aria-label="Close upgrades"><svg viewBox="0 0 24 24"><path d="m5 5 14 14M19 5 5 19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button></header><div class="scroll">' + wandSection + '<section><h3>Dark gifts</h3>' + stats + '</section></div></div>');
  $('#grimoire .scroll').scrollTop = top;
  $('#gclose').onclick = closeGrimoire;
  document.querySelectorAll<HTMLElement>('[data-wand]').forEach((e) => { e.onclick = () => { const q = takeWand(e.dataset.wand as WandId); sfx(q === 'no' ? 'deny' : q === 'bought' ? 'upgrade' : 'click'); after(q !== 'no', e); }; });
  document.querySelectorAll<HTMLElement>('[data-stat]').forEach((e) => { e.onclick = () => { const id = e.dataset.stat as StatId; const ok = buyStat(id); sfx(ok ? 'upgrade' : 'deny'); if (ok && id === 'hp') hooks.heal(20); after(ok, e); }; });
}
function after(ok: boolean, e: HTMLElement): void {
  if (ok) { save(); drawGrimoire(); } else { e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }
}
function closeGrimoire(): void { sfx('click'); back(); }

function openUpgrades(): void {
  if (screen !== 'play') return;
  sfx('click');
  input.clear();
  hooks.pause(true);
  grimoire(() => { setScreen('play'); hooks.pause(false); });
}
function stageSize(): { w: number; h: number } {
  const st = $('#stage');
  return { w: st.clientWidth || window.innerWidth, h: st.clientHeight || window.innerHeight };
}

function stagePoint(e: PointerEvent): { x: number; y: number } {
  return document.body.classList.contains('side')
    ? { x: e.clientY, y: window.innerWidth - e.clientX }
    : { x: e.clientX, y: e.clientY };
}

function applyPads(l: PadLayout): void {
  const { w, h } = stageSize();
  const m = 8;
  document.querySelectorAll<HTMLElement>('#pads .btn[data-pad]').forEach((b) => {
    const id = b.dataset.pad as PadId;
    const p = l[id];
    const sz = Math.round(PAD_BASE[id] * p.s);
    const half = sz / 2;
    const cx = Math.max(m + half, Math.min(w - m - half, p.x * w));
    const cy = Math.max(m + half, Math.min(h - m - half, p.y * h));
    b.style.width = sz + 'px';
    b.style.height = sz + 'px';
    b.style.left = Math.round(cx - half) + 'px';
    b.style.top = Math.round(cy - half) + 'px';
    b.style.setProperty('--s', String(p.s));
  });
}

function syncPick(): void {
  document.querySelectorAll<HTMLElement>('#pads .btn[data-pad]').forEach((b) => {
    b.classList.toggle('picked', screen === 'controls' && b.dataset.pad === pickedPad);
  });
  const sel = document.getElementById('csel');
  const pct = document.getElementById('cpct');
  if (sel && pct && draftPads) {
    sel.textContent = PAD_NAME[pickedPad];
    pct.textContent = Math.round(draftPads[pickedPad].s * 100) + '%';
  }
}

function editControls(done: () => void): void {
  back = done;
  input.clear();
  draftPads = structuredClone(padsLayout);
  pickedPad = 'jump';
  setScreen('controls');
  html('#controls', '<div class="cbar"><span class="ctip">Drag buttons anywhere</span><div class="csize"><b id="csel">Jump</b><button class="icon sm" id="cminus" aria-label="Smaller">−</button><span id="cpct">100%</span><button class="icon sm" id="cplus" aria-label="Larger">+</button></div><div class="cacts"><button class="big ghost sm" id="creset">Reset</button><button class="big sm" id="cdone">Save</button></div></div>');
  applyPads(draftPads);
  syncPick();
  const resize = (d: number): void => {
    if (!draftPads) return;
    const p = draftPads[pickedPad];
    p.s = Math.round(Math.max(0.7, Math.min(1.4, p.s + d)) * 10) / 10;
    applyPads(draftPads);
    syncPick();
    sfx('click');
  };
  $('#cminus').onclick = () => resize(-0.1);
  $('#cplus').onclick = () => resize(0.1);
  $('#creset').onclick = () => {
    padsLayout = resetPads();
    draftPads = structuredClone(padsLayout);
    applyPads(draftPads);
    syncPick();
    sfx('click');
  };
  $('#cdone').onclick = saveControls;
}

function saveControls(): void {
  if (draftPads) {
    padsLayout = draftPads;
    savePads(padsLayout);
    draftPads = null;
  }
  applyPads(padsLayout);
  syncPick();
  sfx('click');
  back();
}

/** Music credits, opened from the title screen or the pause menu. */
function credits(done: () => void): void {
  const prev = screen;
  setScreen('credits');
  back = () => { setScreen(prev); done(); };
  const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  html('#credits', '<div class="book"><header><h2>Music credits</h2><button class="icon" id="cclose" aria-label="Close credits"><svg viewBox="0 0 24 24"><path d="m5 5 14 14M19 5 5 19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button></header><div class="scroll"><p class="cintro">The music in Dark Gnome is pre-made music by these artists, used under the licenses below.</p><ol class="clist">' + MUSIC_CREDITS.map((c) => '<li><span class="cslot">' + esc(c.slot) + '</span><span class="cline">' + esc(c.note) + '</span><span class="clinks"><a href="' + esc(c.source) + '" target="_blank" rel="noopener noreferrer">Source</a> · <a href="' + esc(c.licenseUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(c.license) + '</a></span></li>').join('') + '</ol><p class="cintro">The tracks were trimmed and converted to Ogg Opus for the game.</p></div></div>');
  $('#cclose').onclick = () => { sfx('click'); back(); };
}

function showPause(): void {
  setScreen('pause');
  html('#pause', '<div class="copy"><div class="pausehead"><h2>Paused</h2><span id="pauseDifficulty">Difficulty: <b>' + difficultyDef().name + '</b></span></div><div class="col"><button class="big" id="res">Resume</button><button class="big ghost" id="editPads">Move buttons</button><button class="big ghost" id="music">Music: ' + (audio.musicOn ? 'On' : 'Off') + '</button><button class="big ghost" id="pCredits">Music credits</button><button class="big ghost" id="again">Restart level</button><button class="big ghost" id="quit">Level map</button></div></div>');
  $('#res').onclick = resume;
  $('#editPads').onclick = () => { sfx('click'); editControls(() => showPause()); };
  $('#music').onclick = () => { audio.unlock(); const on = audio.toggleMusic(); $('#music').textContent = 'Music: ' + (on ? 'On' : 'Off'); sfx('click'); };
  $('#pCredits').onclick = () => { sfx('click'); credits(() => showPause()); };
  $('#again').onclick = () => enter(hooks.level());
  $('#quit').onclick = () => { save(); hooks.quit(); map(); };
}

function pause(): void {
  if (screen !== 'play') return;
  input.clear();
  hooks.pause(true);
  showPause();
}
function resume(): void { sfx('click'); setScreen('play'); hooks.pause(false); }

function pickOrb(id: OrbId): void {
  if (!orbUnlocked(id)) { sfx('deny'); ui.toast(ORBS.find((o) => o.id === id)!.name, 'Unlocks at level ' + ORBS.find((o) => o.id === id)!.lv); return; }
  if (G.run.orb !== id) sfx('click');
  G.run.orb = id;
}

export const ui = {
  init(h: typeof hooks): void {
    hooks = h;
    html('#hud', '<div class="vitals"><div class="lv"><b id="lv">1</b><small>level</small></div><div class="bars"><div class="bar hp"><i id="hp"></i><span id="hpt"></span></div><div class="bar xp"><i id="xp"></i></div><div class="purse">' + ICON.shard + '<b id="shards">0</b></div></div></div><div class="tools"><button class="icon up" id="bUp" aria-label="Upgrades">' + ICON.book + '<span>Upgrades</span></button><button class="icon mute" id="bMute" aria-label="Mute sound">' + ICON.sound + '</button><button class="icon" id="bPause" aria-label="Pause">' + ICON.pause + '</button></div><div class="orbs">' + ORBS.map((o, i) => '<button class="orb ' + o.id + '" data-orb="' + o.id + '" aria-label="' + o.name + '"><i></i><b>' + (i + 1) + '</b></button>').join('') + '</div><div id="bossbar" hidden><p><b id="bname"></b><span id="bph"></span></p><div class="bar"><i id="bhp"></i><span id="bcuts"></span></div></div><div id="prog"><i></i></div>');
    html('#pads', '<div class="btn left" data-pad="left" data-act="left">' + ICON.left + '</div><div class="btn right" data-pad="right" data-act="right">' + ICON.right + '</div><div class="btn wand" data-pad="wand" data-act="wand">' + ICON.wand + '<span>Wand</span><b id="wandCdTxt"></b></div><div class="btn jump" data-pad="jump" data-act="jump">' + ICON.jump + '<span>Jump</span></div><div class="btn fire" data-pad="fire" data-act="fire">' + ICON.fire + '<span>Fire</span></div>');
    padsLayout = loadPads();
    applyPads(padsLayout);
    $('#bUp').onclick = openUpgrades;
    $('#bPause').onclick = () => { sfx('click'); pause(); };
    const mute = $('#bMute');
    mute.classList.toggle('off', audio.muted);
    mute.onclick = () => { audio.unlock(); mute.classList.toggle('off', audio.toggle()); };
    document.querySelectorAll<HTMLElement>('[data-orb]').forEach((e) => e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); pickOrb(e.dataset.orb as OrbId); }));
    $('#bFull').innerHTML = ICON.full;
    $('#bFull').onclick = () => { if (document.fullscreenElement) void document.exitFullscreen(); else hooks.wide(false); };
    $('#turn').onclick = () => { audio.unlock(); hooks.wide(true); };

    // Multi-touch pads: every finger is tracked, and sliding between buttons works.
    const pads = $('#pads');
    const fingers = new Map<number, Act | null>();
    const btns = [...pads.querySelectorAll<HTMLElement>('.btn')];
    const sync = (): void => {
      const s = new Set<Act>();
      fingers.forEach((a) => a && s.add(a));
      input.setTouch(s);
      btns.forEach((b) => b.classList.toggle('on', s.has(b.dataset.act as Act)));
    };
    const at = (x: number, y: number): Act | null => {
      let best: Act | null = null;
      let d = 26;
      for (const b of btns) {
        const r = b.getBoundingClientRect();
        if (!r.width) continue;
        const q = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
        if (q < d) { d = q; best = b.dataset.act as Act; }
      }
      return best;
    };
    // Drag-to-move when in Edit Controls mode.
    let drag: { id: PadId; pid: number; dx: number; dy: number } | null = null;
    for (const b of btns) {
      b.addEventListener('pointerdown', (e) => {
        if (screen !== 'controls' || !draftPads) return;
        e.preventDefault();
        e.stopPropagation();
        const id = b.dataset.pad as PadId;
        pickedPad = id;
        syncPick();
        const pt = stagePoint(e);
        const sz = Math.round(PAD_BASE[id] * draftPads[id].s);
        const cx = (parseFloat(b.style.left) || 0) + sz / 2;
        const cy = (parseFloat(b.style.top) || 0) + sz / 2;
        drag = { id, pid: e.pointerId, dx: cx - pt.x, dy: cy - pt.y };
        b.classList.add('dragging');
        try { b.setPointerCapture(e.pointerId); } catch { /* synthetic event */ }
      });
    }
    window.addEventListener('pointermove', (e) => {
      if (drag && e.pointerId === drag.pid && screen === 'controls' && draftPads) {
        const pt = stagePoint(e);
        const { w, h } = stageSize();
        const p = draftPads[drag.id];
        const half = Math.round(PAD_BASE[drag.id] * p.s) / 2;
        const m = 8;
        const cx = Math.max(m + half, Math.min(w - m - half, pt.x + drag.dx));
        const cy = Math.max(m + half, Math.min(h - m - half, pt.y + drag.dy));
        p.x = cx / w;
        p.y = cy / h;
        applyPads(draftPads);
        return;
      }
      if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, at(e.clientX, e.clientY)); sync(); }
    });
    for (const n of ['pointerup', 'pointercancel'] as const) {
      window.addEventListener(n, (e) => {
        if (drag && e.pointerId === drag.pid) {
          document.querySelector('#pads .btn.dragging')?.classList.remove('dragging');
          drag = null;
        }
        if (fingers.delete(e.pointerId)) sync();
      });
    }
    pads.addEventListener('pointerdown', (e) => { if (screen !== 'play') return; e.preventDefault(); audio.unlock(); fingers.set(e.pointerId, at(e.clientX, e.clientY)); sync(); });
    window.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' && !isTouch()) { document.body.classList.add('touch'); window.dispatchEvent(new Event('resize')); }
    }, true);
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (screen === 'play') {
        if (input.key(e.code, true)) { e.preventDefault(); return; }
        const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
        if (n >= 0) pickOrb(ORBS[n].id);
        else if (e.code === 'KeyU') openUpgrades();
        else if (e.code === 'Escape' || e.code === 'KeyP') pause();
        else if (e.code === 'KeyM') $('#bMute').click();
      } else if (screen === 'grimoire' && (e.code === 'KeyU' || e.code === 'Escape')) closeGrimoire();
      else if (screen === 'credits' && e.code === 'Escape') { sfx('click'); back(); }
      else if (screen === 'controls' && e.code === 'Escape') saveControls();
      else if (screen === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) resume();
      else if (e.code === 'Enter' && document.activeElement === document.body) (document.querySelector('#' + (screen === 'end' ? 'card' : screen === 'wait' ? 'none' : screen) + ' .big') as HTMLElement | null)?.click();
    });
    window.addEventListener('keyup', (e) => input.key(e.code, false));
    window.addEventListener('blur', () => input.clear());
    document.addEventListener('visibilitychange', () => { audio.hidden(document.hidden); if (document.hidden) pause(); });
    title();
  },

  hud(s: { hp: number; max: number; wand: number; wandSec?: number; orb: number; prog: number }): void {
    const set = (k: string, v: string | number, f: () => void): void => { if (cache[k] !== v) { cache[k] = v; f(); } };
    const r = G.run;
    const hp = Math.max(0, Math.ceil(s.hp));
    set('hp', hp + '/' + s.max, () => { $('#hp').style.transform = 'scaleX(' + hp / s.max + ')'; $('#hpt').textContent = hp + ' / ' + s.max; });
    set('lv', r.lv, () => { $('#lv').textContent = String(r.lv); });
    const a = XP_AT[r.lv - 1];
    const b = r.lv >= MAX_LV ? a + 1 : XP_AT[r.lv];
    set('xp', Math.round(r.lv >= MAX_LV ? 100 : ((r.xp - a) / (b - a)) * 100), () => { $('#xp').style.transform = 'scaleX(' + (cache.xp as number) / 100 + ')'; });
    set('sh', r.shards, () => { $('#shards').textContent = String(r.shards); });
    set('orb', r.orb + r.lv, () => document.querySelectorAll<HTMLElement>('[data-orb]').forEach((e) => { const id = e.dataset.orb as OrbId; e.classList.toggle('sel', id === r.orb); e.classList.toggle('lock', !orbUnlocked(id)); }));
    set('wand', Math.round(s.wand * 40), () => { const e = $('.btn.wand'); e.style.setProperty('--cd', String(s.wand)); e.classList.toggle('ready', s.wand <= 0); });
    const ws = s.wandSec ?? 0;
    set('wandsec', ws > 0.05 ? Math.ceil(ws) : 0, () => { const e = $('#wandCdTxt'); if (e) e.textContent = ws > 0.05 ? Math.ceil(ws) + 's' : ''; });
    set('orbc', r.orb, () => { const e = $('.btn.fire'); e.dataset.kind = r.orb; });
    set('prog', Math.round(s.prog * 200), () => { $('#prog').hidden = s.prog < 0; $('#prog i').style.left = Math.min(100, Math.max(0, s.prog * 100)) + '%'; });
    const can = WANDS.some((w) => !r.owned.includes(w.id) && r.shards >= w.cost) || STATS.some((q) => r.stats[q.id] < q.max && r.shards >= statCost(q.id));
    set('can', can ? 1 : 0, () => $('#bUp').classList.toggle('can', can));
    if (can && r.shards >= 30 && r.owned.length === 1) ui.hint('upgrade');
  },
  boss(s: { name: string; phases: number; hp: number; phase: number; slow: boolean } | null): void {
    const k = s ? s.name + Math.round(s.hp * 400) + '|' + s.phase + s.slow : '';
    if (cache.boss === k) return;
    cache.boss = k;
    $('#bossbar').hidden = !s;
    if (!s) return;
    if ($('#bname').textContent !== s.name) {
      $('#bname').textContent = s.name;
      $('#bcuts').innerHTML = Array.from({ length: s.phases - 1 }, (_, i) => '<u style="left:' + ((i + 1) / s.phases) * 100 + '%"></u>').join('');
    }
    $('#bhp').style.transform = 'scaleX(' + Math.max(0, s.hp) + ')';
    $('#bossbar').classList.toggle('slow', s.slow);
    $('#bph').textContent = s.slow ? 'Staggered' : 'Phase ' + s.phase + ' of ' + s.phases;
  },
  /** Mid-level story callout. Never pauses play, never takes a tap, fades on its own. */
  story(title: string, text: string): void { banner('story', title, text, 4200); },
  /** Boss dialogue: a line of speech, non-blocking. */
  say(who: string, line: string, ms = 3600): void { banner('say', who, line, ms); },
  toast(a: string, b: string, ms = 2600): void {
    const t = $('#toast');
    t.innerHTML = '<b>' + a + '</b><span>' + b + '</span>';
    t.classList.remove('show');
    void t.offsetWidth;
    t.classList.add('show');
    window.clearTimeout(toastT);
    toastT = window.setTimeout(() => t.classList.remove('show'), ms);
  },
  hint(k: 'shatter' | 'shield' | 'upgrade'): void {
    if (seen.has(k)) return;
    seen.add(k);
    const m = {
      shatter: ['Turned to stone', 'Hit statues with fire for triple damage and extra shards'],
      shield: ['Shields stop fire', G.run.hasWand ? 'Petrify them first, or strike from behind' : 'Jump over them and strike from behind'],
      upgrade: ['Shards to spend', G.run.hasWand ? 'Open Upgrades to empower your wand and orbs' : 'Open Upgrades to strengthen your fire orbs and heart'],
    }[k];
    window.setTimeout(() => screen === 'play' && ui.toast(m[0], m[1], 3600), 500);
  },
  orbUnlocked(o: OrbDef): void { ui.toast(o.name + ' unlocked', o.note + '. Switch orbs any time.', 3400); },
  hurt(): void { const v = $('#veil'); v.classList.remove('ouch'); void v.offsetWidth; v.classList.add('ouch'); },
  levelStart(i: number, cp: boolean): void {
    cache = {};
    $('#bossbar').hidden = true;
    setScreen('play');
    document.body.classList.toggle('no-wand', !G.run.hasWand);
    if (cp) ui.toast('Risen again', 'Back at the last rune stone');
    else if (i === 0) ui.toast('Hold Fire to throw orbs', 'Tap Jump again in the air to double jump. Open chests for Soul Shards.', 5200);
    else if (!isBossLevel(i)) ui.toast(LEVELS[i].name, LEVELS[i].place);
  },
  wandClaimed(i: number): void {
    G.run.hasWand = true;
    save();
    document.body.classList.remove('no-wand');
    card(WAND_CARD, () => ui.levelDone(i));
  },
  levelDone(i: number): void {
    G.run.level = Math.min(FINAL_LEVEL, i + 1);
    G.run.max = Math.max(G.run.max, G.run.level);
    save();
    const w = worldOf(i);
    if (isWorldEnd(i) && i < FINAL_LEVEL && CLAIMED[w]) card(CLAIMED[w], () => levelCard(G.run.level));
    else levelCard(G.run.level);
  },
  defeat(): void {
    card({ kicker: 'Your fire gutters out', title: 'The Hollow Waits', text: ['The forest will not let you stay dead. Your power and your shards remain.'], go: 'Rise again' }, () => enter(hooks.level(), hooks.cp()), '', true);
  },
  victory(): void {
    const r = G.run;
    const m = Math.floor(r.time / 60);
    r.won = true;
    save();
    card(VICTORY, () => { hooks.quit(); map(); }, '<dl><div><dt>Defeated</dt><dd>' + r.kills + '</dd></div><div><dt>Petrified</dt><dd>' + r.stoned + '</dd></div><div><dt>Level</dt><dd>' + r.lv + '</dd></div><div><dt>Time</dt><dd>' + m + ':' + String(Math.floor(r.time % 60)).padStart(2, '0') + '</dd></div></dl>');
    setScreen('end');
  },
  layoutPads(): void { applyPads(screen === 'controls' && draftPads ? draftPads : padsLayout); },
  get screen(): string { return screen; },
};
