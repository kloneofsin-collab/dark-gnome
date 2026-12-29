// Playwright allows autoplay by default. Simulate a mobile browser that blocks Web Audio
// until the user touches the page or presses a key.
async function blockAudio(context, saved = {}) {
  await context.addInitScript((saved) => {
    if (!sessionStorage.getItem('qa-audio-init')) {
      sessionStorage.setItem('qa-audio-init', '1');
      for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v);
    }
    const Native = window.AudioContext;
    const contexts = [];
    let allowed = false;
    window.__audioContexts = contexts;
    for (const type of ['pointerdown', 'touchstart', 'keydown']) {
      window.addEventListener(type, (e) => { if (e.isTrusted) allowed = true; }, { capture: true, passive: true });
    }
    class BlockedAudioContext extends Native {
      constructor(...args) {
        super(...args);
        this.__blocked = !allowed;
        contexts.push(this);
        if (this.__blocked) super.suspend();
      }
      get state() { return this.__blocked ? 'suspended' : super.state; }
      resume() {
        if (!allowed) return new Promise(() => {});
        if (this.__blocked) {
          this.__blocked = false;
          return super.resume().then(() => { this.dispatchEvent(new Event('statechange')); });
        }
        return super.resume();
      }
      suspend() { return super.suspend(); }
    }
    window.AudioContext = BlockedAudioContext;
  }, saved);
}
module.exports = { blockAudio };
