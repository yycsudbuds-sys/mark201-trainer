// The wallet (V3 Phase 3): denarii and laurels, kept by the server in an append-only ledger.
//
// Why it exists: until Phase 3 the purse was one number on the profile, merged between devices with Math.max. That
// rule can never lose an earning, but it also can never let a player SPEND: a second device with the old number puts
// it straight back. The wallet replaces the rule with movements. Every earning and every purchase is a ledger entry
// with a unique key; the server applies a key once however often it is sent, and refuses to go below zero.
//
// This module is the device's side of that:
//   * earnings are added to the local balance at once and queued in an OUTBOX, so study never waits on the network
//     and works offline; small earnings (2 denarii an answer) are coalesced into one entry per reason per flush;
//   * a batch is SEALED with its keys before it is sent and is only ever resent unchanged, so a lost reply cannot
//     double pay;
//   * proofs (a rank reached, a concept Mastered, a chapter conquered) carry keys derived from what was proven, so
//     they pay once per player, whatever device or however many times they are claimed;
//   * spending is never queued: it flushes the outbox, asks the server, and only then reports success.
//
// State lives in localStorage under imperium.wallet.v1.<profileId>, a key no older client reads or writes, and in
// the cloud tables `ledger` and `wallets`, which older clients cannot write at all. profile.coins is kept as a copy
// of the denarii balance (same name, same meaning) so everything that reads it still works.

export const WALLET_KEY = id => `imperium.wallet.v1.${id}`;
const CURRENCIES = ['denarii', 'laurels'];
const BATCH_MAX = 400;          // entries per call (the server takes up to 2000)
const ACKED_MAX = 6000;         // proof keys remembered on this device

function rid() { try { return crypto.randomUUID().replace(/-/g, '').slice(0, 10); } catch { return Math.random().toString(16).slice(2, 12); } }
function clean(n) { return Number.isFinite(n) ? n : 0; }

export function freshWallet(legacyCoins = 0) {
  return { v: 1, device: rid(), seq: 0, opened: false, legacy: Math.max(0, Math.round(clean(legacyCoins))),
    server: { denarii: Math.max(0, Math.round(clean(legacyCoins))), laurels: 0 }, open: {}, sealed: [], acked: {}, dead: [] };
}
export function migrateWallet(w, legacyCoins = 0) {
  if (!w || typeof w !== 'object' || w.v !== 1) return freshWallet(legacyCoins);
  const f = freshWallet(legacyCoins);
  return { v: 1, device: typeof w.device === 'string' && w.device ? w.device : f.device, seq: clean(w.seq) | 0, opened: !!w.opened, legacy: Math.max(0, Math.round(clean(w.legacy))),
    server: { denarii: Math.max(0, Math.round(clean(w.server && w.server.denarii))), laurels: Math.max(0, Math.round(clean(w.server && w.server.laurels))) },
    open: w.open && typeof w.open === 'object' ? w.open : {}, sealed: Array.isArray(w.sealed) ? w.sealed.filter(Array.isArray) : [], acked: w.acked && typeof w.acked === 'object' ? w.acked : {}, dead: Array.isArray(w.dead) ? w.dead : [] };
}

/**
 * One profile's wallet on this device.
 * io: { load() -> object|null, save(object), rpc(name, body, { keepalive }) -> Promise<json>, online() -> boolean,
 *       onChange(balances) }   (rpc rejects with an Error; err.status is set for an HTTP refusal, absent when offline)
 */
export class Wallet {
  constructor(profileId, io, legacyCoins = 0) {
    this.id = profileId; this.io = io; this.w = migrateWallet(io.load(), legacyCoins);
    this.inflight = null; this.timer = null; this.lastError = null;
  }
  save() { try { this.io.save(this.w); } catch { /* storage full or private mode: the outbox still lives in memory */ } }
  changed() { this.save(); try { this.io.onChange && this.io.onChange(this.balances()); } catch { /* a listener must not break the purse */ } }

