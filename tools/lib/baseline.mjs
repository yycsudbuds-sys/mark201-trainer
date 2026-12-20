// Baseline numbers for a player: the figures that must never go down or disappear across a migration.
// Shared by tools/backup.mjs (computed from the raw database rows) and tools/migration_test.mjs (computed again
// after the same rows have been loaded through the current client code). Pure: no DOM, no network.
import { readdirSync, existsSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { masteryLevel } from '../../app/engine.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const isTestName = key => /^zztest/.test(String(key || ''));

/** Every bundled course: Map(courseId -> CONTENT). */
export async function loadContents() {
  const out = new Map(); const dir = path.join(ROOT, 'app', 'courses');
  for (const id of readdirSync(dir)) {
    const f = path.join(dir, id, 'data.js');
    if (!existsSync(f)) continue;
    out.set(id, (await import(pathToFileURL(f).href)).CONTENT);
  }
  return out;
}

const truthyKeys = (obj, test) => Object.entries(obj || {}).filter(([, v]) => test(v)).map(([k]) => k).sort();

/** One course state -> the numbers we guard. `content` may be null for a course this build does not bundle. */
export function courseBaseline(state, content) {
  const st = state || {};
  const concepts = st.concepts || {};
  const dist = [0, 0, 0, 0, 0]; let known = 0;
  if (content) for (const ch of content.chapters) for (const c of ch.concepts) { dist[masteryLevel(concepts[c.id])]++; if (concepts[c.id]) known++; }
  let attempts = 0; let pursuits = 0;
  for (const cs of Object.values(concepts)) { attempts += (cs.a || []).length; if (cs.pursuit) pursuits++; }
  return {
    xp: st.xp || 0,
    answered: (st.stats && st.stats.answered) || 0,
    correct: (st.stats && st.stats.correct) || 0,
    conceptsTracked: Object.keys(concepts).length,
    conceptsInPack: known,
    attemptsKept: attempts,
    pursuitsOpen: pursuits,
    mastery: { new: dist[0], seen: dist[1], learning: dist[2], solid: dist[3], mastered: dist[4] },
    questionsSeen: Object.keys(st.questions || {}).length,
    activitiesDone: truthyKeys(st.activities, v => v && v.done).length,
    achievements: Object.keys(st.achievements || {}).sort(),
    topicsCleared: truthyKeys(st.campaign && st.campaign.topics, v => v && v.cleared),
    bossesCleared: truthyKeys(st.campaign && st.campaign.bosses, v => v && v.cleared),
    exams: (st.exams || []).length,
    studyDays: truthyKeys(st.days, v => v && v.answered > 0).length,
    bestCombo: (st.stats && st.stats.bestCombo) || 0,
  };
}

/** A whole player. `courses` is { courseId: state }. */
export function playerBaseline({ id, username, coins, cosmetics, courses }, contents) {
  const cos = cosmetics || {};
  const per = {}; let total = 0;
  for (const cid of Object.keys(courses || {}).sort()) { per[cid] = courseBaseline(courses[cid], contents.get(cid) || null); total += per[cid].xp; }
  return {
    id, username, test: isTestName(String(username || '').toLowerCase()),
    totalXp: total,
    coins: Math.max(0, Math.round(coins || 0)),
    owned: [...new Set(Array.isArray(cos.owned) ? cos.owned : [])].sort(),
    equipped: Object.fromEntries(Object.entries((cos.equipped && typeof cos.equipped === 'object') ? cos.equipped : {}).sort()),
    courses: per,
  };
}

/** Baseline straight from exported database rows (no client code in between). */
export function baselineFromRows(profiles, courseRows, contents) {
  const out = {};
  for (const p of profiles) {
    const courses = {};
    for (const r of courseRows) if (r.profile_id === p.id && r.state && typeof r.state === 'object') courses[r.course_id] = r.state;
    const b = playerBaseline({ id: p.id, username: p.username, coins: p.coins, cosmetics: p.cosmetics, courses }, contents);
    b.row = { total_xp: p.total_xp, level: p.level, streak: p.streak, xp_week: p.xp_week, week_key: p.week_key };
    out[p.username_key] = b;
  }
  return out;
}

/** Differences that mean a loss. Returns [{ path, was, now }]. `strict` also reports any change at all. */
export function compareBaseline(before, after, { strict = false } = {}) {
  const loss = [];
  const num = (p, a, b) => { if (strict ? a !== b : b < a) loss.push({ path: p, was: a, now: b }); };
  const set = (p, a, b) => { const have = new Set(b || []); const gone = (a || []).filter(x => !have.has(x)); if (gone.length) loss.push({ path: p, was: gone, now: 'missing' }); if (strict) { const had = new Set(a || []); const extra = (b || []).filter(x => !had.has(x)); if (extra.length) loss.push({ path: p, was: 'absent', now: extra }); } };
  num('totalXp', before.totalXp, after.totalXp);
  if (strict) num('coins', before.coins, after.coins);
  set('owned', before.owned, after.owned);
  if (strict && JSON.stringify(before.equipped) !== JSON.stringify(after.equipped)) loss.push({ path: 'equipped', was: before.equipped, now: after.equipped });
  for (const [cid, b] of Object.entries(before.courses)) {
    const a = after.courses[cid];
    if (!a) { loss.push({ path: `courses.${cid}`, was: 'present', now: 'missing' }); continue; }
    for (const k of ['xp', 'answered', 'correct', 'conceptsTracked', 'conceptsInPack', 'questionsSeen', 'activitiesDone', 'exams', 'studyDays', 'bestCombo']) num(`courses.${cid}.${k}`, b[k], a[k]);
    if (strict) { for (const k of ['attemptsKept', 'pursuitsOpen']) num(`courses.${cid}.${k}`, b[k], a[k]); for (const k of Object.keys(b.mastery)) num(`courses.${cid}.mastery.${k}`, b.mastery[k], a.mastery[k]); }
    for (const k of ['achievements', 'topicsCleared', 'bossesCleared']) set(`courses.${cid}.${k}`, b[k], a[k]);
  }
  return loss;
}
