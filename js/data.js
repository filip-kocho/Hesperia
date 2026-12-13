// Hesperia – static game data transcribed from the design documents.
'use strict';

const RES = ['f', 'w', 's', 'm'];
const RES_NAME = { f: 'Fish', w: 'Wood', s: 'Stone', m: 'Metal' };
const RES_ICON = { f: '🐟', w: '🪵', s: '🪨', m: '🔩' };
const MARKET_RATE = { f: 4, w: 4, s: 2, m: 1 }; // 4 wood = 4 fish = 2 stone = 1 metal
// MV = Market Value: 1 MV = 4 fish = 4 wood = 2 stone = 1 metal. Value of one unit in quarter-MV:
const MV_QUARTERS = { f: 1, w: 1, s: 2, m: 4 };

const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const SEASON_ICON = ['🌱', '☀️', '🍂', '❄️'];
const PLAYER_COLORS = [
  { name: 'Red', hex: '#d63a3a', light: '#f6c7c7' },
  { name: 'Blue', hex: '#2f6fd6', light: '#c6d8f6' },
  { name: 'Green', hex: '#2e9e4f', light: '#c5ebd0' },
  { name: 'Yellow', hex: '#e0b310', light: '#f7ebb8' },
  { name: 'Purple', hex: '#8a43c9', light: '#e2cdf4' },
  { name: 'Orange', hex: '#ea7a1c', light: '#f9dcc2' },
];

// Map: radius-5 hex board (91 cells) = 84 tiles + Volcano Island in the centre + 6 starting coasts on the corners.
const RADIUS = 5;
// Flat-top hexes. Edge order: 0 N, 1 NE, 2 SE, 3 S, 4 SW, 5 NW. Vertex i sits between edge i and edge i+1.
const DIRS = [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]];
const EDGE_NAME = ['N', 'NE', 'SE', 'S', 'SW', 'NW'];
// Which corners are used as starting coasts for N players.
const SEATS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };

// Centre building spot types.
const SPOT = {
  C: { type: 'camp', name: 'Camp', color: '#3fae5a', icon: '⛺' },
  G: { type: 'forge', name: 'Forge', color: '#e2b93b', icon: '⚒️' },
  L: { type: 'lighthouse', name: 'Lighthouse', color: '#ec8a3c', icon: '🗼' },
  T: { type: 'temple', name: 'Temple', color: '#8e5ac8', icon: '🛕' },
  M: { type: 'monument', name: 'Monument', color: '#3f7fc0', icon: '🗿' },
  V: { type: 'volcano', name: 'Volcano Island', color: '#4a4a4a', icon: '🍏' },
};

