// The Mercatus catalogue (V3 Phase 3): every cosmetic in the game, in twenty slots. Data only: prices follow the
// rarity bands in app/economy.js, and each slot's renderer lives in app/avatar.js (what the legionary wears) or
// app/skins.js (everything else). tools/catalogue_test.mjs loops this whole list and fails if an item has no renderer,
// no preview, a price outside its band, or if an id that existed before Phase 3 has changed meaning.
//
// An item id is "<slot>:<key>" and is what a profile's cosmetics.owned holds. The ids that existed before Phase 3
// (crest:white|black|gold, emblem:bolt|boar|eagle, cloak:green|white|purple, banner:legio|aquila,
// table:walnut|marble, and the free defaults) keep their slot, key and look for ever.
//
// Item fields:
//   key, name, rarity ('common' | 'rare' | 'epic' | 'legendary'), price (denarii), laurels (legendary only),
//   base: true        the free default of the slot (everyone has it, it cannot be bought)
//   earned: { by, at, how }   not for sale: by 'rank' (at = rank number), 'tier' (at = tier index 1..5), 'reform'
//                     (the Imperator of the Old Ladder), 'honour' (granted by a later phase). `how` is shown to the player.
//   set: 'key'        belongs to a named look (SETS below)
//   p: { ... }        the renderer's parameters for this item
import { RARITIES, priceInBand } from './economy.js';

const C = (key, name, price, p, extra) => Object.assign({ key, name, rarity: 'common', price, laurels: 0, p: p || {} }, extra || {});
const R = (key, name, price, p, extra) => Object.assign({ key, name, rarity: 'rare', price, laurels: 0, p: p || {} }, extra || {});
const E = (key, name, price, p, extra) => Object.assign({ key, name, rarity: 'epic', price, laurels: 0, p: p || {} }, extra || {});
const L = (key, name, price, laurels, p, extra) => Object.assign({ key, name, rarity: 'legendary', price, laurels, p: p || {} }, extra || {});
const BASE = (key, name, p) => ({ key, name, rarity: 'common', price: 0, laurels: 0, base: true, p: p || {} });
const EARN = (key, name, rarity, earned, p, extra) => Object.assign({ key, name, rarity, price: 0, laurels: 0, earned, p: p || {} }, extra || {});
const rank = (at, title) => ({ by: 'rank', at, how: `Reach the rank of ${title}` });
const tier = (at, name) => ({ by: 'tier', at, how: `Enter the ${name}` });

