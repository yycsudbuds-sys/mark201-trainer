// The named cast (V3): four people who speak for the game. Each has a portrait (a painted file from app/art when
// there is one, a drawn bust otherwise) and short lines for the places where they stand.
//   the Legatus         your commander and mentor: the camp, battle results
//   the Quartermaster   keeper of the stores: the shop
//   the Lanista         master of the arena: duels
//   the Censor          keeper of the rolls: rankings and public records
// A line is flavour only. Nothing a character says changes a score, a schedule or a reward.
import { h, cssVars } from './ui.js';
import { art } from './art.js';

export const CAST = {
  legatus: { name: 'The Legatus', role: 'Your commander', art: 'portrait-legatus' },
  quartermaster: { name: 'The Quartermaster', role: 'Keeper of the stores', art: 'portrait-quartermaster' },
  lanista: { name: 'The Lanista', role: 'Master of the arena', art: 'portrait-lanista' },
  censor: { name: 'The Censor', role: 'Keeper of the rolls', art: 'portrait-censor' },
};

const LINES = {
  legatus: {
    fresh: ['A legion is built one soldier at a time. Begin with the first chapter and I will show you the ground.', 'No ground is held yet. Read the first lesson, then take its checkpoint.'],
    pursuit: ['Ground was lost and not yet retaken. Clear your pursuits before anything else.', 'The enemy holds what you missed. Take it back while the lesson is fresh.'],
    due: ['Old ground needs a patrol. Your reviews are due: walk them before they fade.', 'What you learned last week is slipping. A short drill holds it.'],
    steady: ['The line is holding. Push into new ground, or sharpen what is weak.', 'Good order in the ranks. One more drill today and the camp sleeps well.'],
    ready: ['The legion is ready for battle. Run a full simulation and see how it stands.', 'You are close. Test the whole line under exam conditions.'],
    examSoon: ['The battle is near. Simulations first, then the weak spots they expose.', 'Days, not weeks. Fight the full simulation and drill only what it finds.'],
    complete: ['This campaign is fought. The ground stays yours: drill it whenever you like.'],
  },
  quartermaster: {
    open: ['Everything here is for show, legionary. It will not win you a battle, but you will look the part.', 'Coin earned in the field spends here. Crests, cloaks, standards. None of it changes a score.'],
    poor: ['The purse is light. Denarii come from answers on new, weak and due ground. Go and earn some.'],
    bought: ['A fine choice. Wear it well.', 'Marked in the ledger. It is yours on every device.'],
  },
  lanista: {
    closed: ['The sand is still being raked. When the arena opens you will face a friend on the same questions, and the crowd will decide nothing: the answers will.', 'Not yet, fighter. Train in your campaigns. The arena opens in a later season.'],
  },
  censor: {
    rolls: ['The rolls record what was done, not what was promised. Study, and your name climbs.', 'Every name here earned its place with answers. So will yours.'],
    record: ['This is the public record. It shows the work and nothing else.'],
    empty: ['The rolls are empty for now. Be the first name on them.'],
    orbis: ['The map of the world is still with the surveyors. Provinces open in a later season.'],
  },
};

/** One of a character's lines for a situation. The same day always gives the same line, so it does not flicker. */
export function castLine(id, key) {
  const set = (LINES[id] && LINES[id][key]) || []; if (!set.length) return '';
  const d = new Date(); const n = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  return set[n % set.length];
}