// Tile catalogue (84 tiles). [count, edges N..NW (O ocean / F forest / M mountain), centre spot, resources, treasures, market corners, harbor spots]
// resources: w wood, f fish (small fish group), F big fish (= 2 fish), s stone, m metal.
// Every forest edge carries a half sawmill spot + road end, every mountain edge a half quarry spot.
const TILE_ROWS = [
  [1, 'OOOOOO', 'L', 'w', 1, '', 1],
  [1, 'OOOFOO', 'C', 'w', 1, '', 1],
  [4, 'OOOOOO', 'L', 'w', 0, '', 1],
  [3, 'OOOMOO', 'T', 'Fs', 0, '', 0],
  [6, 'OOOFOO', 'C', 'w', 0, '', 1],
  [1, 'OOOMOO', 'T', 'Fs', 2, '', 0],
  [1, 'FOOMOO', 'G', 'wm', 0, '', 2],
  [1, 'OOMMOO', 'T', 'Fs', 3, '', 0],
  [3, 'OOFFOO', 'C', 'w', 0, '2', 1],
  [3, 'OFOFOO', 'C', 'wf', 0, '', 1],
  [1, 'OMOFOO', 'G', 'wmf', 0, '', 1],
  [2, 'FOOFOO', 'C', 'w', 0, '', 1],
  [1, 'OOFMOO', 'G', 'fwms', 0, '', 1],
  [1, 'OOMFOO', 'G', 'wm', 0, '', 1],
  [1, 'OMOMOO', 'M', 'F', 3, '', 0],
  [1, 'OFOMOO', 'G', 'wmsf', 0, '', 1],
  [1, 'MOOMOO', 'M', 'F', 3, '', 0],
  [2, 'OOFFFO', 'C', 'fw', 0, '23', 0],
  [1, 'OOMMMO', 'T', 'Fs', 2, '', 0],
  [1, 'OFOFFO', 'C', 'wf', 1, '3', 1],
  [1, 'OFOMMO', 'G', 'wmsf', 2, '', 1],
  [1, 'OFOMFO', 'G', 'wmsf', 0, '', 1],
  [1, 'OOFFMO', 'C', 'fsw', 0, '2', 1],
  [1, 'OOFMFO', 'C', 'fsw', 0, '', 0],
  [1, 'OOMFFO', 'C', 'fws', 1, '3', 1],
  [1, 'OMOFFO', 'G', 'mswf', 0, '3', 1],
  [1, 'OFOFMO', 'G', 'wmsf', 0, '', 1],
  [1, 'FOOFFO', 'C', 'fw', 1, '3', 1],
  [1, 'FOOMMO', 'G', 'fmws', 0, '', 1],
  [1, 'MOOFFO', 'C', 'fw', 0, '3', 1],
  [1, 'FOOMFO', 'G', 'fwm', 0, '', 1],
  [1, 'FOOFMO', 'G', 'fwms', 0, '', 1],
  [2, 'FOFOFO', 'C', 'wfff', 0, '', 0],
  [1, 'MOMOMO', 'M', 'F', 2, '', 0],
  [1, 'FOMOFO', 'C', 'wfff', 1, '', 0],
  [1, 'OMFFFO', 'C', 'fsw', 0, '23', 0],
  [1, 'OFFFMO', 'C', 'fsw', 0, '12', 1],
  [1, 'OFFMFO', 'C', 'fw', 0, '1', 1],
  [1, 'OFFMMO', 'G', 'mws', 1, '1', 1],
  [1, 'OMMFFO', 'G', 'msw', 0, '3', 1],
  [1, 'OFMFFO', 'C', 'fws', 0, '3', 0],
  [1, 'FOFFMO', 'C', 'ffsw', 0, '2', 0],
  [1, 'FOFMFO', 'C', 'ffws', 1, '', 0],
  [1, 'FOFMMO', 'G', 'ffwsm', 0, '', 0],
  [1, 'FOMMFO', 'G', 'ffwms', 0, '', 0],
  [1, 'FOMFFO', 'C', 'ffws', 0, '3', 0],
  [2, 'FFOFFO', 'C', 'ffww', 0, '03', 0],
  [1, 'MMOMMO', 'M', 'Fs', 2, '', 0],
  [1, 'FFOMFO', 'C', 'ffws', 0, '0', 0],
  [1, 'MMMOMM', 'M', 'Fs', 3, '', 0],
  [1, 'MOFFFO', 'C', 'ffsw', 0, '23', 0],
  [1, 'FFFOFF', 'C', 'wwf', 1, '5014', 0],
  [1, 'FFFOMF', 'C', 'wwf', 0, '501', 0],
  [1, 'FFFOFM', 'C', 'wwsf', 0, '01', 0],
  [1, 'MFFOFF', 'C', 'wwsf', 0, '14', 0],
  [1, 'FMFOFF', 'C', 'wwsf', 0, '54', 0],
  [1, 'FFMOFF', 'C', 'wwfs', 0, '504', 0],
  [1, 'FFFOMM', 'G', 'wmsf', 0, '01', 0],
  [1, 'MFFOFM', 'G', 'wmsf', 0, '1', 0],
  [1, 'MMFOFF', 'G', 'wmsf', 0, '4', 0],
  [1, 'FMMOFF', 'G', 'wmsf', 0, '54', 0],
  [1, 'FFFFFF', 'C', 'ww', 1, '012345', 0],
  [1, 'FFFMFF', 'C', 'wws', 0, '5014', 0],
  [1, 'FFFMMF', 'G', 'wwm', 0, '501', 0],
  [1, 'FFFMMM', 'M', 'sw', 2, '01', 0],
  [1, 'MFFMMM', 'M', 'sw', 2, '1', 0],
];

