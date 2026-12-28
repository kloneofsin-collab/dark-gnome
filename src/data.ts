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

export interface Card { kicker: string; title: string; text: string[]; go: string; art?: string }
export const PROLOGUE: Card = {
  kicker: 'The Hollow, long after midnight', title: 'The Exile Returns',
  text: ['They called you a curse and drove you out beneath the dead pines. The gnomes barred their gates and forgot your name.', 'The forest did not forget. It gave you fire for your hands and a wand that turns flesh to stone.', 'Tonight, the Hollow is yours. Then the kingdom.'],
  go: 'Continue',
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
  ['Queen Nightbloom never stands still. She blinks from bloom to bloom and sings her court into battle. Strike when she stops to sing.', 'Court the Queen'],
  ['Sunlight at last, and warm windows in the trees. The Gnome Kingdom begins here, on the lowest branches. Cross its bridges and burn its peace.', 'Climb to the village'],
  ['Bridge after bridge, house after house. The kingdom has strung its homes together with rope, and its archers hold the high branches.', 'Take the rope road'],
  ['The market bell is ringing. Every shield in the village is coming to meet you, and the captain is not far behind.', 'Ring it louder'],
  ['Captain Oakshield blocks fire from the front with a shield of living bark. Stone does not care about shields.', 'Break the shield'],
  ['Beyond the village stands a tree so vast they carved a castle from it. The roots are its walls, and the walls are alive.', 'Storm the Rootgate'],
  ['Up the bark battlements, stair by stair. The whole Royal Guard stands between you and the crown.', 'Climb the wall'],
  ['Colored light falls through the heart of the tree. Past this hall is the throne, and the gnome who exiled you.', 'Enter the hall'],
  ['The Gnome King exiled you himself. He has a hammer, a crown and a living castle. You have fire, and stone.', 'Face the Gnome King'],
];
/** Shown once when the first level of each world begins. */
export const WORLD_CARDS: Card[] = [
  { art: 'story/world-1-forest', kicker: 'World 1 of 6', title: 'The Dark Forest', text: ['They marched you to the edge of the Hollow and told you never to return.', 'You returned. The forest knows your step, and it is hungry.'], go: 'Begin' },
  { art: 'story/world-2-caves', kicker: 'World 2 of 6', title: 'The Dark Caves', text: ['The forest is stone now, every scout and warden of it.', 'Below the roots the dark goes deeper, and the road to the kingdom runs through it.'], go: 'Descend' },
  { art: 'story/world-3-swamps', kicker: 'World 3 of 6', title: 'The Dark Swamps', text: ['The caves spit you out into black water and fog.', 'Somewhere past the mire, the lanterns of the kingdom hang in the trees.'], go: 'Wade in' },
  { art: 'story/world-4-fairy', kicker: 'World 4 of 6', title: 'The Deadly Fairy Forest', text: ['The fair folk made a pact with the Gnome King long ago: your exile, for their flowers.', 'They remember. So do you.'], go: 'Enter the petals' },
  { art: 'story/world-5-village', kicker: 'World 5 of 6', title: 'The Gnome Kingdom', text: ['Tree houses in the high branches, rope bridges strung between them, warm light in every window.', 'This is the kingdom that cast you out. Walk in.'], go: 'Cross the bridges' },
  { art: 'story/world-6-castle', kicker: 'World 6 of 6', title: 'The Great Tree Castle', text: ['At the heart of the kingdom grows the Great Tree, carved into a castle.', 'The Gnome King waits on his throne inside it. End what he began.'], go: 'Storm the castle' },
];
/** After each mini-boss: the realm falls, and the road opens onward. */
export const CLAIMED: Card[] = [
  { art: 'story/world-1-forest', kicker: 'The Dark Forest is yours', title: 'The Warden Falls', text: ['Sir Brambleiron lies in pieces, and every piece is stone.', 'Beneath the roots, a sealed stair leads down into the dark.'], go: 'Go below' },
  { art: 'story/world-2-caves', kicker: 'The Dark Caves are yours', title: 'Gloomfang Silenced', text: ['The troll is stone from horns to tail. The caves are quiet for the first time in an age.', 'Ahead, daylight glimmers on black water.'], go: 'Into the swamp' },
  { art: 'story/world-3-swamps', kicker: 'The Dark Swamps are yours', title: 'The Pool Goes Still', text: ['Muckroot sinks back into her pool, a statue among the reeds.', 'Beyond the swamp, flowers taller than towers open in the dusk.'], go: 'Into the petals' },
  { art: 'story/world-4-fairy', kicker: 'The Deadly Fairy Forest is yours', title: 'The Queen Wilts', text: ['Nightbloom\'s petals turn to stone and fall one by one.', 'Through the last of them you see it: sunlight, and the tree houses of the Gnome Kingdom.'], go: 'To the kingdom' },
  { art: 'story/world-5-village', kicker: 'The Gnome Kingdom is yours', title: 'The Shield Splinters', text: ['Captain Oakshield falls on his own deck, and the village bells fall silent.', 'Above the rooftops, the Great Tree Castle rises into the evening sky.'], go: 'To the castle' },
];
/** Mid-level callouts at landmarks, as a fraction of the level's length. They never pause play. */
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
  [[0.3, 'The revel', 'Lanterns and music over the graves of gnomes.'], [0.7, 'Uninvited', 'The dancing stops as you pass. The lances do not.']],
  [],
  [[0.3, 'Lowbranch Landing', 'The first doors of the kingdom. Warm light, and guards.'], [0.7, 'Rope bridges', 'Every tree house is tied to the next. Cut your way across.']],
  [[0.32, 'The rope road', 'A hundred bridges, one way in.'], [0.7, 'High branches', 'The archers have the high branches. Bring them down.']],
  [[0.3, 'Canopy Market', 'Acorns, arrows and shields for sale. The bell is ringing.'], [0.7, 'The captain\'s deck', 'Oakshield waits at the end of the market road.']],
  [],
  [[0.3, 'The Rootgate', 'Roots as thick as towers, twisted into a gate.'], [0.7, 'The living wall', 'The walls of the castle breathe. They know you are here.']],
  [[0.32, 'Bark battlements', 'Up the living wall, stair by stair.'], [0.7, 'Royal Guard', 'The king\'s own guard. They remember the exile.']],
  [[0.3, 'Stained light', 'Colored light falls through the heart of the tree.'], [0.7, 'The throne room door', 'One door left. He is on the other side.']],
  [],
];
/** What each boss says before the fight, and as it falls. */
export const TAUNTS: Partial<Record<FoeType, string>> = {
  boss: '"Turn back, exile. This forest buried better gnomes than you."',
  troll: '"Little gnome. Little snack."',
  bogmother: '"The village screamed as it sank. You will sink quieter."',
  nightbloom: '"Oh, the exile returns. How pretty. How brief."',
  oakshield: '"Not one step further, traitor. The kingdom stands behind me."',
  king: '"You were nothing when I cast you out. You are nothing still."',
};
export const FALLEN_LINES: Partial<Record<FoeType, string>> = {
  boss: '"The forest... was never yours..."',
  troll: '"Hungry... still..."',
  bogmother: '"The bog... remembers..."',
  nightbloom: '"My petals... my court..."',
  oakshield: '"The king... will end you..."',
  king: '"The Hollow... cannot be... yours..."',
};
export const VICTORY: Card = {
  art: 'story/epilogue-conquest',
  kicker: 'The Gnome King has fallen', title: 'Lord of the Hollow',
  text: ['Alderheart lies in pieces before his own throne, and every piece is stone.', 'The exile they marched to the edge of the Hollow sits where the king once sat.', 'Forest, cave, swamp, bower, village and castle. You burned your name into all of them, and the Hollow answers to you.'],
  go: 'Back to the map',
};
export { LEVELS } from './levels';
