// Migration test (node, offline). Loads the real exported rows from backups/ into the CURRENT client code with the
// Supabase REST API replaced by an in-memory stand-in, runs every load path and migration a player can hit, and
// asserts that each real player's baseline numbers come out unchanged:
//   A. first login on a fresh device (enterProfile -> rowToProfile -> migrateProfile/migrate)
//   B. what that device then writes back to the cloud (profileToRow + course rows)
//   C. reopening from localStorage (Store.loadActive)
//   D. a stale device with an older, smaller local copy merging with the cloud (mergeProfile/mergeCourseState)
//   E. export -> import round trip into the same profile
// It must pass at the end of every V3 phase. New migrations (rank reform, wallet opening balances…) add their
// assertions here in the phase that introduces them.
//   node tools/migration_test.mjs                 newest backups/export-* and its baseline
//   node tools/migration_test.mjs <export dir> <baseline.json>
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT, loadContents, playerBaseline, compareBaseline, isTestName } from './lib/baseline.mjs';

// ---------- a browser-shaped world: localStorage, window, document, and a fetch that never leaves the process
class MemStorage { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } key(i) { return [...this.m.keys()][i] ?? null; } get length() { return this.m.size; } }
globalThis.localStorage = new MemStorage(); globalThis.sessionStorage = new MemStorage();
const noop = () => {};
globalThis.window = { addEventListener: noop, removeEventListener: noop, dispatchEvent: () => true, matchMedia: () => ({ matches: false }) };
globalThis.document = { addEventListener: noop, removeEventListener: noop, visibilityState: 'visible', querySelector: () => null, querySelectorAll: () => [] };
if (!globalThis.CustomEvent) globalThis.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } };
const realSetInterval = globalThis.setInterval; globalThis.setInterval = () => 0; // the syncer's 30 s tick is not wanted here

const args = process.argv.slice(2);
const backups = path.join(ROOT, 'backups');
let exportDir = args[0] ? path.resolve(args[0]) : null; let baseFile = args[1] ? path.resolve(args[1]) : null;
if (!exportDir) {
  const dirs = existsSync(backups) ? readdirSync(backups).filter(n => /^export-/.test(n)).sort() : [];
  if (!dirs.length) { console.log('migration_test: no backup found. Run `node tools/backup.mjs` first (backups/ is gitignored).'); process.exit(2); }
  exportDir = path.join(backups, dirs[dirs.length - 1]);
}
if (!baseFile) baseFile = path.join(backups, 'baseline-' + path.basename(exportDir).replace(/^export-/, '') + '.json');
const cloudProfiles = JSON.parse(readFileSync(path.join(exportDir, 'profiles.json'), 'utf8'));
const cloudCourses = JSON.parse(readFileSync(path.join(exportDir, 'course_progress.json'), 'utf8'));
const baseline = JSON.parse(readFileSync(baseFile, 'utf8'));

/** The handful of PostgREST calls the client makes, served from (and written to) memory. */
const cloud = { profiles: structuredClone(cloudProfiles), courses: structuredClone(cloudCourses), writes: [], unknown: [] };
function reply(status, body) { return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => (body === null || body === undefined ? '' : JSON.stringify(body)) }; }
globalThis.fetch = async (url, opts = {}) => {
  const u = new URL(url); const table = u.pathname.split('/').pop(); const q = u.searchParams; const method = (opts.method || 'GET').toUpperCase();
  const eq = k => { const v = q.get(k); return v && v.startsWith('eq.') ? v.slice(3) : null; };
  if (!/supabase\.co$/.test(u.hostname)) { cloud.unknown.push(url); return reply(404, { message: 'not stubbed' }); }
  if (method === 'GET' && table === 'profiles') {
    let rows = cloud.profiles; if (eq('id')) rows = rows.filter(r => r.id === eq('id')); if (eq('username_key')) rows = rows.filter(r => r.username_key === eq('username_key'));
    return reply(200, structuredClone(rows));
  }
  if (method === 'GET' && table === 'course_progress') {
    let rows = cloud.courses; if (eq('profile_id')) rows = rows.filter(r => r.profile_id === eq('profile_id')); if (eq('course_id')) rows = rows.filter(r => r.course_id === eq('course_id'));
    return reply(200, structuredClone(rows));
  }
  if (method === 'GET' && table === 'app_meta') return reply(200, [{ value: 0 }]);
  if (method === 'POST' && (table === 'profiles' || table === 'course_progress')) {
    const row = JSON.parse(opts.body); cloud.writes.push({ table, row });
    if (table === 'profiles') { const i = cloud.profiles.findIndex(r => r.id === row.id); if (i >= 0) cloud.profiles[i] = Object.assign({}, cloud.profiles[i], row); else cloud.profiles.push(row); }
    else { const i = cloud.courses.findIndex(r => r.profile_id === row.profile_id && r.course_id === row.course_id); if (i >= 0) cloud.courses[i] = Object.assign({}, cloud.courses[i], row); else cloud.courses.push(row); }
    return reply(201, [row]);
  }
  cloud.unknown.push(`${method} ${url}`); return reply(400, { message: 'not stubbed' });
};