function makeTileDef(id, row) {
  const [count, edges, spot, resStr, tr, mk, hb] = row;
  const res = { f: 0, w: 0, s: 0, m: 0 }; let big = 0;
  for (const ch of resStr) {
    if (ch === 'F') { res.f += 2; big++; } else res[ch] += 1;
  }
  return { id, count, edges: edges.split(''), spot, res, big, tr, mk: mk.split('').map(Number), hb };
}

const TILES = {};
TILE_ROWS.forEach((row, i) => { TILES['t' + (i + 1)] = makeTileDef('t' + (i + 1), row); });
TILES.start = makeTileDef('start', [6, 'OOFFFO', 'C', 'fw', 0, '23', 0]);
TILES.center = makeTileDef('center', [1, 'OOOOOO', 'V', '', 0, '', 0]);

// ---------- Player board ----------
const WONDER_COST = { w: 8, s: 8, m: 3 };
const BOARD = {
  camp: { name: 'Camp', icon: '⛺', max: 4, cost: [{}, { w: 2, s: 1 }, { w: 4, s: 2 }, { w: 6, s: 3 }], pp: [0, 3, 6, 9], bonus: 6, benefit: 'Base: +1🐟 +1🪵 · others: gather the tile' },
  explorer: { name: 'Explorer', icon: '🚶', max: 4, cost: [{}, { w: 1 }, { w: 2 }, { w: 3 }], feed: [1, 2, 3, 4], benefit: '1 move, gathers the land of its tile' },
  harbor: { name: 'Harbor', icon: '⚓', max: 3, cost: [{ w: 2, s: 1 }, { w: 4, s: 2 }, { w: 6, s: 3 }], pp: [3, 6, 9], bonus: 6, benefit: '+2🐟' },
  ship: { name: 'Ship', icon: '⛵', max: 3, cost: [{ w: 1 }, { w: 4 }, { w: 6 }], feed: [1, 2, 3], benefit: '1 sail, gathers the fish of its tile' },
  sawmill: { name: 'Sawmill', icon: '🪚', max: 3, cost: [{ w: 4, m: 1 }, { w: 4, m: 2 }, { w: 4, m: 3 }], pp: [4, 7, 10], bonus: 8, benefit: '+1🪵' },
  quarry: { name: 'Quarry', icon: '⛏️', max: 3, cost: [{ s: 2, m: 1 }, { s: 2, m: 2 }, { s: 2, m: 3 }], pp: [4, 7, 10], bonus: 8, benefit: '+1🪨' },
  forge: { name: 'Forge', icon: '⚒️', max: 3, cost: [{ w: 4, s: 2 }, { w: 6, s: 3 }, { w: 8, s: 4 }], pp: [4, 7, 10], bonus: 8, benefit: '+1🔩' },
  market: { name: 'Market', icon: '🏪', max: 2, cost: [{ w: 4, s: 2, m: 1 }, { w: 6, s: 3, m: 1 }], pp: [5, 8], bonus: 8, benefit: 'gathers all 3 lands + 1 exchange per turn (4🪵=4🐟=2🪨=1🔩)' },
  // Wonders: one of each per player, no row pentagon; the big pentagon rewards all three.
  lighthouse: { name: 'Lighthouse', icon: '🗼', max: 1, cost: [WONDER_COST], pp: [12], bonus: 0, benefit: '+2 sail for ships' },
  temple: { name: 'Temple', icon: '🛕', max: 1, cost: [WONDER_COST], pp: [10], bonus: 0, benefit: '+1🐟 +1🪵 +1🪨 +1🔩' },
  monument: { name: 'Monument', icon: '🗿', max: 1, cost: [WONDER_COST], pp: [8], bonus: 0, benefit: '+2 road moves for explorers' },
};
const BUILDING_TYPES = ['camp', 'harbor', 'sawmill', 'quarry', 'forge', 'market', 'lighthouse', 'temple', 'monument'];
const WONDERS_ALL_BONUS = 12; // big pentagon: one Lighthouse, Temple and Monument
// Wonders: one of each per player (user decision); markets: two per player, gathering their three lands.
const CAPACITY_PER_CAMP = 5;

