// Laurels (V3 Phase 3): the currency of proven learning. A laurel is never bought, wagered or traded; each one is
// paid for a proof that already sits in the study record, and each proof has a key built from what was proven, so
// the wallet pays it once per player however often, and from however many devices, it is claimed.
//   1 laurel   a concept at Mastered                      laurel:m:<profile>:<concept id>
//   3 laurels  a chapter conquered (its boss beaten)      laurel:c:<profile>:<course>:<chapter>
//   5 laurels  an exam simulation at 85% or better        laurel:s:<profile>:<course>:<time of the paper>
// Because the proofs are read from the record, the same function pays the past (once, at the Reform of the Ranks)
// and the present (after every answer). Pure: no DOM, no storage, and it never changes the state it reads.
import { masteryLevel } from './engine.js';
import { LAURELS, EARN } from './economy.js';

/** Courses that repeat another course's chapters word for word: a concept proven in one is the same proof in the
 *  other, so both use one key and it pays once. Must match the pack's `carry` rule (the catalogue test checks it). */
export const SAME_CONCEPTS = { fin201f: { as: 'fin201', chapters: [8, 9, 10, 11, 12, 13] } };

/** The concept id a proof is filed under (the original course's id for a repeated chapter). */
export function proofConceptId(courseId, conceptId) {
  const rule = SAME_CONCEPTS[courseId]; if (!rule || typeof conceptId !== 'string') return conceptId;
  const m = conceptId.match(/^([a-z0-9]+)-c(\d+)-/i);
  if (!m || m[1] !== courseId || !rule.chapters.includes(Number(m[2]))) return conceptId;
  return rule.as + conceptId.slice(courseId.length);
}

/** Does a simulation record count? Finished, long enough to prove something, and at the pass mark. */
export function simulationCounts(rec) {
  return !!rec && rec.n >= LAURELS.simulationMinQuestions && rec.answered >= rec.n && rec.correct / rec.n >= LAURELS.simulationPass;
}

/** Every laurel this course state has proven, as wallet entries. */
export function laurelProofs(profileId, courseId, state) {
  const out = []; if (!profileId || !courseId || !state) return out;
  for (const [cid, cs] of Object.entries(state.concepts || {})) {
    if (masteryLevel(cs) < 4) continue;
    out.push({ currency: 'laurels', delta: LAURELS.mastered, reason: 'mastered', ref: cid, idem_key: `laurel:m:${profileId}:${proofConceptId(courseId, cid)}` });
  }
  for (const [ch, rec] of Object.entries((state.campaign && state.campaign.bosses) || {})) {
    if (rec && rec.cleared) out.push({ currency: 'laurels', delta: LAURELS.chapter, reason: 'chapter', ref: `${courseId} ch ${ch}`, idem_key: `laurel:c:${profileId}:${courseId}:${ch}` });
  }
  for (const rec of state.exams || []) {
    if (simulationCounts(rec) && rec.t) out.push({ currency: 'laurels', delta: LAURELS.simulation, reason: 'simulation', ref: `${courseId} ${Math.round(100 * rec.correct / rec.n)}%`, idem_key: `laurel:s:${profileId}:${courseId}:${rec.t}` });
  }
  return out;
}

/** The same, over every course a profile has. `courses` is a Map or object of courseId -> state. */
export function allLaurelProofs(profileId, courses) {
  const out = []; const seen = new Set();
  const list = courses instanceof Map ? [...courses.entries()] : Object.entries(courses || {});
  for (const [courseId, state] of list) for (const e of laurelProofs(profileId, courseId, state)) { if (seen.has(e.idem_key)) continue; seen.add(e.idem_key); out.push(e); }
  return out;
}

/**
 * Honours (achievements) pay denarii, once per honour and course: one entry per honour the record holds, with a fixed
 * key, so the ones earned before the wallet existed are paid on the first login and never again.
 */
export function honourProofs(profileId, courses) {
  const out = []; if (!(EARN.honour > 0)) return out;
  for (const [courseId, st] of courses instanceof Map ? courses : Object.entries(courses || {})) {
    for (const [id, at] of Object.entries((st && st.achievements) || {})) if (at && /^[\w-]{1,60}$/.test(id)) out.push({ currency: 'denarii', delta: EARN.honour, reason: 'honour', ref: `${courseId}:${id}`, idem_key: `honour:${profileId}:${courseId}:${id}` });
  }
  return out;
}
