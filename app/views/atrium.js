// The Atrium (V3): the hall you stand in after the gate. No side navigation and no course loaded: your account, one
// hanging banner (vexillum) per campaign, archived campaigns on the trophy shelf, and a dock with the four places
// that belong to the whole profile. It reads the profile and each course's saved state; it never needs app.pack.
// A course's figures come from its pack when that is already in memory, and otherwise from the summary the save
// keeps beside the state (state._derived: readiness, mastered, total). A pack is fetched only to fill a gap.
import { h, clear, modal, cssVars } from '../ui.js';
import { icon } from '../icons.js';
import { art } from '../art.js';
import { COURSES, SUMMARY, loadPack, packIfLoaded, examInfo, courseStatus } from '../courses/index.js';
import { readiness, levelForXp, masteryLevel } from '../engine.js';
import { flag } from '../flags.js';
import { rankBadge, laurelCount } from '../rankui.js';
const titleLine = eq => { const t = eq && eq.lo && eq.lo.title && eq.lo.title.p ? (eq.lo.title.p.text || '') : ''; return t ? h('div', { class: 'v-title a-title' }, t) : null; };
import { legionaryAvatar, equipped } from '../legion.js';
import { getDenarii } from '../cosmetic.js';
import { examDateModal, switchProfile } from './dash.js';
import { placesDock } from './places.js';

const DYES = { pompeii: 'var(--cloth-red)', tyrian: 'var(--cloth-purple)', lapis: 'var(--cloth-blue)', oliva: 'var(--cloth-olive)' };
const fmtInt = n => Number(n || 0).toLocaleString('en-CA');
const fmtDay = t => new Date(t).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });

export function render(app) {
  const p = app.profile;
  const total = app.xp(); const lv = levelForXp(total); const eq = equipped();
  const streak = app.store.streakDays();

  // ---- who you are
  const R = 61; const C = 2 * Math.PI * R;
  const medal = h('div', { class: 'a-medal' },
    flag('mercatus') ? legionaryAvatar(112, eq) : cssVars(h('div', { class: 'v-medal' }, h('div', { class: 'v-well' }, legionaryAvatar(92, eq))), { '--medal': '112px' }),
    h('div', { class: 'a-xpring', 'aria-hidden': 'true', html: `<svg viewBox="0 0 132 132"><circle cx="66" cy="66" r="${R}" class="track"/><circle cx="66" cy="66" r="${R}" class="fill" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - lv.progress)}" transform="rotate(-90 66 66)"/></svg>` }));
  const place = h('b', { class: 'v-num' }, '–');
  const placeItem = h('a', { class: 'v-count', href: '#/rankings', title: 'Your place on this week\'s board' }, icon('laurel', { size: 20, tone: 'gold' }), place, h('span', null, 'this week'));
  const account = h('header', { class: 'a-account v-marble' },
    medal,
    h('div', { class: 'a-who' },
      h('div', { class: 'v-eyebrow' }, 'The Atrium'),
      h('h1', { class: 'a-name' }, p.username), titleLine(eq),
      h('div', { class: 'a-rank' },
        flag('ranks30') ? rankBadge(lv, { size: 34, detail: true, cls: 'a-rankbadge' }) : h('span', { class: 'v-tabula v-cloth tyrian' }, `Rank ${lv.number} · ${lv.title}`),
        h('span', { class: 'a-xp' }, h('b', { class: 'v-num' }, fmtInt(total)), ' XP', lv.next ? h('span', { class: 'a-xp-next' }, `${fmtInt(lv.next.xp - total)} to ${lv.next.title}`) : h('span', { class: 'a-xp-next' }, 'the ladder is climbed'))),
      h('div', { class: 'v-groove', role: 'progressbar', 'aria-label': 'Progress to the next rank', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(lv.progress * 100)) }, h('i', { style: { width: (lv.progress * 100).toFixed(1) + '%' } }))),
    h('div', { class: 'a-purse' },
      h('span', { class: 'v-count', title: 'Denarii: earned by studying, spent in the shop', dataset: { vden: '1' } }, icon('coin', { size: 20, tone: 'gold' }), h('b', { class: 'v-num' }, fmtInt(getDenarii())), h('span', null, 'denarii')), laurelCount(app, 20),
      h('span', { class: 'v-count', title: streak ? `${streak} day streak. Study today to keep the flame.` : 'Answer one question today to light the flame.' }, icon('flame', { size: 20, tone: 'gold' }), h('b', { class: 'v-num' }, String(streak)), h('span', null, streak === 1 ? 'day streak' : 'day streak')),
      placeItem),
    h('nav', { class: 'a-self', 'aria-label': 'Your profile' },
      h('a', { class: 'v-link', href: `#/legion/${p.id}` }, 'Public profile'),
      h('a', { class: 'v-link', href: '#/settings' }, 'Settings'),
      h('button', { class: 'v-link', type: 'button', onClick: () => switchProfile(app) }, 'Switch profile')));
  // my place this week (the board excludes test profiles; a test profile simply has no place)
  if (app.syncer && app.syncer.status !== 'off') {
    app.syncer.leaderboard('week', null, 50).then(rows => { const i = (rows || []).findIndex(r => r.id === p.id); if (i >= 0) { place.textContent = '#' + (i + 1); placeItem.title = `You are ${i + 1} of ${rows.length} this week`; } }).catch(() => { /* the place is a nicety */ });
  }

  // ---- your campaigns
  const hall = h('section', { class: 'a-vexilla', 'aria-label': 'Your campaigns' });
  const shelf = h('section', { class: 'a-shelf', 'aria-label': 'Trophy shelf' });
  const place_ = (c) => {
    const pack = packIfLoaded(c.id); const st = app.store.courseState(c.id);
    return courseStatus(c.id, pack, st);
  };
  const draw = () => {
    clear(hall); clear(shelf);
    // campaigns still to be fought hang first, so the exam that is coming is the first banner on a phone
    const live = COURSES.filter(c => place_(c) !== 'archived').sort((a, b) => (place_(a) === 'active' ? 0 : 1) - (place_(b) === 'active' ? 0 : 1)); const shelved = COURSES.filter(c => place_(c) === 'archived');
    live.forEach((c, i) => hall.appendChild(vexillum(app, c, i, draw)));
    if (shelved.length) { shelf.append(h('div', { class: 'v-eyebrow' }, 'Trophy shelf'), h('div', { class: 'a-shelf-row' }, shelved.map(c => plaque(app, c, draw)))); shelf.hidden = false; } else shelf.hidden = true;
    hall.dataset.count = String(live.length);
  };
  draw();
  // a pack is fetched only when its banner cannot be filled from what is saved (a course never synced, or no exam date yet)
  for (const c of COURSES) if (c.ready && !numbers(app, c)) loadPack(c.id).then(() => { if (hall.isConnected) draw(); }).catch(() => { /* a pack that fails to load keeps its bare banner */ });

  return h('div', { class: 'a-hall' }, account, hall, shelf, placesDock('atrium'));
}

function numbers(app, c) {
  const pack = packIfLoaded(c.id); const st = app.store.courseState(c.id);
  if (!pack) {
    const sum = SUMMARY[c.id]; const exam = examInfo(null, st, Date.now(), c.id);
    const started = !!(st && st.stats && st.stats.answered);
    // an untouched course is all zeros; a played one uses the summary saved beside its state
    const d = started ? st._derived : { readiness: 0, mastered: 0, total: sum && sum.concepts };
    if (!d || !(d.total || (sum && sum.concepts))) return null;
    return { pack: null, st, r: { score: Number(d.readiness) || 0 }, mastered: d.mastered || 0, concepts: d.total || sum.concepts, exam, status: courseStatus(c.id, null, st), started };
  }
  const content = pack.content;
  const r = st ? readiness(content, st) : { score: 0, mastery: 0 };
  let mastered = 0; if (st) for (const ch of content.chapters) for (const k of ch.concepts) if (masteryLevel(st.concepts[k.id]) >= 4) mastered++;
  return { pack, st, r, mastered, concepts: content.stats.concepts, exam: examInfo(pack, st), status: courseStatus(c.id, pack, st), started: !!(st && (st.stats && st.stats.answered)) };
}