// Distant discoveries (spyglass markers): taken from the top (-1) down to -5, then -10 extras.
const MARKERS = [-1, -2, -3, -4, -5];
const MARKER_COST = { '-1': {}, '-2': { w: 1 }, '-3': { w: 1, f: 1 }, '-4': { s: 1, w: 1 }, '-5': { s: 1, w: 1, f: 1 }, '-10': { m: 1 } };

// Bridges are neutral. The builder gains their prestige at once; every crossing by any explorer
// spends one durability, and a bridge with none left is lost.
const BRIDGES = {
  metal: { name: 'Metal', cost: { m: 2 }, pp: 3, dur: 3 },
  stone: { name: 'Stone', cost: { s: 3 }, pp: 2, dur: 2 },
  wood: { name: 'Wooden', cost: { w: 5 }, pp: 1, dur: 1 },
};
const BRIDGE_MATS = ['wood', 'stone', 'metal'];
const ENGINEERS_WOOD_COST = { w: 2 }; // skill 15: your wooden bridges cost only this

// Golden apples are kept in a basket and score progressively at the end: 1+2+3+... (n apples = n(n+1)/2).
const applePP = n => n * (n + 1) / 2;
const CONQUEST_PP = 1; // each conquering token is worth 1 prestige at the end
// End of the expedition: at the end of the season in which the bag runs empty OR a player has APPLE_END golden apples.
const APPLE_END = 10;
// The bag holds TILES_PER_PLAYER lands per expedition (84 = 6 × 14); the rest are set aside unseen at random.
const TILES_PER_PLAYER = 14;

