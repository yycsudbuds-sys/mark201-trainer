// Which look the game wears (V3 Phase 2). 'v3' is the shipped interface (flag v3look); 'classic' is the one before
// it, kept as a fallback. Opening the site with ?look=classic (or ?look=v3) switches this device only.
import { flag, setFlagOverride, FLAGS } from './flags.js';

export function readLookParam() {
  try {
    const u = new URL(location.href); const want = u.searchParams.get('look');
    if (!want) return;
    // only a choice that differs from the shipped default is stored, so a device follows the default again afterwards
    if (want === 'v3' || want === 'classic') { const on = want === 'v3'; setFlagOverride('v3look', on === (FLAGS.v3look === true) ? null : on); }
    u.searchParams.delete('look'); history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
  } catch { /* a preview switch only */ }
}
export function v3() { return flag('v3look'); }
export function applyLook() { document.documentElement.dataset.look = v3() ? 'v3' : 'classic'; }
