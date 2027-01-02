export type OrbId = 'ember' | 'hellfire' | 'seeker' | 'nova';
export type WandId = 'bolt' | 'wave' | 'shatter' | 'chain' | 'gaze';
export type StatId = 'cool' | 'orb' | 'hp' | 'last';
export type FoeType =
  | 'scout' | 'sprite' | 'golem' | 'archer' | 'warden' | 'guard' | 'shield' | 'mage'
  | 'bat' | 'crawler' | 'lurker' | 'toad' | 'stalker' | 'witch' | 'thorn' | 'pixie' | 'lancer' | 'rscout' | 'canopy'
  | 'boss' | 'troll' | 'bogmother' | 'nightbloom' | 'oakshield' | 'king'
  | 'twhelp' | 'tbrute' | 'thurler'
  | 'oraider' | 'oshaman' | 'owarg'
  | 'eranger' | 'eblade' | 'ehawk'
  | 'dguard' | 'dsmith' | 'dbomb'
  | 'mfoot' | 'mknight' | 'mcross' | 'mcleric'
  | 'trollboss' | 'orcboss' | 'elfboss' | 'dwarfboss' | 'gateboss' | 'manking';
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
export interface StatDef { id: StatId; name: string; base: number; step: number; max: number; note: string; wand?: boolean }
export const STATS: StatDef[] = [
  { id: 'cool', name: 'Quick Wand', base: 12, step: 9, max: 10, note: 'Wand recharges 11% faster', wand: true },
  { id: 'orb', name: 'Orb Power', base: 14, step: 11, max: 15, note: 'Orbs hit 14% harder' },
  { id: 'hp', name: 'Gnarled Heart', base: 12, step: 9, max: 15, note: '+20 max health' },
  { id: 'last', name: 'Lasting Stone', base: 20, step: 14, max: 6, note: 'Statues stay stone 0.8s longer', wand: true },
];

/** Total XP needed to reach level index+1. */
export const XP_AT = [0, 80, 330, 680, 1080];
for (let i = 5; i < 40; i++) XP_AT.push(XP_AT[i - 1] + 330 + i * 14);
export const MAX_LV = XP_AT.length;