// ---------- Royal Decrees ----------
// [id, goal, metric, threshold, public gain, pubWin, pubLose, secWin, secLose, extraPP, extraStep]
const DECREE_ROWS = [
  [1, 'Have 2+ Harbors', 'harbors', 2, '6W 3S 3M', 5, -2, 9, -3, 3, 1],
  [2, 'Have 3 Harbors', 'harbors', 3, '8W 4S 2M', 9, -3, 18, -6, 0, 0],
  [3, 'Have 2+ Camps (not counting the Base Camp)', 'camps', 2, '4W 2S D', 5, -2, 9, -3, 3, 1],
  [4, 'Have 3 Camps (not counting the Base Camp)', 'camps', 3, '4W 3S', 9, -3, 18, -6, 0, 0],
  [5, 'Have 2+ Sawmills', 'sawmills', 2, '4W 2M', 6, -2, 11, -3, 4, 1],
  [6, 'Have 3 Sawmills', 'sawmills', 3, '4W 3M', 11, -3, 21, -7, 0, 0],
  [7, 'Have 2+ Quarries', 'quarries', 2, '2S 2M', 6, -2, 11, -3, 4, 1],
  [8, 'Have 3 Quarries', 'quarries', 3, '2S 3M', 11, -3, 21, -7, 0, 0],
  [9, 'Have 2+ Markets', 'markets', 2, '6W 3S 2M', 7, -2, 13, -4, 5, 1],
  [10, 'Have 3 Markets', 'markets', 3, '8W 4S 3M', 12, -4, 24, -8, 0, 0],
  [11, 'Control 3+ Bridges (touching your lands)', 'bridges', 3, '2MV D', 3, -1, 6, -2, 2, 2],
  [12, 'Control 3+ Bridges touching your lands', 'bridges', 3, '2MV D', 3, -1, 6, -2, 2, 2],
  [13, 'Have 3+ Explorers', 'explorers', 3, '1MV D', 2, -1, 3, -2, 2, 1],
  [14, 'Have 4 Explorers', 'explorers', 4, '2MV', 3, -2, 5, -3, 0, 0],
  [15, 'Have 2+ Ships', 'ships', 2, '2W 2M', 2, -1, 3, -2, 2, 1],
  [16, 'Have 3 Ships', 'ships', 3, '3W 3M', 3, -2, 5, -3, 0, 0],
  [17, 'Have Lighthouse, Temple or Monument', 'wonders', 1, '8W 4S 2M', 5, -2, 9, -3, 0, 0],
  [18, 'Have 3+ Skills', 'skills', 3, '3MV', 3, -2, 5, -3, 2, 1],
  [19, 'Have 4+ Treasures', 'treasures', 4, '2MV', 3, -2, 5, -3, 2, 1],
  [20, 'Have 3+ Distant Discoveries', 'spyglasses', 3, '2MV', 3, -2, 5, -3, 1, 1],
  [21, 'Control 4+ Fishing lands', 'fishing', 4, '4W 2S 1M', 3, -1, 5, -2, 1, 2],
  [22, 'Control 4+ Forest lands', 'foresting', 4, '4F 2S 1M', 3, -1, 5, -2, 1, 2],
  [23, 'Control 2+ Islands', 'islands', 2, '2F 2W 1S', 5, -2, 10, -3, 0, 0],
  [24, 'Control 2+ Mountains', 'mountains', 2, '6W 3S 3M', 5, -2, 10, -3, 5, 1],
  [25, 'Control Volcano Island', 'volcano', 1, '2MV', 3, -2, 5, -3, 0, 0],
  [26, 'Control 3+ Islands', 'islands', 3, '2MV', 3, -2, 5, -3, 2, 1],
  [27, 'Control 1+ Lake', 'lakes', 1, '2MV', 4, -2, 7, -4, 3, 1],
  [28, 'Collect 5+ Golden Apples', 'apples', 5, '2MV', 8, -3, 15, -5, 3, 5],
  [29, 'Complete 3+ Public Decrees', 'publicDone', 3, '2MV', 5, -2, 10, -3, 2, 1],
  [30, 'Have 10+ Metal', 'metal', 10, '4F 4W 2S', 4, -2, 8, -4, 3, 5],
  [31, 'Have 10+ Stone', 'stone', 10, '4F 4W 1M', 3, -2, 6, -3, 2, 5],
  [32, 'Have 10+ Wood', 'wood', 10, '4F 2S 1M', 2, -1, 4, -2, 1, 5],
  [33, 'Have 10+ Fish', 'fish', 10, '4W 2S 1M', 2, -1, 4, -2, 1, 5],
  [34, 'Have a Camp and a Market on the same land', 'campMarket', 1, '3MV', 4, -2, 8, -3, 0, 0],
  [35, 'Have a Sawmill and a Market on the same land', 'sawMarket', 1, '3MV', 4, -2, 8, -3, 0, 0],
  [36, 'Have a Quarry and a Market on the same land', 'quarryMarket', 1, '3MV', 4, -2, 8, -3, 0, 0],
];
// Decrees kept out of the deck (none at the moment). Decree 12 was 'Control 3+ Canals'; now bridges touching your lands.
const DECREES_OUT = [10]; // "Have 3 Markets" – impossible with two markets per player
const DECREE_EXTRA_TEXT = {
  23: '+5 if you also control Volcano Island',
  34: '+2 for a Sawmill and/or +2 for a Quarry on a Market land',
  35: '+3 if you also have a Camp on a Market land',
  36: '+3 if you also have a Camp on a Market land',
};
const DECREES = {};
DECREE_ROWS.forEach(r => {
  const [id, goal, metric, thr, gain, pw, pl, sw, sl, xpp, xstep] = r;
  DECREES[id] = { id, goal, metric, thr, gain, pubWin: pw, pubLose: pl, secWin: sw, secLose: sl, extraPP: xpp, extraStep: xstep };
});

