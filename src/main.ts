import '@fontsource/pirata-one/latin-400.css';
import '@fontsource/alegreya/latin-400.css';
import '@fontsource/alegreya/latin-700.css';
import './style.css';
import Phaser from 'phaser';
import { buildPlayer, SHEETS } from './art/characters';
import { buildProps } from './art/scenery';
import { FOES, LEVELS, levelWithExtras } from './data';
import { Play } from './game';
import { input } from './input';
import { audio } from './audio';
import { G , wandCd } from './state';
import { ui } from './ui';
import { initEntry, showEntry } from './splash';

if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');

/** Set when a phone cannot be turned by the browser: the whole game is drawn sideways instead. */
let sideways = false;
const small = (): boolean => document.body.classList.contains('touch') || window.innerWidth < 620;

let booted = false;
function measure(): void {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const upright = H > W && small();
  if (!upright) sideways = false;
  const w = sideways ? H : W;
  const h = sideways ? W : H;
  const stage = document.getElementById('stage')!;
  stage.style.width = w + 'px';
  stage.style.height = h + 'px';
  stage.style.transform = sideways ? 'translateX(' + W + 'px) rotate(90deg)' : '';
  document.documentElement.style.setProperty('--vw', w / 100 + 'px');
  document.documentElement.style.setProperty('--vh', h / 100 + 'px');
  document.body.classList.toggle('short', h <= 480);
  document.body.classList.toggle('side', sideways);
  document.body.classList.toggle('upright', upright && !sideways);
  Play.hold = upright && !sideways;
  if (Play.hold) input.clear();
  const sc = booted ? game.scene.getScene('play') as Play | null : null;
  audio.hold(Play.hold || !!sc?.paused);
  // Rendering above 2x costs phones a lot and shows little.
  const dpr = Math.min(window.devicePixelRatio || 1, Math.max(w, h) > 1500 ? 1.25 : 2);
  Play.dims = { w, h, dpr };
}

async function wide(force: boolean): Promise<void> {
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch { /* not offered here */ }
  try {
    await (screen.orientation as unknown as { lock(o: string): Promise<void> }).lock('landscape');
  } catch { /* not offered here */ }
  if (!force) return;
  window.setTimeout(() => {
    if (window.innerHeight > window.innerWidth) { sideways = true; window.dispatchEvent(new Event('resize')); }
  }, 500);
}
measure();
initEntry();

class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  create(): void {
    buildProps(this);
    buildPlayer(this);
    void Promise.all([document.fonts.load('24px "Pirata One"'), document.fonts.load('16px Alegreya')]).finally(() => {
      ui.init({
        play: (level, cp) => { game.scene.start('play', { level, cp }); },
        quit: () => game.scene.stop('play'),
        pause: (p) => { play().paused = p; audio.hold(p || Play.hold); },
        cp: () => play().cp,
        level: () => play().level,
        wide: (force) => void wide(force),
        heal: (n) => { if (game.scene.isActive('play')) play().p.hp += n; },
      });
      void showEntry().finally(() => document.body.classList.add('ready'));
    });
  }
}

booted = true;
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#05070b',
  scale: { mode: Phaser.Scale.NONE, width: Play.dims.w * Play.dims.dpr, height: Play.dims.h * Play.dims.dpr, zoom: 1 / Play.dims.dpr },
  render: { antialias: true, powerPreference: 'high-performance' },
  input: { keyboard: false, mouse: false, touch: false, gamepad: false },
  audio: { noAudio: true },
  banner: false,
  scene: [Boot, Play],
});
const play = (): Play => game.scene.getScene('play') as Play;

let timer = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    measure();
    const { w, h, dpr } = Play.dims;
    game.scale.setZoom(1 / dpr);
    game.scale.resize(w * dpr, h * dpr);
    if (game.scene.isActive('play')) play().layout();
    ui.layoutPads();
  }, 80);
});

// Read by qa/verify.cjs.
(window as unknown as { __dg: unknown }).__dg = { levelWithExtras, game, play, G, input, ui, LEVELS, FOES, SHEETS, Play, audio, wandCd };
