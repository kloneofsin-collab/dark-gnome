export type OrbId = 'ember' | 'hellfire' | 'seeker' | 'nova';
export type WandId = 'bolt' | 'wave' | 'shatter' | 'chain' | 'gaze';
export type StatId = 'cool' | 'orb' | 'hp' | 'last';
export type FoeType = 'scout' | 'sprite' | 'golem' | 'archer' | 'warden' | 'guard' | 'shield' | 'mage' | 'bat' | 'crawler' | 'lurker' | 'toad' | 'stalker' | 'witch' | 'thorn' | 'pixie' | 'lancer' | 'rscout' | 'canopy' | 'boss' | 'troll' | 'bogmother' | 'nightbloom' | 'oakshield' | 'king';
export type Ai = 'melee' | 'charge' | 'shield' | 'slam' | 'lob' | 'aim' | 'fan' | 'fly' | 'flyshoot' | 'hop' | 'boss';

export interface OrbDef { id: OrbId; name: string; lv: number; dmg: number; cd: number; speed: number; color: number; hot: number; note: string }
export const ORBS: OrbDef[] = [
  { id: 'ember', name: 'Ember Orb', lv: 1, dmg: 16, cd: 0.27, speed: 760, color: 0xff7a1c, hot: 0xffe28a, note: 'Fast fire bolt' },
  { id: 'hellfire', name: 'Hellfire Spread', lv: 2, dmg: 11, cd: 0.4, speed: 690, color: 0xff3d14, hot: 0xffc05a, note: 'Three-way fan' },
  { id: 'seeker', name: 'Soulflame Seeker', lv: 3, dmg: 17, cd: 0.46, speed: 520, color: 0x7a5cff, hot: 0xc9d4ff, note: 'Twin homing flames' },
  { id: 'nova', name: 'Abyssal Nova', lv: 4, dmg: 62, cd: 0.88, speed: 470, color: 0xc4122e, hot: 0xff9a7a, note: 'Heavy blast radius' },
];

export interface WandDef { id: WandId; name: string; cost: number; note: string }
export const WANDS: WandDef[] = [
  { id: 'bolt', name: 'Petrify Bolt', cost: 0, note: 'Turns one enemy to stone.' },
  { id: 'wave', name: 'Gorgon Wave', cost: 30, note: 'A wide wave petrifies everything in front of you.' },
  { id: 'shatter', name: 'Shatter Curse', cost: 50, note: 'Statues burst into shrapnel that wounds nearby foes.' },
  { id: 'chain', name: 'Obsidian Chain', cost: 75, note: 'The curse leaps to three more enemies.' },
  { id: 'gaze', name: 'Basilisk Gaze', cost: 260, note: 'Petrifies everything around you, near and far.' },
];
export interface StatDef { id: StatId; name: string; base: number; step: number; max: number; note: string }
export const STATS: StatDef[] = [
  { id: 'cool', name: 'Quick Wand', base: 12, step: 9, max: 10, note: 'Wand recharges 9% faster' },
  { id: 'orb', name: 'Orb Power', base: 14, step: 11, max: 15, note: 'Orbs hit 14% harder' },
  { id: 'hp', name: 'Gnarled Heart', base: 12, step: 9, max: 15, note: '+20 max health' },
  { id: 'last', name: 'Lasting Stone', base: 20, step: 14, max: 6, note: 'Statues stay stone 0.8s longer' },
];

/** Total XP needed to reach level index+1. */
export const XP_AT = [0, 80, 330, 680, 1080];
for (let i = 5; i < 24; i++) XP_AT.push(XP_AT[i - 1] + 330 + i * 12);
export const MAX_LV = XP_AT.length;