/** The twenty slots, in the order the Mercatus shows them. `where` says where the slot is seen. */
export const SLOTS = [
  { key: 'helmet', title: 'Helmet', latin: 'Galea', group: 'legionary', where: 'On your legionary, everywhere they appear' },
  { key: 'crest', title: 'Helmet crest', latin: 'Crista', group: 'legionary', where: 'On your helmet' },
  { key: 'armour', title: 'Armour', latin: 'Lorica', group: 'legionary', where: 'On your legionary' },
  { key: 'cloak', title: 'Cloak', latin: 'Sagum', group: 'legionary', where: 'On your legionary' },
  { key: 'shield', title: 'Shield', latin: 'Scutum', group: 'legionary', where: 'On your legionary and in battle' },
  { key: 'emblem', title: 'Shield emblem', latin: 'Digma', group: 'legionary', where: 'On your shield' },
  { key: 'weapon', title: 'Weapon', latin: 'Arma', group: 'legionary', where: 'In your legionary’s hand' },
  { key: 'banner', title: 'Legion banner', latin: 'Vexillum', group: 'legion', where: 'Beside your legionary and on the parade ground' },
  { key: 'frame', title: 'Portrait frame', latin: 'Imago', group: 'profile', where: 'Around your portrait in the HUD, the Atrium and the rankings' },
  { key: 'title', title: 'Title', latin: 'Cognomen', group: 'profile', where: 'Under your name in the Atrium, the rankings and your public profile' },
  { key: 'backdrop', title: 'Profile backdrop', latin: 'Scaena', group: 'profile', where: 'Behind your legionary on your public profile and in the Atrium' },
  { key: 'table', title: 'War table', latin: 'Tabula', group: 'world', where: 'The table under the campaign map' },
  { key: 'map', title: 'Map style', latin: 'Forma', group: 'world', where: 'The campaign map' },
  { key: 'field', title: 'Battlefield', latin: 'Campus', group: 'world', where: 'The sky and ground of every battle' },
  { key: 'army', title: 'Army on the map', latin: 'Exercitus', group: 'world', where: 'Your legion’s piece on the campaign map' },
  { key: 'capital', title: 'Capital style', latin: 'Urbs', group: 'world', where: 'The cities you have taken on the campaign map' },
  { key: 'triumph', title: 'Victory ceremony', latin: 'Triumphus', group: 'moments', where: 'When a chapter falls or a simulation is passed' },
  { key: 'seal', title: 'Answer seal', latin: 'Signum', group: 'moments', where: 'Stamped on a correct answer' },
  { key: 'horn', title: 'Horns and sounds', latin: 'Cornu', group: 'moments', where: 'The calls you hear in battle' },
  { key: 'emote', title: 'Duel emotes', latin: 'Gestus', group: 'moments', where: 'What you can signal to an opponent in a duel' },
];
export const SLOT_GROUPS = [['legionary', 'Your legionary'], ['legion', 'Your legion'], ['profile', 'Your profile'], ['world', 'Your world'], ['moments', 'Your moments']];

// Shared colours
const RED = '#8B1E1E', WHITE = '#F0E1BC', BLACK = '#1A1410', GOLD = '#C9A227', PURPLE = '#66023C', GREEN = '#4F6A3F', BLUE = '#2E4A7A';

