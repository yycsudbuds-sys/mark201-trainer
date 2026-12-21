// The Mercatus rules (V3 Phase 3): what a thing costs today, what a purchase sends to the wallet, what a player
// holds by right of rank, and how far along each set is. Pure: no DOM, no storage, no network. The view
// (app/views/mercatus.js) draws from this and the wallet (app/wallet.js) does the paying.
import { CATALOGUE, SETS, item, setItems, marketDay, earnedByRank } from './catalogue.js';
import { MARKET_DAY, SET_BONUS, LEGION_NAME_PRICE } from './economy.js';
import { OLD_TOP_XP } from './ranks.js';

/** Today's six featured items (the same for every player on the same local date). */
export function featured(dayKey) { return marketDay(dayKey, MARKET_DAY.items); }

/** The price of an item on a day: { denarii, laurels, was (the full price when it is discounted today), featured }. */
export function priceOf(it, dayKey) {
  if (!it || it.base || it.earned) return { denarii: 0, laurels: 0, was: null, featured: false };
  const on = !!dayKey && featured(dayKey).some(f => f.id === it.id);
  const denarii = on ? Math.max(1, Math.round(it.price * (1 - MARKET_DAY.discount))) : it.price;
  return { denarii, laurels: it.laurels || 0, was: on ? it.price : null, featured: on };
}

/** What the wallet is asked to take for an item. One key per player per item: it can never be charged twice. */
export function purchaseEntries(profileId, it, dayKey) {
  const p = priceOf(it, dayKey); const out = [];
  if (p.denarii > 0) out.push({ currency: 'denarii', delta: -p.denarii, reason: 'buy', ref: it.id, idem_key: `buy:${profileId}:${it.id}` });
  if (p.laurels > 0) out.push({ currency: 'laurels', delta: -p.laurels, reason: 'buy', ref: it.id, idem_key: `buy:${profileId}:${it.id}:laurels` });
  return out;
}
/** Renaming the legion costs a little each time (a new key per rename). */
export function renameEntries(profileId, nonce) { return [{ currency: 'denarii', delta: -LEGION_NAME_PRICE, reason: 'legion name', ref: null, idem_key: `name:${profileId}:${nonce}` }]; }

/**
 * The ids a player holds without buying: everything their rank and tier have unlocked, the two marks of the old
 * ladder for anyone who stood at its top before the Reform (20,000 XP on the day of the Reform), and honours.
 *   facts: { rankNumber, xpAtReform (total XP when the Reform ran, or null if it has not), conquests (chapters conquered, all courses) }
 */
export function earnedIds(facts = {}) {
  const out = new Set(earnedByRank(facts.rankNumber || 1));
  for (const it of CATALOGUE) {
    if (!it.earned) continue;
    if (it.earned.by === 'reform' && facts.xpAtReform != null && facts.xpAtReform >= OLD_TOP_XP) out.add(it.id);
    if (it.earned.by === 'honour' && it.earned.at === 'first-conquest' && (facts.conquests || 0) >= 1) out.add(it.id);
  }
  return [...out];
}
/** cosmetics.owned with everything earned added (never removes anything). Returns the same array when nothing is new. */
export function withEarned(ownedList, facts) {
  const owned = Array.isArray(ownedList) ? ownedList : []; const have = new Set(owned); const add = earnedIds(facts).filter(id => !have.has(id));
  return add.length ? owned.concat(add) : owned;
}

/** 'equipped' | 'owned' | 'locked' (earned-only, not yet earned) | 'sale'. */
export function stateOf(it, cosmetics) {
  const owned = (cosmetics && cosmetics.owned) || []; const eq = (cosmetics && cosmetics.equipped) || {};
  const has = it.base || owned.includes(it.id);
  if (has) return (eq[it.slot] === it.key || (it.base && !eq[it.slot])) ? 'equipped' : 'owned';
  return it.earned ? 'locked' : 'sale';
}

/** Each set with how much of it the player has: [{ key, name, blurb, pieces, have, done }]. */
export function setProgress(ownedList) {
  const have = new Set(ownedList || []);
  return SETS.map(s => { const pieces = setItems(s.key); const n = pieces.filter(p => p.base || have.has(p.id)).length; return Object.assign({}, s, { pieces, have: n, done: pieces.length > 0 && n === pieces.length }); });
}
/** The one-time bonus for every completed set, as wallet proofs. */
export function setBonusEntries(profileId, ownedList) {
  return setProgress(ownedList).filter(s => s.done).map(s => ({ currency: 'denarii', delta: SET_BONUS, reason: 'set complete', ref: s.name, idem_key: `set:${profileId}:${s.key}` }));
}
/** Put on every owned piece of a set: the new `equipped` object. */
export function wearSet(cosmetics, setKey) {
  const eq = Object.assign({}, (cosmetics && cosmetics.equipped) || {}); const owned = new Set((cosmetics && cosmetics.owned) || []);
  for (const p of setItems(setKey)) if (p.base || owned.has(p.id)) eq[p.slot] = p.key;
  return eq;
}
/** The cheapest thing this player could still buy (denarii), or Infinity. */
export function cheapest(cosmetics, dayKey) {
  const owned = new Set((cosmetics && cosmetics.owned) || []);
  return Math.min(Infinity, ...CATALOGUE.filter(it => !it.base && !it.earned && !owned.has(it.id)).map(it => priceOf(it, dayKey).denarii));
}
export { item };
