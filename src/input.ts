export type Act = 'left' | 'right' | 'jump' | 'fire' | 'wand';
const KEYS: Record<string, Act> = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyW: 'jump', ArrowUp: 'jump', Space: 'jump', KeyJ: 'fire', KeyZ: 'fire', KeyK: 'wand', KeyX: 'wand' };

const keys = new Set<string>();
const touch = new Set<Act>();
let jumpQ = 0;

export const input = {
  held(a: Act): boolean {
    if (touch.has(a)) return true;
    for (const k of keys) if (KEYS[k] === a) return true;
    return false;
  },
  takeJump(): boolean {
    const q = jumpQ > 0;
    jumpQ = 0;
    return q;
  },
  setTouch(next: Set<Act>): void {
    if (next.has('jump') && !touch.has('jump')) jumpQ++;
    touch.clear();
    next.forEach((a) => touch.add(a));
  },
  key(code: string, down: boolean): boolean {
    if (!(code in KEYS)) return false;
    if (down && KEYS[code] === 'jump' && !keys.has(code)) jumpQ++;
    if (down) keys.add(code);
    else keys.delete(code);
    return true;
  },
  clear(): void { keys.clear(); touch.clear(); jumpQ = 0; },
};