export interface FoeDef { name: string; ai: Ai; hp: number; w: number; h: number; speed: number; dmg: number; xp: number; shards: number; wind: number; cd: number; range: number }
const F = (name: string, ai: Ai, hp: number, w: number, h: number, speed: number, dmg: number, xp: number, shards: number, wind: number, cd: number, range: number): FoeDef => ({ name, ai, hp, w, h, speed, dmg, xp, shards, wind, cd, range });
export const FOES: Record<FoeType, FoeDef> = {
  scout: F('Gnome Scout', 'melee', 34, 40, 66, 105, 9, 10, 2, 0.42, 1.2, 96),
  sprite: F('Forest Sprite', 'fly', 20, 40, 44, 95, 8, 9, 2, 0.4, 2.2, 330),
  golem: F('Moss Golem', 'slam', 120, 74, 92, 48, 15, 24, 5, 0.85, 1.8, 190),
  archer: F('Toadstool Archer', 'lob', 38, 42, 68, 70, 10, 14, 3, 0.6, 1.7, 540),
  warden: F('Lantern Warden', 'aim', 60, 44, 80, 62, 12, 17, 3, 0.65, 2, 480),
  guard: F('Royal Guard', 'charge', 72, 46, 82, 90, 14, 17, 3, 0.6, 1.6, 290),
  shield: F('Shield-Bearer', 'shield', 88, 54, 86, 56, 14, 20, 4, 0.5, 1.4, 96),
  mage: F('Crystal Mage', 'fan', 54, 44, 84, 55, 11, 20, 4, 0.7, 2.1, 540),
  bat: F('Cave Bat', 'fly', 24, 44, 40, 125, 8, 10, 2, 0.35, 1.7, 360),
  crawler: F('Crystal Crawler', 'melee', 48, 62, 44, 125, 10, 14, 3, 0.4, 1.1, 120),
  lurker: F('Stone Lurker', 'slam', 95, 70, 74, 62, 14, 22, 4, 0.7, 1.7, 190),
  toad: F('Bog Toad', 'hop', 52, 60, 48, 0, 11, 15, 3, 0.45, 1.3, 420),
  stalker: F('Mire Stalker', 'charge', 66, 56, 68, 100, 13, 18, 3, 0.5, 1.5, 270),
  witch: F('Swamp Witch', 'lob', 54, 42, 84, 58, 12, 20, 4, 0.65, 2, 560),
  thorn: F('Thorn Sprite', 'fly', 34, 42, 46, 125, 10, 13, 2, 0.35, 1.6, 360),
  pixie: F('Dark Pixie', 'flyshoot', 38, 40, 46, 85, 10, 16, 3, 0.55, 1.9, 480),
  lancer: F('Fae Lancer', 'charge', 74, 44, 84, 105, 14, 20, 4, 0.55, 1.4, 320),
  rscout: F('Royal Scout', 'melee', 46, 40, 66, 135, 11, 14, 3, 0.36, 1, 105),
  canopy: F('Canopy Archer', 'aim', 46, 42, 74, 70, 12, 18, 3, 0.6, 1.7, 600),
  boss: F('Sir Brambleiron', 'boss', 3600, 120, 178, 82, 18, 160, 34, 0.8, 1.3, 0),
  troll: F('Gloomfang', 'boss', 5600, 130, 170, 92, 18, 180, 44, 0.8, 1.3, 0),
  bogmother: F('Bogmother Muckroot', 'boss', 8200, 170, 140, 58, 18, 200, 54, 0.8, 1.3, 0),
  nightbloom: F('Queen Nightbloom', 'boss', 11000, 84, 178, 100, 17, 220, 64, 0.8, 1.3, 0),
  oakshield: F('Captain Oakshield', 'boss', 12500, 124, 176, 98, 18, 240, 74, 0.8, 1.3, 0),
  king: F('Gnome King Alderheart', 'boss', 27000, 130, 200, 96, 19, 400, 120, 0.8, 1.3, 0),
};

