import { audio } from './audio';
import { ART } from './ui';

let splash: HTMLElement | null = null;
let entered = false;
let swallowClick = false;
let swallowKey: string | null = null;

function dismiss(): void {
  entered = true;
  if (splash) { splash.remove(); splash = null; }
  document.getElementById('title')?.removeAttribute('inert');
}

/** Registered before the game finishes loading so even the earliest interaction unlocks sound. */
export function initEntry(): void {
  audio.unlock();

  window.addEventListener('pointerdown', () => {
    // A new gesture: don't swallow its click unless this one dismisses the splash.
    swallowClick = false;
  }, true);

  const interact = (e: Event): void => {
    audio.unlock();
    if (entered) return;
    if (splash) {
      const target = e.target as Node | null;
      if (e.type === 'keydown') {
        const k = e as KeyboardEvent;
        swallowKey = k.code;
        e.preventDefault();
        e.stopImmediatePropagation();
      } else if (target && splash.contains(target)) {
        swallowClick = true;
        e.stopImmediatePropagation();
      }
      dismiss();
    } else if (e.isTrusted) {
      // The player interacted while the game was still loading.
      entered = true;
    }
  };

  for (const type of ['pointerdown', 'touchstart', 'keydown']) {
    window.addEventListener(type, interact, { capture: true, passive: false });
  }
  // Some mobile browsers only grant audio permission when the finger lifts.
  // Retry within the same gesture so the player never needs a second tap.
  for (const type of ['pointerup', 'touchend', 'click']) {
    window.addEventListener(type, (e) => {
      if (!audio.running) audio.unlock();
      if (type === 'click' && swallowClick) {
        swallowClick = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, { capture: true, passive: false });
  }
  window.addEventListener('keydown', (e) => {
    if (swallowKey !== null && e.code === swallowKey && e.repeat) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
  window.addEventListener('keyup', (e) => {
    if (swallowKey !== null && e.code === swallowKey) swallowKey = null;
  }, true);

  // Before the UI initializes there is no visibility listener yet.
  document.addEventListener('visibilitychange', () => {
    if (!document.body.classList.contains('ready')) audio.hidden(document.hidden);
  });
}

export async function showEntry(): Promise<void> {
  // Try once more when the title is ready, in case the browser now permits autoplay.
  if (!entered && !audio.running) audio.unlock();
  if (entered || await audio.ready() || entered || audio.running) {
    dismiss();
    return;
  }

  splash = document.createElement('div');
  splash.id = 'splash';
  splash.setAttribute('role', 'button');
  splash.setAttribute('aria-label', 'Tap anywhere to enter Dark Gnome');
  splash.innerHTML = '<img class="wash" src="' + ART + '" alt=""><div class="art"><img src="' + ART + '" alt="The Dark Wizard Gnome in a misty forest"></div><div class="mist"></div><div class="copy"><h1>Dark Gnome</h1><h2>Conquest of the Hollow</h2><p class="enter">Tap anywhere to enter</p></div>';
  document.getElementById('stage')!.appendChild(splash);
  document.getElementById('title')?.setAttribute('inert', '');
  audio.onRunning(() => { if (splash) dismiss(); });
}