export interface FoeDef { name: string; ai: Ai; hp: number; w: number; h: number; speed: number; dmg: number; xp: number; shards: number; wind: number; cd: number; range: number }
const F = (name: string, ai: Ai, hp: number, w: number, h: number, speed: number, dmg: number, xp: number, shards: number, wind: number, cd: number, range: number): FoeDef => ({ name, ai, hp, w, h, speed, dmg, xp, shards, wind, cd, range });
export const FOES: Record<FoeType, FoeDef> = {
  scout: F('Gnome Scout', 'melee', 34, 40, 66, 105, 9, 10, 0, 0.42, 1.2, 96),
  sprite: F('Forest Sprite', 'fly', 20, 40, 44, 95, 8, 9, 0, 0.4, 2.2, 330),
  golem: F('Moss Golem', 'slam', 120, 74, 92, 48, 15, 24, 0, 0.85, 1.8, 190),
  archer: F('Toadstool Archer', 'lob', 38, 42, 68, 70, 10, 14, 0, 0.6, 1.7, 540),
  warden: F('Lantern Warden', 'aim', 60, 44, 80, 62, 12, 17, 0, 0.65, 2, 480),
  guard: F('Royal Guard', 'charge', 72, 46, 82, 90, 14, 17, 0, 0.6, 1.6, 290),
  shield: F('Shield-Bearer', 'shield', 88, 54, 86, 56, 14, 20, 0, 0.5, 1.4, 96),
  mage: F('Crystal Mage', 'fan', 54, 44, 84, 55, 11, 20, 0, 0.7, 2.1, 540),
  bat: F('Cave Bat', 'fly', 24, 44, 40, 125, 8, 10, 0, 0.35, 1.7, 360),
  crawler: F('Crystal Crawler', 'melee', 48, 62, 44, 125, 10, 14, 0, 0.4, 1.1, 120),
  lurker: F('Stone Lurker', 'slam', 95, 70, 74, 62, 14, 22, 0, 0.7, 1.7, 190),
  toad: F('Bog Toad', 'hop', 52, 60, 48, 0, 11, 15, 0, 0.45, 1.3, 420),
  stalker: F('Mire Stalker', 'charge', 66, 56, 68, 100, 13, 18, 0, 0.5, 1.5, 270),
  witch: F('Swamp Witch', 'lob', 54, 42, 84, 58, 12, 20, 0, 0.65, 2, 560),
  thorn: F('Thorn Sprite', 'fly', 34, 42, 46, 125, 10, 13, 0, 0.35, 1.6, 360),
  pixie: F('Dark Pixie', 'flyshoot', 38, 40, 46, 85, 10, 16, 0, 0.55, 1.9, 480),
  lancer: F('Fae Lancer', 'charge', 74, 44, 84, 105, 14, 20, 0, 0.55, 1.4, 320),
  rscout: F('Royal Scout', 'melee', 46, 40, 66, 135, 11, 14, 0, 0.36, 1, 105),
  canopy: F('Canopy Archer', 'aim', 46, 42, 74, 70, 12, 18, 0, 0.6, 1.7, 600),
  // Campaign 2 regular enemies (worlds 7-11)
  twhelp: F('Troll Whelp', 'hop', 64, 56, 54, 0, 12, 20, 0, 0.42, 1.25, 430),
  tbrute: F('Crag Troll', 'slam', 136, 78, 96, 56, 16, 28, 0, 0.78, 1.65, 200),
  thurler: F('Boulder Hurler', 'lob', 76, 58, 84, 62, 14, 24, 0, 0.62, 1.75, 560),
  oraider: F('Orc Raider', 'charge', 88, 54, 84, 112, 15, 26, 0, 0.52, 1.45, 310),
  oshaman: F('Orc Shaman', 'fan', 68, 46, 84, 64, 13, 25, 0, 0.64, 1.95, 540),
  owarg: F('Ash Hound', 'melee', 62, 64, 48, 150, 13, 22, 0, 0.34, 0.95, 115),
  eranger: F('Elven Ranger', 'aim', 62, 42, 82, 88, 13, 25, 0, 0.54, 1.55, 620),
  eblade: F('Silverblade', 'charge', 84, 46, 84, 126, 15, 27, 0, 0.48, 1.35, 330),
  ehawk: F('Silverwing', 'flyshoot', 50, 48, 48, 108, 12, 23, 0, 0.5, 1.75, 500),
  dguard: F('Ironbeard', 'shield', 112, 56, 78, 58, 16, 30, 0, 0.48, 1.35, 100),
  dsmith: F('Runesmith', 'slam', 142, 68, 84, 60, 17, 32, 0, 0.72, 1.6, 200),
  dbomb: F('Forge Sapper', 'lob', 74, 48, 72, 72, 14, 26, 0, 0.58, 1.65, 560),
  mfoot: F('Man-at-Arms', 'melee', 82, 46, 84, 124, 15, 28, 0, 0.38, 1.05, 112),
  mknight: F('Iron Knight', 'shield', 124, 58, 90, 64, 17, 34, 0, 0.48, 1.35, 106),
  mcross: F('Crossbowman', 'aim', 70, 44, 82, 74, 14, 28, 0, 0.56, 1.6, 620),
  mcleric: F('Royal War-Mage', 'fan', 78, 46, 86, 62, 14, 30, 0, 0.64, 1.85, 560),
  // Campaign 1 bosses (levels 4, 8, 12, 16, 20, 24)
  boss: F('Sir Brambleiron', 'boss', 3600, 120, 178, 82, 18, 160, 45, 0.8, 1.3, 0),
  troll: F('Gloomfang', 'boss', 5600, 130, 170, 92, 18, 180, 55, 0.8, 1.3, 0),
  bogmother: F('Bogmother Muckroot', 'boss', 8200, 170, 140, 58, 18, 200, 65, 0.8, 1.3, 0),
  nightbloom: F('Queen Nightbloom', 'boss', 11000, 84, 178, 100, 17, 220, 75, 0.8, 1.3, 0),
  oakshield: F('Captain Oakshield', 'boss', 12500, 124, 176, 98, 18, 240, 85, 0.8, 1.3, 0),
  king: F('Gnome King Alderheart', 'boss', 27000, 130, 200, 96, 19, 400, 120, 0.8, 1.3, 0),
  // Campaign 2 bosses (levels 29, 34, 39, 44, 47, 49)
  trollboss: F('Grimjaw the Bridge-Breaker', 'boss', 31000, 144, 188, 88, 20, 440, 100, 0.78, 1.25, 0),
  orcboss: F('Warlord Ironhide', 'boss', 36000, 136, 190, 106, 20, 480, 110, 0.74, 1.2, 0),
  elfboss: F('High Warden Sylvaris', 'boss', 40000, 94, 186, 118, 19, 520, 115, 0.7, 1.15, 0),
  dwarfboss: F('Thane Stonehammer', 'boss', 45000, 132, 174, 86, 21, 560, 125, 0.76, 1.2, 0),
  gateboss: F('Sir Valen, Gate Captain', 'boss', 49000, 126, 188, 104, 21, 600, 135, 0.72, 1.15, 0),
  manking: F('King Aldric of Man', 'boss', 64000, 136, 204, 104, 22, 900, 160, 0.72, 1.15, 0),
};

