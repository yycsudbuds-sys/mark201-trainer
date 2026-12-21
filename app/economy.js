// The economy (V3 Phase 3): every price and every reward in one file. Change a number here and nowhere else.
// Two currencies:
//   denarii  for effort. Earned by studying, spent in the Mercatus. Can be wagered (solo study only).
//   laurels  for proven learning. Earned once per proof (a concept Mastered, a chapter conquered, a simulation at
//            85% or better, a new tier). Never wagered, never traded, never bought with denarii.
// Nothing in here touches XP, mastery or the review schedule. Tuned so that an active day of study (about 150
// answers, a few cleared pursuits, the daily orders, a standard or two) earns roughly 300 to 600 denarii.
import { TOP_RANK, opensTier, stepTitle } from './ranks.js';

export const CURRENCIES = ['denarii', 'laurels'];

// ---- denarii: effort ------------------------------------------------------------------------------------------
export const EARN = {
  answer: 2,            // a correct answer on a concept that is new, weak, due or under pursuit
  answerMastered: 0.5,  // a correct answer on a concept that is Mastered and not due: a quarter (fractions accumulate)
  favor: 2,             // "Imperator's Favor": multiplier on the answer reward for eight in a row
  pursuit: 6,           // a pursuit cleared
  standard: 25,         // a topic checkpoint passed for the first time
  conquest: 75,         // a chapter boss beaten for the first time
  simulationPerCorrect: 2,   // an exam simulation: per correct answer, paid at the debrief
  honour: 20,           // an honour (achievement) earned: once per honour and course, also for those already held
  orders: { answer25: 20, pursuit1: 15, standard1: 25, skirmish1: 15 },   // daily orders
};
/** Wagers (solo study, never in a timed simulation): stake 1, 2 or 3; a loss never takes the purse below zero. */
export const WAGERS = [1, 2, 3];
export const LEGION_NAME_PRICE = 25;

/** Denarii for reaching rank `number` (2..30; a Triumph pays as rank 30 does). */
export function rankReward(number) { return 25 * Math.min(Math.max(number, 1), TOP_RANK); }
/** Laurels for entering a new tier (ranks 6, 11, 16, 21, 26). */
export const TIER_LAURELS = 5;
/** Everything owed for the steps 2..number, as ledger entries. Idempotent by key: paying twice pays once. */
export function rankEntries(profileId, fromNumber, toNumber) {
  const out = [];
  for (let n = Math.max(2, fromNumber + 1); n <= toNumber; n++) {
    out.push({ currency: 'denarii', delta: rankReward(n), reason: 'rank', ref: stepTitle(n), idem_key: `rank:${profileId}:${n}` });
    if (opensTier(n)) out.push({ currency: 'laurels', delta: TIER_LAURELS, reason: 'tier', ref: stepTitle(n), idem_key: `tier:${profileId}:${n}` });
  }
  return out;
}

// ---- laurels: proven learning ---------------------------------------------------------------------------------
export const LAURELS = {
  mastered: 1,          // per concept that reaches Mastered (once per concept, for ever)
  chapter: 3,           // per chapter conquered (boss beaten)
  simulation: 5,        // per exam simulation at 85% or better
  simulationPass: 0.85,
  simulationMinQuestions: 10,   // a three-question "simulation" proves nothing
};

/** How much of a reward an answer earns: full for new, weak, due or pursuit concepts, a quarter for Mastered and not due.
 *  `level` is the engine's mastery level (0..4) before the answer, `due` whether the concept was due, `pursuit` open. */
export function rewardShare({ level, due, pursuit }) { return level >= 4 && !due && !pursuit ? 0.25 : 1; }

// ---- the Mercatus -----------------------------------------------------------------------------------------------
export const RARITIES = {
  common: { name: 'Common', min: 100, max: 250, laurels: 0, colour: '#B4A58A' },
  rare: { name: 'Rare', min: 400, max: 800, laurels: 0, colour: '#6FA0B8' },
  epic: { name: 'Epic', min: 1200, max: 2500, laurels: 0, colour: '#A98BC9' },
  legendary: { name: 'Legendary', min: 4000, max: 8000, laurels: 10, colour: '#E3C76A' },   // also costs laurels (5 to 25)
};
export const RARITY_ORDER = ['common', 'rare', 'epic', 'legendary'];
/** Market Day: six featured items a day at this discount, chosen by a date seed (the same six for everyone). */
export const MARKET_DAY = { items: 6, discount: 0.2 };
/** Completing a set pays this once (denarii), on top of unlocking the set's name. */
export const SET_BONUS = 150;

/** Is this price inside its rarity band? (The catalogue test loops every item through this.) */
export function priceInBand(rarity, price, laurels = 0) {
  const r = RARITIES[rarity]; if (!r) return false;
  if (price < r.min || price > r.max) return false;
  return rarity === 'legendary' ? laurels >= 5 && laurels <= 25 : laurels === 0;
}
