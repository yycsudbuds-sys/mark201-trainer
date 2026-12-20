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
    ok(wp.row.coins === was.coins, `${name}: written coins`, [was.coins, wp.row.coins]);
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
  ok(merged.coins >= was.coins, `${name} D: coins not reduced by the stale copy`, [was.coins, merged.coins]);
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
ok(cloud.unknown.length === 0, 'the client made no request the stub does not know', cloud.unknown.slice(0, 5));

globalThis.setInterval = realSetInterval;
console.log(`${path.basename(exportDir)} vs ${path.basename(baseFile)} · ${real.length} real players · ${checks - fails}/${checks} checks passed`);
console.log(fails ? `migration_test: ${fails} FAILED` : 'migration_test: baseline unchanged for every real player');
process.exit(fails ? 1 : 0);