// ---------- Events ----------
const EVENTS = {
  1: { name: 'Thunder', kind: 'nature', text: 'Lose half of your Wood (rounded up).', fx: { half: 'w' } },
  2: { name: 'Flood', kind: 'nature', text: 'Lose half of your Fish (rounded up).', fx: { half: 'f' } },
  3: { name: 'Landslide', kind: 'nature', text: 'Lose half of your Stone (rounded up).', fx: { half: 's' } },
  4: { name: 'Eruption', kind: 'nature', text: 'Lose half of your Metal (rounded up).', fx: { half: 'm' } },
  5: { name: 'Earthquake', kind: 'nature', text: 'All buildings on the lands around Volcano Island return to their boards (Base Camps are safe).', fx: { quake: true } },
  6: { name: 'Plague', kind: 'nature', text: 'All your Explorers and Ships return to your player board.', fx: { plague: true } },
  7: { name: 'Forestation', kind: 'nature+', text: 'Gain 5 Wood.', fx: { gain: { w: 5 } } },
  8: { name: 'Tide', kind: 'nature+', text: 'Gain 5 Fish.', fx: { gain: { f: 5 } } },
  9: { name: 'Stonesmithing', kind: 'nature+', text: 'Gain 5 Stone.', fx: { gain: { s: 5 } } },
  10: { name: 'Metalsmithing', kind: 'nature+', text: 'Gain 5 Metal.', fx: { gain: { m: 5 } } },
  11: { name: 'Royal Help', kind: 'nature+', text: 'Build one Building for free this year (if possible) and gain its prestige.', fx: { freeBuild: 1 } },
  12: { name: 'Inspiration', kind: 'nature+', text: 'Invoke all possible Explorers and Ships for free.', fx: { inspire: true } },
  13: { name: 'Terrible Fire', kind: 'shaman-', text: 'You will produce and collect −2 Wood this year.', fx: { collect: { w: -2 } } },
  14: { name: 'Great Starvation', kind: 'shaman-', text: 'You will collect −1 Fish this year.', fx: { collect: { f: -1 } } },
  15: { name: "Mountain's Dance", kind: 'shaman-', text: 'You will produce and collect −2 Stone this year.', fx: { collect: { s: -2 } } },
  16: { name: 'Angry Volcanos', kind: 'shaman-', text: 'You will produce and collect −2 Metal this year.', fx: { collect: { m: -2 } } },
  17: { name: 'Tremble Earth', kind: 'shaman-', text: 'You will build only 1 Building per turn this year (Bridges not included).', fx: { buildLimit: 1 } },
  18: { name: 'Depression', kind: 'shaman-', text: 'You will invoke only 1 Explorer or Ship per turn this year.', fx: { invokeLimit: 1 } },
  19: { name: "Nature's Gift", kind: 'shaman+', text: 'You will produce and collect +1 Wood this year.', fx: { collect: { w: 1 } } },
  20: { name: "Water's Call", kind: 'shaman+', text: 'You will collect +1 Fish this year.', fx: { collect: { f: 1 } } },
  21: { name: 'Sleepy Mountain', kind: 'shaman+', text: 'You will produce and collect +1 Stone this year.', fx: { collect: { s: 1 } } },
  22: { name: 'Singing Volcano', kind: 'shaman+', text: 'You will produce and collect +1 Metal this year.', fx: { collect: { m: 1 } } },
  23: { name: 'Royal Intervention', kind: 'shaman+', text: 'Your Buildings cost 1 resource less this year.', fx: { buildDiscount: 1 } },
  24: { name: 'Festive Lights', kind: 'shaman+', text: 'Each of your Explorers and Ships needs 1 Fish or Wood less to feed this year.', fx: { feedDiscount: 1 } },
  25: { name: 'Most Wood', kind: 'challenge', when: [3], metric: 'wood', best: 'max', reward: [1, 2, 3, 1], text: 'Most Wood – end of Winter.' },
  26: { name: 'Most Fish', kind: 'challenge', when: [0], metric: 'fish', best: 'max', reward: [1, 2, 3, 1], text: 'Most Fish – end of Spring.' },
  27: { name: 'Most Stone', kind: 'challenge', when: [2], metric: 'stone', best: 'max', reward: [2, 2, 5, 1], text: 'Most Stone – end of Autumn.' },
  28: { name: 'Most Metal', kind: 'challenge', when: [1], metric: 'metal', best: 'max', reward: [3, 2, 5, 1], text: 'Most Metal – end of Summer.' },
  29: { name: 'Most Building Prestige', kind: 'challenge', when: [0, 1, 2, 3], metric: 'buildingPP', best: 'max', reward: [2, 2, 6, 1], text: 'Most Building Prestige – end of each Season.' },
  30: { name: 'Most Explorers and Ships', kind: 'challenge', when: [0, 1, 2, 3], metric: 'units', best: 'max', reward: [2, 2, 5, 1], text: 'Most Explorers and Ships – end of each Season.' },
  31: { name: 'Most Buildings', kind: 'challenge', when: [3], metric: 'buildingsLinks', best: 'max', reward: [4, 3, 8, 2], text: 'Most Buildings, plus Bridges touching your lands – end of Year.' },
  32: { name: 'Most Golden Apples', kind: 'challenge', when: [3], metric: 'apples', best: 'max', reward: [4, 3, 8, 2], text: 'Most Golden Apples – end of Year.' },
  33: { name: 'Most Skills', kind: 'challenge', when: [3], metric: 'skills', best: 'max', reward: [4, 3, 8, 2], text: 'Most Skills – end of Year.' },
  34: { name: 'Most Treasures', kind: 'challenge', when: [3], metric: 'treasures', best: 'max', reward: [4, 3, 8, 2], text: 'Most Treasures – end of Year.' },
  35: { name: 'Fewest Distant Discoveries', kind: 'challenge', when: [3], metric: 'spyglasses', best: 'min', reward: [4, 3, 8, 2], text: 'Fewest Distant Discoveries – end of Year.' },
  36: { name: 'Most Controlled Lands', kind: 'challenge', when: [3], metric: 'areas', best: 'max', reward: [4, 3, 8, 2], text: 'Most Controlled Lands – end of Year.' },
};

