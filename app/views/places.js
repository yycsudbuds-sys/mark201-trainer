// Profile-level places (V3): the Shop, the Rankings, Duels, the Empire and a public record. They belong to the whole
// profile, not to a course, so they render with no course pack loaded: each is a full-screen place with a way back
// to the Atrium, the person who keeps it, and the dock that leads to the other places.
import { h, cssVars } from '../ui.js';
import { icon } from '../icons.js';
import { getDenarii } from '../cosmetic.js';
import { shopView, SHOP } from '../shop.js';
import { getCosmetic } from '../cosmetic.js';
import { castSays } from '../cast.js';
import { leaderboardCard, renderProfile } from './dash.js';
import { flag } from '../flags.js';
import { laurelCount } from '../rankui.js';
import { mercatusView } from './mercatus.js';
import { cheapest } from '../market.js';
import { dayKey } from '../store.js';

const fmtInt = n => Number(n || 0).toLocaleString('en-CA');
export const PLACES = [
  { key: 'empire', ico: 'map', label: 'Empire', latin: 'Orbis Romanus', soon: true },
  { key: 'duels', ico: 'swords', label: 'Duels', latin: 'Colosseum', soon: true },
  { key: 'shop', ico: 'amphora', label: 'Shop', latin: 'Mercatus' },
  { key: 'rankings', ico: 'column', label: 'Rankings', latin: 'Curia' },
];

/** The dock: the four places of the whole profile, and (away from the Atrium) the way back to it. */
export function placesDock(current = 'atrium') {
  const item = (key, ico, label, latin, soon) => h('a', { class: 'v-dock-item v-focus' + (key === current ? ' here' : '') + (soon ? ' soon' : ''), href: '#/' + key, 'aria-current': key === current ? 'page' : null, title: soon ? `${label} (${latin}) opens in a later update` : `${label} (${latin})` },
    cssVars(h('span', { class: 'v-medal' }, h('span', { class: 'v-well' }, icon(ico, { size: 26, tone: 'gold' }))), { '--medal': '58px' }),
    h('span', { class: 'a-dock-text' }, h('b', null, label), h('i', null, soon ? 'Opens later' : latin)));
  return h('nav', { class: 'a-dock v-marble', 'aria-label': 'Places' },
    current === 'atrium' ? null : item('atrium', 'gate', 'Atrium', 'Your hall'),
    PLACES.map(p => item(p.key, p.ico, p.label, p.latin, p.soon)));
}

/** The purse in a place's header: denarii, and laurels once the wallet is open. */
function purseEl(app) { const den = h('span', { class: 'v-count', title: 'Denarii: earned by studying, spent in the shop', dataset: { vden: '1' } }, icon('coin', { size: 18, tone: 'gold' }), h('b', { class: 'v-num' }, fmtInt(getDenarii())), h('span', null, 'denarii')); return flag('wallet') ? h('span', { class: 'v-purses' }, den, laurelCount(app)) : den; }
function said(el, key) { if (el) el.dataset.said = key; return el; }
/** The frame every place shares. `body` is the place's own content. */
function place(app, { key, title, latin, cast, says, body, purse = true }) {
  return h('div', { class: 'v-place', dataset: { place: key } },
    h('header', { class: 'v-place-top' },
      h('a', { class: 'v-btn sm v-gate', href: '#/atrium', title: 'Back to the Atrium' }, icon('gate', { size: 16, tone: 'mono' }), h('span', null, 'Atrium')),
      h('div', { class: 'v-place-title v-marble' }, h('span', { class: 'v-eyebrow' }, latin), h('h1', null, title)),
      purse ? purseEl(app) : h('span')),
    cast ? said(castSays(cast, says, { size: 76, cls: 'v-plate v-marble' }), says) : null,
    h('div', { class: 'v-place-body' }, body),
    placesDock(key));
}

/** V3 Phase 3: the Quartermaster's stall. #/shop/<slot> opens on a shelf. */
function mercatusPlace(app, params) {
  let el = null;
  const say = key => { const old = el && el.querySelector('.v-place > .v-cast'); if (old) old.replaceWith(said(castSays('quartermaster', key, { size: 76, cls: 'v-plate v-marble' }), key)); };
  const low = cheapest(getCosmetic(), dayKey(Date.now()));
  const purse = app.wallet ? app.wallet.balance('denarii') : getDenarii();
  el = place(app, { key: 'shop', title: 'The Shop', latin: 'Mercatus', cast: 'quartermaster', says: purse < low && low !== Infinity ? 'poor' : 'open', body: mercatusView(app, { slot: params && params[0], onSay: say }), purse: false });
  return el;
}

export const Shop = { render(app, params) {
  if (flag('mercatus')) return mercatusPlace(app, params);
  const owned = new Set(getCosmetic().owned || []);
  const cheapest = Math.min(...SHOP.flatMap(g => g.items.filter(([id, , price]) => price > 0 && !owned.has(`${g.cat}:${id}`)).map(i => i[2])), Infinity);
  const el = place(app, { key: 'shop', title: 'The Shop', latin: 'Mercatus', cast: 'quartermaster', says: getDenarii() < cheapest && cheapest !== Infinity ? 'poor' : 'open', body: shopView(app) });
  // the Quartermaster answers a purchase; the listener goes away with the place
  const onSpend = e => {
    if (!el.isConnected) { window.removeEventListener('denarii', onSpend); return; }
    if (!e.detail || e.detail.why !== 'shop') return;
    const old = el.querySelector('.v-cast'); if (old) old.replaceWith(said(castSays('quartermaster', 'bought', { size: 76, cls: 'v-plate v-marble' }), 'bought'));
  };
  window.addEventListener('denarii', onSpend);
  return el;
} };

export const Rankings = { render(app) {
  return place(app, { key: 'rankings', title: 'Rankings', latin: 'Curia', cast: 'censor', says: 'rolls', body: leaderboardCard(app), purse: false });
} };

export const Duels = { render(app) {
  return place(app, { key: 'duels', title: 'Duels', latin: 'Colosseum', cast: 'lanista', says: 'closed', purse: false,
    body: h('div', { class: 'v-soon v-marble' }, h('span', { class: 'v-tabula v-cloth' }, 'Opens in a later update'),
      h('p', null, 'A duel will put you and a friend on the same questions, each in your own time. Until then, every answer in your campaigns counts towards your rank.'),
      h('a', { class: 'v-btn', href: '#/atrium' }, 'Back to your campaigns')) });
} };

export const Empire = { render(app) {
  return place(app, { key: 'empire', title: 'The Empire', latin: 'Orbis Romanus', cast: 'censor', says: 'orbis', purse: false,
    body: h('div', { class: 'v-soon v-marble' }, h('span', { class: 'v-tabula v-cloth tyrian' }, 'Opens in a later update'),
      h('p', null, 'The Empire will be one map for everyone: provinces won and held by studying, over a whole semester. Nothing on it can be taken without answering questions.'),
      h('a', { class: 'v-btn', href: '#/atrium' }, 'Back to your campaigns')) });
} };

/** #/legion/<profile id>: a read-only public record. */
export const Record = { render(app, params) {
  return place(app, { key: 'legion', title: 'Public record', latin: 'Tabularium', cast: 'censor', says: 'record', purse: false, body: renderProfile(app, params) });
} };