export type Attack = 'slam' | 'barrage' | 'summon' | 'charge' | 'leap' | 'roots' | 'volley' | 'bloom' | 'blink';
export interface BossDef {
  title: string; sub: string; phases: Attack[][]; cries: Partial<Record<Attack, string>>; turns: string[];
  adds: FoeType[]; drop: 'acorn' | 'rockfall' | 'petal' | 'bubble'; shot: 'bubble' | 'petal' | 'crystal' | 'royal'; floats?: boolean;
}
export const BOSSES: Partial<Record<FoeType, BossDef>> = {
  boss: { title: 'Sir Brambleiron', sub: 'Grand Warden of the forest', phases: [['slam', 'barrage'], ['slam', 'barrage', 'summon'], ['slam', 'barrage', 'summon', 'charge']], cries: { barrage: 'ROYAL ACORNS!', summon: 'TO ME, SCOUTS!' }, turns: ['ARMOR CRACKED!', 'ENRAGED!'], adds: ['scout', 'scout'], drop: 'acorn', shot: 'crystal' },
  troll: { title: 'Gloomfang', sub: 'The Cavern Troll', phases: [['slam', 'leap'], ['slam', 'leap', 'barrage'], ['leap', 'barrage', 'charge', 'summon']], cries: { barrage: 'THE ROOF FALLS!', summon: 'SCREEEECH!' }, turns: ['THE CAVE SHAKES!', 'BLOOD MAD!'], adds: ['bat', 'bat'], drop: 'rockfall', shot: 'crystal' },
  bogmother: { title: 'Bogmother Muckroot', sub: 'She who drowned the village', phases: [['volley', 'roots'], ['volley', 'roots', 'leap', 'summon'], ['volley', 'roots', 'leap', 'barrage', 'summon']], cries: { volley: 'BLORP!', roots: 'ROOTS, RISE!', summon: 'COME, CHILDREN!', barrage: 'DROWN!' }, turns: ['THE BOG BOILS!', 'MOTHER IS ANGRY!'], adds: ['toad', 'toad'], drop: 'bubble', shot: 'bubble' },
  nightbloom: { title: 'Queen Nightbloom', sub: 'The deadliest flower', phases: [['volley', 'blink', 'roots'], ['volley', 'blink', 'roots', 'bloom'], ['bloom', 'blink', 'roots', 'barrage', 'summon']], cries: { volley: 'PRETTY, PRETTY!', roots: 'THORNS!', bloom: 'BLOOM!', summon: 'DANCE FOR ME!', barrage: 'PETALFALL!' }, turns: ['HER PETALS OPEN!', 'NIGHT FALLS!'], adds: ['thorn', 'pixie'], drop: 'petal', shot: 'petal', floats: true },
  oakshield: { title: 'Captain Oakshield', sub: 'Shield of the tree houses', phases: [['charge', 'slam'], ['charge', 'slam', 'barrage', 'summon'], ['charge', 'leap', 'slam', 'barrage', 'summon']], cries: { barrage: 'LOOSE ACORNS!', summon: 'ROYAL SCOUTS!' }, turns: ['SHIELD SPLINTERED!', 'LAST STAND!'], adds: ['rscout', 'rscout'], drop: 'acorn', shot: 'crystal' },
  king: { title: 'The Gnome King', sub: 'Alderheart, Lord of the Great Tree Castle', phases: [['slam', 'volley', 'barrage'], ['slam', 'volley', 'roots', 'summon'], ['leap', 'roots', 'bloom', 'charge', 'barrage'], ['leap', 'bloom', 'roots', 'charge', 'volley', 'summon', 'barrage']], cries: { volley: 'KNEEL!', barrage: 'ACORNS OF THE CROWN!', roots: 'THE TREE OBEYS ME!', summon: 'ROYAL GUARD!', bloom: 'BY MY CROWN!' }, turns: ['THE KING RISES!', 'THE TREE WAKES!', 'THE CROWN BURNS!'], adds: ['guard', 'rscout'], drop: 'acorn', shot: 'royal' },
};

export type Surface = [number, number, number, ('deck' | 'bridge')?];
export interface LevelDef {
  name: string; place: string; length: number;
  ground: Surface[]; plats: [number, number, number][];
  foes: [FoeType, number, number?][]; shards: [number, number, number][]; hearts: [number, number][];
  checkpoints: number[]; thorns: [number, number, number][]; exit: number;
}