const ITEMS = {
  helmet: [
    BASE('galea', 'Legionary’s galea', { shape: 'gallic', metal: 'iron' }),
    C('montefortino', 'Montefortino bronze', 150, { shape: 'monte', metal: 'bronze' }),
    C('coolus', 'Coolus with brow guard', 220, { shape: 'coolus', metal: 'bronze' }),
    R('italic', 'Imperial Italic', 520, { shape: 'italic', metal: 'steel' }),
    R('attic', 'Officer’s Attic helm', 720, { shape: 'attic', metal: 'bronze' }, { set: 'tribune' }),
    E('centurio', 'Centurion’s silvered helm', 1500, { shape: 'gallic', metal: 'silver', trim: GOLD }, { set: 'centurion' }),
    E('murmillo', 'Murmillo’s helm', 2000, { shape: 'murmillo', metal: 'bronze' }, { set: 'gladiator' }),
    L('praetorian', 'Praetorian parade helm', 5000, 10, { shape: 'attic', metal: 'gold', trim: PURPLE }, { set: 'praetorian' }),
    EARN('pelt', 'Standard-bearer’s wolf pelt', 'rare', rank(9, 'Signifer'), { shape: 'pelt', metal: 'iron' }, { set: 'aquilifer' }),
  ],
  crest: [
    BASE('red', 'Crimson', { colour: RED, style: 'fore' }),
    C('white', 'White horsehair', 100, { colour: WHITE, style: 'fore' }),
    C('black', 'Black horsehair', 100, { colour: BLACK, style: 'fore' }),
    R('gold', 'Gilded', 400, { colour: GOLD, style: 'fore' }),
    C('blue', 'Marine blue', 150, { colour: BLUE, style: 'fore' }),
    C('green', 'Auxiliary green', 150, { colour: GREEN, style: 'fore' }),
    R('striped', 'Red and white bands', 500, { colour: RED, colour2: WHITE, style: 'fore' }),
    R('purple', 'Tyrian horsehair', 640, { colour: PURPLE, style: 'fore' }),
    E('transverse', 'Centurion’s transverse crest', 1300, { colour: RED, style: 'transverse' }, { set: 'centurion' }),
    E('plume', 'Tribune’s feather plume', 1800, { colour: WHITE, style: 'plume' }, { set: 'tribune' }),
    L('laurelgold', 'Golden laurel', 4200, 8, { colour: GOLD, style: 'wreath' }, { set: 'triumphator' }),
  ],
  armour: [
    BASE('hamata', 'Mail shirt (hamata)', { kind: 'mail', metal: 'iron' }),
    C('tunic', 'Recruit’s tunic', 100, { kind: 'tunic', cloth: '#B9A27C' }),
    C('segmentata', 'Banded plate (segmentata)', 250, { kind: 'bands', metal: 'steel' }),
    R('squamata', 'Scale armour (squamata)', 600, { kind: 'scale', metal: 'bronze' }, { set: 'centurion' }),
    R('manica', 'Gladiator’s manica', 700, { kind: 'manica', metal: 'bronze' }, { set: 'gladiator' }),
    E('musculata', 'Bronze muscle cuirass', 1800, { kind: 'muscle', metal: 'bronze' }, { set: 'tribune' }),
    E('musculatasilver', 'Silvered muscle cuirass', 2400, { kind: 'muscle', metal: 'silver' }),
    L('praetoria', 'Praetorian gilded cuirass', 6000, 15, { kind: 'muscle', metal: 'gold', trim: PURPLE }, { set: 'praetorian' }),
    EARN('picta', 'Toga picta', 'legendary', rank(28, 'Triumphator'), { kind: 'toga', cloth: PURPLE, trim: GOLD }, { set: 'triumphator' }),
  ],
  cloak: [
    BASE('red', 'Soldier’s red', { colour: RED }),
    C('green', 'Forest green', 120, { colour: GREEN }),
    C('white', 'Bleached wool', 120, { colour: WHITE }),
    R('purple', 'Tyrian purple', 500, { colour: PURPLE }),
    C('blue', 'Marine blue', 160, { colour: BLUE }),
    R('black', 'Praetorian black', 450, { colour: '#22201E' }, { set: 'praetorian' }),
    E('wolf', 'Wolf pelt', 1400, { colour: '#6E6A62', fur: true }, { set: 'winter' }),
    E('paludamentum', 'General’s paludamentum', 2200, { colour: '#A3161A', border: GOLD }, { set: 'tribune' }),
    L('imperial', 'Imperial purple with stars', 7000, 20, { colour: '#4A0B3A', border: GOLD, stars: true }, { set: 'triumphator' }),
  ],
  shield: [
    BASE('scutum', 'Legionary scutum', { shape: 'scutum', field: RED }),
    C('parma', 'Round parma', 180, { shape: 'round', field: RED }),
    C('clipeus', 'Oval clipeus', 200, { shape: 'oval', field: '#7A2A1E' }),
    R('hex', 'Cavalry hexagon', 500, { shape: 'hex', field: BLUE }),
    R('republican', 'Republican long shield', 650, { shape: 'long', field: '#8A5A2A' }),
    E('parade', 'Gilded parade shield', 1600, { shape: 'scutum', field: '#5E0F12', rim: GOLD, boss: GOLD }, { set: 'praetorian' }),
  ],
  emblem: [
    BASE('wings', 'Wings and bolts', { device: 'wings' }),
    C('bolt', 'Jupiter’s bolt', 100, { device: 'bolt' }),
    C('boar', 'The boar', 150, { device: 'boar' }),
    R('eagle', 'The eagle', 400, { device: 'eagle' }, { set: 'aquilifer' }),
    C('laurel', 'Laurel wreath', 200, { device: 'laurel' }),
    R('wolf', 'The she-wolf', 600, { device: 'wolf' }, { set: 'winter' }),
    R('sol', 'Sol Invictus', 700, { device: 'sol' }),
    E('scorpion', 'Praetorian scorpion', 1300, { device: 'scorpion' }, { set: 'praetorian' }),
    E('capricorn', 'Capricorn of Augustus', 1500, { device: 'capricorn' }),
    E('medusa', 'Medusa', 2000, { device: 'medusa' }, { set: 'tribune' }),
  ],
  weapon: [
    BASE('gladius', 'Gladius', { kind: 'gladius', metal: 'steel' }),
    C('pugio', 'Pugio dagger', 120, { kind: 'pugio', metal: 'steel' }),
    C('pilum', 'Pilum', 150, { kind: 'pilum', metal: 'iron' }),
    R('spatha', 'Cavalry spatha', 550, { kind: 'spatha', metal: 'steel' }),
    R('vitis', 'Centurion’s vine staff', 700, { kind: 'vitis' }, { set: 'centurion' }),
    E('trident', 'Arena trident', 1250, { kind: 'trident', metal: 'bronze' }, { set: 'gladiator' }),
    E('paradegladius', 'Gilded parade gladius', 1900, { kind: 'gladius', metal: 'gold' }, { set: 'praetorian' }),
    EARN('aquila', 'The legion’s eagle', 'epic', rank(10, 'Aquilifer'), { kind: 'aquila', metal: 'gold' }, { set: 'aquilifer' }),
    EARN('fasces', 'The fasces', 'legendary', rank(23, 'Consul'), { kind: 'fasces' }),
  ],
  banner: [
    BASE('spqr', 'SPQR', { cloth: RED, device: 'spqr' }),
    C('legio', 'LEGIO with numeral', 150, { cloth: RED, device: 'legio' }),
    C('boar', 'The boar of the Twentieth', 200, { cloth: '#7A2A1E', device: 'boar' }),
    R('aquila', 'The eagle banner', 400, { cloth: '#5E0F12', device: 'eagle' }, { set: 'aquilifer' }),
    R('capricorn', 'Blue capricorn vexillum', 600, { cloth: BLUE, device: 'capricorn' }),
    E('draco', 'Draco windsock standard', 1500, { cloth: '#7A4A1E', device: 'draco' }),
    L('labarum', 'Imperial gold standard', 4500, 10, { cloth: PURPLE, device: 'wreath', fringe: GOLD }, { set: 'triumphator' }),
    EARN('laurea', 'Laurelled standard', 'rare', { by: 'honour', at: 'first-conquest', how: 'Conquer your first chapter' }, { cloth: GREEN, device: 'laurel' }),
  ],
  frame: [
    BASE('bronze', 'Bronze ring', { ring: 'plain', metal: 'bronze' }),
    C('iron', 'Studded iron', 150, { ring: 'studs', metal: 'iron' }),
    R('meander', 'Greek key', 450, { ring: 'meander', metal: 'bronze' }),
    R('laurel', 'Laurel wreath', 500, { ring: 'laurel', metal: 'laurel' }),
    E('marble', 'Marble medallion', 1300, { ring: 'marble', metal: 'marble' }),
    E('torque', 'Gold torque', 2000, { ring: 'torque', metal: 'gold' }),
    EARN('principales', 'Frame of the Principales', 'common', tier(1, 'Principales'), { ring: 'tier', metal: 'bronze', tier: 1 }),
    EARN('centurions', 'Frame of the Centurions', 'rare', tier(2, 'Centurions'), { ring: 'tier', metal: 'silver', tier: 2 }),
    EARN('officers', 'Frame of the Officers', 'rare', tier(3, 'Officers'), { ring: 'tier', metal: 'gold', tier: 3 }),
    EARN('magistrates', 'Frame of the Magistrates', 'epic', tier(4, 'Magistrates'), { ring: 'tier', metal: 'purple', tier: 4 }),
    EARN('rulers', 'Frame of the Rulers', 'legendary', tier(5, 'Rulers'), { ring: 'tier', metal: 'laurel', tier: 5 }),
    EARN('oldladder', 'Badge of the Old Ladder', 'epic', { by: 'reform', at: 'old-top', how: 'Held the rank of Imperator before the Reform of the Ranks' }, { ring: 'oldladder', metal: 'gold' }),
  ],
  title: [
    BASE('none', 'No title', { text: '' }),
    C('diligent', 'the Diligent', 200, { text: 'the Diligent' }),
    C('nightwatch', 'of the Night Watch', 250, { text: 'of the Night Watch' }),
    R('formulas', 'Keeper of Formulas', 500, { text: 'Keeper of Formulas' }),
    R('scourge', 'Scourge of Distractors', 600, { text: 'Scourge of Distractors' }),
    E('unbroken', 'the Unbroken', 1500, { text: 'the Unbroken' }),
    E('minerva', 'Favourite of Minerva', 2200, { text: 'Favourite of Minerva' }),
    L('pater', 'Pater Patriae', 8000, 25, { text: 'Pater Patriae' }),
    EARN('principalis', 'Principalis', 'common', tier(1, 'Principales'), { text: 'Principalis' }),
    EARN('centurio', 'Centurion of the Legion', 'rare', tier(2, 'Centurions'), { text: 'Centurion of the Legion' }),
    EARN('officer', 'Officer of Rome', 'rare', tier(3, 'Officers'), { text: 'Officer of Rome' }),
    EARN('magistrate', 'Magistrate of the Republic', 'epic', tier(4, 'Magistrates'), { text: 'Magistrate of the Republic' }),
    EARN('ruler', 'First Citizen', 'legendary', tier(5, 'Rulers'), { text: 'First Citizen' }),
    EARN('oldimperator', 'Imperator of the Old Ladder', 'epic', { by: 'reform', at: 'old-top', how: 'Held the rank of Imperator before the Reform of the Ranks' }, { text: 'Imperator of the Old Ladder' }),
  ],
  backdrop: [
    BASE('camp', 'The camp at dusk', { scene: 'camp', sky: ['#2B2440', '#B4573A', '#F0C27A'] }),
    C('marble', 'Marble hall', 200, { scene: 'hall', sky: ['#D9D2C4', '#BFB6A4', '#8E8674'] }),
    C('forum', 'The Forum at morning', 250, { scene: 'forum', sky: ['#7FA7C9', '#E8C9A0', '#F6E6C4'] }),
    R('alps', 'The Alpine pass', 500, { scene: 'alps', sky: ['#5C7A99', '#B9CBD9', '#F2F2EE'] }, { set: 'winter' }),
    R('fleet', 'The fleet at Misenum', 600, { scene: 'fleet', sky: ['#274A66', '#5E93A8', '#F0D9A8'] }),
    E('arena', 'The arena by torchlight', 1600, { scene: 'arena', sky: ['#120C14', '#4A1E1A', '#D9822B'] }, { set: 'gladiator' }),
    L('palatine', 'The Palatine in gold', 5000, 10, { scene: 'palatine', sky: ['#5A2A0E', '#D9A441', '#FFF0C2'] }, { set: 'triumphator' }),
  ],
  table: [
    BASE('oak', 'Oak', { wood: '#6B4B2A', edge: '#3B2A17' }),
    C('walnut', 'Dark walnut', 120, { wood: '#3B2A17', edge: '#1E140B' }),
    C('marble', 'Carrara marble top', 200, { wood: '#ECE6DA', edge: '#B9B2A4' }),
    R('bronze', 'Bronze relief', 700, { wood: '#8A6A3A', edge: '#4A3414' }),
    R('mosaic', 'Mosaic border', 800, { wood: '#C8B48A', edge: '#2E4A7A' }),
    E('obsidian', 'Obsidian and gold', 1800, { wood: '#17151A', edge: '#C9A227' }, { set: 'praetorian' }),
  ],
  map: [
    BASE('parchment', 'Parchment', { land: '#D9C79A', sea: '#B9C4B4', ink: '#3B2A17' }),
    C('chart', 'Sea chart', 220, { land: '#E6D9B4', sea: '#7FA7C9', ink: '#1F3A5A' }),
    R('nightink', 'Night ink', 500, { land: '#3A3F4A', sea: '#171B24', ink: '#E3C76A' }),
    R('mosaic', 'Mosaic', 650, { land: '#C9A56B', sea: '#3F7088', ink: '#2A1C0E' }),
    E('fresco', 'Pompeian fresco', 1400, { land: '#D8A26B', sea: '#7A2A1E', ink: '#1A1410' }),
    E('relief', 'Marble relief', 2200, { land: '#ECE6DA', sea: '#9AA2A8', ink: '#4A4A4E' }),
  ],
  field: [
    BASE('day', 'Open field', { sky: ['#7FA7C9', '#DDE6E0'], ground: '#7A8A4A' }),
    C('dusk', 'Dusk', 180, { sky: ['#3A2A5E', '#F0A45A'], ground: '#5E5A3A' }),
    R('desert', 'Desert', 500, { sky: ['#C9A56B', '#F6E6C4'], ground: '#C8A26A' }),
    R('snow', 'Winter quarters', 550, { sky: ['#8FA3B4', '#EEF2F4'], ground: '#DDE3E6' }, { set: 'winter' }),
    E('storm', 'Storm', 1500, { sky: ['#1E2430', '#5A6472'], ground: '#3E4A3A' }),
    E('torch', 'Night by torchlight', 1700, { sky: ['#0E0C14', '#4A1E1A'], ground: '#2A241C' }, { set: 'gladiator' }),
  ],
  army: [
    BASE('legion', 'Red legion', { colour: RED, piece: 'cohort' }),
    C('auxilia', 'Auxiliary green', 150, { colour: GREEN, piece: 'cohort' }),
    C('bronze', 'Bronze figures', 200, { colour: '#8A6A3A', piece: 'figure' }),
    R('praetorians', 'Praetorian black', 600, { colour: '#22201E', piece: 'cohort' }, { set: 'praetorian' }),
    R('cavalry', 'Cavalry', 750, { colour: BLUE, piece: 'horse' }),
    E('eagles', 'Golden eagles', 2000, { colour: GOLD, piece: 'eagle' }, { set: 'aquilifer' }),
  ],
  capital: [
    BASE('fort', 'Timber fort', { style: 'fort', stone: '#6B4B2A' }),
    C('walls', 'Stone walls', 250, { style: 'walls', stone: '#9A9488' }),
    R('temple', 'Temple city', 800, { style: 'temple', stone: '#ECE6DA' }),
    E('forum', 'Colonnaded forum', 1500, { style: 'forum', stone: '#E0D2B4' }),
    L('aurea', 'The golden city', 4000, 5, { style: 'temple', stone: '#E3C76A' }, { set: 'triumphator' }),
  ],
  triumph: [
    BASE('laurels', 'Laurel shower', { fx: 'leaves', colours: ['#4F6A3F', '#8FAA5A', '#C9A227'] }),
    C('roses', 'Rose petals', 200, { fx: 'petals', colours: ['#B5483A', '#E08A7A', '#F6D6C4'] }),
    R('coins', 'Rain of denarii', 600, { fx: 'coins', colours: ['#C9A227', '#E3C76A', '#8E6B1C'] }),
    R('eagles', 'Flight of eagles', 750, { fx: 'eagles', colours: ['#3B2A17', '#C9A227'] }, { set: 'aquilifer' }),
    E('greekfire', 'Greek fire', 1800, { fx: 'fire', colours: ['#F0A45A', '#B5483A', '#FFE0A0'] }),
    L('procession', 'The full triumph', 6500, 15, { fx: 'procession', colours: ['#66023C', '#C9A227', '#F0E1BC'] }, { set: 'triumphator' }),
  ],
  seal: [
    BASE('redwax', 'Red wax', { wax: '#8B1E1E', device: 'check' }),
    C('blackwax', 'Black wax', 100, { wax: '#1A1410', device: 'check' }),
    C('laurelstamp', 'Laurel stamp', 180, { wax: '#4F6A3F', device: 'laurel' }),
    R('eagleseal', 'Eagle seal', 450, { wax: '#7A2A1E', device: 'eagle' }, { set: 'aquilifer' }),
    E('signet', 'Gold signet', 1300, { wax: '#C9A227', device: 'spqr' }),
    E('purpleseal', 'Imperial purple', 2400, { wax: '#66023C', device: 'wreath' }, { set: 'triumphator' }),
  ],
  horn: [
    BASE('cornu', 'Cornu', { wave: 'sawtooth', base: 196, voices: 2 }),
    C('tuba', 'Straight tuba', 150, { wave: 'square', base: 233, voices: 1 }),
    C('buccina', 'Buccina', 200, { wave: 'triangle', base: 174, voices: 2 }),
    R('drums', 'War drums', 500, { wave: 'drum', base: 82, voices: 3 }),
    R('lyre', 'Lyre and pipes', 650, { wave: 'sine', base: 392, voices: 3 }),
    E('fanfare', 'Full brass fanfare', 1500, { wave: 'sawtooth', base: 262, voices: 4 }, { set: 'triumphator' }),
  ],
  emote: [
    BASE('salute', 'Salute', { glyph: 'salute', says: 'Ave.' }),
    C('ave', 'Ave!', 100, { glyph: 'hand', says: 'Ave!' }),
    C('up', 'Thumb up', 100, { glyph: 'up', says: 'Well struck.' }),
    C('laurel', 'Laurel toss', 150, { glyph: 'laurel', says: 'For you.' }),
    R('bash', 'Shield bash', 400, { glyph: 'bash', says: 'Hold the line!' }),
    R('down', 'Thumb down', 450, { glyph: 'down', says: 'Not today.' }, { set: 'gladiator' }),
    R('vici', 'Veni, vidi, vici', 500, { glyph: 'scroll', says: 'Veni, vidi, vici.' }),
    E('alea', 'Alea iacta est', 1200, { glyph: 'dice', says: 'Alea iacta est.' }),
  ],
};