export type Attack = 'slam' | 'barrage' | 'summon' | 'charge' | 'leap' | 'roots' | 'volley' | 'bloom' | 'blink' | 'pincer';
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
  trollboss: { title: 'Grimjaw', sub: 'The Bridge-Breaker of the Troll Lands', phases: [['slam', 'leap'], ['slam', 'leap', 'barrage', 'summon'], ['leap', 'slam', 'barrage', 'charge', 'summon']], cries: { barrage: 'CRAGFALL!', summon: 'WHELPS, FEAST!', leap: 'CRUSH THE BRIDGE!' }, turns: ['BONES CRACK!', 'TROLL FURY!'], adds: ['twhelp', 'twhelp'], drop: 'rockfall', shot: 'bubble' },
  orcboss: { title: 'Warlord Ironhide', sub: 'Scourge of the Orc Wastes', phases: [['charge', 'slam', 'volley'], ['charge', 'leap', 'volley', 'summon'], ['charge', 'leap', 'slam', 'barrage', 'summon']], cries: { volley: 'AXES OF ASH!', summon: 'RAIDERS, KILL!', charge: 'BLOOD AND IRON!' }, turns: ['WARHORNS BLOW!', 'IRON RAGE!'], adds: ['owarg', 'oraider'], drop: 'rockfall', shot: 'royal' },
  elfboss: { title: 'High Warden Sylvaris', sub: 'Silver Blade of the Elven Woods', phases: [['blink', 'volley', 'roots'], ['blink', 'volley', 'bloom', 'summon'], ['blink', 'bloom', 'roots', 'barrage', 'summon']], cries: { volley: 'STARLIGHT ARROWS!', roots: 'SILVER BRIARS!', bloom: 'MOONBURST!', summon: 'HAWKS, STRIKE!', barrage: 'ARROW STORM!' }, turns: ['THE CANOPY SINGS!', 'SILVER WRATH!'], adds: ['ehawk', 'eranger'], drop: 'petal', shot: 'petal' },
  dwarfboss: { title: 'Thane Stonehammer', sub: 'Forge-Lord of the Dwarven Halls', phases: [['slam', 'barrage', 'roots'], ['slam', 'charge', 'barrage', 'summon'], ['slam', 'leap', 'charge', 'roots', 'barrage', 'summon']], cries: { barrage: 'FORGEFALL!', roots: 'MAGMA VEINS!', summon: 'IRONBEARDS, HOLD!', slam: 'ANVIL STRIKE!' }, turns: ['THE FORGE ROARS!', 'MOLTEN OATH!'], adds: ['dguard', 'dbomb'], drop: 'rockfall', shot: 'royal' },
  gateboss: { title: 'Sir Valen', sub: 'Gate Captain of the Kingdom of Man', phases: [['charge', 'slam', 'volley'], ['charge', 'slam', 'barrage', 'summon'], ['charge', 'leap', 'slam', 'volley', 'barrage', 'summon']], cries: { barrage: 'HOLD THE GATE!', summon: 'MEN-AT-ARMS!', volley: 'STEEL SALVO!' }, turns: ['SHIELD RAISED!', 'FOR THE KING!'], adds: ['mfoot', 'mcross'], drop: 'acorn', shot: 'royal' },
  manking: { title: 'The King of Man', sub: 'King Aldric, Sovereign of the Stone Citadel', phases: [['slam', 'volley', 'barrage'], ['charge', 'volley', 'roots', 'summon'], ['leap', 'bloom', 'roots', 'charge', 'barrage'], ['leap', 'bloom', 'roots', 'charge', 'volley', 'summon', 'barrage']], cries: { volley: 'ROYAL JUDGEMENT!', barrage: 'RAIN OF STEEL!', roots: 'THE CITADEL STANDS!', summon: 'KNIGHTS OF THE REALM!', bloom: 'BY CROWN AND SWORD!' }, turns: ['THE CITADEL SHAKES!', 'ROYAL WRATH!', 'LAST KING OF MAN!'], adds: ['mknight', 'mfoot'], drop: 'rockfall', shot: 'royal' },
};

export type Surface = [number, number, number, ('deck' | 'bridge')?];
export interface LevelDef {
  name: string; place: string; length: number;
  ground: Surface[]; plats: [number, number, number][];
  foes: [FoeType, number, number?][]; shards: [number, number, number][]; hearts: [number, number][];
  chests?: [number, number, number][];
  checkpoints: number[]; thorns: [number, number, number][]; exit: number;
}

export const WORLDS = [
  'Dark Forest', 'Dark Caves', 'Dark Swamps', 'Deadly Fairy Forest', 'Gnome Tree Houses', 'Great Tree Castle',
  'Troll Lands', 'Orc Wastes', 'Elven Woods', 'Dwarven Halls', 'Castle Kingdom of Man',
];
export const WORLD_RANGES: [number, number][] = [
  [0, 3], [4, 7], [8, 11], [12, 15], [16, 19], [20, 23],
  [24, 28], [29, 33], [34, 38], [39, 43], [44, 48],
];
export const BOSS_LEVELS = new Set([3, 7, 11, 15, 19, 23, 28, 33, 38, 43, 46, 48]);
export const FINAL_LEVEL = 48;
export const worldOf = (lv: number): number => lv < 24 ? Math.floor(lv / 4) : 6 + Math.floor((lv - 24) / 5);
export const levelInWorld = (lv: number): number => lv < 24 ? lv % 4 : (lv - 24) % 5;
export const isWorldStart = (lv: number): boolean => levelInWorld(lv) === 0;
export const isBossLevel = (lv: number): boolean => BOSS_LEVELS.has(lv);
export const isWorldEnd = (lv: number): boolean => lv === WORLD_RANGES[worldOf(lv)][1];

