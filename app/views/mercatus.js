// The Mercatus (V3 Phase 3): the Quartermaster's stall. One catalogue, twenty slots, a large live preview, the six
// goods of Market Day, the sets, and a purchase moment. Cosmetic only: nothing bought here changes XP, mastery, the
// review schedule or what is asked next. Paying goes through the wallet (app/wallet.js): the server checks the purse,
// so buying needs a connection; looking, trying on and wearing what you own do not.
import { h } from '../ui.js';
import { icon } from '../icons.js';
import { getCosmetic, setCosmetic } from '../cosmetic.js';
import { SLOTS, SLOT_GROUPS, SETS, itemsOf, item as itemById, loadout } from '../catalogue.js';
import { RARITIES, MARKET_DAY, SET_BONUS, LEGION_NAME_PRICE } from '../economy.js';
import { featured, priceOf, purchaseEntries, renameEntries, stateOf, setProgress, setBonusEntries, wearSet } from '../market.js';
import { avatarSvg, AVATAR_SLOTS } from '../avatar.js';
import { previewSvg } from '../skins.js';
import { dressWorld } from '../world.js';
import { dayKey } from '../store.js';

const fmt = n => Number(n || 0).toLocaleString('en-CA');
const svgEl = (cls, svg) => { const s = h('span', { class: cls, 'aria-hidden': 'true' }); s.innerHTML = svg; return s; };
const slotOf = key => SLOTS.find(s => s.key === key);
/** A shelf thumbnail. For gear worn on the legionary the picture is the whole figure, so the stylesheet zooms to the part that changes (data-slot). */
const thumb = it => { const t = svgEl('mx-thumb', previewSvg(it, { size: 96 })); t.dataset.slot = it.slot; return t; };
function untilMidnight() { const now = new Date(); const end = new Date(now); end.setHours(24, 0, 0, 0); const m = Math.max(1, Math.round((end - now) / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; }

/** A price as chips: "1,200 denarii" and, for legendary goods, "10 laurels". */
function priceTag(p, { small = false } = {}) {
  const out = h('span', { class: 'mx-price' + (small ? ' sm' : '') });
  if (p.was) out.appendChild(h('s', { class: 'mx-was', title: 'Usual price' }, fmt(p.was)));
  out.appendChild(h('span', { class: 'mx-coin' }, icon('coin', { size: small ? 13 : 16, tone: 'gold' }), h('b', null, fmt(p.denarii))));
  if (p.laurels) out.appendChild(h('span', { class: 'mx-coin laurel' }, icon('laurel', { size: small ? 13 : 16, tone: 'laurel' }), h('b', null, fmt(p.laurels))));
  return out;
}

/**
 * The stall. opts.onSay(key) lets the place change the Quartermaster's line ('bought', 'poor', 'open').
 * Needs app.wallet ({ balance(currency), spend(entries), grant(entries) }).
 */
export function mercatusView(app, opts = {}) {
  const root = h('div', { class: 'mx', dataset: { mercatus: '1' } });
  const today = dayKey(Date.now());
  let slot = opts.slot && slotOf(opts.slot) ? opts.slot : 'helmet';
  let picked = null;            // the item on the stand (being looked at); null shows what is worn
  let busy = false;

  const cos = () => getCosmetic();
  const purse = c => (app.wallet ? app.wallet.balance(c) : 0);
  const worn = () => loadout(cos());
  const trying = it => { const c = cos(); return loadout({ equipped: Object.assign({}, c.equipped || {}, { [it.slot]: it.key }), owned: (c.owned || []).concat(it.id) }); };

  function stage(it) {
    const lo = it ? trying(it) : worn();
    if (!it || AVATAR_SLOTS.includes(it.slot)) return svgEl('mx-figure', avatarSvg(lo, { size: 320, view: 'full', banner: true, backdrop: true, frame: false, label: 'Your legionary' + (it ? `, trying ${it.name}` : '') }));
    return svgEl('mx-figure skin', previewSvg(it, { size: 300 }));
  }

  function equip(it) {
    const c = cos(); setCosmetic({ equipped: Object.assign({}, c.equipped || {}, { [it.slot]: it.key }) });
    dressWorld(worn()); app.sound('seal'); app.renderHeader && app.renderHeader();
  }

  async function buy(it) {
    if (busy) return; const p = priceOf(it, today);
    if (!app.wallet) { app.toast('The purse is not open yet. Try again in a moment.', 'info'); return; }
    const shortD = p.denarii - purse('denarii'), shortL = p.laurels - purse('laurels');
    if (shortD > 0 || shortL > 0) { app.toast(shortD > 0 ? `You need ${fmt(shortD)} more denarii` : `You need ${fmt(shortL)} more laurels`, 'bad'); app.sound('wrong'); opts.onSay && opts.onSay('poor'); return; }
    busy = true; draw();
    const res = await app.wallet.spend(purchaseEntries(app.store.profile.id, it, today));
    busy = false;
    if (!res.ok) {
      app.toast(res.why === 'offline' ? 'The market needs a connection to take payment. Nothing was charged.' : res.why === 'funds' ? 'Not enough in the purse. Nothing was charged.' : 'The payment did not go through. Nothing was charged.', 'bad');
      draw(); return;
    }
    const c = cos(); const owned = (c.owned || []).includes(it.id) ? c.owned : (c.owned || []).concat(it.id);
    setCosmetic({ owned });
    const bonus = setBonusEntries(app.store.profile.id, owned).filter(e => !app.wallet.paid(e.idem_key));
    if (bonus.length) { app.wallet.grant(bonus); for (const b of bonus) app.toast(`Set complete: ${b.ref}. ${fmt(SET_BONUS)} denarii`, 'xp', 3600); }
    app.sound('coins'); opts.onSay && opts.onSay('bought'); app.renderHeader && app.renderHeader();
    draw(); moment(it);
  }

  /** The purchase moment: the thing itself, large, and the choice to wear it. */
  function moment(it) {
    const s = slotOf(it.slot); const back = document.activeElement;
    const close = () => { veil.remove(); document.removeEventListener('keydown', onKey, true); const again = root.querySelector(`[data-item="${it.id}"]`) || back; if (again && again.focus) again.focus(); };
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    const wear = h('button', { class: 'v-btn primary', type: 'button', onClick: () => { equip(it); close(); picked = null; draw(); app.toast(`${it.name}: equipped`, 'good'); } }, 'Wear it now');
    const veil = h('div', { class: 'mx-veil', role: 'dialog', 'aria-modal': 'true', 'aria-label': `Bought: ${it.name}` },
      h('div', { class: 'mx-moment v-marble', dataset: { rarity: it.rarity } },
        h('span', { class: 'v-tabula v-cloth' }, 'Yours'),
        svgEl('mx-moment-art', AVATAR_SLOTS.includes(it.slot) ? avatarSvg(trying(it), { size: 240, view: 'full', banner: true, backdrop: true, frame: false }) : previewSvg(it, { size: 220 })),
        h('h2', null, it.name),
        h('p', { class: 'mx-where' }, `${s.title}. ${s.where}.`),
        h('div', { class: 'mx-moment-go' }, wear, h('button', { class: 'v-btn', type: 'button', onClick: close }, 'Keep browsing'))));
    veil.addEventListener('click', e => { if (e.target === veil) close(); });
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(veil); wear.focus();
    if (app.confetti) app.confetti({ count: it.rarity === 'legendary' ? 110 : it.rarity === 'epic' ? 70 : 36 });
  }

  function card(it, { day = false } = {}) {
    const st = stateOf(it, cos()); const p = priceOf(it, today);
    const state = st === 'equipped' ? h('span', { class: 'mx-state on' }, icon('check', { size: 12, tone: 'laurel' }), 'Wearing') : st === 'owned' ? h('span', { class: 'mx-state' }, 'Owned') : st === 'locked' ? h('span', { class: 'mx-state lock' }, icon('lock', { size: 12, tone: 'mono' }), 'Earned') : priceTag(p, { small: true });
    return h('button', { class: 'mx-item v-focus' + (picked && picked.id === it.id ? ' picked' : ''), type: 'button', dataset: { item: it.id, rarity: it.rarity, state: st }, 'aria-pressed': picked && picked.id === it.id ? 'true' : 'false',
      title: `${it.name} · ${RARITIES[it.rarity].name}`, onClick: () => { picked = it; if (day) slot = it.slot; draw(); const d = root.querySelector('.mx-detail'); if (d && window.matchMedia('(max-width: 760px)').matches) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } },
      thumb(it),
      h('span', { class: 'mx-name' }, it.name),
      day ? h('span', { class: 'mx-slot' }, slotOf(it.slot).title) : null,
      state);
  }

  function detail(it) {
    if (!it) {
      return h('div', { class: 'mx-detail v-charta' },
        h('span', { class: 'v-eyebrow' }, 'On the stand'),
        h('h2', null, 'Pick something to try it on'),
        h('p', { class: 'mx-where' }, 'Everything here is for show. Denarii come from studying; laurels from what you have proven: a concept Mastered, a chapter conquered, a simulation at 85% or better.'));
    }
    const s = slotOf(it.slot); const st = stateOf(it, cos()); const p = priceOf(it, today); const set = it.set ? SETS.find(x => x.key === it.set) : null;
    let action;
    if (st === 'equipped') action = h('span', { class: 'v-tabula v-cloth oliva' }, 'You are wearing this');
    else if (st === 'owned') action = h('button', { class: 'v-btn primary', type: 'button', dataset: { act: 'equip' }, onClick: () => { equip(it); draw(); } }, it.slot === 'title' || !AVATAR_SLOTS.includes(it.slot) ? 'Use it' : 'Wear it');
    else if (st === 'locked') action = h('p', { class: 'mx-how' }, icon('lock', { size: 14, tone: 'mono' }), h('span', null, h('b', null, 'Not for sale. '), `${it.earned.how}.`));
    else {
      const shortD = p.denarii - purse('denarii'), shortL = p.laurels - purse('laurels');
      action = h('div', { class: 'mx-buy' },
        h('button', { class: 'v-btn primary', type: 'button', dataset: { act: 'buy' }, disabled: busy ? '' : null, onClick: () => buy(it) }, busy ? 'Paying…' : 'Buy', busy ? null : priceTag(p, { small: true })),
        shortD > 0 || shortL > 0 ? h('span', { class: 'mx-short' }, shortD > 0 ? `${fmt(shortD)} denarii short` : `${fmt(shortL)} laurels short`) : p.featured ? h('span', { class: 'mx-short day' }, `Market Day price until midnight`) : null);
    }
    return h('div', { class: 'mx-detail v-charta', dataset: { rarity: it.rarity, detail: it.id } },
      h('span', { class: 'v-eyebrow' }, `${s.title} · ${s.latin}`),
      h('h2', null, it.name),
      h('span', { class: 'mx-rarity', dataset: { rarity: it.rarity } }, RARITIES[it.rarity].name),
      h('p', { class: 'mx-where' }, `${s.where}.`),
      set ? h('p', { class: 'mx-setline' }, icon('laurel', { size: 14, tone: 'gold' }), h('span', null, `Part of ${set.name}`)) : null,
      action,
      picked ? h('button', { class: 'v-link mx-back', type: 'button', onClick: () => { picked = null; draw(); } }, 'Show what I am wearing') : null);
  }

  function draw() {
    const keep = document.activeElement && root.contains(document.activeElement) ? (document.activeElement.dataset.item || document.activeElement.dataset.slot || document.activeElement.dataset.act) : null;
    root.innerHTML = '';
    const c = cos(); const day = featured(today);

    // the stand: live preview, purse, the thing being looked at
    root.appendChild(h('section', { class: 'mx-stall v-marble', 'aria-label': 'The stand' },
      h('div', { class: 'mx-stage', dataset: { rarity: picked ? picked.rarity : '' } }, stage(picked), h('span', { class: 'mx-stage-cap' }, picked ? `Trying: ${picked.name}` : 'What you are wearing')),
      h('div', { class: 'mx-side' },
        h('div', { class: 'mx-purse' },
          h('span', { class: 'v-count', title: 'Denarii: earned by studying, spent here', dataset: { vden: '1' } }, icon('coin', { size: 18, tone: 'gold' }), h('b', { class: 'v-num' }, fmt(purse('denarii'))), h('span', null, 'denarii')),
          h('span', { class: 'v-count', title: 'Laurels: one for each concept Mastered, three for a chapter conquered, five for a simulation at 85% or better. Never bought, never wagered.', dataset: { vlaurel: '1' } }, icon('laurel', { size: 18, tone: 'laurel' }), h('b', { class: 'v-num' }, fmt(purse('laurels'))), h('span', null, 'laurels'))),
        detail(picked))));

    // Market Day
    root.appendChild(h('section', { class: 'mx-day v-marble', 'aria-label': 'Market Day' },
      h('div', { class: 'mx-head' }, h('div', null, h('span', { class: 'v-eyebrow' }, 'Nundinae'), h('h2', null, 'Market Day')),
        h('span', { class: 'v-tabula v-cloth' }, `${Math.round(MARKET_DAY.discount * 100)}% off · ${untilMidnight()} left`)),
      h('div', { class: 'mx-row' }, day.map(it => card(it, { day: true })))));

    // the shelves
    const tabs = h('div', { class: 'mx-tabs', role: 'group', 'aria-label': 'Shelves' });
    for (const [g, gname] of SLOT_GROUPS) {
      tabs.appendChild(h('div', { class: 'mx-group' }, h('span', { class: 'v-label' }, gname),
        h('div', { class: 'mx-chips' }, SLOTS.filter(s => s.group === g).map(s => h('button', { class: 'mx-chip v-focus' + (s.key === slot ? ' on' : ''), type: 'button', dataset: { slot: s.key }, 'aria-pressed': s.key === slot ? 'true' : 'false', onClick: () => { slot = s.key; picked = null; draw(); } }, s.title)))));
    }
    const s = slotOf(slot); const list = itemsOf(slot); const have = list.filter(it => it.base || (c.owned || []).includes(it.id)).length;
    root.appendChild(h('section', { class: 'mx-shelves v-marble', 'aria-label': 'Shelves' }, tabs,
      h('div', { class: 'mx-head' }, h('div', null, h('span', { class: 'v-eyebrow' }, s.latin), h('h2', null, s.title)), h('span', { class: 'v-label' }, `${have} of ${list.length} yours`)),
      h('div', { class: 'mx-grid' }, list.map(it => card(it)))));

    // sets
    const sets = setProgress(c.owned || []);
    root.appendChild(h('section', { class: 'mx-sets v-marble', 'aria-label': 'Sets' },
      h('div', { class: 'mx-head' }, h('div', null, h('span', { class: 'v-eyebrow' }, 'Ornatus'), h('h2', null, 'Sets')), h('span', { class: 'v-label' }, `Complete one: ${fmt(SET_BONUS)} denarii`)),
      h('div', { class: 'mx-setlist' }, sets.map(st => h('div', { class: 'mx-set' + (st.done ? ' done' : ''), dataset: { set: st.key } },
        h('div', { class: 'mx-set-top' }, h('b', null, st.name), h('span', { class: 'v-label' }, `${st.have} / ${st.pieces.length}`)),
        h('p', null, st.blurb),
        h('div', { class: 'v-groove' }, h('i', { style: { width: `${Math.round(100 * st.have / Math.max(1, st.pieces.length))}%` } })),
        h('div', { class: 'mx-set-pieces' }, st.pieces.map(p => h('button', { class: 'mx-piece v-focus' + (p.base || (c.owned || []).includes(p.id) ? ' have' : ''), type: 'button', title: `${p.name} (${slotOf(p.slot).title})`, 'aria-label': `${p.name}, ${slotOf(p.slot).title}${p.base || (c.owned || []).includes(p.id) ? ', owned' : ''}`, onClick: () => { slot = p.slot; picked = p; draw(); root.querySelector('.mx-stall').scrollIntoView({ block: 'start', behavior: 'smooth' }); } }, svgEl('mx-piece-art', previewSvg(p, { size: 44 }))))),
        st.have > 0 ? h('button', { class: 'v-btn sm', type: 'button', onClick: () => { setCosmetic({ equipped: wearSet(cos(), st.key) }); dressWorld(worn()); picked = null; app.sound('seal'); app.renderHeader && app.renderHeader(); draw(); app.toast(`${st.name}: wearing every piece you own`, 'good'); } }, st.done ? 'Wear the set' : 'Wear what I have') : null)))));

    // the legion's name
    const eqName = (c.equipped && c.equipped.name) || '';
    const nameIn = h('input', { type: 'text', value: eqName, placeholder: 'e.g. Legio IX Hispana', maxlength: '28', 'aria-label': 'Legion name' });
    root.appendChild(h('section', { class: 'mx-name-row v-marble', 'aria-label': 'Legion name' },
      h('div', null, h('span', { class: 'v-eyebrow' }, 'Nomen legionis'), h('h2', null, 'Name your legion')),
      h('div', { class: 'mx-name-form' }, nameIn, h('button', { class: 'v-btn', type: 'button', dataset: { act: 'name' }, onClick: async () => {
        const v = nameIn.value.replace(/\s+/g, ' ').trim(); if (!v || v === eqName || busy) return;
        if (!app.wallet) return;
        if (purse('denarii') < LEGION_NAME_PRICE) { app.toast(`You need ${fmt(LEGION_NAME_PRICE - purse('denarii'))} more denarii`, 'bad'); return; }
        busy = true; const res = await app.wallet.spend(renameEntries(app.store.profile.id, Date.now().toString(36))); busy = false;
        if (!res.ok) { app.toast(res.why === 'offline' ? 'Renaming needs a connection. Nothing was charged.' : 'The payment did not go through. Nothing was charged.', 'bad'); return; }
        setCosmetic({ equipped: Object.assign({}, cos().equipped || {}, { name: v }) }); app.toast(`The legion marches as ${v}`, 'good'); app.sound('horn'); app.renderHeader && app.renderHeader(); draw();
      } }, 'Rename', priceTag({ denarii: LEGION_NAME_PRICE, laurels: 0 }, { small: true })))));

    if (keep) { const el = root.querySelector(`[data-item="${keep}"], [data-slot="${keep}"], [data-act="${keep}"]`); if (el) el.focus({ preventScroll: true }); }
  }

  const onWallet = () => { if (!root.isConnected) { window.removeEventListener('wallet', onWallet); return; } if (!busy) draw(); };
  window.addEventListener('wallet', onWallet);
  draw();
  return root;
}
