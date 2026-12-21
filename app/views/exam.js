// Midterm simulator: timed, deferred feedback, exam-weighted; full debrief.
import { triumphColours } from '../world.js';
import { h, fmtTime, timeAgo } from '../ui.js';
import { icon } from '../icons.js';
import { mathText } from '../math.js';
import { buildExam } from '../engine.js';
import { chapterPicker } from './common.js';
import { createRunner } from './runner.js';
import { warBriefing } from '../cutscene.js';

export function render(app, params) {
  const [sub] = params;
  if (sub === 'go') return run(app, JSON.parse(sessionStorage.getItem(`examcfg.${app.course}`) || '{}'));
  if (sub === 'result') return result(app, JSON.parse(sessionStorage.getItem(`examresult.${app.course}`) || 'null'));
  return config(app);
}

function config(app) {
  const EX = app.pack.exam;
  const saved = JSON.parse(sessionStorage.getItem(`examcfg.${app.course}`) || 'null');
  const selected = new Set(saved?.chapterList || app.content.chapters.map(c => c.chapter));
  let n = saved?.n || EX.defaultN; let per = saved?.per ?? EX.defaultPer;
  const nSeg = h('div', { class: 'seg' }, EX.sizes.map(k => h('button', { class: n === k ? 'on' : '', onClick: e => { n = k; nSeg.querySelectorAll('button').forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); } }, `${k} Q`)));
  const tSeg = h('div', { class: 'seg' }, EX.paces.map(([k, l]) => h('button', { class: per === k ? 'on' : '', onClick: e => { per = k; tSeg.querySelectorAll('button').forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); } }, l)));
  const history = (app.state.exams || []).slice().reverse();
  return h('div', { class: 'runner' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, EX.title || 'Midterm Simulation'), h('p', null, 'Exam conditions: questions mixed across every chapter and weighted like the real test, no word from the Legatus until the field is cleared, a clock. Every miss becomes a pursuit in Smart Drill.'))),
    h('div', { class: 'card stack' },
      h('div', { class: 'field' }, h('label', null, 'Chapters'), chapterPicker(app, selected)),
      h('div', { class: 'row wrap' }, h('div', { class: 'field' }, h('label', null, 'Questions'), nSeg), h('div', { class: 'field' }, h('label', null, 'Pace'), tSeg)),
      h('button', { class: 'btn primary big', onClick: () => {
        if (!selected.size) { app.toast('Pick at least one chapter', 'bad'); return; }
        sessionStorage.setItem(`examcfg.${app.course}`, JSON.stringify({ chapterList: [...selected], n, per }));
        app.navigate('#/exam/go');
      } }, 'Give battle'),
      h('p', { class: 'tiny muted' }, EX.tip || '')),
    history.length ? h('div', { class: 'mt' }, h('h2', { class: 'mb' }, 'History'), h('div', { class: 'list' }, history.slice(0, 12).map(e => h('div', { class: 'li' },
      h('div', { class: 'score-big', style: { fontSize: '1.4rem', color: e.score >= 0.9 ? 'var(--ink-good)' : e.score >= 0.7 ? 'var(--ink-gold)' : 'var(--ink-bad)' } }, `${Math.round(e.score * 100)}%`),
      h('div', { class: 'grow' }, h('div', { class: 't' }, `${e.correct}/${e.n} · ${fmtTime(e.durationSec)}`), h('div', { class: 's' }, `${timeAgo(e.t)} · chapters ${e.chapters.join(', ')}`)),
      e.misses?.length ? h('a', { class: 'btn sm', href: `#/drill/concepts/${[...new Set(e.misses.map(m => app.questionOf(m)?.question.concept).filter(Boolean))].join(',')}` }, 'Drill misses') : null)))) : null);
}