  // ---- reading
  pending(currency) {
    let sum = 0;
    for (const [k, a] of Object.entries(this.w.open)) if (k.startsWith(currency + '|')) sum += a.delta > 0 ? Math.floor(a.delta) : Math.ceil(a.delta);
    for (const batch of this.w.sealed) for (const e of batch) if (e.currency === currency) sum += e.delta;
    return sum;
  }
  /** What the player sees: the server's balance plus everything this device still has to send. Never negative. */
  balance(currency = 'denarii') { return Math.max(0, (this.w.server[currency] || 0) + this.pending(currency)); }
  balances() { return { denarii: this.balance('denarii'), laurels: this.balance('laurels') }; }
  hasPending() { return this.w.sealed.length > 0 || Object.values(this.w.open).some(a => Math.abs(a.delta) >= 1); }
  /** True once the server has reconciled this profile from this device at least once. */
  get opened() { return this.w.opened; }

  // ---- earning (offline safe)
  /** Add (or, for a lost wager, take) an amount. Fractions accumulate per reason and pay out when they reach a whole. */
  earn(currency, delta, reason = 'study') {
    delta = clean(Number(delta)); if (!delta || !CURRENCIES.includes(currency)) return this.balance(currency);
    if (delta < 0) delta = -Math.min(-delta, this.balance(currency));       // a loss never goes below an empty purse
    if (!delta) return this.balance(currency);
    const key = `${currency}|${delta < 0 ? '-' : '+'}|${String(reason || 'study').slice(0, 40)}`;
    const a = this.w.open[key] || (this.w.open[key] = { delta: 0, n: 0 });
    a.delta += delta; a.n += 1;
    this.changed(); this.schedule();
    return this.balance(currency);
  }
  /** Queue proofs: entries with keys derived from what was proven ({ currency, delta, reason, ref, idem_key }). Sent once. */
  grant(entries) {
    const fresh = (entries || []).filter(e => e && e.idem_key && e.delta > 0 && CURRENCIES.includes(e.currency) && !this.w.acked[e.idem_key] && !this.queued(e.idem_key));
    if (!fresh.length) return 0;
    for (let i = 0; i < fresh.length; i += BATCH_MAX) this.w.sealed.push(fresh.slice(i, i + BATCH_MAX).map(e => ({ currency: e.currency, delta: Math.round(e.delta), reason: String(e.reason || 'proof').slice(0, 60), ref: e.ref == null ? null : String(e.ref).slice(0, 120), idem_key: e.idem_key, proof: 1 })));
    this.changed(); this.schedule(200);
    return fresh.length;
  }
  queued(key) { return this.w.sealed.some(b => b.some(e => e.idem_key === key)); }
  /** Has this proof been paid (as far as this device knows)? */
  paid(key) { return !!this.w.acked[key]; }

  /** Freeze the open accumulators into a batch with keys. After this the batch is only ever resent as it is. */
  seal() {
    const batch = [];
    for (const [k, a] of Object.entries(this.w.open)) {
      const whole = a.delta > 0 ? Math.floor(a.delta) : Math.ceil(a.delta);
      if (!whole) continue;
      const [currency, sign, reason] = k.split('|');
      this.w.seq += 1;
      batch.push({ currency, delta: whole, reason, ref: a.n > 1 ? `×${a.n}` : null, idem_key: `w:${this.id}:${this.w.device}:${this.w.seq}`, clamp: sign === '-' ? true : undefined });
      a.delta -= whole; a.n = 0;
      if (Math.abs(a.delta) < 1e-9) delete this.w.open[k];
    }
    if (batch.length) { this.w.sealed.push(batch); this.save(); }
    return batch.length;
  }