const { Store, mergeProfile, mergeCourseState, migrate, migrateProfile } = await import('../app/store.js');
const { Syncer, rowToProfile, profileToRow } = await import('../app/sync.js');
const { enterProfile } = await import('../app/account.js');
const { levelForXp } = await import('../app/engine.js');
const { flag } = await import('../app/flags.js');
const { Wallet } = await import('../app/wallet.js');
const { rankForXp } = await import('../app/ranks.js');
const { rankEntries } = await import('../app/economy.js');
const { honourProofs } = await import('../app/laurels.js');
const WALLET = flag('wallet');   // V3 Phase 3: the purse lives in the server ledger; profiles.coins is only its mirror
/** A wallet server for one player that follows docs/sql/v3_phase3_wallet.sql: opening balance = the coins in the
 *  profile row, an old client's total is credited only above the highest total ever seen, keys pay once. */
function walletServer(coins) {
  const w = { denarii: coins, laurels: 0, seen: coins }; const keys = new Set();
  return { w, keys, async rpc(name, body) {
    if (name === 'wallet_sync') { const top = Math.max(w.seen, body.p_local_coins || 0); if (top > w.seen) { w.denarii += top - w.seen; w.seen = top; } }
    else for (const e of body.p_entries) { if (!e.delta || keys.has(e.idem_key)) continue; if (e.delta < 0 && w[e.currency] + e.delta < 0) { const err = new Error('insufficient funds'); err.status = 400; throw err; } w[e.currency] += e.delta; keys.add(e.idem_key); }
    w.seen = Math.max(w.seen, w.denarii); return { balances: { denarii: w.denarii, laurels: w.laurels } };
  } };
}
const contents = await loadContents();

let fails = 0; let checks = 0;
const ok = (cond, msg, detail) => { checks++; if (!cond) { fails++; console.log('FAIL', msg, detail === undefined ? '' : JSON.stringify(detail).slice(0, 600)); } };
/** The same baseline shape, read out of a live Store. */
function storeBaseline(store) {
  const courses = {}; for (const [c, st] of store.courses) courses[c] = st;
  return playerBaseline({ id: store.profile.id, username: store.profile.username, coins: store.profile.coins, cosmetics: store.profile.cosmetics, courses }, contents);
}
function same(label, was, got) { const diff = compareBaseline(was, got, { strict: true }); ok(diff.length === 0, `${label}: baseline unchanged`, diff); }
const rawStates = pid => Object.fromEntries(cloudCourses.filter(r => r.profile_id === pid).map(r => [r.course_id, r.state]));

