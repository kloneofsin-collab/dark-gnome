export type OrbId = 'ember' | 'hellfire' | 'seeker' | 'nova';
export type WandId = 'bolt' | 'wave' | 'shatter' | 'chain';
export type StatId = 'cool' | 'orb' | 'hp';
export type FoeType = 'scout' | 'sprite' | 'golem' | 'archer' | 'warden' | 'guard' | 'shield' | 'mage' | 'boss';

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
];
export interface StatDef { id: StatId; name: string; base: number; step: number; max: number; note: string }
export const STATS: StatDef[] = [
  { id: 'cool', name: 'Quick Wand', base: 12, step: 9, max: 5, note: 'Wand recharges 11% faster' },
  { id: 'orb', name: 'Orb Power', base: 14, step: 11, max: 5, note: 'Orbs hit 14% harder' },
  { id: 'hp', name: 'Gnarled Heart', base: 12, step: 9, max: 5, note: '+20 max health' },
];

/** Total XP needed to reach level index+1. */
export const XP_AT = [0, 80, 330, 680, 1080, 1300];
export const MAX_LV = XP_AT.length;

export interface FoeDef { name: string; hp: number; w: number; h: number; speed: number; dmg: number; xp: number; shards: number; wind: number; cd: number; range: number }
export const FOES: Record<FoeType, FoeDef> = {
  scout: { name: 'Gnome Scout', hp: 34, w: 40, h: 66, speed: 105, dmg: 9, xp: 10, shards: 2, wind: 0.42, cd: 1.2, range: 96 },
  sprite: { name: 'Forest Sprite', hp: 20, w: 40, h: 44, speed: 95, dmg: 8, xp: 9, shards: 2, wind: 0.4, cd: 2.2, range: 330 },
  golem: { name: 'Moss Golem', hp: 120, w: 74, h: 92, speed: 48, dmg: 15, xp: 24, shards: 5, wind: 0.85, cd: 1.8, range: 190 },
  archer: { name: 'Toadstool Archer', hp: 38, w: 42, h: 68, speed: 70, dmg: 10, xp: 14, shards: 3, wind: 0.6, cd: 1.7, range: 540 },
  warden: { name: 'Lantern Warden', hp: 60, w: 44, h: 80, speed: 62, dmg: 12, xp: 17, shards: 3, wind: 0.65, cd: 2, range: 480 },
  guard: { name: 'Royal Guard', hp: 72, w: 46, h: 82, speed: 90, dmg: 14, xp: 17, shards: 3, wind: 0.6, cd: 1.6, range: 290 },
  shield: { name: 'Shield-Bearer', hp: 88, w: 54, h: 86, speed: 56, dmg: 14, xp: 20, shards: 4, wind: 0.5, cd: 1.4, range: 96 },
  mage: { name: 'Crystal Mage', hp: 54, w: 44, h: 84, speed: 55, dmg: 11, xp: 20, shards: 4, wind: 0.7, cd: 2.1, range: 540 },
  boss: { name: 'Sir Brambleiron', hp: 3600, w: 120, h: 178, speed: 82, dmg: 18, xp: 120, shards: 30, wind: 0.8, cd: 1.3, range: 0 },
};

export interface LevelDef {
  name: string;
  place: string;
  length: number;
  ground: [number, number, number][];
  plats: [number, number, number][];
  foes: [FoeType, number, number?][];
  shards: [number, number, number][];
  hearts: [number, number][];
  checkpoints: number[];
  exit: number;
}