// ---------- Skills ----------
const SKILLS = {
  1: { name: 'Navigators', text: 'Your Ships sail 2 water steps instead of 1.' },
  2: { name: 'Miners', text: 'Your Explorers gather +1 Stone.' },
  3: { name: 'Lumberjacks', text: 'Your Explorers gather +1 Wood.' },
  4: { name: 'Blacksmiths', text: 'Your Explorers gather +1 Metal.' },
  5: { name: 'Fishermen', text: 'Your Explorers also gather the Fish of their land.' },
  6: { name: 'Pathfinders', text: 'Your Explorers walk 2 lands instead of 1.' },
  7: { name: 'Scouts', text: 'Placing a Distant Discovery costs you 1 resource less.' },
  8: { name: 'Traders', text: 'Your Market exchanges give +1 resource.' },
  9: { name: 'Strategists', text: 'When conquering, pay 2 Wood or 2 Fish instead of the extra 1 Metal.' },
  10: { name: 'Diplomats', text: 'Conquering costs you 1 resource less.' },
  11: { name: 'Architects', text: 'Buildings and Bridges cost you 1 resource less.' },
  12: { name: 'Cartographers', text: 'Each Treasure Map is worth +3 Prestige at the end.' },
  13: { name: 'Treasure Hunters', text: 'When you find a Treasure, draw two and keep one.' },
  14: { name: 'Guardians', text: 'Nature disasters (Thunder, Flood, Landslide, Eruption, Earthquake, Plague) do not affect you.' },
  15: { name: 'Engineers', text: 'Your Wooden Bridges cost only 2 Wood.' },
  16: { name: 'Medics', text: 'If you cannot feed your Explorers, they return to your Base Camp instead of starving (no Fish paid).' },
  17: { name: 'Scholars', text: 'When you find a Treasure Map, keep it and find another Treasure.' },
  18: { name: 'Alchemists', text: 'When you find a Relic, gain 5 Prestige.' },
  19: { name: 'Spies', text: "You may look at the other players' secret Royal Decrees." },
  20: { name: 'Merchants', text: 'Your Gemstones trade for +2 MV.' },
  21: { name: 'Geologists', text: 'Each Gemstone you keep is worth +3 Prestige at the end.' },
  22: { name: 'Archaeologists', text: 'When you find a Treasure, gain +1 MV.' },
  23: { name: 'Sailors', text: 'Your Ships gather +1 Fish.' },
  24: { name: 'Survivalists', text: 'Each of your Explorers needs 1 Fish less to feed.' },
  25: { name: 'Tacticians', text: 'Each Royal Challenge you win gives +1 MV and +1 Prestige.' },
  26: { name: 'Ambassadors', text: 'Each Royal Decree you complete is worth +2 Prestige.' },
  27: { name: 'Inventors', text: 'In each building cost, you may pay 1 resource with another of your choice.' },
  28: { name: 'Historians', text: 'When exploring, draw two lands and keep one.' },
  29: { name: 'Sawyers', text: 'Your Sawmills produce +1 Wood.' },
  30: { name: 'Stonecutters', text: 'Your Quarries produce +1 Stone.' },
  31: { name: 'Occultists', text: 'Bad Shaman predictions do not affect you.' },
  32: { name: 'Adventurers', text: 'Each Distant Discovery is worth +2 Prestige at the end.' },
};