const real = Object.entries(baseline.players).filter(([key]) => !isTestName(key));
ok(real.length >= 1, 'the backup holds at least one real player');
for (const [key, was] of real) {
  const name = was.username; const raw = rawStates(was.id);
  // ---- A. fresh device, login by name
  localStorage.clear(); cloud.writes.length = 0;
  let store = new Store(); let syncer = new Syncer(store, {});
  const res = await enterProfile(store, syncer, '  ' + name.toUpperCase() + ' ');
  ok(res.ok === true, `${name}: enters by name on a fresh device`, res);
  if (!res.ok) continue;
  ok(store.profile.id === was.id && store.profile.username === name, `${name}: same id and username`, [store.profile.id, store.profile.username]);
  same(`${name} A (fresh login)`, was, storeBaseline(store));
  for (const [cid, st] of Object.entries(raw)) {
    const got = store.courseState(cid);
    ok(!!got, `${name}: course ${cid} loaded`);
    if (!got) continue;
    for (const k of ['concepts', 'questions', 'activities', 'exams', 'achievements', 'campaign', 'days', 'sessions', 'plan']) ok(JSON.stringify(got[k] ?? null) === JSON.stringify(st[k] ?? migrate({}, name, cid)[k] ?? null), `${name}: ${cid}.${k} is byte-identical after load`);
    for (const [k, v] of Object.entries(st.stats || {})) ok(JSON.stringify(got.stats[k]) === JSON.stringify(v), `${name}: ${cid}.stats.${k} kept`, [v, got.stats[k]]);
    for (const [k, v] of Object.entries(st.settings || {})) if (!['theme', 'sound', 'motion', 'briefings', 'dailyGoal'].includes(k)) ok(JSON.stringify(got.settings[k]) === JSON.stringify(v), `${name}: ${cid}.settings.${k} kept`, [v, got.settings[k]]);
  }
  const rowWas = cloudProfiles.find(r => r.id === was.id);
  for (const [k, v] of Object.entries(rowWas.settings || {})) if (k !== '_meta') ok(JSON.stringify(store.profile.settings[k]) === JSON.stringify(v), `${name}: shared setting ${k} kept`, [v, store.profile.settings[k]]);
  for (const [k, v] of Object.entries(rowWas.cosmetics || {})) ok(JSON.stringify(store.profile.cosmetics[k]) === JSON.stringify(v), `${name}: cosmetics.${k} kept`, [v, store.profile.cosmetics[k]]);
  const lv = levelForXp(store.totalXp());
  ok(lv && Number.isInteger(lv.number) && lv.number >= 1 && typeof lv.title === 'string' && lv.progress >= 0 && lv.progress <= 1, `${name}: levelForXp keeps its shape`, lv);

  // ---- B. open every course (as play would), flush, push: the rows written back must not lose anything
  for (const cid of Object.keys(raw)) store.setCourse(cid);
  store.flush(); const pushed = await syncer.flushNow();
  ok(pushed === true, `${name}: push succeeds against the stub`, syncer.detail && String(syncer.detail));
  const wp = cloud.writes.filter(w => w.table === 'profiles').pop();
  ok(!!wp, `${name}: a profile row was written`);
  if (wp) {
    ok(wp.row.id === was.id && wp.row.username_key === key, `${name}: written row keeps id and name key`, [wp.row.id, wp.row.username_key]);
    ok(wp.row.total_xp === was.totalXp, `${name}: written total_xp`, [was.totalXp, wp.row.total_xp]);
    if (WALLET) ok(!('coins' in wp.row), `${name}: the client no longer writes coins (the ledger owns them)`, wp.row.coins);
    else ok(wp.row.coins === was.coins, `${name}: written coins`, [was.coins, wp.row.coins]);
    ok(was.owned.every(x => (wp.row.cosmetics.owned || []).includes(x)), `${name}: written owned items`, wp.row.cosmetics.owned);
    ok(JSON.stringify(Object.fromEntries(Object.entries(wp.row.cosmetics.equipped || {}).sort())) === JSON.stringify(was.equipped), `${name}: written equipped gear`, wp.row.cosmetics.equipped);
    ok(Number.isInteger(wp.row.level) && wp.row.level >= 1, `${name}: written level is a positive integer`, wp.row.level);
  }
  for (const cid of Object.keys(raw)) {
    const wc = cloud.writes.filter(w => w.table === 'course_progress' && w.row.course_id === cid).pop();
    ok(!!wc, `${name}: course row ${cid} was written`);
    if (wc) { ok(wc.row.xp === was.courses[cid].xp, `${name}: written ${cid}.xp`, [was.courses[cid].xp, wc.row.xp]); ok(JSON.stringify(wc.row.state.concepts) === JSON.stringify(raw[cid].concepts), `${name}: written ${cid} concepts are byte-identical`); }
  }
  const cloudAfter = playerBaseline({ id: was.id, username: name, coins: cloud.profiles.find(r => r.id === was.id).coins, cosmetics: cloud.profiles.find(r => r.id === was.id).cosmetics, courses: Object.fromEntries(cloud.courses.filter(r => r.profile_id === was.id).map(r => [r.course_id, r.state])) }, contents);
  same(`${name} B (cloud after the client wrote back)`, was, cloudAfter);

  // ---- C. reload from localStorage only
  store = new Store();
  ok(store.loadActive() === true, `${name}: reopens from the local cache`);
  same(`${name} C (reload from cache)`, was, storeBaseline(store));

  // ---- D. a stale device: older local copy (fewer concepts, less XP, fewer coins, no gear) meets the cloud
  localStorage.clear();
  const staleP = migrateProfile(rowToProfile(structuredClone(rowWas)));
  staleP.coins = Math.floor(staleP.coins / 2); staleP.cosmetics = Object.assign({}, staleP.cosmetics, { owned: [], equipped: {} }); staleP.updatedAt = (staleP.updatedAt || 2) - 86400000;
  const staleStates = {};
  for (const [cid, st] of Object.entries(raw)) {
    const s = structuredClone(st); const ids = Object.keys(s.concepts || {});
    for (const id of ids.slice(Math.ceil(ids.length / 2))) delete s.concepts[id];
    s.xp = Math.floor((s.xp || 0) / 2); s.achievements = {}; s.campaign = { topics: {}, bosses: {} }; s.exams = []; s.updatedAt = (s.updatedAt || 2) - 86400000;
    if (s.stats) { s.stats.answered = Math.floor((s.stats.answered || 0) / 2); s.stats.correct = Math.floor((s.stats.correct || 0) / 2); }
    staleStates[cid] = s;
  }
  store = new Store(); store.useProfile(staleP, staleStates); store.flush();                    // the stale device as it was
  store = new Store(); syncer = new Syncer(store, {}); store.loadActive();
  cloud.profiles = structuredClone(cloudProfiles); cloud.courses = structuredClone(cloudCourses); // the cloud holds the full, newer rows
  const res2 = await enterProfile(store, syncer, name);
  ok(res2.ok === true, `${name}: stale device enters`, res2);
  const merged = storeBaseline(store);
  const loss = compareBaseline(was, merged);
  ok(loss.length === 0, `${name} D (stale device + cloud): nothing lost`, loss);
  if (!WALLET) ok(merged.coins >= was.coins, `${name} D: coins not reduced by the stale copy`, [was.coins, merged.coins]);
  else {
    // the stale number stays on the device: no row it writes carries coins, and the purse, once it has spoken to the
    // server, shows the server's balance (opening balance = the coins the player had, plus the Reform's rank rewards)
    const n0 = cloud.writes.length; store.flush(); await syncer.flushNow();
    ok(cloud.writes.slice(n0).filter(w => w.table === 'profiles').every(w => !('coins' in w.row)), `${name} D: the stale coins are never written to the server`);
    const srv = walletServer(was.coins); let box = null;
    const wal = new Wallet(was.id, { load: () => box, save: w => { box = structuredClone(w); }, rpc: (n, b) => srv.rpc(n, b), online: () => true, onChange: () => {} }, store.profile.coins);
    ok(await wal.sync() !== false && wal.balance('denarii') === was.coins, `${name} D: the purse shows the server balance, not the stale copy`, [was.coins, wal.balance('denarii'), store.profile.coins]);
    const due = [...rankEntries(was.id, 1, rankForXp(was.totalXp).number), ...honourProofs(was.id, store.courses)]; const pay = due.filter(e => e.currency === 'denarii').reduce((a, e) => a + e.delta, 0);
    await wal.grant(due); await wal.flush(); await wal.grant(due); await wal.flush();
    ok(wal.balance('denarii') === was.coins + pay && srv.w.denarii === was.coins + pay, `${name} D: the Reform pays every passed rank and every honour held once (+${pay})`, [was.coins, pay, wal.balance('denarii'), srv.w.denarii]);
  }
  // merging is symmetric and idempotent for the guarded numbers
  for (const [cid, st] of Object.entries(raw)) {
    const m1 = mergeCourseState(staleStates[cid], st); const m2 = mergeCourseState(st, staleStates[cid]); const m3 = mergeCourseState(m1, st);
    const b = x => playerBaseline({ id: was.id, username: name, coins: 0, cosmetics: {}, courses: { [cid]: x } }, contents).courses[cid];
    ok(JSON.stringify(b(m1)) === JSON.stringify(b(m2)), `${name}: merge of ${cid} is order-independent`);
    ok(JSON.stringify(b(m1)) === JSON.stringify(b(m3)), `${name}: merge of ${cid} is idempotent`);
  }
  const pm = mergeProfile(staleP, rowToProfile(structuredClone(rowWas)));
  ok(profileToRow(Object.assign(pm, { courseXp: Object.fromEntries(Object.entries(was.courses).map(([c, x]) => [c, x.xp])) })).total_xp === was.totalXp, `${name}: merged profile row totals the same XP`);

  // ---- E. export -> import into the same profile
  localStorage.clear(); store = new Store(); syncer = new Syncer(store, {});
  await enterProfile(store, syncer, name);
  const file = store.exportJSON();
  store.importJSON(file);
  same(`${name} E (export then import)`, was, storeBaseline(store));
  const parsed = JSON.parse(file);
  ok(parsed.type === 'imperium-profile' && Object.keys(parsed.courses).length === Object.keys(raw).length, `${name}: export holds every course`);
}
// ---- F. Phase 1 settings (drill card switch, exam date, course status): defaults for old saves, nothing else moves,
//         and a stale or old client writing back cannot remove them
{
  const { examInfo, courseStatus } = await import('../app/courses/index.js');
  for (const row of cloudCourses.filter(r => real.some(([, p]) => p.id === r.profile_id))) {
    const who = cloudProfiles.find(p => p.id === row.profile_id).username; const cid = row.course_id; const tag = `${who}: ${cid}`;
    const before = structuredClone(row.state);
    const st = migrate(structuredClone(row.state), who, cid);
    ok(st.settings.introCard === (before.settings && before.settings.introCard !== undefined ? before.settings.introCard : false), `${tag} introCard defaults to off`, st.settings.introCard);
    ok(st.settings.status === (before.settings || {}).status, `${tag} status is not invented by migrate`, st.settings.status);
    ok(courseStatus(cid, null, st, 0) !== 'archived' || (before.settings || {}).status === 'archived', `${tag} is not archived by default`);
    const custom = '2031-04-20T09:00';
    const mine = structuredClone(st); Object.assign(mine.settings, { introCard: true, status: 'archived', examDate: custom }); mine.updatedAt = Date.now();
    ok(JSON.stringify(mine.concepts) === JSON.stringify(st.concepts) && mine.xp === st.xp, `${tag} setting them touches no study data`);
    ok(examInfo(null, mine, Date.now()).iso === custom && courseStatus(cid, null, mine) === 'archived', `${tag} date and status are read from the course's own settings`);
    // an older copy of the same course (another device, or a pre-V3 client that never heard of the keys) merges in, either order
    const old = structuredClone(row.state); old.updatedAt = (mine.updatedAt || 0) - 5000;
    for (const [label, m] of [['new then old', mergeCourseState(mine, old)], ['old then new', mergeCourseState(old, mine)]]) {
      ok(m.settings.introCard === true && m.settings.status === 'archived' && m.settings.examDate === custom, `${tag} keys survive a merge with an older copy (${label})`, m.settings);
      ok(JSON.stringify(m.concepts) === JSON.stringify(mergeCourseState(st, old).concepts), `${tag} merge of study data is unchanged by the new keys (${label})`);
    }
    // an old client saving later (its copy is newer but lacks the keys) must not remove them either
    const later = structuredClone(row.state); later.updatedAt = (mine.updatedAt || 0) + 5000;
    // the real row may hold these keys by now (a player archived a course, or dismissed the intro card): an old client's
    // copy is one that never had them, so take them out of the copy before it merges
    if (later.settings) { delete later.settings.introCard; delete later.settings.status; }
    const m2 = mergeCourseState(mine, later);
    ok(m2.settings.introCard === true && m2.settings.status === 'archived' && m2.settings.examDate === (later.settings && later.settings.examDate ? later.settings.examDate : custom), `${tag} an old client's later save keeps the new keys`, m2.settings);
  }
  // through the store: changing a course's settings from the Forum leaves the baseline exactly as it was
  for (const [, was] of real) {
    const uname = cloudProfiles.find(p => p.id === was.id).username;
    localStorage.clear(); const store = new Store(); const syncer = new Syncer(store, {});
    const res = await enterProfile(store, syncer, uname); if (!res.ok) { ok(false, `${uname}: enters for the settings check`); continue; }
    const b0 = storeBaseline(store);
    for (const cid of Object.keys(b0.courses)) { store.updateCourseSettings(cid, { examDate: '2031-04-20T09:00', status: 'archived' }); store.updateCourseSettings(cid, { status: 'active', examDate: null }); store.updateCourseSettings(cid, { introCard: true }); }
    store.flush();
    same(`${uname} F (after changing exam date, status and the drill switch)`, b0, storeBaseline(store));
    for (const cid of Object.keys(b0.courses)) ok(store.courseState(cid).settings.examDate === '' && store.courseState(cid).settings.status === 'active' && store.courseState(cid).settings.introCard === true, `${uname}: ${cid} settings hold the last values, cleared as '' not removed`, store.courseState(cid).settings);
  }
}

ok(cloud.unknown.length === 0, 'the client made no request the stub does not know', cloud.unknown.slice(0, 5));

globalThis.setInterval = realSetInterval;
console.log(`${path.basename(exportDir)} vs ${path.basename(baseFile)} · ${real.length} real players · ${checks - fails}/${checks} checks passed`);
console.log(fails ? `migration_test: ${fails} FAILED` : 'migration_test: baseline unchanged for every real player');
process.exit(fails ? 1 : 0);
