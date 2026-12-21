// Dressing the world (V3 Phase 3): what the equipped skins change outside the Mercatus. Cosmetic only.
//   map, table, army, capital, field, seal  -> CSS custom properties (--skin-*) plus a data attribute per slot on the
//                                              root element, set only when something other than the base item is
//                                              worn, so the standard look is untouched (app/css/v3/skins.css)
//   horn                                    -> the synth call the battle horn plays (audio.setHorn)
//   triumph                                 -> the colours of the confetti when a chapter falls or a simulation is passed
import { applySkins, hornSpec, triumphFx } from './skins.js';
import { setHorn } from './audio.js';

const CSS_SLOTS = ['map', 'table', 'army', 'capital', 'field', 'seal'];
let triumph = null;

/** Apply a loadout (from catalogue.loadout) to the page. Safe to call often. */
export function dressWorld(lo) {
  if (!lo || typeof document === 'undefined') return;
  const root = document.documentElement;
  try { applySkins(lo, root); } catch { /* cosmetic */ }
  for (const s of CSS_SLOTS) { const it = lo[s]; if (it && !it.base) root.dataset['skin' + s[0].toUpperCase() + s.slice(1)] = it.key; else delete root.dataset['skin' + s[0].toUpperCase() + s.slice(1)]; }
  try { setHorn(lo.horn && !lo.horn.base ? hornSpec(lo.horn) : null); } catch { /* cosmetic */ }
  try { triumph = lo.triumph && !lo.triumph.base ? triumphFx(lo.triumph) : null; } catch { triumph = null; }
}
/** Undo everything (logout): the next player starts from the standard look. */
export function undressWorld() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const s of CSS_SLOTS) delete root.dataset['skin' + s[0].toUpperCase() + s.slice(1)];
  try { setHorn(null); } catch { /* cosmetic */ }
  triumph = null;
}
/** Confetti colours for a victory: the equipped ceremony's, or the given standard ones. */
export function triumphColours(standard) { return triumph && triumph.colours && triumph.colours.length ? triumph.colours : standard; }