function run(app, cfg) {
  const chapters = new Set(cfg.chapterList || app.content.chapters.map(c => c.chapter));
  const n = cfg.n || app.pack.exam.defaultN;
  const questions = buildExam(app.content, app.state, { n, chapters, format: app.pack.exam.format });
  if (questions.length < n) app.toast(`Only ${questions.length} questions available for this selection`, 'info');
  const host = h('div');
  let runner = null;
  warBriefing(app, { kind: 'exam', cta: 'Give battle' }).then(() => { if (host.dead) return; runner = build(); host.appendChild(runner); });
  host.cleanup = () => { host.dead = true; runner && runner.cleanup && runner.cleanup(); };
  return host;
  function build() { return createRunner(app, {
    title: app.pack.exam.title || 'Midterm Simulation', subtitle: `${questions.length} questions · ${cfg.per ? fmtTime(cfg.per * questions.length) + ' total' : 'untimed'} · no feedback until the end`,
    mode: 'exam', questions, feedback: 'deferred', limit: questions.length, timer: cfg.per ? cfg.per * questions.length : null, pursuit: false,
    onFinish: (sum, reason) => {
      const byChapter = {};
      for (const l of sum.log) { const ch = app.conceptOf(l.cid).chapter.chapter; byChapter[ch] = byChapter[ch] || { c: 0, n: 0 }; byChapter[ch].n++; if (l.correct) byChapter[ch].c++; }
      const rec = { t: Date.now(), n: questions.length, answered: sum.answered, correct: sum.correct, score: sum.answered ? sum.correct / questions.length : 0, durationSec: sum.durationSec, byChapter, chapters: [...chapters].sort((a, b) => a - b), misses: sum.log.filter(l => !l.correct).map(l => l.qid), log: sum.log.map(l => ({ qid: l.qid, correct: l.correct, chosen: l.chosen, answer: l.answer })), reason };
      app.state.exams.push(rec); if (app.state.exams.length > 30) app.state.exams.shift();
      app.grantXp(100 + Math.round(rec.score * 200), 'simulation complete');
      if (rec.score >= 0.9) app.confetti({ count: 200, colors: triumphColours(undefined) });
      app.store.save();
      sessionStorage.setItem(`examresult.${app.course}`, JSON.stringify(rec));
      app.navigate('#/exam/result');
    },
    onExit: () => {},
  }); }
}

