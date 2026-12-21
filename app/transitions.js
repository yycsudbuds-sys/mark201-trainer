// Movement between places (V3). Two things live here:
//   routeChange()  every route change: the View Transitions API where the browser has it (the world, the rail, your
//                  medallion and your purse stay put as shared elements while the place itself changes), and a plain
//                  swap everywhere else.
//   courseEntry()  walking into a course from the Atrium: the banner's cloth opens over the screen while the pack
//                  loads, then lifts as the camp arrives. Under a second, and any key or tap skips it.
// Both do nothing but swap when Motion is off, when the system asks for reduced motion, or in the classic look.
import { h, cssVars } from './ui.js';

const DYES = { pompeii: 'var(--cloth-red)', tyrian: 'var(--cloth-purple)', lapis: 'var(--cloth-blue)', oliva: 'var(--cloth-olive)' };
const BARE = new Set(['atrium', 'shop', 'rankings', 'duels', 'empire', 'legion']);
let entryUp = false;

function motionOk() {
  const root = document.documentElement;
  if (root.dataset.look !== 'v3' || root.dataset.motion === 'off') return false;
  if (document.visibilityState !== 'visible') return false;
  try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false; } catch { /* no matchMedia */ }
  return true;
}

/** Run `swap` (which replaces the view) as a transition. `from` and `to` are route keys. */
export function routeChange(swap, { from = null, to = null, motion = true } = {}) {
  if (!motion || entryUp || !from || !motionOk() || typeof document.startViewTransition !== 'function') { swap(); return; }
  const root = document.documentElement;
  // in: from a profile-level place into a course. out: back to one. step: between two places of the same kind.
  root.dataset.nav = BARE.has(from) && !BARE.has(to) ? 'in' : !BARE.has(from) && BARE.has(to) ? 'out' : 'step';
  let ran = false; const once = () => { if (!ran) { ran = true; swap(); } };
  try {
    const t = document.startViewTransition(once);
    const done = () => { delete root.dataset.nav; };
    t.ready.catch(() => { /* a skipped transition still swaps */ });
    t.updateCallbackDone.catch(() => { /* the swap reports its own errors */ });
    t.finished.then(done, done);
  } catch { delete root.dataset.nav; once(); }
}

/** The entry into a course. Returns null when there is nothing to play; otherwise { covered, reveal(), cancel() }. */
export function courseEntry(fromEl, meta) {
  if (!fromEl || !meta || !motionOk() || typeof fromEl.animate !== 'function') return null;
  const r = fromEl.getBoundingClientRect(); if (!r.width || !r.height) return null;
  const veil = cssVars(h('div', { class: 'v-entry v-cloth', 'aria-hidden': 'true' },
    h('div', { class: 'v-entry-in' }, h('span', { class: 'v-eyebrow' }, meta.name), h('span', { class: 'v-entry-name' }, meta.title))), { '--dye': DYES[meta.dye] || DYES.pompeii });
  document.body.appendChild(veil); entryUp = true;
  let over = false; let skip = () => {};
  const end = () => { if (over) return; over = true; entryUp = false; veil.remove(); window.removeEventListener('keydown', onSkip, true); window.removeEventListener('pointerdown', onSkip, true); delete document.documentElement.dataset.arrive; };
  const onSkip = () => { skip(); end(); };
  window.addEventListener('keydown', onSkip, true); window.addEventListener('pointerdown', onSkip, true);
  const open = veil.animate([
    { clipPath: `inset(${r.top}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${r.left}px)` },
    { clipPath: 'inset(0px 0px 0px 0px)' }], { duration: 300, easing: 'cubic-bezier(0.6, 0, 0.2, 1)', fill: 'forwards' });
  const covered = new Promise(res => { skip = res; open.finished.then(res, res); setTimeout(res, 700); });
  return {
    covered,
    reveal() {
      if (over) return;
      document.documentElement.dataset.arrive = '1';   // the camp pushes in and the HUD drops into place (v3/motion.css)
      const lift = veil.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.12)' }], { duration: 340, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' });
      lift.finished.then(() => setTimeout(end, 260), end); setTimeout(end, 1200);
    },
    cancel: end,
  };
}
