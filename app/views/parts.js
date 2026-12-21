// "Where the marks are": for a course whose exam is split into parts with known weights (pack.parts), the camp
// shows each part's share of the marks beside how much of it the player holds, names the part where study time
// buys the most marks, and gives one-tap drills: a part, the official practice questions, the textbook problems.
import { h } from '../ui.js';
import { icon } from '../icons.js';
import { masteryLevel } from '../engine.js';
import { carryInfo, carryOver } from '../carry.js';
import { courseMeta } from '../courses/index.js';

/** Per part: { part, concepts, mastered, solid, started, held (0..1, the readiness scale), gain (marks still open) }. */
export function partNumbers(app) {
  return (app.pack.parts || []).map(part => {
    let concepts = 0, mastered = 0, solid = 0, started = 0, sum = 0;
    for (const ch of app.content.chapters) {
      if (!part.chapters.includes(ch.chapter)) continue;
      for (const c of ch.concepts) { const cs = app.state.concepts[c.id]; const lvl = masteryLevel(cs); concepts++; sum += [0, 0.15, 0.4, 0.75, 1][lvl]; if (lvl >= 4) mastered++; else if (lvl === 3) solid++; if (cs && cs.a && cs.a.length) started++; }
    }
    const held = concepts ? sum / concepts : 0;
    return { part, concepts, mastered, solid, started, held, gain: part.share * (1 - held) };
  }).filter(x => x.concepts);
}

/** Questions of the two banks: official practice questions and questions modelled on the textbook's problems. */
export function bankQuestions(app, kind, chapters = null) {
  const out = [];
  for (const ch of app.content.chapters) {
    if (chapters && !chapters.has(ch.chapter)) continue;
    for (const q of ch.questions) {
      if (q.type === 'gen') continue;
      if (kind === 'official' ? q.source === 'official' : typeof q.ref === 'string' && /^TB\b/.test(q.ref)) out.push(q);
    }
  }
  return out;
}

export function partsSection(app) {
  const rows = partNumbers(app); if (!rows.length) return null;
  const best = rows.slice().sort((a, b) => b.gain - a.gain)[0];
  const pct = x => Math.round(x * 100) + '%';
  const official = bankQuestions(app, 'official'), textbook = bankQuestions(app, 'textbook');
  const done = qs => qs.filter(q => app.state.questions[q.id]).length;
  const list = h('div', { class: 'parts-list' }, rows.map(r => h('div', { class: 'parts-row' + (r === best ? ' best' : '') },
    h('div', { class: 'parts-share' }, h('b', null, pct(r.part.share)), h('span', null, 'of the marks')),
    h('div', { class: 'parts-body' },
      h('div', { class: 'parts-title' }, h('b', null, r.part.title), r === best ? h('span', { class: 'chip warn' }, 'Most marks to gain') : null),
      h('div', { class: 'small muted' }, `Chapters ${r.part.chapters.join(', ')} · ${r.part.sub}`),
      h('div', { class: 'bar', role: 'progressbar', 'aria-label': `${r.part.title}: ${pct(r.held)} held`, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(r.held * 100)) }, h('div', { class: 'bar-fill', style: { width: pct(r.held), background: r.held >= 0.85 ? 'var(--good)' : 'var(--gold-leaf)' } })),
      h('div', { class: 'small muted' }, `${pct(r.held)} held · ${r.mastered} mastered, ${r.solid} solid, ${r.concepts - r.started} not started of ${r.concepts} concepts`)),
    h('a', { class: 'btn' + (r === best ? ' primary' : ''), href: `#/drill/part/${r.part.key}` }, 'Drill this part'))));
  const bank = (official.length || textbook.length) ? h('div', { class: 'parts-bank' },
    official.length ? h('a', { class: 'btn', href: '#/drill/bank/official' }, icon('seal', { size: 16, tone: 'gold' }), ` Official practice questions · ${done(official)}/${official.length} done`) : null,
    textbook.length ? h('a', { class: 'btn', href: '#/drill/bank/textbook' }, icon('book', { size: 16, tone: 'gold' }), ` Textbook problems · ${done(textbook)}/${textbook.length} done`) : null,
    app.pack.vault ? h('a', { class: 'btn ghost', href: '#/learn/vault' }, icon('tablet', { size: 16, tone: 'gold' }), ' Formula Vault') : null) : null;
  // the Midterm 2 record, once
  const info = carryInfo(app); let carry = null;
  if (info && info.concepts > 0) {
    const src = courseMeta(info.from);
    carry = h('div', { class: 'parts-carry' },
      h('div', null, h('b', null, `Bring your ${src ? src.title : 'earlier'} record across`), h('div', { class: 'small muted' }, `You have answered ${info.concepts} of these concepts before (${info.mastered} mastered) in the ${src ? src.title : 'earlier'} course. Chapters 8 to 13 are the same here, so the record can come with you: the drill will then review what is due instead of starting from nothing. Study record only: no XP or denarii move.`)),
      h('button', { class: 'btn', type: 'button', onClick: () => { const n = carryOver(app); app.toast(`${n} concept records carried over`, 'good'); app.navigate(location.hash); } }, 'Carry it over'));
  }
  return h('section', { class: 'parts' },
    h('div', { class: 'page-head' }, h('div', null, h('h2', null, 'Where the marks are'), h('p', null, 'The paper is weighted by part. Each row shows a part’s share of the marks beside how much of it you hold, so the next hour goes where it earns the most.'))),
    h('div', { class: 'card stack' }, list, bank, carry));
}
