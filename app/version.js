// Client version gate. The server's public app_meta table holds min_client; a page whose APP_VERSION is lower shows
// "A new version is ready", saves, refreshes its service worker and reloads. Offline or a service error never
// blocks play: the check is simply skipped. A reload loop is impossible: after two automatic tries in one tab the
// banner stays up with a manual button instead.
import { APP_VERSION } from './config.js';
import { h } from './ui.js';

const TRIES_KEY = 'imperium.update.tries';   // sessionStorage, per tab
const CHECK_EVERY_MS = 15 * 60000;
const AUTO_TRIES = 2;
let lastCheck = 0; let pending = false;

export function needsUpdate(minClient) { const m = Number(minClient); return Number.isFinite(m) && APP_VERSION < m; }
const wait = ms => new Promise(r => setTimeout(r, ms));
function tries() { try { return Number(sessionStorage.getItem(TRIES_KEY) || 0) || 0; } catch { return AUTO_TRIES; } }
function setTries(n) { try { if (n) sessionStorage.setItem(TRIES_KEY, String(n)); else sessionStorage.removeItem(TRIES_KEY); } catch { /* ignore */ } }

/** Ask the server for min_client (at most every 15 minutes unless forced). Resolves true when an update is needed. */
export async function checkMinClient(app, { force = false } = {}) {
  if (pending || !app.syncer || app.syncer.status === 'off') return false;
  const now = Date.now(); if (!force && now - lastCheck < CHECK_EVERY_MS) return false;
  lastCheck = now;
  let min = null;
  try { min = await app.syncer.meta('min_client'); } catch { return false; }
  if (!needsUpdate(min)) { setTries(0); return false; }
  pending = true;
  const n = tries(); const auto = n < AUTO_TRIES;
  showBanner(auto, () => refresh(app));
  if (auto) { setTries(n + 1); setTimeout(() => refresh(app), 1500); }
  return true;
}

function showBanner(auto, onReload) {
  document.querySelector('.update-banner')?.remove();
  const btn = h('button', { type: 'button', class: 'btn sm', onClick: onReload }, 'Reload now');
  const el = h('div', { class: 'update-banner on-stone', role: 'status', 'aria-live': 'polite',
    style: { position: 'fixed', left: '12px', right: '12px', top: '12px', width: 'fit-content', margin: '0 auto', zIndex: '9999', display: 'flex', flexWrap: 'wrap', gap: '6px 12px', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '10px 16px', borderRadius: '6px', background: 'var(--basalt, #1C1612)', color: 'var(--on-dark, #F1E4C8)', border: '1px solid var(--gold-leaf, #C9A227)', boxShadow: '0 8px 30px rgba(0,0,0,.55)', fontFamily: 'var(--font-body, Georgia, serif)', fontSize: '16px' } },
    h('b', { style: { fontFamily: 'var(--font-display, serif)', letterSpacing: '.04em' } }, 'A new version is ready'),
    h('span', null, auto ? 'Saving your progress and refreshing…' : 'Reload to get it.'), auto ? null : btn);
  document.body.appendChild(el);
  return el;
}

/** Save, let the service worker fetch the new build, then reload. */
async function refresh(app) {
  try { app.store.flush(); if (app.syncer && app.profile) await Promise.race([app.syncer.flushNow(), wait(4000)]); } catch { /* keep going */ }
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) await Promise.race([reg.update().then(() => activated(reg)), wait(8000)]);
  } catch { /* no worker, or the update failed: a plain reload is still right */ }
  location.reload();
}
function activated(reg) {
  const sw = reg.installing || reg.waiting;
  if (!sw) return Promise.resolve();
  return new Promise(resolve => { if (sw.state === 'activated') return resolve(); sw.addEventListener('statechange', () => { if (sw.state === 'activated' || sw.state === 'redundant') resolve(); }); });
}

/** Wire the checks: at boot, when the tab becomes visible again, and every 15 minutes while it stays open. */
export function watchVersion(app) {
  checkMinClient(app, { force: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkMinClient(app); });
  setInterval(() => checkMinClient(app), CHECK_EVERY_MS);
}