export const LEVELS: LevelDef[] = [
  {
    name: 'The Whispering Mire', place: 'Dark forest outskirts', length: 8000,
    ground: [[0, 1120, 760], [1270, 2010, 760], [2010, 2520, 690], [2690, 3500, 760], [3500, 3920, 670], [4080, 5380, 760], [5550, 6220, 690], [6220, 6860, 760], [7030, 8000, 760]],
    plats: [[560, 640, 190], [830, 535, 180], [1110, 640, 170], [1580, 635, 190], [2525, 590, 160], [2960, 625, 210], [3250, 520, 180], [3930, 590, 160], [4430, 635, 210], [4720, 530, 180], [5385, 600, 150], [5800, 565, 190], [6420, 635, 200], [6865, 640, 150], [7260, 635, 200]],
    foes: [['scout', 720], ['scout', 1010], ['sprite', 1200, 560], ['scout', 1480], ['scout', 1800], ['sprite', 2100, 500], ['scout', 2320], ['scout', 2900], ['sprite', 3050, 480], ['scout', 3300], ['scout', 3740], ['sprite', 4010, 460], ['scout', 4320], ['sprite', 4520, 470], ['scout', 4650], ['scout', 4880], ['scout', 5160], ['sprite', 5460, 450], ['scout', 5750], ['scout', 5890, 565], ['scout', 6080], ['sprite', 6350, 470], ['scout', 6560], ['scout', 6720], ['sprite', 6960, 480], ['scout', 7330], ['scout', 7450], ['scout', 7560]],
    shards: [[600, 600, 4], [870, 495, 4], [1150, 600, 3], [1620, 595, 4], [2560, 550, 3], [3280, 480, 4], [3960, 550, 3], [4760, 490, 4], [5420, 560, 3], [5840, 525, 3], [6460, 595, 4], [7300, 595, 4]],
    hearts: [[3340, 510], [6510, 625]], checkpoints: [2780, 5640], exit: 7800,
  },
  {
    name: 'Hollowroot Thicket', place: 'The deep, haunted woods', length: 8700,
    ground: [[0, 900, 760], [1040, 1700, 700], [1700, 2350, 760], [2520, 3000, 690], [3160, 4100, 760], [4100, 4560, 670], [4730, 6000, 760], [6170, 6800, 690], [6800, 7200, 610], [7370, 8700, 760]],
    plats: [[420, 640, 180], [900, 610, 150], [1250, 575, 190], [1880, 635, 200], [2150, 530, 170], [2360, 610, 160], [3005, 580, 160], [3420, 635, 200], [3700, 530, 190], [4565, 580, 160], [5000, 635, 200], [5280, 530, 180], [6005, 620, 150], [6420, 565, 190], [7205, 620, 150], [7620, 635, 200], [7900, 530, 190]],
    foes: [['scout', 640], ['archer', 830], ['golem', 1400], ['archer', 1320, 575], ['sprite', 1650, 470], ['warden', 2000], ['scout', 2220], ['archer', 2760], ['golem', 2900], ['sprite', 3080, 450], ['warden', 3480], ['archer', 3780, 530], ['golem', 3900], ['sprite', 4200, 420], ['archer', 4420], ['warden', 5030], ['golem', 5330], ['archer', 5360, 530], ['warden', 5520], ['sprite', 6080, 430], ['archer', 6500, 565], ['golem', 6620], ['warden', 6700], ['archer', 7100], ['sprite', 7290, 420], ['warden', 7680], ['archer', 7980, 530], ['golem', 7900], ['scout', 8100], ['golem', 8260]],
    shards: [[450, 600, 4], [1280, 535, 4], [1920, 595, 4], [2180, 490, 3], [3040, 540, 3], [3730, 490, 4], [4600, 540, 3], [5310, 490, 4], [6040, 580, 3], [6450, 525, 4], [7240, 580, 3], [7930, 490, 4]],
    hearts: [[2200, 520], [5060, 625], [7700, 625]], checkpoints: [2600, 4180, 6250], exit: 8500,
  },
  {
    name: 'The Outer Bastion', place: 'Stone gates of the Gnome Kingdom', length: 8900,
    ground: [[0, 1000, 760], [1160, 1800, 760], [1800, 2300, 680], [2300, 2700, 600], [2870, 3700, 760], [3860, 4400, 690], [4400, 4900, 610], [5060, 6180, 760], [6350, 6900, 690], [6900, 7400, 610], [7570, 8900, 760]],
    plats: [[500, 640, 200], [1005, 620, 150], [1420, 635, 190], [2705, 610, 150], [3080, 635, 200], [3360, 530, 190], [3705, 610, 150], [4905, 620, 150], [5300, 635, 200], [5580, 530, 180], [6185, 620, 150], [6540, 565, 190], [7405, 620, 150], [7800, 635, 200], [8080, 530, 190]],
    foes: [['guard', 760], ['scout', 920], ['guard', 1350], ['mage', 1480, 635], ['shield', 1650], ['archer', 2050], ['guard', 2200], ['mage', 2540], ['shield', 3050], ['guard', 3250], ['mage', 3420, 530], ['shield', 3560], ['guard', 4050], ['warden', 4250], ['shield', 4600], ['mage', 4780], ['guard', 5250], ['shield', 5450], ['mage', 5640, 530], ['guard', 5760], ['mage', 6620, 565], ['shield', 6680], ['guard', 6800], ['mage', 7150], ['shield', 7290], ['guard', 7750], ['warden', 7900], ['mage', 8160, 530], ['shield', 8150], ['guard', 8360]],
    shards: [[540, 600, 4], [1040, 580, 3], [1460, 595, 4], [2740, 570, 3], [3110, 595, 4], [3400, 490, 4], [4940, 580, 3], [5620, 490, 4], [6220, 580, 3], [6570, 525, 4], [7440, 580, 3], [8110, 490, 4]],
    hearts: [[2420, 590], [5350, 625], [7850, 625]], checkpoints: [2380, 3930, 6420], exit: 8700,
  },
  {
    name: 'Citadel Courtyard', place: 'Mini-boss: Sir Brambleiron', length: 1900,
    ground: [[0, 1900, 760]],
    plats: [[330, 625, 200], [1370, 625, 200], [850, 540, 200]],
    foes: [['boss', 1330]], shards: [[370, 585, 4], [1410, 585, 4], [890, 500, 4]],
    hearts: [[940, 530]], checkpoints: [], exit: -1,
  },
];

