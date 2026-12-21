// Smart Drill (adaptive), Weak Spot Hunter, chapter drill, concept-list drill.
import { h } from '../ui.js';
import { icon } from '../icons.js';
import { masteryLevel, dueCount } from '../engine.js';
import { chapterPicker } from './common.js';
import { createRunner, resultCard, missesList } from './runner.js';
import { bankQuestions } from './parts.js';
import { warBriefing } from '../cutscene.js';

export function render(app, params) {
  const [sub, arg] = params;
  if (sub === 'weak') return config(app, { weak: true });
  if (sub === 'chapter') return start(app, { chapters: new Set([parseInt(arg, 10)]), limit: 30, title: `Chapter ${arg} drill` });
  if (sub === 'concepts') {
    const ids = (arg || '').split(',').filter(Boolean);
    return start(app, { concepts: new Set(ids), limit: Math.max(12, ids.length * 4), title: 'Retake the lost ground', weak: false, pursuitFirst: true });
  }
  if (sub === 'part') {   // one part of a weighted paper (pack.parts)
    const part = (app.pack.parts || []).find(x => x.key === arg); if (!part) return config(app, {});
    return start(app, { chapters: new Set(part.chapters), limit: 30, title: part.title });
  }
  if (sub === 'bank') return bank(app, arg === 'textbook' ? 'textbook' : 'official', params[2]);
  if (sub === 'go') return start(app, loadCfg(app) || {}, true);
  return config(app, {});
}

/** The remembered drill setup for this course on this device (chapters, topics, filter, goal). */
function loadCfg(app) { try { return JSON.parse(localStorage.getItem(`imperium.drillcfg.${app.course}`) || sessionStorage.getItem(`drillcfg.${app.course}`) || 'null'); } catch { return null; } }
function saveCfg(app, cfg) { try { localStorage.setItem(`imperium.drillcfg.${app.course}`, JSON.stringify(cfg)); sessionStorage.setItem(`drillcfg.${app.course}`, JSON.stringify(cfg)); } catch { /* ignore */ } }