const SKIN = '#C99872'; const SKIN_D = '#8E5E40';
const bust = (inner, cloth, cloth2) => `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="cb-sh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient></defs>
<path d="M8 100C10 78 28 68 50 67C72 68 90 78 92 100Z" fill="${cloth}"/><path d="M8 100C10 78 28 68 50 67L50 100Z" fill="${cloth2}" opacity=".55"/>
<rect x="43" y="56" width="14" height="14" rx="5" fill="${SKIN_D}"/><ellipse cx="50" cy="42" rx="15.5" ry="18.5" fill="${SKIN}"/>
<path d="M36 44Q35 60 50 61Q65 60 64 44Q60 54 50 55Q40 54 36 44Z" fill="${SKIN_D}" opacity=".35"/>
<ellipse cx="43.5" cy="41" rx="2" ry="1.5" fill="#2A1A10"/><ellipse cx="56.5" cy="41" rx="2" ry="1.5" fill="#2A1A10"/><path d="M40 37.5q3.5-2 7 0M53 37.5q3.5-2 7 0" stroke="#3A2414" stroke-width="1.6" fill="none" stroke-linecap="round"/>
<path d="M50 42v6l-2.5 2" stroke="${SKIN_D}" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M45 53.5q5 2 10 0" stroke="#5A2C1C" stroke-width="1.5" fill="none" stroke-linecap="round"/>
${inner}<rect width="100" height="100" fill="url(#cb-sh)"/></svg>`;
const DRAWN = {
  legatus: () => bust(`<path d="M33 40C32 22 41 15 50 15C59 15 68 22 67 40L63 33H37Z" fill="#C9A227"/><path d="M34 40l-2 14q4 2 6-2l1-14ZM66 40l2 14q-4 2-6-2l-1-14Z" fill="#A8852A"/><path d="M36 33h28" stroke="#6B4B12" stroke-width="2"/>
<path d="M24 20Q50-2 76 20Q64 12 50 12Q36 12 24 20Z" fill="#8B1E1E"/><path d="M27 19Q50 2 73 19" stroke="#C04A3C" stroke-width="1.5" fill="none"/><circle cx="50" cy="74" r="4" fill="#C9A227"/>`, '#7A1C18', '#A8322A'),
  quartermaster: () => bust(`<path d="M35 36Q34 24 44 23Q39 28 39 34ZM65 36Q66 24 56 23Q61 28 61 34Z" fill="#6B5A48"/><path d="M36 50q14 12 28 0q-2 12-14 12q-12 0-14-12Z" fill="#6B5A48" opacity=".8"/>
<path d="M30 100V80q20 8 40 0v20Z" fill="#8B6B3A"/><path d="M34 82q16 6 32 0" stroke="#5A4020" stroke-width="2" fill="none"/><rect x="62" y="20" width="3" height="16" rx="1.5" transform="rotate(24 62 20)" fill="#D9C69A"/>`, '#5A4630', '#7A6244'),
  lanista: () => bust(`<path d="M35.5 36Q36 24 50 23.5Q64 24 64.5 36Q58 29 50 29Q42 29 35.5 36Z" fill="#4A3424" opacity=".55"/><path d="M58 30l5 14" stroke="#7A3A2A" stroke-width="1.6" stroke-linecap="round"/>
<path d="M38 50q12 10 24 0q-1 9-12 10q-11-1-12-10Z" fill="#3A281A" opacity=".55"/><path d="M14 96L70 70l6 6L24 100Z" fill="#3B2A17"/><circle cx="48" cy="82" r="4.5" fill="#A8742E" stroke="#3B2A17" stroke-width="1.5"/>`, '#4A3A2C', '#6A5440'),
  censor: () => bust(`<path d="M34 38Q32 20 50 19Q68 20 66 38Q62 27 50 27Q38 27 34 38Z" fill="#E8E2D6"/>
<path d="M33 30q3-7 9-9M67 30q-3-7-9-9M36 26q5-6 11-6M64 26q-5-6-11-6" stroke="#5C6B32" stroke-width="3.2" fill="none" stroke-linecap="round"/><circle cx="50" cy="19.5" r="2.4" fill="#C9A227"/>
<path d="M62 68Q78 76 80 100H66Q66 82 58 72Z" fill="#5A1F4B"/>`, '#E4DCCB', '#FFFFFF'),
};

/** A character's portrait in a bronze medallion. */
export function castPortrait(id, size = 64) {
  const c = CAST[id]; if (!c) return null;
  const url = art(c.art);
  const well = h('span', { class: 'v-well' });
  if (url) { well.style.backgroundImage = `url("${url}")`; well.style.backgroundSize = 'cover'; well.style.backgroundPosition = '50% 20%'; }
  else well.innerHTML = (DRAWN[id] || DRAWN.legatus)();
  return cssVars(h('span', { class: 'v-medal v-cast-medal', title: c.name }, well), { '--medal': size + 'px' });
}

/** A character speaking: portrait, name and one line. `text` may be a key of their lines or the sentence itself. */
export function castSays(id, text, { size = 64, cls = '' } = {}) {
  const c = CAST[id]; if (!c) return null;
  const line = (LINES[id] && LINES[id][text]) ? castLine(id, text) : text;
  return h('div', { class: 'v-cast ' + cls, dataset: { cast: id } }, castPortrait(id, size), h('p', null, h('b', null, c.name), line));
}