export interface Card { kicker: string; title: string; text: string[]; go: string; art?: string }
export const PROLOGUE: Card = {
  kicker: 'The Hollow, long after midnight', title: 'The Exile Returns',
  text: ['They called you a curse and drove you out beneath the dead pines. The gnomes barred their gates and forgot your name.', 'The forest did not forget. It gave you fire for your hands, and whispered of a petrifying wand locked in the Fairy Queen\'s chest.', 'Tonight, the Hollow is yours. Then the kingdoms beyond.'],
  go: 'Continue',
};
export const WAND_CARD: Card = {
  art: 'story/wand-chest',
  kicker: 'Spoils of the Fairy Queen', title: 'The Wand of Stone',
  text: ['Inside Nightbloom\'s gilded chest rests a pale wand carved from petrified elderwood, pulsing with cold teal light.', 'One flick turns living flesh to brittle stone. Its magic recharges slowly at first — spend Soul Shards in the Grimoire to quicken it and unlock new curses.'],
  go: 'Claim the Wand',
};
export const STORY: [string, string][] = [
  ['The pines remember the night they drove you out. The scouts still walk the old paths, carrying word of the exile. Tonight the whispering stops.', 'Enter the mire'],
  ['Word has reached the deep woods. Moss Golems stir under the roots, and the wardens light their lanterns to find you.', 'Enter the thicket'],
  ['The wardens bury their dead along this road, beneath stones carved with your name as a curse. Leave the graves fuller than you found them.', 'Walk the road'],
  ['Sir Brambleiron has held this forest for a hundred years. He swears no exile will pass. Break him, and the forest is yours.', 'Face the Warden'],
  ['The gnomes sealed the forest road with fallen stone. So you go under it, into caves that glitter, where things with too many legs are waiting.', 'Go below'],
  ['Every footstep comes back twice in the galleries. Climb the shelves, cross the stone bridges, and trust your second jump.', 'Climb'],
  ['The boulders down here are breathing. Some of them are sleeping. Wake them with fire, or slip past before they stand.', 'Go deeper'],
  ['Gloomfang has eaten every army sent into these caves. The troll leaps, and the roof comes down with him. Do not be underneath.', 'Wake the troll'],
  ['The caves empty into black water. Drowned planks lead across the mire, and the toads are hungrier than they look.', 'Step onto the planks'],
  ['Green lamps burn over the fen, lit by witches who never sleep. They throw what they brew, and it burns colder than fire.', 'Follow the lights'],
  ['An old gnome village sleeps under this water. Its roots remember who drowned it, and something in the pool remembers too.', 'Wade in'],
  ['Bogmother Muckroot rises from her pool. Watch the ground, for her roots come up through it wherever you stand.', 'Meet the Bogmother'],
  ['Past the swamp the flowers grow as tall as towers, and not one of them is kind. The fair folk have already seen you.', 'Enter the petals'],
  ['The thorns move when you are not looking. Take the high path over them where you can, and burn what waits on the low one.', 'Enter the maze'],
  ['Lanterns, music, dancing. The fair folk hold their revel on the graves of gnomes. You were not invited.', 'Spoil the party'],
  ['Queen Nightbloom guards the Wand of Stone in her gilded chest. Scorch her wings with fire when she dips low to bring her down.', 'Court the Queen'],
  ['Sunlight at last, and warm windows in the trees. The Gnome Kingdom begins here, on the lowest branches. Cross its bridges and burn its peace.', 'Climb to the village'],
  ['Bridge after bridge, house after house. The kingdom has strung its homes together with rope, and its archers hold the high branches.', 'Take the rope road'],
  ['The market bell is ringing. Every shield in the village is coming to meet you, and the captain is not far behind.', 'Ring it louder'],
  ['Captain Oakshield blocks fire from the front with a shield of living bark. Your new wand does not care about shields.', 'Break the shield'],
  ['Beyond the village stands a tree so vast they carved a castle from it. The roots are its walls, and the walls are alive.', 'Storm the Rootgate'],
  ['Up the bark battlements, stair by stair. The whole Royal Guard stands between you and the crown.', 'Climb the wall'],
  ['Colored light falls through the heart of the tree. Past this hall is the throne, and the gnome who exiled you.', 'Enter the hall'],
  ['The Gnome King exiled you himself. He has a hammer, a crown and a living castle. You have fire, and stone.', 'Face the Gnome King'],
  // World 7: Troll Lands (25-29)
  ['The Gnome crown is warm on your brow, yet your greed only grows. Beyond the Hollow lie the Troll Lands, where crag-bridges span the rain-swept gorge.', 'Cross the moor'],
  ['Bone totems rattle in the gale. Troll whelps leap from rock to rock while boulder hurlers guard the high ridges.', 'Climb the crags'],
  ['The trolls built their spans from the ribs of giants. Hold your footing and turn the brutes into new pillars.', 'Take the spans'],
  ['A hollow roar echoes from the canyon floor. Every bridge leads to Grimjaw\'s toll-gate.', 'March on the gorge'],
  ['Grimjaw the Bridge-Breaker has never paid tribute to any king. Shatter his club and take the road east.', 'Face Grimjaw'],
  // World 8: Orc Wastes (30-34)
  ['Past the gorge the grass dies into black ash. Orc war-banners snap in the hot wind, and iron spikes ring their camps.', 'Enter the wastes'],
  ['Ash Hounds run ahead of the raiders while shamans chant beside burning braziers. Leave only cold stone behind.', 'Burn the camp'],
  ['Trenches of iron and bone split the plain. Climb the war-scaffolds and strike down the shamans on the high decks.', 'Cross the trenches'],
  ['The warhorns have sounded all morning. Ironhide\'s vanguard waits before the smoking crater.', 'Break the vanguard'],
  ['Warlord Ironhide wears plates forged from conquered kings. Show him what a Dark Gnome does to iron.', 'Face Ironhide'],
  // World 9: Elven Woods (35-39)
  ['Beyond the ash rises a forest of silver bark and golden lamps. The elves swore no shadow would touch their boughs.', 'Enter the silver wood'],
  ['Elven Rangers loose arrows from marble arches while Silverwings circle overhead. Keep moving across the high boughs.', 'Climb the arches'],
  ['Silverblades guard the moonlit bridges with blinding speed. Freeze them in stone before they close the gap.', 'Cross the moon-bridges'],
  ['The elven horns sound a mournful note. High Warden Sylvaris awaits at the heart of the ancient glade.', 'Approach the glade'],
  ['High Warden Sylvaris blinks between the silver trunks like starlight. Catch her in fire and stone.', 'Face Sylvaris'],
  // World 10: Dwarven Halls (40-44)
  ['The elven road ends at a carved granite gate. Deep beneath the peaks glow the molten forges of the Dwarven Halls.', 'Enter the mountain'],
  ['Ironbeards lock their runed shields across the narrow causeways while sappers lob glowing embers from above.', 'Take the causeway'],
  ['Iron chain bridges sway over rivers of magma. Runesmiths hammer the stone until the whole hall trembles.', 'Cross the chains'],
  ['The Great Anvil rings like thunder ahead. Thane Stonehammer has rallied his forge-guard for a final stand.', 'Storm the forge'],
  ['Thane Stonehammer swings a hammer quenched in dragonfire. Turn the mountain lord to quiet granite.', 'Face Stonehammer'],
  // World 11: Castle Kingdom of Man (45-49)
  ['Sunlight breaks over the stone ramparts of the Kingdom of Man. Tall towers, crimson banners, and steel waiting on every wall.', 'Storm the outer wall'],
  ['Crossbowmen line the battlements while Men-at-Arms hold the courtyard steps. The inner gate looms ahead.', 'Take the courtyard'],
  ['Sir Valen, Gate Captain of the realm, bars the iron portcullis with shield and lance. Break him to enter the citadel.', 'Face Sir Valen'],
  ['The gate is shattered. Through the stained-glass nave stand the Iron Knights and Royal War-Mages, the last wall before the throne.', 'Storm the cathedral'],
  ['King Aldric of Man waits upon his stone throne with crown, sword, and all the might of his citadel. Take his kingdom.', 'Face the King of Man'],
];
/** Shown once when the first level of each world begins. */
export const WORLD_CARDS: Card[] = [
  { art: 'story/world-1-forest', kicker: 'World 1 of 11', title: 'The Dark Forest', text: ['They marched you to the edge of the Hollow and told you never to return.', 'You returned. The forest knows your step, and it is hungry.'], go: 'Begin' },
  { art: 'story/world-2-caves', kicker: 'World 2 of 11', title: 'The Dark Caves', text: ['The forest is broken, every scout and warden of it.', 'Below the roots the dark goes deeper, and the road to the kingdom runs through it.'], go: 'Descend' },
  { art: 'story/world-3-swamps', kicker: 'World 3 of 11', title: 'The Dark Swamps', text: ['The caves spit you out into black water and fog.', 'Somewhere past the mire, the lanterns of the kingdom hang in the trees.'], go: 'Wade in' },
  { art: 'story/world-4-fairy', kicker: 'World 4 of 11', title: 'The Deadly Fairy Forest', text: ['The fair folk made a pact with the Gnome King long ago: your exile, for their flowers.', 'They also guard a gilded chest holding the Wand of Stone. Take it.'], go: 'Enter the petals' },
  { art: 'story/world-5-village', kicker: 'World 5 of 11', title: 'The Gnome Kingdom', text: ['Tree houses in the high branches, rope bridges strung between them, warm light in every window.', 'With the Wand of Stone in hand, walk into the kingdom that cast you out.'], go: 'Cross the bridges' },
  { art: 'story/world-6-castle', kicker: 'World 6 of 11', title: 'The Great Tree Castle', text: ['At the heart of the kingdom grows the Great Tree, carved into a castle.', 'The Gnome King waits on his throne inside it. End what he began.'], go: 'Storm the castle' },
  { art: 'story/world-7-trolls', kicker: 'World 7 of 11', title: 'The Troll Lands', text: ['One crown was never going to be enough. From the Great Tree you saw the spires of the Kingdom of Man, and greed took hold.', 'The road east begins in the rain-swept gorges of the Troll Lands.'], go: 'March east' },
  { art: 'story/world-8-orcs', kicker: 'World 8 of 11', title: 'The Orc Wastes', text: ['Grimjaw\'s bridges lie behind you in rubble. Ahead stretches a scorched plain of ash, iron spikes, and beating war-drums.', 'The Orc hordes stand between you and the silver woods.'], go: 'Enter the wastes' },
  { art: 'story/world-9-elves', kicker: 'World 9 of 11', title: 'The Elven Woods', text: ['The smoke of the wastes gives way to silver bark, marble arches, and golden lanterns hung high in the boughs.', 'The elves think their ancient woods untouchable. Prove them wrong.'], go: 'Enter the woods' },
  { art: 'story/world-10-dwarves', kicker: 'World 10 of 11', title: 'The Dwarven Halls', text: ['Past the fallen elven glades, colossal granite gates open into the roots of the mountains.', 'Magma forges glow in the dark, and the Dwarven thanes have barred the iron bridges.'], go: 'Descend into stone' },
  { art: 'story/world-11-man', kicker: 'World 11 of 11', title: 'Castle Kingdom of Man', text: ['Out of the mountain tunnels rises the great stone citadel of Man, banners snapping under a twilight sky.', 'Gate Captain, knights, war-mages, and King Aldric himself stand between you and total dominion.'], go: 'Storm the citadel' },
];
/** After each world\'s final boss: the realm falls, and the road opens onward. */
export const CLAIMED: Card[] = [
  { art: 'story/world-1-forest', kicker: 'The Dark Forest is yours', title: 'The Warden Falls', text: ['Sir Brambleiron lies shattered in the clearing.', 'Beneath the roots, a sealed stair leads down into the dark.'], go: 'Go below' },
  { art: 'story/world-2-caves', kicker: 'The Dark Caves are yours', title: 'Gloomfang Silenced', text: ['The cavern troll falls silent, and the galleries stop trembling.', 'Ahead, daylight glimmers on black water.'], go: 'Into the swamp' },
  { art: 'story/world-3-swamps', kicker: 'The Dark Swamps are yours', title: 'The Pool Goes Still', text: ['Muckroot sinks back into her pool beneath the reeds.', 'Beyond the swamp, flowers taller than towers open in the dusk.'], go: 'Into the petals' },
  { art: 'story/world-4-fairy', kicker: 'The Deadly Fairy Forest is yours', title: 'The Queen Wilts', text: ['Nightbloom\'s petals fall quiet, and the Wand of Stone is yours at last.', 'Through the clearing you see it: sunlight, and the tree houses of the Gnome Kingdom.'], go: 'To the kingdom' },
  { art: 'story/world-5-village', kicker: 'The Gnome Kingdom is yours', title: 'The Shield Splinters', text: ['Captain Oakshield falls on his own deck, and the village bells fall silent.', 'Above the rooftops, the Great Tree Castle rises into the evening sky.'], go: 'To the castle' },
  { art: 'story/epilogue-conquest', kicker: 'The Gnome King has fallen', title: 'Greed Beyond the Hollow', text: ['Alderheart lies in pieces before his own throne, and every piece is stone. The Hollow is yours.', 'Yet from the highest battlements you see the distant towers of the Kingdom of Man. One kingdom is not enough. You march east — through trolls, orcs, elves, and dwarves — to take the rest.'], go: 'March on Man' },
  { art: 'story/world-7-trolls', kicker: 'The Troll Lands are yours', title: 'The Bridge-Breaker Shatters', text: ['Grimjaw topples into stone across his own gorge, and the trolls scatter into the mist.', 'Beyond the canyon, black smoke rises from the Orc Wastes.'], go: 'To the wastes' },
  { art: 'story/world-8-orcs', kicker: 'The Orc Wastes are yours', title: 'Ironhide Broken', text: ['Warlord Ironhide\'s armor cracks to dust, and the war-drums stop beating.', 'Past the ash plains gleam the silver boughs of the Elven Woods.'], go: 'To the silver wood' },
  { art: 'story/world-9-elves', kicker: 'The Elven Woods are yours', title: 'Starlight Extinguished', text: ['High Warden Sylvaris freezes mid-step among the falling golden lamps.', 'Beyond the marble arches stand the carved granite gates of the Dwarven Halls.'], go: 'Into the mountain' },
  { art: 'story/world-10-dwarves', kicker: 'The Dwarven Halls are yours', title: 'The Anvil Goes Cold', text: ['Thane Stonehammer crumbles beside his great forge, and the mountain roads lie open.', 'Ahead, against the twilight sky, tower the stone walls of the Castle Kingdom of Man.'], go: 'To the citadel' },
];
/** Mid-level callouts at landmarks, as a fraction of the level\'s length. They never pause play. */
export const BEATS: [number, string, string][][] = [
  [[0.35, 'The old road', 'The path where they marched you out. The scouts still watch it.'], [0.72, 'Rune stone', 'Even the stones here were carved to curse your name.']],
  [[0.3, 'Hollow roots', 'The trees here are hollow, and something inside them is listening.'], [0.68, 'Warden lanterns', 'Lantern light swings between the trunks. They are hunting you.']],
  [[0.32, 'The grave road', 'Every stone on this road marks a warden. Soon it will mark more.'], [0.7, 'The Warden\'s mark', 'Brambleiron\'s banner hangs over the graves. His clearing is close.']],
  [],
  [[0.3, 'Under the roots', 'The forest floor is far above now. The dark has its own lights.'], [0.7, 'Crystal veins', 'The walls glitter. So do the eyes of the things that live here.']],
  [[0.34, 'Echoes', 'Your footsteps come back twice. Something else is counting them.'], [0.7, 'The high shelves', 'Ledge above ledge. The way out is up.']],
  [[0.3, 'Sleeping stones', 'Not every boulder is a boulder.'], [0.72, 'The troll\'s marks', 'Claw marks in the stone, as wide as a gnome is tall.']],
  [],
  [[0.32, 'Drowned planks', 'The boardwalk sags into the mire. Step lightly.'], [0.7, 'Black water', 'Something moves under the water, keeping pace with you.']],
  [[0.3, 'Witchlights', 'Green lamps, burning with no one to tend them.'], [0.68, 'The witches\' brew', 'Whatever they throw, it was brewed for you.']],
  [[0.3, 'The drowned village', 'Rooftops under the water. A gnome village, swallowed by the bog.'], [0.7, 'Cypress roots', 'Roots thick as houses, and a pool that breathes.']],
  [],
  [[0.32, 'Petalfall', 'Beautiful from a distance. Up close, the petals have teeth.'], [0.7, 'Watched', 'The fair folk have seen you. They have already told their queen.']],
  [[0.3, 'The thorn maze', 'Every path bites. The high path bites less.'], [0.7, 'Old pact', 'Carved into a thorn tree: the pact that sent you into exile.']],
  [[0.3, 'The revel', 'Lanterns and music over the graves of gnomes.'], [0.7, 'The Queen\'s chest', 'Rumors say Nightbloom keeps the Wand of Stone locked in her bower.']],
  [],
  [[0.3, 'Lowbranch Landing', 'The first doors of the kingdom. Warm light, and guards.'], [0.7, 'Rope bridges', 'Every tree house is tied to the next. Cut your way across.']],
  [[0.32, 'The rope road', 'A hundred bridges, one way in.'], [0.7, 'High branches', 'The archers have the high branches. Bring them down.']],
  [[0.3, 'Canopy Market', 'Acorns, arrows and shields for sale. The bell is ringing.'], [0.7, 'The captain\'s deck', 'Oakshield waits at the end of the market road.']],
  [],
  [[0.3, 'The Rootgate', 'Roots as thick as towers, twisted into a gate.'], [0.7, 'The living wall', 'The walls of the castle breathe. They know you are here.']],
  [[0.32, 'Bark battlements', 'Up the living wall, stair by stair.'], [0.7, 'Royal Guard', 'The king\'s own guard. They remember the exile.']],
  [[0.3, 'Stained light', 'Colored light falls through the heart of the tree.'], [0.7, 'The throne room door', 'One door left. He is on the other side.']],
  [],
  // World 7: Troll Lands (25-29)
  [[0.32, 'Moorland fog', 'The rain falls cold outside the Hollow. Giant footprints scar the mud.'], [0.7, 'Bone totems', 'Skulls tied to mossy stones mark the Troll Lands.']],
  [[0.3, 'Crag ledges', 'Whelps bound from shelf to shelf. Watch the sky for boulders.'], [0.68, 'The stone arch', 'Old troll carvings line the cliffside.']],
  [[0.32, 'Giant ribs', 'Bridges lashed from ancient bone span the chasm.'], [0.7, 'Deep gorge', 'Far below, black water roars between the rocks.']],
  [[0.3, 'Toll-gate', 'Every merchant who tried this road paid in bone.'], [0.72, 'Grimjaw\'s span', 'The ground shakes. The Bridge-Breaker is close.']],
  [],
  // World 8: Orc Wastes (30-34)
  [[0.32, 'Ash plain', 'Not a blade of green survives the orc fires.'], [0.7, 'War banners', 'Red cloth and iron spikes line the road ahead.']],
  [[0.3, 'Hound packs', 'Ash Hounds run faster than fire. Keep your wand ready.'], [0.7, 'Shaman braziers', 'Bone staves crackle with stolen sparks.']],
  [[0.32, 'Iron trenches', 'Timber scaffolds rise above the spiked pits.'], [0.7, 'Raider camp', 'Tents and weapon racks stretch to the horizon.']],
  [[0.3, 'The smoking crater', 'Warhorns echo from the ridge ahead.'], [0.72, 'Ironhide\'s guard', 'Only the warlord\'s finest remain before his ring.']],
  [],
  // World 9: Elven Woods (35-39)
  [[0.32, 'Silver bark', 'The trunks shine like polished blades under the moon.'], [0.7, 'Golden lamps', 'Elven lanterns swing softly above deadly archers.']],
  [[0.3, 'Marble arches', 'Carved stone bridges weave through the high canopy.'], [0.7, 'Silverwings', 'Enchanted hawks watch every branch from above.']],
  [[0.32, 'Moon-bridges', 'The Silverblades move like wind. Stone slows them down.'], [0.7, 'Ancient oath', 'Elven runes warn trespassers to turn back. You do not.']],
  [[0.3, 'The inner glade', 'Petals and starlight drift over the marble stairs.'], [0.72, 'Sylvaris\'s watch', 'The High Warden waits at the end of the avenue.']],
  [],
  // World 10: Dwarven Halls (40-44)
  [[0.32, 'Granite gate', 'Runes glow amber along pillars older than any tree.'], [0.7, 'Shield wall', 'Ironbeards lock their shields across the hall.']],
  [[0.3, 'Ember chutes', 'Sappers rain molten coal from the upper galleries.'], [0.7, 'Deep shafts', 'Heat rises from the magma far below.']],
  [[0.32, 'Chain bridges', 'Heavy iron links groan under the Runesmiths\' hammers.'], [0.7, 'Magma river', 'Do not miss your jump over the glowing chasm.']],
  [[0.3, 'The Great Anvil', 'Every hammer blow rings down the hall like thunder.'], [0.72, 'Thane\'s guard', 'Stonehammer\'s forge-hall lies just ahead.']],
  [],
  // World 11: Castle Kingdom of Man (45-49)
  [[0.32, 'Outer ramparts', 'Stone towers and crimson banners rise above the hills.'], [0.7, 'Battlement watch', 'Crossbow bolts hiss from the parapets.']],
  [[0.3, 'The courtyard', 'Cobblestones and iron statues line the approach to the gate.'], [0.7, 'The portcullis', 'Sir Valen\'s banner hangs above the iron gate.']],
  [],
  [[0.32, 'The cathedral nave', 'Tall stained glass casts gold across the marble floor.'], [0.72, 'Throne doors', 'The last knights of Man stand before King Aldric.']],
  [],
];
/** What each boss says before the fight, and as it falls. */
export const TAUNTS: Partial<Record<FoeType, string>> = {
  boss: '"Turn back, exile. This forest buried better gnomes than you."',
  troll: '"Little gnome. Little snack."',
  bogmother: '"The village screamed as it sank. You will sink quieter."',
  nightbloom: '"Oh, the exile returns. You want my wand? Come take it."',
  oakshield: '"Not one step further, traitor. The kingdom stands behind me."',
  king: '"You were nothing when I cast you out. You are nothing still."',
  trollboss: '"No tiny king crosses Grimjaw\'s bridge without paying in bones!"',
  orcboss: '"A gnome in the wastes? I will hang your crooked hat from my spear!"',
  elfboss: '"Your greed reeks of ash and stone. The silver woods will be your grave."',
  dwarfboss: '"We forged crowns before your Hollow had roots. Feel the mountain\'s hammer!"',
  gateboss: '"Halt, dark creature! By King Aldric\'s decree, this gate does not yield!"',
  manking: '"You conquered gnomes, trolls, orcs, elves, and dwarves — and still you want my crown? Come and bleed for it!"',
};
export const FALLEN_LINES: Partial<Record<FoeType, string>> = {
  boss: '"The forest... was never yours..."',
  troll: '"Hungry... still..."',
  bogmother: '"The bog... remembers..."',
  nightbloom: '"My petals... my chest... take it..."',
  oakshield: '"The king... will end you..."',
  king: '"The Hollow... cannot be... yours..."',
  trollboss: '"My bridge... cracking..."',
  orcboss: '"Iron... turned to... dust..."',
  elfboss: '"The silver boughs... grow dark..."',
  dwarfboss: '"The forge... goes cold..."',
  gateboss: '"My King... the gate... has fallen..."',
  manking: '"All the realms... bowed to a gnome..."',
};
export const VICTORY: Card = {
  art: 'story/epilogue-man',
  kicker: 'The Kingdom of Man has fallen', title: 'Sovereign of All Realms',
  text: ['King Aldric lies in pieces before his own stone throne, beside the shattered statues of his finest knights.', 'From the dead pines of the Hollow to the Troll gorges, Orc wastes, Elven boughs, Dwarven forges, and the great Citadel of Man — every crown is yours.', 'The exile they cast out beneath the pines sits upon the highest throne in the world, fire in one hand and stone in the other.'],
  go: 'Back to the map',
};
export type Difficulty = 'easy' | 'normal' | 'hard';
export interface DifficultyDef {
  name: string; note: string;
  damage: number; hp: number; bossHp: number; speed: number;
  shooterCd: number; attackSlots: number; detection: number;
  hearts: number; invuln: number; bossCd: number; bossWind: number;
  extraBossAttack: boolean; extraFoes: number; maxHit: number;
}
/** Easy is exactly the original tuning. All modes share progress and unlocks. */
export const DIFFICULTIES: Record<Difficulty, DifficultyDef> = {
  easy:   { name: 'Easy',   note: 'The original, gentler conquest.', damage: 1, hp: 1, bossHp: 1, speed: 1, shooterCd: 1, attackSlots: 3, detection: 1, hearts: 1, invuln: 1.05, bossCd: 1, bossWind: 1, extraBossAttack: false, extraFoes: 0, maxHit: 1 },
  normal: { name: 'Normal', note: 'Tougher foes and fewer hearts.', damage: 1.4, hp: 1.3, bossHp: 1.3, speed: 1.1, shooterCd: 0.8, attackSlots: 4, detection: 1.15, hearts: 0.6, invuln: 1.05, bossCd: 0.9, bossWind: 1, extraBossAttack: false, extraFoes: 0, maxHit: 0.5 },
  hard:   { name: 'Hard',   note: 'Faster foes and deadlier bosses.', damage: 1.8, hp: 1.6, bossHp: 1.6, speed: 1.2, shooterCd: 0.65, attackSlots: 5, detection: 1.3, hearts: 0.3, invuln: 0.8, bossCd: 0.72, bossWind: 0.88, extraBossAttack: true, extraFoes: 2, maxHit: 0.6 },
};
export const HEART_CHANCE = { base: 0.08, bossAdd: 0.35 };

export { LEVELS, levelWithExtras } from './levels';