/** One campaign as a vexillum: a dyed cloth standard hanging from a bronze crossbar. The whole cloth is the button. */
function vexillum(app, c, i, redraw) {
  const n = numbers(app, c);
  const img = art('banner-' + c.id);
  const R = 25; const C = 2 * Math.PI * R; const score = n ? n.r.score : 0;
  const examLine = !n ? ['Loading…', ''] : n.status === 'complete' ? ['Sat', fmtDay(n.exam.time)]
    : n.exam.days === null ? ['No date', 'set an exam date'] : n.exam.live || n.exam.days <= 0 ? ['Today', 'exam day'] : [String(n.exam.days), n.exam.days === 1 ? 'day to exam' : 'days to exam'];
  const open = () => app.openCourse(c.id, '#/home', cloth);
  const cloth = h('button', { class: 'a-vex-cloth v-focus', type: 'button', onClick: open, 'aria-label': `${c.title}: ${n ? Math.round(score * 100) + ' percent ready. ' : ''}Continue` },
    h('span', { class: 'a-vex-face v-cloth', 'aria-hidden': 'true' }),
    h('span', { class: 'a-vex-art', style: img ? { backgroundImage: `url("${img}")` } : null }, img ? null : icon('aquila', { size: 64, tone: 'gold' })),
    h('span', { class: 'a-vex-title' }, h('span', { class: 'v-eyebrow' }, c.name), h('span', { class: 'a-vex-name' }, c.title), h('span', { class: 'a-vex-sub' }, c.sub)),
    h('span', { class: 'a-vex-stats' },
      h('span', { class: 'a-stat ring' }, h('span', { class: 'a-ring', html: `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="${R}" class="track"/><circle cx="30" cy="30" r="${R}" class="fill" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - score)}" transform="rotate(-90 30 30)"/></svg>` }, h('b', { class: 'v-num' }, n ? Math.round(score * 100) + '%' : '–')), h('i', null, 'ready')),
      h('span', { class: 'a-stat' }, h('b', { class: 'v-num' }, n ? `${n.mastered}` : '–', h('small', null, n ? ` / ${n.concepts}` : '')), h('i', null, 'mastered')),
      h('span', { class: 'a-stat' }, h('b', { class: 'v-num' }, examLine[0]), h('i', null, examLine[1]))),
    h('span', { class: 'v-btn primary a-vex-go' }, n && n.started ? 'Continue' : 'Begin'));
  const tools = h('button', { class: 'a-vex-tools v-focus', type: 'button', title: `${c.title}: exam date and archive`, 'aria-label': `${c.title}: exam date and archive`, onClick: () => campaignTools(app, c, redraw) }, icon('gear', { size: 15, tone: 'mono' }));
  return cssVars(h('article', { class: 'a-vex', dataset: { course: c.id, status: n ? n.status : 'active' } }, h('span', { class: 'a-vex-rod', 'aria-hidden': 'true' }), tools, cloth), { '--vex-dye': DYES[c.dye] || DYES.pompeii, '--i': i });
}

/** An archived campaign: a small marble plaque on the shelf, one tap from play. */
function plaque(app, c, redraw) {
  const n = numbers(app, c);
  return h('div', { class: 'a-plaque v-carrara', dataset: { course: c.id, status: 'archived' } },
    h('div', null, h('b', { class: 'a-plaque-name' }, c.title), h('span', { class: 'a-plaque-sub' }, n ? `${Math.round(n.r.score * 100)}% ready · ${n.mastered}/${n.concepts} mastered` : c.sub)),
    h('button', { class: 'v-btn sm', type: 'button', onClick: () => app.openCourse(c.id, '#/home') }, 'Open'),
    h('button', { class: 'v-link', type: 'button', onClick: () => { app.store.updateCourseSettings(c.id, { status: 'active' }); redraw(); } }, 'Reopen'));
}

function campaignTools(app, c, redraw) {
  modal({ title: c.title, body: h('p', null, 'Move the exam date, or put this campaign on the trophy shelf. An archived campaign keeps everything and can still be played.'),
    actions: [{ label: 'Close', kind: 'ghost' },
      { label: 'Archive', kind: 'ghost', onClick: () => { app.store.updateCourseSettings(c.id, { status: 'archived' }); redraw(); } },
      { label: 'Exam date', kind: 'primary', onClick: () => { loadPack(c.id).then(pack => examDateModal(app, c, pack, redraw)).catch(() => app.toast('The course could not be opened right now', 'bad')); } }] });
}
