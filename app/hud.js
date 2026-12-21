// The course HUD (V3): what floats over the world while you are inside a course. A gate back to the Atrium, your
// medallion with rank and an XP ring, and three counters (time to the exam, streak, denarii). Nothing here repeats
// what the page below already shows.
import { h, cssVars } from './ui.js';
import { icon } from './icons.js';
import { levelForXp } from './engine.js';
import { legionaryAvatar } from './legion.js';
import { getDenarii } from './cosmetic.js';
import { examInfo, courseStatus } from './courses/index.js';
import { flag } from './flags.js';
import { insignia, laurelCount } from './rankui.js';

const fmtInt = n => Number(n || 0).toLocaleString('en-CA');

function countdown(app) {
  const info = examInfo(app.pack, app.state);
  if (!info.iso || info.passed || courseStatus(app.course, app.pack, app.state) !== 'active') return null;
  const b = h('b', { class: 'v-num' }); const word = h('span', null, 'to exam');
  const el = h('a', { class: 'v-count', href: '#/settings', dataset: { exam: '1' }, title: 'Time to the exam (change the date in Settings)' }, icon('waterclock', { size: 18, tone: 'gold' }), b, word);
  const tick = () => {
    const d = info.time - Date.now();
    if (d <= 0) { b.textContent = 'Today'; word.textContent = 'exam day'; el.classList.add('urgent'); return; }
    const hrs = d / 3600000;
    b.textContent = hrs >= 48 ? `${Math.floor(hrs / 24)}d ${Math.floor(hrs % 24)}h` : hrs >= 1 ? `${Math.floor(hrs)}h ${Math.floor((d % 3600000) / 60000)}m` : `${Math.max(1, Math.floor(d / 60000))}m`;
    el.classList.toggle('urgent', hrs < 24);
  };
  tick(); const id = setInterval(() => { if (!el.isConnected) { clearInterval(id); return; } tick(); }, 30000);
  return el;
}

/** Fill the top bar. `extra` are the small tools main.js owns (save status, volume). */
export function renderHud(app, host, extra = []) {
  const total = app.xp(); const lv = levelForXp(total); const streak = app.store.streakDays();
  const R = 26; const C = 2 * Math.PI * R;
  const me = h('a', { class: 'v-hud-me v-focus', href: '#/atrium', title: 'Back to the Atrium' },
    h('span', { class: 'v-hud-medal' },
      flag('mercatus') ? legionaryAvatar(46) : cssVars(h('span', { class: 'v-medal' }, h('span', { class: 'v-well' }, legionaryAvatar(36))), { '--medal': '46px' }),
      h('span', { class: 'v-hud-ring', 'aria-hidden': 'true', html: `<svg viewBox="0 0 58 58"><circle cx="29" cy="29" r="${R}" class="track"/><circle cx="29" cy="29" r="${R}" class="fill" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - lv.progress)}" transform="rotate(-90 29 29)"/></svg>` }), flag('ranks30') ? insignia(lv.number, 24) : null),
    h('span', { class: 'v-hud-who' },
      h('b', null, app.profile.username),
      h('span', { class: 'v-hud-rank' }, flag('ranks30') ? insignia(lv.number, 20, { title: false }) : null, `${lv.title} · `, h('span', { class: 'v-num' }, fmtInt(total)), ' XP')));
  host.append(
    h('div', { class: 'v-hud-left' }, h('a', { class: 'v-gate v-btn sm', href: '#/atrium', title: 'Back to the Atrium' }, icon('gate', { size: 16, tone: 'mono' }), h('span', null, 'Atrium')), me),
    h('div', { class: 'v-hud-right' },
      countdown(app),
      h('span', { class: 'v-count', title: streak ? `${streak} day streak. Study today to keep the flame.` : 'Answer one question today to light the flame.' }, icon('flame', { size: 18, tone: 'gold' }), h('b', { class: 'v-num' }, String(streak)), h('span', null, 'streak')),
      h('span', { class: 'v-count', title: 'Denarii: earned by studying, spent in the shop', dataset: { vden: '1' } }, icon('coin', { size: 18, tone: 'gold' }), h('b', { class: 'v-num' }, fmtInt(getDenarii())), h('span', null, 'denarii')), laurelCount(app),
      h('span', { class: 'v-hud-tools' }, extra)));
}

/** Counters tick over when coin is earned or spent (main.js calls this from its 'denarii' event). */
export function bumpDenarii(after) {
  document.querySelectorAll('[data-vden]').forEach(c => { const b = c.querySelector('b'); if (!b) return; b.textContent = fmtInt(after); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); });
}
