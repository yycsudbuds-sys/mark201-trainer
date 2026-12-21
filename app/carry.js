// Carry a mastery record from one course into another that holds the same chapters under a new id prefix.
// The FIN 201 Final repeats the Midterm 2 chapters (8 to 13) word for word, so a player who already proved those
// concepts in the midterm course can bring the record across, once, by choice. Only the study record moves: each
// concept's attempt history, box and next review date, and each question's history. No XP, denarii, achievements,
// campaign progress or statistics are copied, and a concept the player has already answered in the new course is
// left alone. The copy is additive and idempotent: running it twice changes nothing the second time.
// A pack opts in with  carry: { from: '<course id>', chapters: [..] }.
import { masteryLevel } from './engine.js';

const swap = (id, from, to) => typeof id === 'string' && id.startsWith(from + '-') ? to + '-' + id.slice(from.length + 1) : id;

/** What could be carried right now: { from, title, concepts (records waiting), mastered, done (already carried) } or null. */
export function carryInfo(app) {
  const rule = app.pack && app.pack.carry; if (!rule || !app.store) return null;
  const src = app.store.courseState(rule.from); const st = app.state;
  const done = !!(st.settings && st.settings.carried);
  if (!src || !src.concepts) return { from: rule.from, concepts: 0, mastered: 0, done };
  let concepts = 0, mastered = 0;
  for (const ch of app.content.chapters) {
    if (!rule.chapters.includes(ch.chapter)) continue;
    for (const c of ch.concepts) {
      const old = src.concepts[swap(c.id, app.course, rule.from)];
      if (!old || !old.a || !old.a.length) continue;
      const mine = st.concepts[c.id]; if (mine && mine.a && mine.a.length) continue;
      concepts++; if (masteryLevel(old) >= 4) mastered++;
    }
  }
  return { from: rule.from, concepts, mastered, done };
}

/** Copy the record. Returns the number of concepts carried. */
export function carryOver(app) {
  const rule = app.pack && app.pack.carry; if (!rule) return 0;
  const src = app.store.courseState(rule.from); const st = app.state; if (!src || !src.concepts) return 0;
  let n = 0; const from = rule.from, to = app.course;
  for (const ch of app.content.chapters) {
    if (!rule.chapters.includes(ch.chapter)) continue;
    for (const c of ch.concepts) {
      const old = src.concepts[swap(c.id, to, from)];
      if (!old || !old.a || !old.a.length) continue;
      const mine = st.concepts[c.id]; if (mine && mine.a && mine.a.length) continue;
      const copy = JSON.parse(JSON.stringify(old));
      copy.a = copy.a.map(row => { const r = row.slice(); r[1] = swap(r[1], from, to); return r; });
      st.concepts[c.id] = copy; n++;
    }
    for (const q of ch.questions) {
      const old = src.questions && src.questions[swap(q.id, to, from)];
      if (old && !st.questions[q.id]) st.questions[q.id] = JSON.parse(JSON.stringify(old));
    }
  }
  st.settings.carried = { from, t: Date.now(), concepts: n };
  app.store.save();
  return n;
}
