// Wallet client test (Node, no network): the outbox, sealed batches, proofs, spending and two devices against a
// fake server that follows the same rules as docs/sql/v3_phase3_wallet.sql (idempotent keys, no negative balance).
import { Wallet, freshWallet, migrateWallet } from '../app/wallet.js';

let fails = 0; const ok = (c, name, extra = '') => { console.log(`${c ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); if (!c) fails++; };

class Server {
  constructor(coins = 0) { this.coins = coins; this.wallet = null; this.keys = new Set(); this.ledger = []; this.calls = 0; this.down = false; this.loseReply = 0; this.badKey = null; this.noProfile = false; }
  open() { if (!this.wallet) { this.wallet = { denarii: this.coins, laurels: 0, seen: this.coins }; this.ledger.push({ key: 'open', delta: this.coins }); } }
  balances() { return { denarii: this.wallet.denarii, laurels: this.wallet.laurels }; }
  async rpc(name, body) {
    this.calls++;
    if (this.down) throw new TypeError('network');
    if (this.noProfile) { const e = new Error('unknown profile'); e.status = 404; throw e; }
    let out;
    if (name === 'wallet_sync') {
      this.open(); const top = Math.max(this.coins, Math.min(body.p_local_coins || 0, this.wallet.seen + 100000)); let credited = 0;
      if (top > this.wallet.seen) { credited = top - this.wallet.seen; this.wallet.denarii += credited; this.wallet.seen = top; this.ledger.push({ key: 'old:' + top, delta: credited }); }
      this.coins = this.wallet.denarii; this.wallet.seen = Math.max(this.wallet.seen, this.coins);
      out = { credited, balances: this.balances() };
    } else {
      this.open(); const snap = JSON.stringify([this.wallet, [...this.keys]]); let applied = 0, skipped = 0;
      try {
        for (const e of body.p_entries) {
          if (this.badKey && e.idem_key === this.badKey) { const err = new Error('bad entry'); err.status = 400; throw err; }
          if (!e.delta || this.keys.has(e.idem_key)) { skipped++; continue; }
          let d = e.delta;
          if (d < 0 && this.wallet[e.currency] + d < 0) { if (e.clamp) d = -this.wallet[e.currency]; else { const err = new Error('insufficient funds'); err.status = 400; throw err; } }
          this.wallet[e.currency] += d; this.keys.add(e.idem_key); this.ledger.push({ key: e.idem_key, delta: d, currency: e.currency, reason: e.reason }); applied++;
        }
      } catch (err) { const [w, k] = JSON.parse(snap); this.wallet = w; this.keys = new Set(k); throw err; }
      this.coins = this.wallet.denarii; this.wallet.seen = Math.max(this.wallet.seen, this.coins);
      out = { applied, skipped, balances: this.balances() };
    }
    if (this.loseReply > 0) { this.loseReply--; throw new TypeError('reply lost'); }
    return out;
  }
}
function device(server, pid, legacy = 0, saved = null) {
  const box = { data: saved }; let online = true;
  const io = { load: () => box.data && JSON.parse(JSON.stringify(box.data)), save: w => { box.data = JSON.parse(JSON.stringify(w)); }, rpc: (n, b, o) => server.rpc(n, b, o), online: () => online, onChange: () => {} };
  const w = new Wallet(pid, io, legacy); w.schedule = () => {};
  return { w, box, setOnline: v => { online = v; }, reload: () => { const w2 = new Wallet(pid, io, legacy); w2.schedule = () => {}; return w2; } };
}

// 1. opening balance and coalesced earnings
{
  const s = new Server(2017); const d = device(s, 'p1', 2017);
  ok(d.w.balance() === 2017, 'before the first sync the purse shows the profile coins', String(d.w.balance()));
  await d.w.sync();
  ok(d.w.balance() === 2017 && s.wallet.denarii === 2017, 'opening balance equals profiles.coins', JSON.stringify(s.balances()));
  for (let i = 0; i < 30; i++) d.w.earn('denarii', 2, 'answer');
  d.w.earn('denarii', 6, 'pursuit');
  ok(d.w.balance() === 2083, 'earnings show at once', String(d.w.balance()));
  const before = s.calls; await d.w.flush();
  ok(s.wallet.denarii === 2083 && s.calls === before + 1, 'thirty-one earnings travel as one call', `${s.wallet.denarii}, calls ${s.calls - before}`);
  ok(s.ledger.filter(l => l.reason === 'answer').length === 1, 'and as one ledger row per reason');
  ok(!d.w.hasPending() && d.w.balance() === 2083, 'the outbox is empty afterwards');
}
// 2. a lost reply never double pays
{
  const s = new Server(100); const d = device(s, 'p2', 100); await d.w.sync();
  d.w.earn('denarii', 50, 'standard'); s.loseReply = 1;
  const r1 = await d.w.flush();
  ok(r1 === false && s.wallet.denarii === 150 && d.w.balance() === 150, 'server applied, reply lost: the device still shows 150 and keeps the batch', `${s.wallet.denarii} / ${d.w.balance()}`);
  const d2 = d.reload();
  await d2.flush();
  ok(s.wallet.denarii === 150 && d2.balance() === 150 && !d2.hasPending(), 'the resend (after a reload) is skipped by its key', `${s.wallet.denarii} / ${d2.balance()}`);
}
// 3. offline: queue, then deliver
{
  const s = new Server(0); const d = device(s, 'p3', 0); await d.w.sync();
  s.down = true; d.setOnline(false);
  d.w.earn('denarii', 20, 'firstOfDay'); d.w.earn('denarii', 2, 'answer');
  ok((await d.w.flush()) === false && d.w.balance() === 22, 'offline earnings are kept and counted');
  const sp = await d.w.spend([{ currency: 'denarii', delta: -10, reason: 'buy', ref: 'crest:white', idem_key: 'buy:p3:crest:white' }]);
  ok(sp.ok === false && sp.why === 'offline' && d.w.balance() === 22, 'spending offline is refused, nothing is taken', JSON.stringify(sp));
  s.down = false; d.setOnline(true);
  ok((await d.reload().flush()) === true && s.wallet.denarii === 22, 'back online (after a reload) the earnings arrive', String(s.wallet.denarii));
}
// 4. fractions accumulate (a quarter reward for Mastered concepts)
{
  const s = new Server(0); const d = device(s, 'p4', 0); await d.w.sync();
  d.w.earn('denarii', 0.5, 'answerMastered'); ok(d.w.balance() === 0, 'half a denarius does not show yet');
  d.w.earn('denarii', 0.5, 'answerMastered'); d.w.earn('denarii', 0.5, 'answerMastered');
  ok(d.w.balance() === 1, 'two halves make one', String(d.w.balance()));
  await d.w.flush(); d.w.earn('denarii', 0.5, 'answerMastered'); await d.w.flush();
  ok(s.wallet.denarii === 2 && d.w.balance() === 2, 'the remainder is carried, not dropped', String(s.wallet.denarii));
}
// 5. proofs pay once, on any device
{
  const s = new Server(0); const a = device(s, 'p5', 0); const b = device(s, 'p5', 0); await a.w.sync(); await b.w.sync();
  const proofs = [{ currency: 'laurels', delta: 1, reason: 'mastered', ref: 'c1', idem_key: 'laurel:m:p5:c1' }, { currency: 'denarii', delta: 50, reason: 'rank', ref: 'Tiro', idem_key: 'rank:p5:2' }];
  a.w.grant(proofs); a.w.grant(proofs); await a.w.flush();
  b.w.grant(proofs); await b.w.flush();
  ok(s.wallet.laurels === 1 && s.wallet.denarii === 50, 'the same proof from two devices pays once', JSON.stringify(s.balances()));
  ok(a.w.grant(proofs) === 0 && a.w.paid('rank:p5:2'), 'a paid proof is not queued again');
  ok(b.w.balance('laurels') === 1 && b.w.balance('denarii') === 50, 'the second device shows the true balance', JSON.stringify(b.w.balances()));
}
// 6. spending: funds, double click, wager clamp
{
  const s = new Server(300); const d = device(s, 'p6', 300); await d.w.sync();
  d.w.earn('denarii', 40, 'answer');
  const buy = [{ currency: 'denarii', delta: -320, reason: 'buy', ref: 'helmet:attic', idem_key: 'buy:p6:helmet:attic' }];
  const r = await d.w.spend(buy);
  ok(r.ok && s.wallet.denarii === 20 && d.w.balance() === 20, 'a purchase flushes pending earnings first, then pays', JSON.stringify(r));
  const r2 = await d.w.spend(buy);
  ok(r2.ok === false && r2.why === 'funds', 'no funds for a second copy');
  d.w.earn('denarii', 400, 'conquest'); const r3 = await d.w.spend(buy);
  ok(r3.ok && r3.applied === 0 && s.wallet.denarii === 420, 'the same purchase key is never charged twice', JSON.stringify(r3));
  const r4 = await d.w.spend([{ currency: 'denarii', delta: -5000, reason: 'buy', ref: 'x', idem_key: 'buy:p6:x' }]);
  ok(!r4.ok && r4.why === 'funds' && s.wallet.denarii === 420, 'the server balance never goes negative');
  d.w.earn('denarii', -9999, 'wager'); await d.w.flush();
  ok(s.wallet.denarii === 0 && d.w.balance() === 0, 'a lost wager takes what is there and no more', String(s.wallet.denarii));
  const both = await d.w.spend([{ currency: 'denarii', delta: -1, reason: 'buy', ref: 'y', idem_key: 'buy:p6:y' }, { currency: 'laurels', delta: -5, reason: 'buy', ref: 'y', idem_key: 'buy:p6:y:l' }]);
  ok(!both.ok && s.wallet.laurels === 0, 'a two-currency price is all or nothing');
}
// 7. two devices, one stale (old client still doing Math.max on profiles.coins)
{
  const s = new Server(2017); const neu = device(s, 'p7', 2017); await neu.w.sync();
  const r = await neu.w.spend([{ currency: 'denarii', delta: -1000, reason: 'buy', ref: 'armour:musculata', idem_key: 'buy:p7:armour:musculata' }]);
  ok(r.ok && s.coins === 1017, 'the new client spends 1,000', String(s.coins));
  s.coins = Math.max(s.coins, 2017);                       // the stale client writes its old number back
  await neu.w.sync();
  ok(s.wallet.denarii === 1017 && s.coins === 1017, 'a stale copy does not undo the purchase', `${s.wallet.denarii} / mirror ${s.coins}`);
  s.coins = Math.max(s.coins, 2017 + 30);                  // the stale client then earns 30 and writes 2047
  await neu.w.sync();
  ok(s.wallet.denarii === 1047, 'what the old client earned is credited once', String(s.wallet.denarii));
  await neu.w.sync(); await neu.w.sync();
  ok(s.wallet.denarii === 1047 && s.coins === 1047, 'and only once', String(s.wallet.denarii));
}
// 8. a device that earned offline on the old version brings its coins along, once
{
  const s = new Server(500); const d = device(s, 'p8', 560);   // this device holds 560, the cloud only ever saw 500
  await d.w.sync();
  ok(s.wallet.denarii === 560 && d.w.balance() === 560, 'unsynced earnings from before the wallet are credited', String(s.wallet.denarii));
  const again = d.reload(); await again.sync();
  ok(s.wallet.denarii === 560, 'not a second time');
  const other = device(s, 'p8', 500); await other.w.sync();
  ok(s.wallet.denarii === 560 && other.w.balance() === 560, 'a device with an older, lower number changes nothing');
}
// 9. a poisoned batch does not block the purse; an unsaved profile only waits
{
  const s = new Server(0); const d = device(s, 'p9', 0); await d.w.sync();
  d.w.grant([{ currency: 'laurels', delta: 1, reason: 'mastered', ref: 'bad', idem_key: 'laurel:m:p9:bad' }]); s.badKey = 'laurel:m:p9:bad';
  d.w.earn('denarii', 10, 'answer'); await d.w.flush();
  ok(s.wallet.denarii === 10 && d.w.w.dead.length === 1 && d.w.balance('laurels') === 0, 'a refused batch is parked and the rest goes through');
  s.noProfile = true; d.w.earn('denarii', 5, 'answer');
  ok((await d.w.flush()) === false && d.w.balance() === 15 && d.w.w.dead.length === 1, 'an unknown profile is retried, not parked');
  s.noProfile = false; await d.w.flush(); ok(s.wallet.denarii === 15, 'and arrives once the profile exists');
}
// 10. old or damaged local state
{
  ok(migrateWallet(null, 40).server.denarii === 40 && migrateWallet({ v: 9 }, 7).legacy === 7, 'a missing or foreign save starts from the profile coins');
  const m = migrateWallet({ v: 1, device: 'd', seq: 3, server: { denarii: -5, laurels: 'x' }, sealed: 'no', open: null }, 0);
  ok(m.server.denarii === 0 && m.server.laurels === 0 && Array.isArray(m.sealed) && m.seq === 3, 'damaged fields are repaired');
  ok(freshWallet(0).device.length >= 8, 'every device has its own id');
}
console.log(fails ? `wallet test FAILED (${fails})` : 'wallet test passed');
process.exit(fails ? 1 : 0);