function config(app, { weak }) {
  const saved = loadCfg(app);
  const selected = new Set(saved && saved.chapterList ? saved.chapterList : app.content.chapters.map(c => c.chapter));
  const topics = new Set(saved && saved.topicList ? saved.topicList : []); // empty = every topic of the chosen chapters
  let goal = saved?.limit ?? 30;
  let mode = weak ? 'weak' : (saved?.mode || 'drill');
  const due = dueCount(app.content, app.state);
  const now = Date.now();
  /** Concepts in the current selection, split by status. */
  const tally = () => {
    const out = { all: 0, unknown: 0, weak: 0, pursuits: 0, questions: 0 };
    for (const ch of app.content.chapters) {
      if (!selected.has(ch.chapter)) continue;
      for (const t of ch.topics) {
        if (topics.size && !topics.has(t.id)) continue;
        for (const cid of t.concepts) {
          const cs = app.state.concepts[cid]; out.all++;
          if (!cs || !cs.a?.length) out.unknown++;
          else if (masteryLevel(cs) < 3 || cs.pursuit) out.weak++;
          if (cs?.pursuit) out.pursuits++;
          if (mode === 'unknown' && cs && cs.a?.length) continue;
          if (mode === 'weak' && cs && masteryLevel(cs) >= 3 && !cs.pursuit) continue;
          out.questions += ch.questions.filter(q => q.concept === cid).length;
        }
      }
    }
    return out;
  };
  const countEl = h('div', { class: 'row wrap drill-count' });
  const drawCount = () => {
    const t = tally(); const n = mode === 'unknown' ? t.unknown : mode === 'weak' ? t.weak : t.all;
    countEl.replaceChildren(h('span', { class: 'chip' + (n ? '' : ' bad') }, `${n} concept${n === 1 ? '' : 's'} match`), h('span', { class: 'chip' }, `${t.questions} questions`), h('span', { class: 'chip bad' }, `${t.pursuits} pursuits open`), h('span', { class: 'chip warn' }, `${due} due for review`), h('span', { class: 'chip' }, `${t.unknown} unknown · ${t.weak} weak`));
    goBtn.disabled = !n;
  };
  const goalSeg = h('div', { class: 'seg' }, [15, 30, 60, 0].map(n => h('button', { class: goal === n ? 'on' : '', onClick: e => { goal = n; goalSeg.querySelectorAll('button').forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); } }, n ? `${n} Q` : 'Endless')));
  const modeBtn = (key, ico, label, title) => h('button', { class: mode === key ? 'on' : '', title, onClick: e => { mode = key; modeSeg.querySelectorAll('button').forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); drawCount(); } }, icon(ico, { size: 16, tone: 'mono' }), ' ' + label);
  const modeSeg = h('div', { class: 'seg' },
    modeBtn('unknown', 'pilum', 'Unknown', 'Concepts you have never answered'),
    modeBtn('weak', 'scutum', 'Weak', 'Below Solid, or under pursuit'),
    modeBtn('drill', 'swords', 'All', 'Everything, interleaved; the engine picks'));
  // topic filter: chips per topic of the selected chapters
  const topicBox = h('div', { class: 'topic-picker' });
  const drawTopics = () => {
    topicBox.innerHTML = '';
    for (const ch of app.content.chapters) {
      if (!selected.has(ch.chapter)) continue;
      const row = h('div', { class: 'topic-row' }, h('span', { class: 'tiny muted' }, `Ch ${ch.chapter}`));
      for (const t of ch.topics) row.appendChild(h('button', { class: 'chip' + (topics.has(t.id) ? ' ch' : ''), type: 'button', style: { '--ch': ch.color }, onClick: e => { if (topics.has(t.id)) topics.delete(t.id); else topics.add(t.id); e.currentTarget.classList.toggle('ch', topics.has(t.id)); drawCount(); } }, t.title));
      topicBox.appendChild(row);
    }
    for (const tid of [...topics]) if (![...selected].some(n => app.index.chapter.get(n)?.topics.some(t => t.id === tid))) topics.delete(tid);
  };
  const goBtn = h('button', { class: 'btn primary big', onClick: () => {
    if (!selected.size) { app.toast('Pick at least one chapter', 'bad'); return; }
    const concepts = topics.size ? [...topics].flatMap(tid => app.index.topic.get(tid)?.topic.concepts || []) : null;
    saveCfg(app, { chapterList: [...selected], topicList: [...topics], limit: goal || null, mode, concepts });
    app.navigate('#/drill/go');
  } }, 'March out');
  const picker = chapterPicker(app, selected, () => { drawTopics(); drawCount(); });
  // a paper weighted by part: one tap selects a part's chapters
  const presets = app.pack.parts ? h('div', { class: 'field' }, h('label', null, 'Part of the paper'), h('div', { class: 'row wrap' }, app.pack.parts.map(part => h('button', { class: 'chip', type: 'button', onClick: () => { selected.clear(); part.chapters.forEach(n => { if (app.index.chapter.get(n)) selected.add(n); }); topics.clear(); picker.redraw(); drawTopics(); drawCount(); } }, `${part.title} · ${Math.round(part.share * 100)}%`)))) : null;
  drawTopics(); drawCount();
  // "Show the concept card before new concepts": off by default in every mode, remembered with this course.
  const s = app.state.settings;
  const introSwitch = h('button', { class: 'switch' + (s.introCard === true ? ' on' : ''), type: 'button', role: 'switch', 'aria-checked': String(s.introCard === true), 'aria-label': 'Show the concept card before new concepts',
    onClick: () => { s.introCard = s.introCard !== true; introSwitch.classList.toggle('on', s.introCard); introSwitch.setAttribute('aria-checked', String(s.introCard)); app.store.save(); } });
  const introRow = h('div', { class: 'toggle intro-toggle' }, h('div', null, h('div', { style: { fontWeight: 700 } }, 'Show the concept card before new concepts'), h('div', { class: 'small muted' }, 'Off: straight to the question. After a miss, the feedback offers \u201cOpen the scroll\u201d (S) instead.')), introSwitch);
  return h('div', { class: 'runner' },
    h('div', { class: 'page-head' }, h('div', null, h('h1', null, weak ? 'Weak Spot Hunter' : 'Smart Drill'), h('p', null, 'The engine picks the ground: open pursuits first, then concepts due for review, then weak and fresh ones, interleaved across the chapters. Lose one and it is contested three more times from different angles.'))),
    h('div', { class: 'card stack' },
      countEl,
      presets,
      h('div', { class: 'field' }, h('label', null, 'Chapters'), picker),
      h('div', { class: 'field' }, h('label', null, 'Topics (none selected = all)'), topicBox),
      h('div', { class: 'row wrap' }, h('div', { class: 'field' }, h('label', null, 'Which concepts'), modeSeg), h('div', { class: 'field' }, h('label', null, 'Session goal'), goalSeg)),
      introRow,
      goBtn,
      h('p', { class: 'tiny muted' }, 'Keyboard: 1–5 to answer, Enter to continue, S opens the scroll after a miss; typed answers accept $, commas and %. Your choices are remembered.')));
}