export const WORLDS = ['Dark Forest', 'Dark Caves', 'Dark Swamps', 'Deadly Fairy Forest', 'Gnome Tree Houses', 'Great Tree Castle'];
export const worldOf = (lv: number): number => Math.floor(lv / 4);

export interface Card { kicker: string; title: string; text: string[]; go: string }
export const PROLOGUE: Card = {
  kicker: 'The Hollow, long after midnight', title: 'The Exile Returns',
  text: ['They called you a curse and drove you out beneath the dead pines. The gnomes barred their gates and forgot your name.', 'The forest did not forget. It gave you fire for your hands and a wand that turns flesh to stone.', 'Tonight, the Hollow is yours. Then the kingdom.'],
  go: 'Continue',
};
export const STORY: [string, string][] = [
  ['Gnome Scouts patrol the forest edge, and the sprites carry their warnings. Silence them all.', 'Enter the mire'],
  ['The mire kneels. Deeper in, Moss Golems wake and wardens raise their lanterns against you.', 'Enter the thicket'],
  ['The gnomes bury their wardens along this road. Tonight there will be more of them to bury.', 'Walk the road'],
  ['Sir Brambleiron has guarded this forest for a hundred years. Break him and the trees are yours.', 'Face the Warden'],
  ['The gnomes sealed the forest road, so you will go under it. Something down there glitters, and it has legs.', 'Go below'],
  ['Every sound comes back twice in the galleries. Climb the ledges and trust your second jump.', 'Climb'],
  ['The boulders are breathing. Burn them before they stand up.', 'Go deeper'],
  ['Gloomfang the troll has eaten every army that came this way. He leaps. Do not be underneath.', 'Wake the troll'],
  ['The caves empty into black water. The planks hold, mostly. The toads are hungrier than they look.', 'Step onto the planks'],
  ['Witches keep the green lamps burning. They throw what they brew.', 'Follow the lights'],
  ['An old village sleeps under this water. Its roots remember who drowned it.', 'Wade in'],
  ['Bogmother Muckroot rises from her pool. Watch the ground: her roots come up through it.', 'Meet the Bogmother'],
  ['Flowers as tall as towers, and not one of them kind. The fair folk have already seen you.', 'Enter the petals'],
  ['The thorns move when you are not looking. Take the high path where you can.', 'Enter the maze'],
  ['Lanterns, music, dancing. You were not invited.', 'Spoil the party'],
  ['Queen Nightbloom never stands still. Strike when she stops to sing.', 'Court the Queen'],
  ['Sunlight, and warm windows in the trees. The Gnome Kingdom at last. Cross its bridges and burn its peace.', 'Climb to the village'],
  ['Bridge after bridge, house after house. The archers have the high branches.', 'Take the rope road'],
  ['The market bell is ringing. Every shield in the village is coming to meet you.', 'Ring it louder'],
  ['Captain Oakshield blocks fire from the front. Stone does not care about shields.', 'Break the shield'],
  ['A tree so vast they carved a castle from it. The roots are its walls, and the walls are alive.', 'Storm the Rootgate'],
  ['Climb the bark battlements. The whole Royal Guard stands between you and the crown.', 'Climb the wall'],
  ['Colored light falls through the heart of the tree. The throne room is one door away.', 'Enter the hall'],
  ['The Gnome King exiled you himself. He has a hammer, a crown and a living castle. You have fire, and stone.', 'Face the Gnome King'],
];
export const VICTORY: Card = {
  kicker: 'The Gnome King has fallen', title: 'Lord of the Hollow',
  text: ['Alderheart lies in pieces before his own throne, and every piece is stone.', 'Forest, cave, swamp, bower, village and castle. You burned your name into all of them.'],
  go: 'Back to the map',
};
export { LEVELS } from './levels';
