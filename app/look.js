// Which look the game wears (V3 Phase 2). 'classic' is the shipped interface; 'v3' is the new one, behind the
// v3look flag. Opening the site with ?look=v3 (or ?look=classic) sets the flag on this device only, for a preview.
import { flag, setFlagOverride } from './flags.js';

export function readLookParam() {
  try {
    const u = new URL(location.href); const want = u.searchParams.get('look');
    if (!want) return;
    if (want === 'v3') setFlagOverride('v3look', true); else if (want === 'classic') setFlagOverride('v3look', null);
    u.searchParams.delete('look'); history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
  } catch { /* a preview switch only */ }
}
export function v3() { return flag('v3look'); }
export function applyLook() { document.documentElement.dataset.look = v3() ? 'v3' : 'classic'; }