/** Named looks. Owning every piece completes the set (a one-time bonus and the set's name on the profile). */
export const SETS = [
  { key: 'centurion', name: 'The Centurion', blurb: 'Sixty men answer to the vine staff.' },
  { key: 'tribune', name: 'The Tribune', blurb: 'An officer’s bronze, straight from Rome.' },
  { key: 'praetorian', name: 'The Praetorian Guard', blurb: 'Black, gold and the scorpion.' },
  { key: 'aquilifer', name: 'The Eagle-bearer', blurb: 'Lose anything but the eagle.' },
  { key: 'gladiator', name: 'The Arena', blurb: 'Those who are about to study salute you.' },
  { key: 'winter', name: 'The Winter Campaign', blurb: 'Wolf fur, snow and the high pass.' },
  { key: 'triumphator', name: 'The Triumph', blurb: 'Purple and gold: the day Rome stops for you.' },
];

/** Every item, flat: { id, slot, key, name, rarity, price, laurels, base?, earned?, set?, p }. */
export const CATALOGUE = SLOTS.flatMap(s => (ITEMS[s.key] || []).map(it => Object.assign({ id: `${s.key}:${it.key}`, slot: s.key }, it)));
const BY_ID = new Map(CATALOGUE.map(it => [it.id, it]));
export function item(id) { return BY_ID.get(id) || null; }
export function itemsOf(slot) { return CATALOGUE.filter(it => it.slot === slot); }
export function baseOf(slot) { return CATALOGUE.find(it => it.slot === slot && it.base) || null; }
export function setItems(key) { return CATALOGUE.filter(it => it.set === key); }
/** The ids that existed before Phase 3, with the slot and key they must keep (the catalogue test checks this). */
export const LEGACY_IDS = ['crest:red', 'crest:white', 'crest:black', 'crest:gold', 'emblem:wings', 'emblem:bolt', 'emblem:boar', 'emblem:eagle', 'cloak:red', 'cloak:green', 'cloak:white', 'cloak:purple', 'banner:spqr', 'banner:legio', 'banner:aquila', 'table:oak', 'table:walnut', 'table:marble'];

