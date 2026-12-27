import '@fontsource/pirata-one/latin-400.css';
import '@fontsource/alegreya/latin-400.css';
import '@fontsource/alegreya/latin-700.css';
import './style.css';
import Phaser from 'phaser';
import { buildPlayer } from './art/characters';
import { buildProps } from './art/scenery';
import { Play } from './game';
import { input } from './input';
import { G } from './state';
import { ui } from './ui';

if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');

function measure(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const touch = document.body.classList.contains('touch');
  const tall = touch && h > w;
  document.body.classList.toggle('tall', tall);
  // Rendering above 2x costs phones a lot and shows little.
  const dpr = Math.min(window.devicePixelRatio || 1, Math.max(w, h) > 1500 ? 1.25 : 2);
  Play.dims = { w, h, dpr, panel: tall ? Math.min(270, Math.round(h * 0.33)) : 0 };
  document.documentElement.style.setProperty('--panel', Play.dims.panel + 'px');
}
measure();

class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  create(): void {
    buildProps(this);
    buildPlayer(this);
    void Promise.all([document.fonts.load('24px "Pirata One"'), document.fonts.load('16px Alegreya')]).finally(() => {
      ui.init({
        play: (level, cp) => { game.scene.start('play', { level, cp }); },
        quit: () => game.scene.stop('play'),
        pause: (p) => { play().paused = p; },
        cp: () => play().cp,
        level: () => play().level,
        heal: (n) => { if (game.scene.isActive('play')) play().p.hp += n; },
      });
      document.body.classList.add('ready');
    });
  }
}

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
  }, 80);
});

// Read by qa/verify.cjs.
(window as unknown as { __dg: unknown }).__dg = { game, play, G, input, ui };
