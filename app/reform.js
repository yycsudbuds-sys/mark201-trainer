// The Reform of the Ranks (V3 Phase 3): shown once to every player who was here before the thirty-rank ladder.
// It says where they stood, where they stand now, that their XP is untouched, and what the ranks they have already
// passed pay. The paying itself is done by the purse (keys per rank and per proof, so it happens once whatever
// happens to this ceremony); this is only the telling.
import { h, cssVars } from './ui.js';
import { icon } from './icons.js';
import { stage } from './ceremony.js';
import { castSays } from './cast.js';
import { insigniaSvg } from './insignia.js';
import { OLD_LEVELS } from './ranks.js';

const fmt = n => Number(n || 0).toLocaleString('en-CA');
const badge = (number, size) => { const s = h('span', { class: 'v-rf-badge', 'aria-hidden': 'true' }); s.innerHTML = insigniaSvg(number, { size, title: false }); return s; };

/** `due` is what purse.reformDue() returned. Resolves when the player moves on. */
export function reformCeremony(app, due) {
  const { old, now, xp } = due; const p = due.proofLaurels;
  const rows = [];
  if (due.steps.length) rows.push([icon('coin', { size: 18, tone: 'gold' }), `${due.steps.length} ${due.steps.length === 1 ? 'rank' : 'ranks'} already passed`, `${fmt(due.denarii)} denarii`]);
  if (due.honours && due.honours.count) rows.push([icon('coin', { size: 18, tone: 'gold' }), `${due.honours.count} ${due.honours.count === 1 ? 'honour' : 'honours'} already earned`, `${fmt(due.honours.denarii)} denarii`]);
  if (due.tierLaurels) rows.push([icon('laurel', { size: 18, tone: 'laurel' }), `${due.tierLaurels / 5} ${due.tierLaurels === 5 ? 'tier' : 'tiers'} entered`, `${fmt(due.tierLaurels)} laurels`]);
  if (p.mastered) rows.push([icon('laurel', { size: 18, tone: 'laurel' }), `${p.mastered} ${p.mastered === 1 ? 'concept' : 'concepts'} Mastered`, `${fmt(p.mastered)} laurels`]);
  if (p.chapter) rows.push([icon('laurel', { size: 18, tone: 'laurel' }), `${p.chapter / 3} ${p.chapter === 3 ? 'chapter' : 'chapters'} conquered`, `${fmt(p.chapter)} laurels`]);
  if (p.simulation) rows.push([icon('laurel', { size: 18, tone: 'laurel' }), `${p.simulation / 5} ${p.simulation === 5 ? 'simulation' : 'simulations'} at 85% or better`, `${fmt(p.simulation)} laurels`]);
  const say = due.oldTop
    ? `${app.profile.username}, you held the highest rank Rome had. The Senate has built a longer road, and your name goes on it with every step you had already taken.`
    : `${app.profile.username}, the ladder is longer now. Nothing you earned is lost: every answer you gave still counts.`;
  return stage(app, { label: 'The Reform of the Ranks', cta: 'Take your place', hold: 120000, tap: false, sounds: [['promotion', 0], ['seal', 700], ['coins', 1700]] }, () => h('div', { class: 'v-cer-piece v-rf' },
    h('div', { class: 'v-rf-slab v-marble' },
      h('span', { class: 'v-eyebrow' }, 'By decree of the Senate'),
      h('h2', { class: 'v-rf-title' }, 'The Reform of the Ranks'),
      h('p', { class: 'v-rf-lede' }, `The old ladder had ${OLD_LEVELS.length} ranks. The new one has thirty, in six tiers, and after the last of them a Triumph for every 100,000 XP. Your `, h('b', { class: 'v-num' }, fmt(xp)), ' XP is untouched.'),
      h('div', { class: 'v-rf-move' },
        h('div', { class: 'v-rf-side' }, h('span', { class: 'v-label' }, `Old ladder · ${old.number} of ${OLD_LEVELS.length}`), h('b', null, old.title)),
        h('span', { class: 'v-rf-arrow', 'aria-hidden': 'true' }, icon('arrow', { size: 22, tone: 'gold' })),
        h('div', { class: 'v-rf-side now' }, badge(now.number, 72), h('span', { class: 'v-label' }, `Rank ${now.rank} of 30 · ${now.tier.name}`), h('b', null, now.label))),
      rows.length ? h('ul', { class: 'v-rf-pay', 'aria-label': 'Paid to you now' }, rows.map(([ico, what, pay]) => h('li', null, ico, h('span', null, what), h('b', { class: 'v-num' }, pay)))) : h('p', { class: 'v-rf-lede' }, 'Every rank from here pays denarii when you reach it, and each new tier pays laurels.'),
      due.oldTop ? h('p', { class: 'v-rf-old' }, icon('laurel', { size: 18, tone: 'gold' }), h('span', null, 'You reached the top of the old ladder. The title ', h('b', null, 'Imperator of the Old Ladder'), ' and its badge are yours for ever. Both are in the Mercatus, under Your profile.')) : null),
    castSays('censor', say, { size: 64, cls: 'v-plate v-marble v-cer-say' })));
}
