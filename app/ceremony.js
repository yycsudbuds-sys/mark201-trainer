// Imperium V3 earned moments: a short full-screen ceremony for something the player has earned. Phase 2 ships the
// rank-up; later phases reuse the same stage for chests, conquests and duel wins.
// Rules: under ten seconds, always skippable (Enter, Space, Escape, a click or a tap), never during a timed exam
// (the caller decides), sound through app.sound so the Sound setting applies, and no movement when Motion is off or
// the device asks for reduced motion (motion.css switches every animation here off).
import { h, cssVars } from './ui.js';
import { icon } from './icons.js';
import { LEVELS } from './engine.js';
import { art } from './art.js';
import { castSays } from './cast.js';
import { flag } from './flags.js';
import { insignia } from './rankui.js';
import { rankReward, TIER_LAURELS } from './economy.js';
import { opensTier, roman } from './ranks.js';

/** The shared stage. `build(stage)` returns the centrepiece; resolves when the player dismisses it. */
export function stage(app, { label, cta = 'Ave', hold = 9000, sounds = [], tap = true }, build) {
  return new Promise(resolve => {
    let done = false;
    const go = h('button', { class: 'btn primary big v-cer-go', type: 'button', onClick: e => { e.stopPropagation(); finish(); } }, cta, ' ', h('span', { class: 'kbd' }, 'Enter'));
    const sky = h('div', { class: 'v-cer-sky', 'aria-hidden': 'true' });
    const img = art('scene-triumph'); if (img) sky.style.backgroundImage = `url("${img}")`;
    const overlay = h('div', { class: 'v-cer', role: 'dialog', 'aria-modal': 'true', 'aria-label': label },
      sky, h('div', { class: 'v-cer-rays', 'aria-hidden': 'true' }), h('div', { class: 'v-cer-in' }, build(), go),
      h('p', { class: 'v-cer-skip' }, 'Enter, Space or a tap moves on'));
    document.body.appendChild(overlay);
    const prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => overlay.classList.add('show'));
    const timers = sounds.map(([name, at]) => setTimeout(() => app.sound && app.sound(name), at));
    const auto = setTimeout(finish, hold);
    function finish() {
      if (done) return; done = true; clearTimeout(auto); timers.forEach(clearTimeout);
      document.removeEventListener('keydown', onKey, true); window.removeEventListener('hashchange', finish);
      document.body.style.overflow = prevOverflow; overlay.classList.remove('show'); overlay.classList.add('leave');
      setTimeout(() => overlay.remove(), 320); resolve();
    }
    function onKey(e) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); } }
    document.addEventListener('keydown', onKey, true); window.addEventListener('hashchange', finish);
    if (tap) overlay.addEventListener('click', finish);   // a long ceremony (the Reform) is not dismissed by a stray tap
    setTimeout(() => go.focus({ preventScroll: true }), 60);
  });
}

/** A promotion: the purple drops, the phalera is struck, the Censor enters the name in the rolls. */
export function rankUp(app, level) {
  if (level && level.rank) return rankUpThirty(app, level);
  const n = LEVELS.findIndex(l => l.title === level.title) + 1;
  const next = LEVELS[n] || null;
  return stage(app, { label: `Promotion to ${level.title}`, sounds: [['promotion', 0], ['seal', 620], ['coins', 1500]] }, () => h('div', { class: 'v-cer-piece' },
    h('div', { class: 'v-cer-banner v-cloth tyrian' },
      h('span', { class: 'v-eyebrow' }, `Promotion · rank ${n} of ${LEVELS.length}`),
      cssVars(h('span', { class: 'v-medal v-cer-medal' }, h('span', { class: 'v-well' }, icon('laurel', { size: 64, tone: 'gold' }))), { '--medal': '132px' }),
      h('h2', { class: 'v-cer-title' }, level.title),
      h('p', { class: 'v-cer-sub' }, 'By the Senate’s decree and the legion’s acclaim')),
    castSays('censor', `${app.state.name}, entered in the rolls as ${level.title}. ${next ? `${next.title} is earned the same way: hold your ground, answer true.` : 'There is no rank above this one. Rome is yours.'}`, { size: 64, cls: 'v-plate v-marble v-cer-say' })));
}

/** A promotion on the ladder of thirty: the insignia is struck, and the rank pays. `lv` is what levelForXp returns. */
function rankUpThirty(app, lv) {
  const tier = !lv.triumphs && opensTier(lv.rank); const pays = rankReward(lv.number);
  const name = (app.state && app.state.name) || (app.profile && app.profile.username) || 'Legionary';
  return stage(app, { label: `Promotion to ${lv.label}`, sounds: [['promotion', 0], ['seal', 620], ['coins', 1500]] }, () => h('div', { class: 'v-cer-piece' },
    h('div', { class: 'v-cer-banner v-cloth tyrian' },
      h('span', { class: 'v-eyebrow' }, lv.triumphs ? `Triumph ${roman(lv.triumphs)}` : `Promotion · rank ${lv.rank} of 30`),
      cssVars(h('span', { class: 'v-medal v-cer-medal' }, h('span', { class: 'v-well' }, insignia(lv.number, 96, { title: false }))), { '--medal': '132px' }),
      cssVars(h('h2', { class: 'v-cer-title' }, lv.title), { '--len': Math.max(...String(lv.title).split(/\s+/).map(w => w.length)) }),   // the longest word sets the type size, so a long rank fits the cloth
      h('p', { class: 'v-cer-sub' }, tier ? `You enter the ${lv.tier.name}` : 'By the Senate’s decree and the legion’s acclaim'),
      flag('wallet') ? h('ul', { class: 'v-cer-pay', 'aria-label': 'This rank pays' },
        h('li', null, icon('coin', { size: 18, tone: 'gold' }), `+${pays.toLocaleString('en-CA')} denarii`),
        tier ? h('li', null, icon('laurel', { size: 18, tone: 'gold' }), `+${TIER_LAURELS} laurels`) : null) : null),
    castSays('censor', `${name}, entered in the rolls as ${lv.label}. ${lv.next.title} is earned the same way: hold your ground, answer true.`, { size: 64, cls: 'v-plate v-marble v-cer-say' })));
}
