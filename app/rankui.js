// How a rank is shown (V3 Phase 3): a drawn insignia with the name beside it, never a text pill. One place builds
// it for the HUD, the Atrium, the camp, the rankings, the public record and the ceremonies.
import { h } from './ui.js';
import { icon } from './icons.js';
import { flag } from './flags.js';
import { insigniaSvg } from './insignia.js';
import { RANKS, TIERS, TOP_RANK, rankForXp, tierOf, stepTitle } from './ranks.js';
import { rankReward } from './economy.js';

const fmt = n => Number(n || 0).toLocaleString('en-CA');

/** The insignia alone. `number` is 1..30, then 31+ for Triumphs (what profiles.level holds). */
export function insignia(number, size = 24, { title = true } = {}) {
  const s = h('span', { class: 'insignia', dataset: { rank: String(number) } });
  s.innerHTML = insigniaSvg(number, { size, title });
  if (!title) s.setAttribute('aria-hidden', 'true');
  return s;
}

/** "Rank 18 of 30" / "Augustus, Triumph III": the words that go with an insignia. */
export function rankWords(lv) { return lv.triumphs ? `Triumph ${lv.label.split('Triumph ')[1]}` : `Rank ${lv.rank} of ${TOP_RANK}`; }

/**
 * Insignia + rank name. `lv` is what levelForXp / rankForXp returns.
 *   size    insignia size in px
 *   detail  also say "Rank 18 of 30 · Officers"
 */
export function rankBadge(lv, { size = 24, detail = false, cls = '' } = {}) {
  return h('span', { class: 'v-rank' + (cls ? ' ' + cls : ''), title: `${lv.label || lv.title} · ${rankWords(lv)} · ${lv.tier ? lv.tier.name : ''}` },
    insignia(lv.number, size, { title: false }),
    h('span', { class: 'v-rank-name' }, h('b', null, lv.title), lv.triumphs ? ` · ${rankWords(lv)}` : null, detail ? h('span', { class: 'v-rank-detail' }, lv.triumphs ? ` · ${lv.tier.name}` : ` · ${rankWords(lv)} · ${lv.tier.name}`) : null));
}

/** The reading of a row from the rankings (another player): from their total XP, never from the stored level. */
export function rankOfRow(row) { return rankForXp((row && row.total_xp) || 0); }

/** The whole ladder: six tiers of five, where you stand, and what the next step pays. */
export function ladder(xp, { compact = false } = {}) {
  const lv = rankForXp(xp);
  const el = h('div', { class: 'v-ladder' + (compact ? ' compact' : '') });
  const tiers = compact ? [lv.tier] : TIERS;
  for (const t of tiers) {
    const steps = RANKS.filter(r => tierOf(r.number) === t);
    el.appendChild(h('section', { class: 'v-ladder-tier', dataset: { tier: t.key } },
      h('header', null, h('span', { class: 'v-label' }, t.latin), h('b', null, t.name)),
      h('ol', { class: 'v-ladder-steps' }, steps.map(r => {
        const state = r.number < lv.rank ? 'done' : r.number === lv.rank ? 'now' : 'ahead';
        return h('li', { class: 'v-ladder-step', dataset: { state }, title: `${r.title} · rank ${r.number} · ${fmt(r.xp)} XP` + (state === 'ahead' ? ` · pays ${fmt(rankReward(r.number))} denarii` : ''), 'aria-current': state === 'now' ? 'step' : null },
          insignia(r.number, compact ? 26 : 34, { title: false }), h('span', null, r.title), h('i', null, fmt(r.xp)));
      }))));
  }
  const to = lv.next.xp - xp;
  el.appendChild(h('p', { class: 'v-ladder-next' }, `${fmt(Math.max(0, to))} XP to ${lv.next.title}` + (lv.next.number <= TOP_RANK ? `, which pays ${fmt(rankReward(lv.next.number))} denarii` : `, which pays ${fmt(rankReward(TOP_RANK))} denarii`) + '.'));
  return el;
}

/** The laurel purse as a counter (null while the wallet flag is off). */
export function laurelCount(app, size = 18) {
  if (!flag('wallet')) return null;
  return h('span', { class: 'v-count', title: 'Laurels: one for every concept Mastered, more for a chapter conquered, a simulation at 85% or better and a new tier. Never wagered.', dataset: { vlaurel: '1' } },
    icon('laurel', { size, tone: 'laurel' }), h('b', { class: 'v-num' }, fmt(app && app.wallet ? app.wallet.balance('laurels') : 0)), h('span', null, 'laurels'));
}

export { stepTitle };