  // ---- talking to the server
  schedule(ms = 4000) { if (this.timer) clearTimeout(this.timer); if (typeof setTimeout === 'function') this.timer = setTimeout(() => { this.timer = null; this.flush(); }, ms); }
  /** Send everything queued. Resolves true when the outbox is empty afterwards. Safe to call often. */
  flush({ keepalive = false } = {}) {
    if (this.inflight) return this.inflight.then(() => (keepalive ? !this.hasPending() : this.flush()));
    this.seal();
    if (!this.w.sealed.length) return Promise.resolve(true);
    if (!this.io.online()) return Promise.resolve(false);
    const run = (async () => {
      try {
        while (this.w.sealed.length) {
          const batch = this.w.sealed[0];
          let res;
          try { res = await this.io.rpc('wallet_apply', { p_profile: this.id, p_entries: batch.map(({ proof, ...e }) => e) }, { keepalive }); }
          catch (err) {
            this.lastError = err;
            // A refusal the server will repeat for ever (a malformed entry) must not block the rest of the purse:
            // park the batch where it is kept but no longer counted. "unknown profile" only means the profile row
            // has not been saved yet, and no reply at all means offline: both are retried later, unchanged.
            if (err && err.status && err.status >= 400 && err.status < 500 && !/unknown profile/i.test(err.message || '') && err.status !== 401 && err.status !== 403 && err.status !== 404 && err.status !== 429) {
              this.w.dead.push({ at: Date.now(), why: String(err.message || err.status).slice(0, 120), batch: this.w.sealed.shift() });
              if (this.w.dead.length > 20) this.w.dead.shift();
              this.changed(); continue;
            }
            return false;
          }
          this.w.sealed.shift();
          for (const e of batch) if (e.proof) this.w.acked[e.idem_key] = 1;
          this.trimAcked();
          this.adopt(res && res.balances);
          this.w.opened = true;
          this.changed();
          if (keepalive) break;       // a closing page gets one request; the rest goes next time
        }
        this.lastError = null;
        return !this.hasPending();
      } finally { this.inflight = null; }
    })();
    this.inflight = run;
    return run;
  }
  trimAcked() { const keys = Object.keys(this.w.acked); if (keys.length > ACKED_MAX) for (const k of keys.slice(0, keys.length - ACKED_MAX)) delete this.w.acked[k]; }
  adopt(b) { if (!b || typeof b !== 'object') return; for (const c of CURRENCIES) if (Number.isFinite(b[c])) this.w.server[c] = Math.max(0, Math.round(b[c])); }

  /**
   * Reconcile at login: opens the wallet on the server if it has none (opening balance = the profile's coins), credits
   * anything an older client earned since, and returns the balances. The first time on a device it also offers the
   * coins this device held before the wallet existed, so offline earnings from the old version are not lost.
   */
  async sync() {
    if (!this.io.online()) return false;
    try {
      const body = { p_profile: this.id }; if (!this.w.opened && this.w.legacy > 0) body.p_local_coins = this.w.legacy;
      const res = await this.io.rpc('wallet_sync', body, {});
      this.adopt(res && res.balances); this.w.opened = true; this.w.legacy = 0; this.lastError = null;
      this.changed();
    } catch (err) { this.lastError = err; return false; }
    return this.flush();
  }

  /**
   * Spend. Needs the server: { ok: true, balances } or { ok: false, why: 'offline' | 'funds' | 'error', need }.
   * entries: [{ currency, delta (negative), reason, ref, idem_key }]. A key that was already applied counts as paid,
   * so a double click, or a retry after a lost reply, never charges twice.
   */
  async spend(entries) {
    const list = (entries || []).filter(e => e && e.delta < 0 && CURRENCIES.includes(e.currency) && e.idem_key);
    if (!list.length) return { ok: false, why: 'error' };
    for (const c of CURRENCIES) { const need = -list.filter(e => e.currency === c).reduce((s, e) => s + e.delta, 0); if (need > this.balance(c)) return { ok: false, why: 'funds', currency: c, need: need - this.balance(c) }; }
    if (!this.io.online()) return { ok: false, why: 'offline' };
    if (!(await this.flush()) && this.w.sealed.length) return { ok: false, why: 'offline' };
    try {
      const res = await this.io.rpc('wallet_apply', { p_profile: this.id, p_entries: list.map(e => ({ currency: e.currency, delta: Math.round(e.delta), reason: String(e.reason || 'buy').slice(0, 60), ref: e.ref == null ? null : String(e.ref).slice(0, 120), idem_key: e.idem_key })) }, {});
      this.adopt(res && res.balances); this.w.opened = true; this.changed();
      return { ok: true, balances: this.balances(), applied: res ? res.applied : 0 };
    } catch (err) {
      this.lastError = err;
      if (err && /insufficient funds/i.test(err.message || '')) { await this.sync(); return { ok: false, why: 'funds' }; }
      return { ok: false, why: err && err.status ? 'error' : 'offline', detail: err && err.message };
    }
  }
}