function start(app, cfg, fromSession) {
  const chapters = cfg.chapters || (cfg.chapterList ? new Set(cfg.chapterList) : null);
  const mode = cfg.mode || (cfg.weak ? 'weak' : 'drill');
  if (!cfg.concepts && Array.isArray(cfg.conceptsList)) cfg.concepts = new Set(cfg.conceptsList);
  if (Array.isArray(cfg.concepts)) cfg.concepts = new Set(cfg.concepts);
  const host = h('div');
  const introduced = new Set();
  let runner = null;
  warBriefing(app, { kind: mode === 'weak' ? 'weak' : 'drill', cta: 'Take command' }).then(() => { if (host.dead) return; runner = build(); host.appendChild(runner); });
  host.cleanup = () => { host.dead = true; runner && runner.cleanup && runner.cleanup(); };
  return host;
  function build() { return createRunner(app, {
    title: cfg.title || (mode === 'weak' ? 'Weak Spot Hunter' : mode === 'unknown' ? 'Fresh ground' : 'Smart Drill'), subtitle: (chapters && chapters.size < app.content.chapters.length ? `Chapters ${[...chapters].sort((a, b) => a - b).join(', ')}` : 'All chapters, interleaved') + (mode === 'unknown' ? ' · unknown concepts only' : mode === 'weak' ? ' · weak concepts only' : ''),
    mode, chapters, concepts: cfg.concepts || null, limit: cfg.limit || null, feedback: 'immediate',
    pickOpts: { excludeMastered: mode === 'drill' && !cfg.concepts },
    // Only when the player switched it on, and only for a concept they have never answered (once per session).
    introCard: app.state.settings.introCard === true ? cid => { if (introduced.has(cid)) return false; const cs = app.state.concepts[cid]; if (cs && cs.a && cs.a.length) return false; introduced.add(cid); return true; } : null,
    onFinish: (sum, reason) => {
      host.innerHTML = '';
      host.append(resultCard(app, reason === 'exhausted' ? 'No ground left to contest right now' : 'Drill complete', sum,
        h('div', { class: 'stack mt' },
          reason === 'exhausted' ? h('p', { class: 'muted' }, 'Everything in this selection is mastered or resting until its next review. Return after a break, or widen the chapter selection.') : null,
          h('div', { class: 'row wrap', style: { justifyContent: 'center' } },
            h('a', { class: 'btn primary', href: fromSession ? '#/drill/go' : location.hash }, 'March again'),
            h('a', { class: 'btn ghost', href: '#/drill' }, 'Change orders'),
            h('a', { class: 'btn ghost', href: '#/home' }, 'Home')))),
      sum.log.some(l => !l.correct) ? h('div', { class: 'mt' }, h('h3', { class: 'mb' }, `Ground lost (${sum.log.filter(l => !l.correct).length})`), missesList(app, sum.log)) : null);
    },
  }); }
}

/** The question banks: every official practice question, or every question modelled on a textbook problem, in the
 *  paper's own order. Fixed list, immediate feedback, each answer graded through the same engine as any drill.
 *  #/drill/bank/official, #/drill/bank/textbook, optionally /<chapter> or /new (only the ones never answered). */
