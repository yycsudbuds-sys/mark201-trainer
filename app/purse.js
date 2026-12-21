// The purse (V3 Phase 3): the one place where the app meets the wallet. It opens the wallet for the profile that is
// logged in, turns every addDenarii() into a wallet movement, claims what the study record has proven (rank rewards,
// laurels, earned items), and prepares the one-time Reform of the Ranks.
//
// Nothing here reads or writes XP, mastery or the review schedule: it only reads the record to see what was proven.
// Everything it pays is keyed by what was proven (economy.rankEntries, laurels.laurelProofs), so claiming is safe to
// repeat on every login, on every device, for ever.
import { Wallet, WALLET_KEY } from './wallet.js';
import { rest, configured } from './sync.js';
import { safeGet, safeSet } from './store.js';
import { flag } from './flags.js';
import { rankForXp, oldLevelForXp, stepTitle, opensTier, tierOf, TOP_RANK, OLD_TOP_XP } from './ranks.js';
import { rankEntries, rankReward, TIER_LAURELS } from './economy.js';
import { allLaurelProofs, honourProofs } from './laurels.js';
import { withEarned } from './market.js';
import { getCosmetic, setCosmetic } from './cosmetic.js';

const online = () => configured() && (typeof navigator === 'undefined' || navigator.onLine !== false);

/** Chapters conquered across every course of the profile. */
function conquests(store) { let n = 0; for (const st of store.courses.values()) n += Object.values((st.campaign && st.campaign.bosses) || {}).filter(b => b && b.cleared).length; return n; }

export class Purse {
  constructor(app) {
    this.app = app; const store = app.store; const p = store.profile; this.pid = p.id;
    this.wallet = new Wallet(p.id, {
      load: () => safeGet(WALLET_KEY(p.id)),
      save: w => safeSet(WALLET_KEY(p.id), w),
      rpc: (name, body, opts = {}) => rest(`/rpc/${name}`, { method: 'POST', body, keepalive: !!opts.keepalive }),
      online,
      onChange: b => this.mirror(b),
    }, p.coins || 0);
    this.timer = null; this.syncing = null;
    this.onHide = () => { if (document.visibilityState === 'hidden') this.wallet.flush({ keepalive: true }); };
    this.onOnline = () => { this.sync(); };
    document.addEventListener('visibilitychange', this.onHide); window.addEventListener('pagehide', this.onHide); window.addEventListener('online', this.onOnline);
    this.mirror(this.wallet.balances(), true);
  }
  close() { document.removeEventListener('visibilitychange', this.onHide); window.removeEventListener('pagehide', this.onHide); window.removeEventListener('online', this.onOnline); clearTimeout(this.timer); this.wallet.flush({ keepalive: true }); }
  alive() { const p = this.app.store.profile; return !!p && p.id === this.pid; }

  /** Keep profile.coins equal to the denarii balance (same key, same meaning as before the wallet) and tell the page. */
  mirror(b, quiet = false) {
    if (!this.alive()) return;
    const p = this.app.store.profile; const before = p.coins || 0;
    if (before !== b.denarii) { p.coins = b.denarii; this.app.store.save(); }
    if (quiet) return;
    try { window.dispatchEvent(new CustomEvent('wallet', { detail: { balances: b, before } })); } catch { /* ignore */ }
  }
  balance(currency = 'denarii') { return this.wallet.balance(currency); }
  /** What cosmetic.addDenarii() calls: an earning, or (negative) a lost wager. */
  add(n, why = 'study') { return this.wallet.earn('denarii', n, why || 'study'); }
  spend(entries) { return this.wallet.spend(entries); }
  grant(entries) { return this.wallet.grant(entries); }
  paid(key) { return this.wallet.paid(key); }

  /** Reconcile with the server (login, back online), then claim. */
  sync() {
    if (this.syncing) return this.syncing;
    this.syncing = (async () => { try { const ok = await this.wallet.sync(); if (this.alive()) { this.claim(); if (ok) await this.recoverPurchases(); } return ok; } finally { this.syncing = null; } })();
    return this.syncing;
  }
  /** A purchase that was paid but never recorded (the page closed between the two) is found in the ledger. */
  async recoverPurchases() {
    try {
      const rows = await rest(`/ledger?profile_id=eq.${this.pid}&reason=eq.buy&currency=eq.denarii&select=ref`);
      if (!this.alive() || !Array.isArray(rows)) return;
      const cos = getCosmetic(); const owned = new Set(cos.owned || []); const add = rows.map(r => r.ref).filter(id => typeof id === 'string' && /^[a-z]+:[a-z0-9-]+$/.test(id) && !owned.has(id));
      if (add.length) setCosmetic({ owned: [...owned, ...new Set(add)] });
    } catch { /* offline: next time */ }
  }

  /** The facts the Mercatus and the ladder need about this player. */
  facts() {
    const xp = this.app.store.totalXp(); const cos = getCosmetic();
    return { xp, rankNumber: rankForXp(xp).number, xpAtReform: cos.reform && Number.isFinite(cos.reform.xp) ? cos.reform.xp : null, conquests: conquests(this.app.store) };
  }
  /** Everything the record has proven and the wallet has not been asked to pay yet. Cheap enough to call often. */
  claim() {
    if (!this.alive()) return 0;
    const store = this.app.store; const f = this.facts(); let n = 0;
    if (flag('ranks30')) n += this.wallet.grant(rankEntries(this.pid, 1, f.rankNumber));
    n += this.wallet.grant(allLaurelProofs(this.pid, store.courses));
    n += this.wallet.grant(honourProofs(this.pid, store.courses));
    if (flag('ranks30')) { const cos = getCosmetic(); const owned = withEarned(cos.owned, f); if (owned !== (cos.owned || []) && owned.length !== (cos.owned || []).length) setCosmetic({ owned }); }
    return n;
  }
  claimSoon(ms = 900) { clearTimeout(this.timer); this.timer = setTimeout(() => this.claim(), ms); }

  /**
   * The Reform of the Ranks, for a player who has not seen it: where they stood on the old ladder, where they stand on
   * the new one, and what the passed ranks pay. null once it has been seen (cosmetics.reform) or when the ladder flag is off.
   */
  reformDue() {
    if (!flag('ranks30') || !this.alive()) return null;
    const cos = getCosmetic(); if (cos.reform) return null;
    const xp = this.app.store.totalXp(); const now = rankForXp(xp); const old = oldLevelForXp(xp);
    const steps = []; let denarii = 0, tierLaurels = 0;
    for (let k = 2; k <= now.number; k++) { const pay = rankReward(k); denarii += pay; const tier = opensTier(k); if (tier) tierLaurels += TIER_LAURELS; steps.push({ number: k, title: stepTitle(k), denarii: pay, tier: tier ? tierOf(k).name : null }); }
    const proofs = allLaurelProofs(this.pid, this.app.store.courses); const by = { mastered: 0, chapter: 0, simulation: 0 };
    for (const e of proofs) by[e.reason] = (by[e.reason] || 0) + e.delta;
    const hon = honourProofs(this.pid, this.app.store.courses); const honours = { count: hon.length, denarii: hon.reduce((a, e) => a + e.delta, 0) };
    return { xp, old, now, steps, denarii, tierLaurels, honours, proofLaurels: by, laurels: tierLaurels + by.mastered + by.chapter + by.simulation, oldTop: xp >= OLD_TOP_XP, top: TOP_RANK };
  }
  /** Mark the Reform as seen (the rewards themselves are claimed by claim(), with or without the ceremony). */
  reformSeen(xp) { setCosmetic({ reform: { at: Date.now(), xp } }); this.claim(); }
}