export interface Card { kicker: string; title: string; text: string[]; go: string }
export const PROLOGUE: Card = {
  kicker: 'The Hollow, long after midnight', title: 'The Exile Returns',
  text: ['They called you a curse and drove you out beneath the dead pines. The gnomes barred their gates and forgot your name.', 'The forest did not forget. It gave you fire for your hands and a wand that turns flesh to stone.', 'Tonight, the Hollow is yours. Then the kingdom.'],
  go: 'Continue',
};
export const CARDS: Card[] = [
  { kicker: 'Level 1', title: 'The Whispering Mire', text: ['Gnome Scouts patrol the forest edge, and the sprites carry their warnings.', 'Silence them all.'], go: 'Enter the mire' },
  { kicker: 'Level 2', title: 'Hollowroot Thicket', text: ['The mire kneels. Deeper in, the old roots still serve the king.', 'Moss Golems wake. Wardens raise their lanterns against you.'], go: 'Enter the thicket' },
  { kicker: 'Level 3', title: 'The Outer Bastion', text: ['The forest is yours. Now the trees end and the walls begin.', 'Shield-Bearers turn fire aside. Stone does not care about shields.'], go: 'Storm the gates' },
  { kicker: 'Level 4: Mini-boss', title: 'Citadel Courtyard', text: ['One gnome stands between you and the throne: Sir Brambleiron, Grand Warden of the Kingdom.', 'He held these gates for a hundred years. Break him.'], go: 'Face the Warden' },
];
export const VICTORY: Card = {
  kicker: 'The kingdom has fallen', title: 'Lord of the Hollow',
  text: ['Brambleiron lies in pieces across his own courtyard, and every piece is stone.', 'The banners burn. The gnomes bow. Somewhere below the citadel, something older has noticed you.'],
  go: 'Conquer again',
};