/** Does this player have the item? Free defaults always; bought or granted items are in cosmetics.owned. */
export function owns(ownedList, id) { const it = BY_ID.get(id); return !!it && (it.base === true || (ownedList || []).includes(id)); }
/** What every slot shows: the equipped key if it is a real, owned item, else the slot's free default. */
export function loadout(cosmetics) {
  const eq = (cosmetics && cosmetics.equipped) || {}; const owned = (cosmetics && cosmetics.owned) || []; const out = {};
  for (const s of SLOTS) { const id = `${s.key}:${eq[s.key]}`; out[s.key] = eq[s.key] && owns(owned, id) ? BY_ID.get(id) : baseOf(s.key); }
  out.name = eq.name || '';
  return out;
}
/** Earned-only items this rank number has unlocked (ranks and tiers; the reform and honours are granted elsewhere). */
export function earnedByRank(rankNumber) {
  const tierIndex = Math.floor((Math.min(rankNumber, 30) - 1) / 5);
  return CATALOGUE.filter(it => it.earned && ((it.earned.by === 'rank' && rankNumber >= it.earned.at) || (it.earned.by === 'tier' && tierIndex >= it.earned.at))).map(it => it.id);
}
/** Market Day: the same six purchasable items for everyone on a given day (seeded by the date). */
export function marketDay(dayKey, n = 6) {
  let seed = 0; for (const ch of String(dayKey)) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const pool = CATALOGUE.filter(it => !it.base && !it.earned); const out = []; const slots = new Set();
  while (out.length < n && pool.length) { const i = Math.floor(rnd() * pool.length); const [it] = pool.splice(i, 1); if (slots.has(it.slot) && pool.length > n) continue; slots.add(it.slot); out.push(it); }
  return out;
}
/** Problems with the data itself (used by the catalogue test). */
export function catalogueProblems() {
  const out = []; const seen = new Set();
  for (const s of SLOTS) { const list = itemsOf(s.key); if (!list.length) out.push(`slot ${s.key} is empty`); if (list.filter(i => i.base).length !== 1) out.push(`slot ${s.key} needs exactly one free default`); }
  for (const it of CATALOGUE) {
    if (seen.has(it.id)) out.push(`duplicate id ${it.id}`); seen.add(it.id);
    if (!RARITIES[it.rarity]) out.push(`${it.id}: unknown rarity`);
    if (it.base || it.earned) { if (it.price !== 0 || it.laurels !== 0) out.push(`${it.id}: a free or earned item has a price`); if (it.earned && !it.earned.how) out.push(`${it.id}: earned item does not say how`); }
    else if (!priceInBand(it.rarity, it.price, it.laurels)) out.push(`${it.id}: ${it.price} denarii / ${it.laurels} laurels is outside the ${it.rarity} band`);
    if (it.set && !SETS.some(s => s.key === it.set)) out.push(`${it.id}: unknown set ${it.set}`);
  }
  for (const s of SETS) if (setItems(s.key).length < 3) out.push(`set ${s.key} has fewer than three pieces`);
  for (const id of LEGACY_IDS) if (!BY_ID.has(id)) out.push(`legacy id ${id} is gone`);
  return out;
}
