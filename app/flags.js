// Feature flags (V3). A risky feature ships dark: it is listed here as false, built and tested behind flag('name'),
// and switched to true in this file only after its phase has passed every gate.
// For testing, one device can override a flag without a deploy:
//   localStorage['imperium.flags.v1'] = '{"name": true}'     (or call setFlagOverride from the console)
// Overrides live on the device only. They never sync and never touch a profile.
export const FLAGS = Object.freeze({
  ranks30: true,   // Phase 3: the thirty-rank ladder, insignia, rank rewards, the Reform of the Ranks
  wallet: true,    // Phase 3: denarii and laurels move through the server ledger (app/wallet.js, app/purse.js)
  mercatus: true,  // Phase 3: the Mercatus (catalogue, avatar renderer, skins) in place of the old shop
  // name: false,
  v3look: true,    // Phase 2: the new look (Atrium, places, materials, HUD). On since Phase 2 passed its gate; ?look=classic turns it off on one device.
});

const KEY = 'imperium.flags.v1';
function overrides() { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } }

/** Is the feature on? Unknown names are off. */
export function flag(name) {
  const o = overrides();
  if (typeof o[name] === 'boolean') return o[name];
  return FLAGS[name] === true;
}
/** Device-only override: true / false, or null to go back to the shipped default. */
export function setFlagOverride(name, value) {
  const o = overrides();
  if (value === null || value === undefined) delete o[name]; else o[name] = !!value;
  try { if (Object.keys(o).length) localStorage.setItem(KEY, JSON.stringify(o)); else localStorage.removeItem(KEY); } catch { /* private mode */ }
  return flag(name);
}
/** Every known flag with its effective value (for the console and the tests). */
export function allFlags() { const out = {}; for (const k of new Set([...Object.keys(FLAGS), ...Object.keys(overrides())])) out[k] = flag(k); return out; }