// ---------- Treasures ----------
const TREASURES = {};
[['Opal', 4], ['Quartz', 4], ['Pearls', 4], ['Gold', 4], ['Amethyst', 6], ['Tanzanite', 6], ['Turquoise', 6], ['Onyx', 6],
 ['Diamonds', 8], ['Emeralds', 8], ['Sapphires', 8], ['Rubies', 8]].forEach(([n, v], i) => {
  TREASURES[i + 1] = { name: n, kind: 'gem', value: v, icon: '💎', text: `Trade for ${v} MV at any time, or keep it for ${v} Prestige at the end.` };
});
[['Captain\'s Skull', [0, 1, 2, 3], 1], ['Golden Compass', [0, 1, 2, 3], 1], ['Ancient Sextant', [0, 1, 2, 3], 1], ['Ivory Pipe', [0, 1, 2, 3], 1],
 ['Black Pearl', [1, 3], 2], ["Kraken's Eye", [1, 2], 2], ['Atlantis Stone', [0, 2], 2], ['Siren Shell', [0, 3], 2],
 ['Mermaid Comb', [3], 5], ['Magic Runestones', [3], 5], ['Pirate Sword', [3], 5], ['Water of Life', [3], 5]].forEach(([n, seasons, pp], i) => {
  const when = seasons.length === 4 ? 'End of each Season' : seasons.length === 1 ? 'End of Year' : 'End of ' + seasons.map(s => SEASONS[s]).join(' and ');
  TREASURES[13 + i] = { name: n, kind: 'relic', seasons, pp, icon: '🏺', text: `${when}: ${pp} Prestige.` };
});
['Lost Ruins', 'Secret Garden', 'Monolith'].forEach((set, si) => {
  ['North', 'South', 'East', 'West'].forEach((dir, di) => {
    TREASURES[25 + si * 4 + di] = { name: `${set} ${dir}`, kind: 'map', set, icon: '🗺️', text: 'At the end: 5/15/25/35 Prestige for 1/2/3/4 parts of this map.' };
  });
});
const MAP_SET_PP = [0, 5, 15, 25, 35];
