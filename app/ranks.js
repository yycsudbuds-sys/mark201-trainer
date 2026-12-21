// The cursus honorum (V3 Phase 3): thirty named ranks in six tiers of five, then endless Triumphs.
// Pure data and arithmetic: no DOM, no storage. XP is never changed here; a rank is only a reading of total XP.
// engine.levelForXp() delegates to rankForXp() when the `ranks30` flag is on, and keeps its return shape
// { index, number, title, next, progress } so every caller written for the old eleven levels still works.

/** The six tiers. `from` is the first rank number of the tier. Each tier has its own drawn insignia (app/insignia.js). */
export const TIERS = [
  { key: 'recruits', name: 'Recruits', latin: 'Tirones', from: 1, metal: 'iron' },
  { key: 'principales', name: 'Principales', latin: 'Principales', from: 6, metal: 'bronze' },
  { key: 'centurions', name: 'Centurions', latin: 'Centuriones', from: 11, metal: 'silver' },
  { key: 'officers', name: 'Officers', latin: 'Tribuni et Legati', from: 16, metal: 'gold' },
  { key: 'magistrates', name: 'Magistrates', latin: 'Magistratus', from: 21, metal: 'purple' },
  { key: 'rulers', name: 'Rulers', latin: 'Principes', from: 26, metal: 'laurel' },
];

/** [title, XP needed]. Index 0 is rank 1. Names and thresholds approved on 2026-12-19. */
const TABLE = [
  ['Probatus', 0], ['Tiro', 150], ['Munifex', 400], ['Miles', 800], ['Immunis', 1400],
  ['Decanus', 2200], ['Tesserarius', 3200], ['Optio', 4500], ['Signifer', 6000], ['Aquilifer', 8000],
  ['Cornicularius', 10500], ['Centurio', 13500], ['Pilus Prior', 17000], ['Primus Pilus', 21000], ['Praefectus Castrorum', 26000],
  ['Tribunus Angusticlavius', 32000], ['Tribunus Laticlavius', 39000], ['Legatus Legionis', 47000], ['Quaestor', 57000], ['Aedilis', 69000],
  ['Praetor', 83000], ['Propraetor', 100000], ['Consul', 120000], ['Proconsul', 145000], ['Censor', 175000],
  ['Princeps Senatus', 210000], ['Dictator', 255000], ['Triumphator', 310000], ['Imperator', 380000], ['Augustus', 470000],
];
export const RANKS = TABLE.map(([title, xp], i) => ({ number: i + 1, title, xp, tier: Math.floor(i / 5) }));
export const TOP_RANK = RANKS.length;                 // 30
export const TOP_XP = RANKS[TOP_RANK - 1].xp;         // 470,000
/** After Augustus: one Triumph for every this much XP. Never a cap. */
export const TRIUMPH_XP = 100000;

/** The ladder that was live until Phase 3 (eleven levels). Kept for the Reform of the Ranks and for old saves. */
export const OLD_LEVELS = [
  { xp: 0, title: 'Tiro' }, { xp: 300, title: 'Miles' }, { xp: 800, title: 'Immunis' }, { xp: 1500, title: 'Decanus' }, { xp: 2500, title: 'Optio' },
  { xp: 4000, title: 'Centurio' }, { xp: 6000, title: 'Primus Pilus' }, { xp: 8500, title: 'Tribunus' }, { xp: 11500, title: 'Legatus' }, { xp: 15000, title: 'Consul' }, { xp: 20000, title: 'Imperator' },
];
export const OLD_TOP_XP = OLD_LEVELS[OLD_LEVELS.length - 1].xp;   // 20,000: "Imperator of the Old Ladder"
export function oldLevelForXp(xp) { let i = 0; for (let k = 0; k < OLD_LEVELS.length; k++) if (xp >= OLD_LEVELS[k].xp) i = k; return { index: i, number: i + 1, title: OLD_LEVELS[i].title }; }

const NUMERALS = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export function roman(n) { n = Math.max(0, Math.floor(n)); if (!n) return ''; let s = ''; for (const [v, r] of NUMERALS) while (n >= v) { s += r; n -= v; } return s; }

/** Rank number (1..30) reached at this XP, ignoring Triumphs. */
export function rankNumberForXp(xp) { let n = 1; for (const r of RANKS) if (xp >= r.xp) n = r.number; return n; }
/** Triumphs earned after Augustus (0 below 570,000 XP). */
export function triumphsForXp(xp) { return xp < TOP_XP ? 0 : Math.floor((xp - TOP_XP) / TRIUMPH_XP); }
export function tierOf(rankNumber) { return TIERS[Math.min(TIERS.length - 1, Math.floor((Math.min(rankNumber, TOP_RANK) - 1) / 5))]; }

/**
 * The reading of a total XP. Same shape as the old levelForXp, plus rank detail:
 *   index     0-based step on the ladder (29 + triumphs after Augustus)
 *   number    1..30, then 31, 32, … one per Triumph (this is what profiles.level holds)
 *   title     the rank name ("Augustus" keeps its name through every Triumph)
 *   next      { xp, title } of the next step, never null: after Augustus it is the next Triumph
 *   progress  0..1 towards `next`
 *   rank      1..30, tier (object from TIERS), tierIndex 0..5, triumphs 0.., label ("Augustus · Triumph III")
 */
export function rankForXp(xp) {
  xp = Math.max(0, Number(xp) || 0);
  const rank = rankNumberForXp(xp); const cur = RANKS[rank - 1]; const triumphs = triumphsForXp(xp);
  let next, base;
  if (rank < TOP_RANK) { const n = RANKS[rank]; next = { xp: n.xp, title: n.title, number: n.number }; base = cur.xp; }
  else { base = TOP_XP + triumphs * TRIUMPH_XP; next = { xp: base + TRIUMPH_XP, title: `Triumph ${roman(triumphs + 1)}`, number: TOP_RANK + triumphs + 1 }; }
  const progress = Math.max(0, Math.min(1, (xp - base) / (next.xp - base)));
  const tier = tierOf(rank);
  return { index: rank - 1 + triumphs, number: rank + triumphs, title: cur.title, next, progress, rank, tier, tierIndex: TIERS.indexOf(tier), triumphs,
    label: triumphs ? `${cur.title} · Triumph ${roman(triumphs)}` : cur.title, xp: cur.xp };
}

/** The steps (rank numbers, 31+ are Triumphs) passed when XP goes from `before` to `after`. Empty when none. */
export function stepsBetween(before, after) {
  const a = rankForXp(before).number, b = rankForXp(after).number; const out = [];
  for (let n = a + 1; n <= b; n++) out.push(n);
  return out;
}
/** Name of a step number: a rank title, or "Triumph IV" beyond 30. */
export function stepTitle(number) { return number <= TOP_RANK ? RANKS[number - 1].title : `Triumph ${roman(number - TOP_RANK)}`; }
/** True when reaching this rank number enters a new tier (6, 11, 16, 21, 26). Rank 1 is where everyone starts. */
export function opensTier(number) { return number > 1 && number <= TOP_RANK && (number - 1) % 5 === 0; }
