// Course registry. Each course is a self-contained pack (content, campaign geography, scenes, commanders, exam
// settings, copy) loaded on demand. Every concept, topic, question and activity id inside a pack is prefixed with
// the course id, so nothing can bleed between courses.
export const COURSES = [
  { id: 'mark201', dye: 'pompeii', title: 'MARK 201 Midterm', name: 'Imperium Marketing', sub: 'Midterm · Chapters 1, 6–12', ready: true, color: '#C9A227', load: () => import('./mark201/pack.js') },
  { id: 'mark201f', dye: 'tyrian', title: 'MARK 201 Final', name: 'Imperium Marketing · Final', sub: 'Final · Ch 2–5, 13–15, Ethics & CSR', ready: true, color: '#B5483A', load: () => import('./mark201f/pack.js') },
  { id: 'fin201', dye: 'lapis', title: 'FIN 201 Midterm', name: 'Imperium Finance', sub: 'Midterm 2 · Chapters 8–13', ready: true, color: '#4FA3A5', load: () => import('./fin201/pack.js') },
  { id: 'fin201f', dye: 'oliva', title: 'FIN 201 Final', name: 'Imperium Finance · Final', sub: 'Final · cumulative · all 16 chapters', ready: true, color: '#8FAA5A', load: () => import('./fin201f/pack.js') },
];
export const COURSE_IDS = COURSES.map(c => c.id);
export { SUMMARY } from './summary.js';
import { SUMMARY } from './summary.js';

// ---- Course status and exam date (V3) ----
// A registry entry may carry `status: 'archived'` (default: active). A player can override it per course with
// state.settings.status ('active' | 'archived') and move the exam with state.settings.examDate (ISO local time).
// Once the exam is over, an active course shows as "Campaign complete" and its countdown disappears. Nothing is
// ever locked: a complete or archived course can still be opened and played.
/** How long after its start an exam still counts as "today" before the course turns complete. */
export const EXAM_GRACE_MS = 6 * 3600000;
/** { iso, time, days, live, passed } for a course. `pack` may be null before it has loaded; `st` is the course state.
 *  `id` lets a caller without a pack fall back to the built summary (app/courses/summary.js) for the exam date. */
export function examInfo(pack, st, now = Date.now(), id = null) {
  const iso = (st && st.settings && st.settings.examDate) || (pack && pack.exam && pack.exam.date) || (id && SUMMARY[id] && SUMMARY[id].exam) || null;
  const time = iso ? new Date(iso).getTime() : NaN;
  if (!iso || Number.isNaN(time)) return { iso: null, time: null, days: null, live: false, passed: false };
  return { iso, time, days: Math.ceil((time - now) / 86400000), live: now >= time && now <= time + EXAM_GRACE_MS, passed: now > time + EXAM_GRACE_MS };
}
/** 'active' | 'complete' | 'archived'. */
export function courseStatus(id, pack, st, now = Date.now()) {
  const meta = courseMeta(id);
  const own = st && st.settings && st.settings.status;
  const base = own === 'archived' || own === 'active' ? own : (meta && meta.status === 'archived' ? 'archived' : 'active');
  if (base === 'archived') return 'archived';
  return examInfo(pack, st, now, id).passed ? 'complete' : 'active';
}
export const STATUS_LABEL = { active: 'On campaign', complete: 'Campaign complete', archived: 'Archived' };
export function courseMeta(id) { return COURSES.find(c => c.id === id) || null; }

const cache = new Map(); const loaded = new Map();
/** Load (once) and return the pack for a course id. Rejects for unknown or not-yet-ready courses. */
export function loadPack(id) {
  const meta = courseMeta(id);
  if (!meta) return Promise.reject(new Error(`Unknown course: ${id}`));
  if (!meta.ready) return Promise.reject(new Error(`${meta.title} opens soon`));
  if (!cache.has(id)) cache.set(id, meta.load().then(m => { const p = m.PACK; p.meta = meta; loaded.set(id, p); return p; }).catch(err => { cache.delete(id); throw err; }));
  return cache.get(id);
}
/** The pack object when it has already loaded, else null (no loading is triggered). */
export function packIfLoaded(id) { return loaded.get(id) || null; }
