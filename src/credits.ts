/** Music credits. Attribution follows each source's requested format. */
export interface Credit { slot: string; title: string; artist: string; license: string; licenseUrl: string; source: string; note: string; }

const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/';
const BY40 = 'https://creativecommons.org/licenses/by/4.0/';
const km = (title: string): string => 'https://incompetech.com/music/royalty-free/index.html?isrc=' + title;

export const MUSIC_CREDITS: Credit[] = [
  { slot: 'Title', title: 'Darkest Child', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1100783'), note: '"Darkest Child" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License ' + BY40 },
  { slot: 'Dark Forest', title: 'Folk Round', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1100357'), note: '"Folk Round" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License ' + BY40 },
  { slot: 'Dark Caves', title: 'Echoes of Time v2', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1300030'), note: '"Echoes of Time v2" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License ' + BY40 },
  { slot: 'Dark Swamps', title: 'Myst on the Moor', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1600007'), note: '"Myst on the Moor" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License ' + BY40 },
  { slot: 'Deadly Fairy Forest', title: 'musicbox1_spooky_waltz (4 Music Box Tracks)', artist: 'Aureolus_Omicron', license: 'CC0 1.0', licenseUrl: CC0, source: 'https://opengameart.org/content/4-music-box-tracks', note: '"musicbox1_spooky_waltz" by Aureolus_Omicron, from "4 Music Box Tracks". CC0 1.0 (public domain); credit not required.' },
  { slot: 'Gnome Kingdom village', title: 'Angevin B', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1200111'), note: '"Angevin B" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License ' + BY40 },
  { slot: 'Great Tree Castle', title: 'Rites', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1100722'), note: '"Rites" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License ' + BY40 },
  { slot: 'Mini-bosses', title: 'Volatile Reaction', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1400039'), note: '"Volatile Reaction" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License ' + BY40 },
  { slot: 'Gnome King', title: 'Final Battle of the Dark Wizards', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1500085'), note: '"Final Battle of the Dark Wizards" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0 License ' + BY40 },
  { slot: 'Troll Lands', title: 'Darkling', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1700050'), note: 'incompetech.com' },
  { slot: 'Orc Wastes', title: 'Death and Axes', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1700049'), note: 'incompetech.com' },
  { slot: 'Elven Woods', title: 'Hidden Past', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1600030'), note: 'incompetech.com' },
  { slot: 'Dwarven Halls', title: 'Crossing the Chasm', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1700026'), note: 'incompetech.com' },
  { slot: 'Castle Kingdom of Man', title: 'Crusade', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1100884'), note: 'incompetech.com' },
  { slot: 'King of Man', title: 'Final Count', artist: 'Kevin MacLeod', license: 'CC BY 4.0', licenseUrl: BY40, source: km('USUAN1100657'), note: 'incompetech.com' },
  { slot: 'Victory', title: 'Victory Fanfare Short', artist: 'cynicmusic', license: 'CC0 1.0', licenseUrl: CC0, source: 'https://opengameart.org/content/victory-fanfare-short', note: '"Victory Fanfare Short" by cynicmusic (cynicmusic.com, pixelsphere.org). CC0 1.0 (public domain); credit not required.' },
  { slot: 'Defeat', title: 'Game Over Sad Short Music Clips (sadending1)', artist: 'Robin Lamb', license: 'CC0 1.0', licenseUrl: CC0, source: 'https://opengameart.org/content/game-over-sad-short-music-clips', note: '"sadending1" by Robin Lamb, from "Game Over Sad Short Music Clips". CC0 1.0 (public domain); credit not required.' },
];