function result(app, rec) {
  if (!rec) return h('div', { class: 'card' }, 'No result to show. ', h('a', { href: '#/exam' }, 'Start a simulation'));
  const pct = Math.round(rec.score * 100);
  const chRows = Object.entries(rec.byChapter).sort((a, b) => a[0] - b[0]).map(([chn, v]) => {
    const ch = app.index.chapter.get(parseInt(chn, 10));
    const held = v.c / v.n >= 0.8; const missed = [...new Set(rec.log.filter(l => !l.correct && app.questionOf(l.qid)?.chapter.chapter === parseInt(chn, 10)).map(l => app.questionOf(l.qid).question.concept))];
    return h('div', { class: 'casualty ' + (held ? 'held' : 'broke'), style: { '--ch': ch?.color || 'var(--accent)' } },
      h('span', { class: 'cas-ico' }, icon(held ? 'standard' : 'shieldcrack', { size: 20, tone: held ? 'crimson' : 'iron' })),
      h('div', { class: 'grow' }, h('div', { class: 'row between wrap' }, h('b', null, `Ch ${chn} · ${ch?.title || ''}`), h('span', { class: 'cas-state' }, held ? 'Held' : 'Broke')), h('div', { class: 'bar', style: { height: '8px' } }, h('div', { class: 'bar-fill', style: { width: (v.c / v.n * 100) + '%', background: held ? 'var(--laurel)' : 'var(--pompeian)' } })), h('div', { class: 'tiny muted' }, `${v.c}/${v.n} correct`)),
      missed.length ? h('a', { class: 'btn sm', href: `#/drill/concepts/${missed.join(',')}` }, icon('swords', { size: 12, tone: 'gold' }), ' Drill these') : h('span', { class: 'chip good' }, icon('laurel', { size: 12, tone: 'laurel' }), 'Clean'));
  });
  const missConcepts = [...new Set(rec.misses.map(m => app.questionOf(m)?.question.concept).filter(Boolean))];
  let filter = 'wrong';
  const list = h('div', { class: 'list' });
  const drawList = () => {
    list.innerHTML = '';
    const items = rec.log.filter(l => filter === 'all' || !l.correct);
    if (!items.length) list.appendChild(h('div', { class: 'empty' }, 'No ground lost. A triumph.'));
    for (const l of items) {
      const q = app.questionOf(l.qid)?.question; if (!q) continue; const c = app.conceptOf(q.concept);
      list.appendChild(h('div', { class: 'review-item ' + (l.correct ? 'right' : 'wrong') },
        h('div', { class: 'row wrap small' }, h('span', { class: 'chip ch', style: { '--ch': c.chapter.color } }, `Ch ${c.chapter.chapter}`), h('b', null, c.concept.term), h('span', { class: 'muted' }, l.correct ? icon('check', { size: 14, tone: 'laurel' }) : icon('cross', { size: 14, tone: 'crimson' }))),
        h('p', null, mathText(q.stem)),
        !l.correct ? h('div', { class: 'opt chosen' }, l.chosen === null ? '(no answer)' : `You chose: ${l.chosen}`) : null,
        h('div', { class: 'opt correct' }, `Answer: ${l.answer}`),
        h('p', { class: 'small muted' }, mathText(q.explanation))));
    }
  };
  drawList();
  const seg = h('div', { class: 'seg' }, h('button', { class: 'on', onClick: e => { filter = 'wrong'; seg.querySelectorAll('button').forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); drawList(); } }, `Ground lost (${rec.misses.length})`), h('button', { onClick: e => { filter = 'all'; seg.querySelectorAll('button').forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); drawList(); } }, 'All questions'));
  return h('div', { class: 'runner stack report', style: { gap: '1.2rem' } },
    h('div', { class: 'scroll report-scroll' }, h('div', { class: 'scroll-roller top', 'aria-hidden': 'true' }), h('div', { class: 'scroll-paper' },
    h('div', { class: 'center' },
      h('div', { class: 'eyebrow' }, 'Simulation debrief · battle report'),
      h('div', { class: 'eyebrow' }, rec.reason === 'time' ? 'The sun set on the field' : 'The field is cleared'),
      h('div', { class: 'score-big', style: { color: pct >= 90 ? 'var(--ink-good)' : pct >= 70 ? 'var(--ink-gold)' : 'var(--ink-bad)' } }, `${pct}%`),
      h('p', { class: 'muted' }, `${rec.correct} of ${rec.n} · ${fmtTime(rec.durationSec)}${rec.answered < rec.n ? ` · ${rec.n - rec.answered} unanswered` : ''}`),
      h('p', null, verdict(pct)),
      h('div', { class: 'row wrap mt', style: { justifyContent: 'center' } },
        missConcepts.length ? h('a', { class: 'btn primary big', href: `#/drill/concepts/${missConcepts.join(',')}` }, icon('swords', { size: 16, tone: 'mono' }), ` Retake ${missConcepts.length} lost stronghold${missConcepts.length === 1 ? '' : 's'}`) : null,
        h('a', { class: 'btn', href: '#/exam' }, 'Another simulation'), h('a', { class: 'btn ghost', href: '#/home' }, 'Home'))),
    h('h3', { class: 'mt' }, 'Casualty map'), h('p', { class: 'small muted' }, 'A chapter held when four of five answers were right. Broken chapters link straight to a drill of the concepts that fell.'), h('div', { class: 'stack casualties' }, chRows)), h('div', { class: 'scroll-roller bottom', 'aria-hidden': 'true' })),
    h('div', null, h('div', { class: 'page-head' }, h('h2', null, 'Debrief'), seg), list));
}

function verdict(p) {
  if (p >= 95) return 'That is a perfect-score pace. Keep every pursuit closed and you are there.';
  if (p >= 90) return 'A-range. The misses below are exactly the concepts between you and 100%.';
  if (p >= 80) return 'Strong base. Drill the misses now, while the context is fresh, then re-simulate in a few hours.';
  if (p >= 65) return 'The chapters with low bars above need a Campaign re-run before the next simulation.';
  return 'Go back to Campaign for the weakest chapters: read, then checkpoint. Simulations work best once the basics are Solid.';
}
