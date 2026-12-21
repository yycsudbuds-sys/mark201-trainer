// What studying pays in denarii (V3 Phase 3). The views that pay ask here for the amount, so the rule lives in one
// place: full pay for an answer on a concept that is new, weak, due or under pursuit, a quarter for one that is
// Mastered and not due (app/economy.js holds the numbers). With the `wallet` flag off this returns exactly what the
// app paid before Phase 3, so the old behaviour is one flag away.
// Nothing here reads or changes XP, mastery or the schedule beyond looking at a concept's state before an answer.
import { flag } from './flags.js';
import { EARN, rewardShare } from './economy.js';
import { masteryLevel } from './engine.js';

const OLD = { answer: 1, pursuit: 5, standard: 20, conquest: 50, simulationPerCorrect: 1 };
export const walletOn = () => flag('wallet');

/** Denarii for one event of this kind: 'answer' | 'pursuit' | 'standard' | 'conquest' | 'simulationPerCorrect'. */
export function pay(kind) { return (walletOn() ? EARN[kind] : OLD[kind]) || 0; }

/**
 * The share of the answer reward this question can earn, read BEFORE the answer is recorded: 1, or 0.25 when its
 * concept is Mastered, not due and not under pursuit. A question that tests several concepts earns the best share
 * among them (one weak concept is enough to make the answer worth full pay).
 */
export function shareBefore(state, q, now = Date.now()) {
  if (!walletOn() || !state || !state.concepts || !q) return 1;
  const ids = [q.concept, ...(Array.isArray(q.concepts) ? q.concepts : [])].filter(Boolean);
  if (!ids.length) return 1;
  let best = 0;
  for (const id of ids) {
    const cs = state.concepts[id];
    if (!cs || !cs.a || !cs.a.length) return 1;                       // never answered: new
    best = Math.max(best, rewardShare({ level: masteryLevel(cs), due: !cs.due || cs.due <= now, pursuit: !!cs.pursuit }));
  }
  return best || 1;
}

/**
 * Denarii for one answered question in solo study.
 *   correct, wager (0..3), favor (eight in a row), share (from shareBefore)
 * A lost wager costs the stake in full; winnings and the answer reward are scaled by the share.
 */
export function answerPay({ correct, wager = 0, favor = false, share = 1 }) {
  if (!walletOn()) { let dn = correct ? 1 : 0; if (wager) dn += correct ? wager : -wager; if (favor && correct) dn = Math.max(2, dn * 2); return dn; }
  if (!correct) return wager ? -wager : 0;
  let dn = (EARN.answer + wager) * share;
  if (favor) dn *= EARN.favor;
  return dn;
}

/** Denarii for a daily order: economy.EARN.orders under the wallet, the amount the order always paid otherwise. */
export function orderPay(id, old) { return walletOn() && Number.isFinite(EARN.orders[id]) ? EARN.orders[id] : old; }

/** "+2", "+½", "−3": how a reward is written next to the verdict. */
export function payText(dn) {
  if (!dn) return '';
  const sign = dn < 0 ? '−' : '+'; const v = Math.abs(dn); const whole = Math.floor(v); const frac = v - whole;
  const f = frac >= 0.74 ? '¾' : frac >= 0.49 ? '½' : frac >= 0.24 ? '¼' : '';
  return sign + (whole || !f ? String(whole) : '') + f;
}