const rightLast = rec => !!(rec && rec.lastCorrect && rec.lastCorrect >= rec.last);   // the most recent answer was right
function bank(app, kind, arg) {
  const all = bankQuestions(app, kind);
  const chapterOf = q => app.conceptOf(q.concept).chapter.chapter;
  const refKey = q => String(q.ref || '').replace(/\d+/g, d => d.padStart(4, '0'));
  if (arg === undefined) {
    const label = kind === 'official' ? 'Official practice questions' : 'Textbook problems';
    const seen = qs => qs.filter(q => app.state.questions[q.id]).length;
    const right = qs => qs.filter(q => rightLast(app.state.questions[q.id])).length;
    const rows = app.content.chapters.map(ch => ({ ch, qs: all.filter(q => chapterOf(q) === ch.chapter) })).filter(r => r.qs.length);
    const order = app.pack.order || rows.map(r => r.ch.chapter); rows.sort((a, b) => order.indexOf(a.ch.chapter) - order.indexOf(b.ch.chapter));
    const fresh = all.filter(q => !app.state.questions[q.id]).length;
    return h('div', { class: 'runner' },
      h('div', { class: 'page-head' }, h('div', null, h('h1', null, label), h('p', null, kind === 'official'
        ? 'The questions from the professor’s practice papers, with the official answers. The closest thing to the real paper: do every one, then redo the ones you missed.'
        : 'Problems modelled on the end-of-chapter questions the course outline recommends: same skill and layout, fresh wording and numbers, full worked solutions.'))),
      h('div', { class: 'card stack' },
        h('div', { class: 'row wrap' }, h('span', { class: 'chip' }, `${all.length} questions`), h('span', { class: 'chip' }, `${seen(all)} answered`), h('span', { class: 'chip good' }, `${right(all)} right last time`)),
        h('div', { class: 'row wrap' },
          h('a', { class: 'btn primary', href: `#/drill/bank/${kind}/all` }, 'Start from the top'),
          fresh ? h('a', { class: 'btn', href: `#/drill/bank/${kind}/new` }, `Only the ${fresh} not yet answered`) : null,
          seen(all) - right(all) > 0 ? h('a', { class: 'btn', href: `#/drill/bank/${kind}/missed` }, `Redo the ${seen(all) - right(all)} missed`) : null),
        h('div', { class: 'list' }, rows.map(r => h('div', { class: 'li' },
          h('span', { class: 'ico' }, icon(app.chapterIcon(r.ch.chapter), { size: 22, tone: 'gold' })),
          h('div', { class: 'grow' }, h('div', { class: 't' }, `Chapter ${r.ch.chapter} · ${r.ch.title}`), h('div', { class: 's' }, `${r.qs.length} questions · ${seen(r.qs)} answered · ${right(r.qs)} right last time`)),
          h('a', { class: 'btn sm', href: `#/drill/bank/${kind}/${r.ch.chapter}`, 'aria-label': `Open the Chapter ${r.ch.chapter} questions` }, 'Open'))))),
      h('p', { class: 'tiny muted' }, h('a', { href: '#/home' }, 'Back to the camp')));
  }
  let qs = all;
  if (arg === 'new') qs = all.filter(q => !app.state.questions[q.id]);
  else if (arg === 'missed') qs = all.filter(q => app.state.questions[q.id] && !rightLast(app.state.questions[q.id]));
  else if (arg !== 'all') { const n = parseInt(arg, 10); qs = all.filter(q => chapterOf(q) === n); }
  const order = app.pack.order || [];
  qs = qs.slice().sort((a, b) => (order.indexOf(chapterOf(a)) - order.indexOf(chapterOf(b))) || refKey(a).localeCompare(refKey(b)) || a.id.localeCompare(b.id));
  if (!qs.length) return h('div', { class: 'runner' }, h('div', { class: 'card stack center' }, h('h2', null, 'Nothing left in this list'), h('a', { class: 'btn primary', href: `#/drill/bank/${kind}` }, 'Back to the bank')));
  const host = h('div'); let runner = null;
  const title = kind === 'official' ? 'Official practice questions' : 'Textbook problems';
  runner = createRunner(app, { title, subtitle: `${qs.length} questions in the paper’s order`, mode: 'drill', questions: qs, feedback: 'immediate', limit: qs.length,
    onFinish: (sum) => {
      host.innerHTML = '';
      host.append(resultCard(app, `${title}: done`, sum, h('div', { class: 'row wrap mt', style: { justifyContent: 'center' } }, h('a', { class: 'btn primary', href: `#/drill/bank/${kind}` }, 'Back to the bank'), h('a', { class: 'btn ghost', href: '#/home' }, 'Home'))),
        sum.log.some(l => !l.correct) ? h('div', { class: 'mt' }, h('h3', { class: 'mb' }, `Ground lost (${sum.log.filter(l => !l.correct).length})`), missesList(app, sum.log)) : null);
    } });
  host.appendChild(runner);
  host.cleanup = () => { runner && runner.cleanup && runner.cleanup(); };
  return host;
}
