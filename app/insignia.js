// Rank insignia (V3 Phase 3): drawn badges, never text pills. One device per tier, each with its own silhouette so the
// tier reads at 20px, and a count of 1 to 5 worked into it so the five ranks of a tier are told apart at 32px:
//   Recruits     iron phalera, a plain soldier's disc; polished studs laid out like the pips of a die
//   Principales  bronze signum: spear point, crossbar with ribbons, and a stack of discs (the discs are the count)
//   Centurions   silver helmet under a red transverse crest, the vitis vine staff behind; studs on the brow band
//   Officers     gold muscle cuirass with the officer's knotted sash; silver phalerae on the chest
//   Magistrates  crossed fasces in gold and purple; gold studs on a purple roundel at the crossing
//   Rulers       gold laurel wreath round a purple field; gold stars; Augustus adds the eagle
// After Augustus the Triumph count is a Roman numeral on a tabula ansata under the wreath. The numerals are drawn as
// strokes (no font needed, crisp at 32px) and squeezed to fit; a numeral too long for the plaque falls back to figures.
// Pure strings, no DOM, so node can test every rank. Light from the upper left, as in app/avatar.js. The palette comes
// from each tier's `metal` in app/ranks.js; the device from the tier's place on the ladder.
import { RANKS, TIERS, TOP_RANK, roman } from './ranks.js';

let uid = 0;
const INK = '#1A120B';
/** [light, mid, dark] per material. */
const METAL = {
  iron: ['#C4C8CE', '#7F848D', '#3A3E46'], steel: ['#F6F7F9', '#B9BEC6', '#4E535C'], bronze: ['#F0CB86', '#B4843C', '#5E3F16'],
  silver: ['#FAFBFC', '#C2C7CF', '#686D76'], gold: ['#FFEBA8', '#DDAD2A', '#7A5A0E'], purple: ['#B65A98', '#6E0644', '#2E0119'],
  red: ['#D65A48', '#A02622', '#4E0F0F'], wood: ['#A27C50', '#6B4B2A', '#33240F'], leather: ['#7A5A3A', '#46301A', '#1E140A'],
};
/** What each tier metal means for the drawing: main metal, stud metal, accent cloth, enamel field. */
const PALETTES = {
  iron: { main: 'iron', stud: 'steel', accent: 'red', field: 'iron' },
  bronze: { main: 'bronze', stud: 'bronze', accent: 'red', field: 'bronze' },
  silver: { main: 'silver', stud: 'steel', accent: 'red', field: 'leather' },
  gold: { main: 'gold', stud: 'steel', accent: 'red', field: 'leather' },
  purple: { main: 'gold', stud: 'gold', accent: 'purple', field: 'purple' },
  laurel: { main: 'gold', stud: 'gold', accent: 'purple', field: 'purple' },
};
const f = v => +(+v).toFixed(2);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rad = d => (d * Math.PI) / 180;
const pt = (cx, cy, r, deg) => [cx + Math.cos(rad(deg)) * r, cy + Math.sin(rad(deg)) * r];
function arc(cx, cy, r, a0, a1) {
  const [x0, y0] = pt(cx, cy, r, a0), [x1, y1] = pt(cx, cy, r, a1);
  return `M ${f(x0)} ${f(y0)} A ${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${f(x1)} ${f(y1)}`;
}
function starPath(x, y, r) { let d = ''; for (let i = 0; i < 10; i++) { const [px, py] = pt(x, y, i % 2 ? r * 0.46 : r, -90 + i * 36); d += `${i ? 'L' : 'M'} ${f(px)} ${f(py)} `; } return d + 'Z'; }

/** Gradients for one drawing; ids are unique per call. Plain drawings use flat mid tones and no gradients. */
function paints(id, plain) {
  const made = new Map(); let defs = '';
  const grad = (key, stops) => {
    if (!made.has(key)) { const gid = `${id}g${made.size}`; made.set(key, gid); defs += `<linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`; }
    return `url(#${made.get(key)})`;
  };
  const tri = name => METAL[name] || METAL.iron;
  return {
    get defs() { return defs; },
    m: name => { const s = tri(name); return plain ? s[1] : grad('m' + name, [[0, s[0]], [0.5, s[1]], [1, s[2]]]); },   // raised
    r: name => { const s = tri(name); return plain ? s[1] : grad('r' + name, [[0, s[2]], [0.6, s[1]], [1, s[0]]]); },   // recessed
    e: name => tri(name)[2], l: name => tri(name)[0], mid: name => tri(name)[1],
  };
}
function stud(x, y, r, P, metal, plain) {
  return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${P.m(metal)}" stroke="${INK}" stroke-width="${f(Math.max(0.8, r * 0.3))}"/>`
    + (plain ? '' : `<circle cx="${f(x - r * 0.33)}" cy="${f(y - r * 0.35)}" r="${f(r * 0.34)}" fill="#FFFFFF" fill-opacity="0.8"/>`);
}
const DICE = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] };
const shine = (d, w = 1.6, o = 0.55) => `<path d="${d}" fill="none" stroke="#FFFFFF" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"/>`;

// ---- the six devices, each in a 64 x 64 box; k = 0 draws the device with no count (tier headers) --------------------
function recruits(k, { P, plain, pal }) {
  const m = pal.main;
  let s = `<circle cx="32" cy="32" r="27.5" fill="${P.m(m)}" stroke="${INK}" stroke-width="2"/><circle cx="32" cy="32" r="21.5" fill="${P.r(m)}" stroke="${P.e(m)}" stroke-width="1.3"/>`;
  if (!plain) s += shine(arc(32, 32, 24.6, 195, 285), 2) + `<path d="${arc(32, 32, 24.6, 15, 105)}" fill="none" stroke="${INK}" stroke-opacity="0.35" stroke-width="2" stroke-linecap="round"/>`;
  if (!k) return s + `<circle cx="32" cy="32" r="12.5" fill="none" stroke="${P.e(m)}" stroke-width="1.4"/><circle cx="32" cy="32" r="6" fill="none" stroke="${P.e(m)}" stroke-width="1.4"/>`;
  for (const [dx, dy] of DICE[k]) s += stud(32 + dx * 8.8, 32 + dy * 8.8, 4.5, P, pal.stud, plain);
  return s;
}
function principales(k, { P, plain, pal }) {
  const m = pal.main;
  let s = `<rect x="29.9" y="12" width="4.2" height="51.2" rx="1.6" fill="${P.m('wood')}" stroke="${INK}" stroke-width="1"/>`;
  s += `<path d="M 32 0.8 C 37 5.2 37.2 10 32 14.4 C 26.8 10 27 5.2 32 0.8 Z" fill="${P.m(m)}" stroke="${INK}" stroke-width="1.1"/><path d="M 32 3.4 V 12.4" stroke="${P.e(m)}" stroke-width="0.9"/>`;
  for (const x of [17.6, 46.4]) s += `<path d="M ${f(x - 2.4)} 16 h 4.8 l ${x < 32 ? -1.2 : 1.2} 13 l -3.6 2.6 l -3.6 -2.6 z" fill="${P.m(pal.accent)}" stroke="${INK}" stroke-width="0.9"/>`;
  s += `<rect x="13" y="12.6" width="38" height="4.6" rx="2.2" fill="${P.m(m)}" stroke="${INK}" stroke-width="1.1"/>`;
  if (!plain) s += shine('M 15.6 13.9 H 29', 1, 0.6);
  if (!k) {   // the tier device: a crescent and a wreath on the pole, no discs to count
    s += `<path d="M 23.5 22 A 8.5 8.5 0 0 0 40.5 22 A 7 7 0 0 1 23.5 22 Z" fill="${P.m(m)}" stroke="${INK}" stroke-width="1"/>`;
    s += `<circle cx="32" cy="43" r="8" fill="none" stroke="${INK}" stroke-width="5"/><circle cx="32" cy="43" r="8" fill="none" stroke="${P.mid(m)}" stroke-width="3"/>`;
    for (let i = 0; i < 12; i++) { const [x, y] = pt(32, 43, 8, i * 30); s += `<circle cx="${f(x)}" cy="${f(y)}" r="0.8" fill="${P.e(m)}"/>`; }
    return s;
  }
  for (let i = k - 1; i >= 0; i--) {   // the top disc in front
    const y = 24 + i * 8;
    s += `<circle cx="32" cy="${f(y)}" r="6.7" fill="${P.m(m)}" stroke="${INK}" stroke-width="1.2"/><circle cx="32" cy="${f(y)}" r="3.4" fill="none" stroke="${P.e(m)}" stroke-width="1"/><circle cx="32" cy="${f(y)}" r="1.3" fill="${P.e(m)}"/>`;
    if (!plain) s += shine(arc(32, y, 5, 200, 270), 1.2, 0.7);
  }
  return s;
}
function centurions(k, { P, plain, pal }) {
  const m = pal.main; const staff = 'M 6.5 59.5 C 13 53 16 50 21 46 S 30 37 34 32.5 S 43 22 47 18.5 S 54 10 57.8 6.2';
  let s = `<path d="${staff}" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="${staff}" fill="none" stroke="${P.mid('wood')}" stroke-width="4" stroke-linecap="round"/><path d="${staff}" fill="none" stroke="${P.l('wood')}" stroke-width="1.2" stroke-linecap="round" transform="translate(-0.8 -0.8)"/>`;
  for (const [x, y] of [[13, 53.5], [47, 18.5], [54, 10.2]]) s += `<circle cx="${x}" cy="${y}" r="2.6" fill="${P.mid('wood')}" stroke="${INK}" stroke-width="0.9"/>`;
  // helmet bowl, then the crest on top of it
  s += `<path d="M 16 42 Q 15 19.5 32 18.5 Q 49 19.5 48 42 Z" fill="${P.m(m)}" stroke="${INK}" stroke-width="1.4"/>`;
  s += `<path d="M 3.5 26.5 Q 32 -12 60.5 26.5 Q 32 13.5 3.5 26.5 Z" fill="${P.m(pal.accent)}" stroke="${INK}" stroke-width="1.3"/>`;
  for (let i = 1; i < 12; i++) {
    const t = i / 12, ix = 3.5 + 57 * t, iy = 26.5 - Math.sin(t * Math.PI) * 6.5 - 0.4, ox = 32 + (ix - 32) * 1.04, oy = 26.5 - Math.sin(t * Math.PI) * 18.6 + 1.6;
    s += `<path d="M ${f(ix)} ${f(iy)} L ${f(ox)} ${f(oy)}" stroke="${P.e(pal.accent)}" stroke-opacity="0.6" stroke-width="0.9"/>`;
  }
  if (!plain) s += shine('M 9 22 Q 20 9 32 7.4', 1.4, 0.45);
  s += `<path d="M 7.5 26.4 Q 32 15.2 56.5 26.4 l 0 2.6 Q 32 18 7.5 29 z" fill="${P.m('bronze')}" stroke="${INK}" stroke-width="0.8"/>`;
  // cheek guards, the face, the brow band
  s += `<path d="M 25.2 43.6 H 38.8 V 54.6 Q 32 60.4 25.2 54.6 Z" fill="${INK}" fill-opacity="0.5"/>`;
  s += `<path d="M 16.8 43 L 17.4 54.2 Q 19.4 59.6 25.4 59 L 25.8 43.4 Z M 47.2 43 L 46.6 54.2 Q 44.6 59.6 38.6 59 L 38.2 43.4 Z" fill="${P.m(m)}" stroke="${INK}" stroke-width="1.1"/>`;
  s += `<circle cx="21.4" cy="50.6" r="1.2" fill="${P.e(m)}"/><circle cx="42.6" cy="50.6" r="1.2" fill="${P.e(m)}"/>`;
  s += `<path d="M 13 37.5 Q 32 30.5 51 37.5 L 51 45 Q 32 38 13 45 Z" fill="${P.m(pal.field)}" stroke="${INK}" stroke-width="1.1"/>`;
  if (!plain) s += shine('M 20 26 Q 23 21.5 28 20.5', 1.4, 0.6);
  if (!k) return s + `<path d="M 15 41.2 Q 32 34.6 49 41.2" fill="none" stroke="${P.mid(m)}" stroke-width="1" stroke-dasharray="1.6 1.8"/>`;
  for (let i = 0; i < k; i++) { const x = 32 + (i - (k - 1) / 2) * 7; s += stud(x, 37.75 + 3.5 * ((x - 32) / 19) ** 2, 3.1, P, pal.stud, plain); }
  return s;
}
function officers(k, { P, plain, pal }) {
  const m = pal.main;
  let s = '';
  // shoulder and skirt strips (pteruges) behind the cuirass
  const strip = (x, y, a, len) => `<path d="M ${f(x - 2.1)} ${f(y)} h 4.2 v ${len} q -2.1 1.8 -4.2 0 z" transform="rotate(${a} ${f(x)} ${f(y)})" fill="${P.m('leather')}" stroke="${INK}" stroke-width="0.8"/>`;
  for (const [x, a] of [[14.5, 26], [11.5, 40], [49.5, -26], [52.5, -40]]) s += strip(x, 14, a, 10);
  for (let i = 0; i < 7; i++) s += strip(16.5 + i * 5.17, 50, 0, 10.5);
  for (let i = 0; i < 7; i++) s += `<rect x="${f(14.6 + i * 5.17)}" y="58.6" width="3.8" height="1.6" fill="${P.mid(m)}"/>`;
  s += `<path d="M 13 15 Q 21 8.6 26 9.4 Q 32 14 38 9.4 Q 43 8.6 51 15 L 48.5 25 Q 46.5 35 46.5 43 Q 50 47 50.5 52 Q 32 56.5 13.5 52 Q 14 47 17.5 43 Q 17.5 35 15.5 25 Z" fill="${P.m(m)}" stroke="${INK}" stroke-width="1.4"/>`;
  const line = `stroke="${P.e(m)}" stroke-opacity="0.75" stroke-width="1.2" fill="none"`;
  s += `<path d="M 32 15.5 V 40 M 24 36 q 4 2 8 0 q 4 2 8 0 M 19.5 21 Q 26 28.5 32 23.5 Q 38 28.5 44.5 21 M 23 30.5 q 4.5 2.4 9 0 q 4.5 2.4 9 0" ${line}/>`;
  if (!plain) s += shine('M 17.5 18 q 4 -4.4 8.5 -4', 1.5, 0.6) + shine('M 18.5 27 q 0 7 1.4 12', 1.2, 0.35);
  // the officer's sash, knotted in front
  const a = pal.accent;
  s += `<path d="M 17 40.5 Q 32 47 47 40.5 L 47 45.2 Q 32 51.7 17 45.2 Z" fill="${P.m(a)}" stroke="${INK}" stroke-width="1"/>`;
  s += `<path d="M 30.4 47.6 l -3.4 9 l 2.6 0.7 l 2.6 -8.4 z M 33.6 47.6 l 3.4 9 l -2.6 0.7 l -2.6 -8.4 z" fill="${P.m(a)}" stroke="${INK}" stroke-width="0.9"/>`;
  s += `<path d="M 32 47.5 q -6.5 -4.2 -7.4 0.4 q 3.6 3.4 7.4 -0.4 z M 32 47.5 q 6.5 -4.2 7.4 0.4 q -3.6 3.4 -7.4 -0.4 z" fill="${P.m(a)}" stroke="${INK}" stroke-width="0.9"/><circle cx="32" cy="47.4" r="1.9" fill="${P.mid(a)}" stroke="${INK}" stroke-width="0.8"/>`;
  if (!k) return s;
  // the baldric from shoulder to hip, its phalerae counting the rank
  const [x0, y0, x1, y1] = [17.6, 12.4, 46.6, 41.4];
  s += `<path d="M ${x0} ${y0} L ${x1} ${y1}" stroke="${INK}" stroke-width="7.4" stroke-linecap="round"/><path d="M ${x0} ${y0} L ${x1} ${y1}" stroke="${P.mid('leather')}" stroke-width="5.4" stroke-linecap="round"/>`;
  if (!plain) s += `<path d="M ${x0 - 1.2} ${y0 + 1.2} L ${x1 - 1.6} ${y1 + 1.6}" stroke="${P.l('leather')}" stroke-opacity="0.5" stroke-width="0.9"/>`;
  for (let i = 0; i < k; i++) { const t = 0.5 + (i - (k - 1) / 2) * 0.172; s += stud(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 3.3, P, pal.stud, plain); }
  return s;
}
function fascesLocal(P, pal) {
  let s = `<rect x="-1.4" y="-29" width="2.8" height="10" fill="${P.m('wood')}" stroke="${INK}" stroke-width="0.8"/>`;
  s += `<path d="M 0.8 -28.8 C 6.5 -30.8 12 -28.4 13.4 -21.6 C 9.4 -24 5.2 -23.4 0.8 -21.2 Z" fill="${P.m('steel')}" stroke="${INK}" stroke-width="1"/>`;
  s += `<rect x="-5" y="-21.5" width="10" height="46" rx="2.6" fill="${P.m(pal.main)}" stroke="${INK}" stroke-width="1.1"/><path d="M -1.7 -20.4 V 23.4 M 1.7 -20.4 V 23.4" stroke="${P.e(pal.main)}" stroke-width="0.8"/>`;
  for (const y of [-15.5, -3, 9.5]) s += `<path d="M -5 ${y} L 5 ${y + 5} M -5 ${y + 5} L 5 ${y}" stroke="${INK}" stroke-width="3.4"/><path d="M -5 ${y} L 5 ${y + 5} M -5 ${y + 5} L 5 ${y}" stroke="${P.l(pal.field)}" stroke-width="1.8"/>`;
  return s;
}
function magistrates(k, { P, plain, pal }) {
  const fa = fascesLocal(P, pal);
  let s = `<g transform="translate(32 33.5) rotate(38)">${fa}</g><g transform="translate(32 33.5) scale(-1 1) rotate(38)">${fa}</g>`;
  s += `<circle cx="32" cy="33.5" r="14.2" fill="${INK}"/><circle cx="32" cy="33.5" r="12.6" fill="${P.m(pal.field)}" stroke="${P.mid('gold')}" stroke-width="2.4"/>`;
  if (!plain) s += shine(arc(32, 33.5, 10, 200, 260), 1.2, 0.45);
  if (!k) return s + `<circle cx="32" cy="33.5" r="7.5" fill="none" stroke="${P.mid('gold')}" stroke-width="1"/><circle cx="32" cy="33.5" r="3.2" fill="none" stroke="${P.mid('gold')}" stroke-width="1"/>`;
  for (const [dx, dy] of DICE[k]) s += stud(32 + dx * 5.4, 33.5 + dy * 5.4, 2.8, P, pal.stud, plain);
  return s;
}
/** A heraldic eagle, wings raised, centred on (0, 0), about 31 wide and 26 high. */
function eagleLocal(P, metal) {
  const g = `fill="${P.m(metal)}" stroke="${INK}" stroke-width="0.9" stroke-linejoin="round"`;
  const wing = 'M -2.4 -1.6 C -6.5 -3.6 -10 -8.4 -12.2 -13.6 L -11.6 -9.6 L -15.2 -10.6 L -13.2 -6.6 L -15.8 -6.2 L -13.2 -3 L -15.4 -1.6 L -11 0.8 C -8 1.2 -5.2 1.8 -2.6 3.4 Z';
  return `<path d="M -3 7 L -5 12.4 L 0 10.6 L 5 12.4 L 3 7 Z" ${g}/><path d="${wing}" ${g}/><path d="${wing}" transform="scale(-1 1)" ${g}/>`
    + `<ellipse cx="0" cy="2.2" rx="3.8" ry="6.4" ${g}/><circle cx="0" cy="-5.6" r="3" ${g}/><path d="M -2.4 -5.8 L -5.8 -4.4 L -2.6 -3.6 Z" ${g}/><circle cx="-0.9" cy="-6.2" r="0.7" fill="${INK}"/>`;
}
function wreathSvg(cx, cy, R, P, metal, plain) {
  let leaves = `<path d="${arc(cx, cy, R, 108, 258)}" fill="none" stroke="${P.e(metal)}" stroke-width="1.4"/>`;
  for (let i = 0; i < 9; i++) {
    const a = 104 + i * 17.5; const [x, y] = pt(cx, cy, R, a); const tan = a + 90;   // the tangent pointing up the branch
    for (const side of [-1, 1]) {
      const [lx, ly] = pt(x, y, 2.5, a + (side > 0 ? 0 : 180)); const rot = tan + side * 24;
      const [ox, oy] = pt(lx, ly, 2.6, rot);
      leaves += `<ellipse cx="${f(ox)}" cy="${f(oy)}" rx="4.5" ry="2" transform="rotate(${f(rot)} ${f(ox)} ${f(oy)})" fill="${P.m(metal)}" stroke="${INK}" stroke-width="0.6"/>`;
    }
  }
  const [tx, ty] = pt(cx, cy, R, 262); leaves += `<ellipse cx="${f(tx + 1)}" cy="${f(ty - 1.6)}" rx="4.2" ry="1.9" transform="rotate(-60 ${f(tx + 1)} ${f(ty - 1.6)})" fill="${P.m(metal)}" stroke="${INK}" stroke-width="0.6"/>`;
  return `<g>${leaves}</g><g transform="translate(${2 * cx} 0) scale(-1 1)">${leaves}</g>`;
}
function rulers(k, { P, plain, pal }, { eagle = false, ribbon = true } = {}) {
  const cx = 32, cy = 31;
  let s = `<circle cx="${cx}" cy="${cy}" r="18.4" fill="${INK}"/><circle cx="${cx}" cy="${cy}" r="16.9" fill="${P.m(pal.field)}" stroke="${P.mid('gold')}" stroke-width="2"/>`;
  if (!plain) s += shine(arc(cx, cy, 14, 200, 255), 1.2, 0.4);
  s += wreathSvg(cx, cy, 22.4, P, pal.main, plain);
  if (ribbon) s += `<path d="M 32 53.6 l -6.5 7.4 l 3.4 0.4 l 1.2 -2.6 z M 32 53.6 l 6.5 7.4 l -3.4 0.4 l -1.2 -2.6 z" fill="${P.m(pal.accent)}" stroke="${INK}" stroke-width="0.8"/><path d="M 32 53.6 q -5.6 -4 -6.6 0.4 q 3.2 3 6.6 -0.4 z M 32 53.6 q 5.6 -4 6.6 0.4 q -3.2 3 -6.6 -0.4 z" fill="${P.m(pal.accent)}" stroke="${INK}" stroke-width="0.8"/><circle cx="32" cy="53.6" r="1.7" fill="${P.mid(pal.accent)}" stroke="${INK}" stroke-width="0.7"/>`;
  const st = (x, y, r) => `<path d="${starPath(x, y, r)}" fill="${P.m(pal.stud)}" stroke="${INK}" stroke-width="${f(r * 0.2)}" stroke-linejoin="round"/>`;
  if (eagle) {
    s += `<g transform="translate(${cx} ${k ? 38.4 : 32.4}) scale(${k ? 0.64 : 0.9})">${eagleLocal(P, 'gold')}</g>`;
    for (let i = 0; i < k; i++) { const [x, y] = pt(cx, 36, 15.4, -90 + (i - (k - 1) / 2) * 22); s += st(x, y, 2.9); }   // an arc of stars over the eagle
    return s;
  }
  for (const [dx, dy] of DICE[k] || []) s += st(cx + dx * 6.4, cy + dy * 6.4, 4.4);
  return s;
}
const DEVICES = [recruits, principales, centurions, officers, magistrates, rulers];

// ---- Roman numerals drawn as strokes ------------------------------------------------------------------------------
const GLYPHS = {   // [width as a share of the height, path in a w x h box]; condensed so long numerals stay tall
  I: [0.26, (w, h) => `M ${f(w / 2)} 0 V ${f(h)} M 0 0 H ${f(w)} M 0 ${f(h)} H ${f(w)}`],
  V: [0.54, (w, h) => `M 0 0 L ${f(w / 2)} ${f(h)} L ${f(w)} 0`],
  X: [0.52, (w, h) => `M 0 0 L ${f(w)} ${f(h)} M ${f(w)} 0 L 0 ${f(h)}`],
  L: [0.46, (w, h) => `M ${f(w * 0.2)} 0 V ${f(h)} H ${f(w)}`],
  C: [0.52, (w, h) => `M ${f(w)} ${f(h * 0.2)} C ${f(w * 0.78)} 0 0 0 0 ${f(h / 2)} C 0 ${f(h)} ${f(w * 0.78)} ${f(h)} ${f(w)} ${f(h * 0.8)}`],
  D: [0.56, (w, h) => `M ${f(w * 0.14)} 0 V ${f(h)} M ${f(w * 0.14)} 0 C ${f(w * 1.08)} 0 ${f(w * 1.08)} ${f(h)} ${f(w * 0.14)} ${f(h)}`],
  M: [0.74, (w, h) => `M 0 ${f(h)} V 0 L ${f(w / 2)} ${f(h * 0.72)} L ${f(w)} 0 V ${f(h)}`],
};
const GAP = 0.15;
/** The numeral as stroke paths centred on cx inside a box of width `avail`, top at y. Null when it cannot stay legible. */
function numeralPaths(text, cx, y, avail, hMax, hMin) {
  const units = [...text].reduce((a, ch) => a + GLYPHS[ch][0], 0) + (text.length - 1) * GAP;
  let h = Math.min(hMax, avail / (units + 0.18));   // a stroke width of breathing room
  if (h < hMin) return null;
  const sw = Math.max(1.4, Math.min(2.4, h * 0.17)); h = Math.min(h, (avail - sw) / units);
  let x = cx - (units * h) / 2; let d = '';
  for (const ch of text) { const [gw, fn] = GLYPHS[ch]; d += `<path d="${fn(gw * h, h)}" transform="translate(${f(x)} ${f(y + (hMax - h) / 2)})"/>`; x += (gw + GAP) * h; }
  return { d, sw };
}
/** A tabula ansata (the dovetailed Roman plaque) from x0 to x1, y0 to y1, ears e wide. */
const ansata = (x0, y0, x1, y1, e, a = 3) => `M ${x0} ${y0} H ${x1} V ${f(y0 + a)} L ${f(x1 + e)} ${y0} V ${y1} L ${x1} ${f(y1 - a)} V ${y1} H ${x0} V ${f(y1 - a)} L ${f(x0 - e)} ${y1} V ${y0} L ${x0} ${f(y0 + a)} Z`;
function plaque(triumphs, P) {
  let s = `<path d="${ansata(4.6, 40.6, 59.4, 63.8, 4.4)}" fill="${INK}"/><path d="${ansata(5.2, 41.3, 58.8, 63.1, 4)}" fill="${P.m('gold')}"/>`;
  s += `<rect x="6.6" y="42.8" width="50.8" height="18.8" rx="1.2" fill="#2A0618" stroke="${P.e('gold')}" stroke-width="0.8"/>`;
  const text = triumphs <= 3999 ? roman(triumphs) : '';
  const fit = text && numeralPaths(text, 32, 45, 50, 14.4, 8.4);
  if (fit) {
    const attrs = `fill="none" stroke-width="${f(fit.sw)}" stroke-linecap="butt" stroke-linejoin="round"`;
    return s + `<g transform="translate(0.6 0.7)" stroke="#000000" stroke-opacity="0.6" ${attrs}>${fit.d}</g><g stroke="#FFE9A6" ${attrs}>${fit.d}</g>`;
  }
  // too long to stay legible as a numeral (or past MMMCMXCIX): figures instead, squeezed to the plaque
  const digits = String(Math.min(triumphs, 999999999)); const fs = 15; const est = digits.length * fs * 0.56;
  return s + `<text x="32" y="57.4" text-anchor="middle" font-family="'Alegreya Sans', 'Trebuchet MS', Arial, sans-serif" font-weight="800" font-size="${fs}" fill="#FFE9A6"${est > 48 ? ' textLength="48" lengthAdjust="spacingAndGlyphs"' : ''}>${digits}</text>`;
}

// ---- public API ---------------------------------------------------------------------------------------------------
/** Normalise a rank step: garbage, zero, negatives and non-finite values are rank 1; absurd values are capped. */
function stepOf(number) { const n = Math.floor(Number(number)); return Number.isFinite(n) && n >= 1 ? Math.min(n, 1e9) : 1; }
function sizeOf(size) { return (typeof size === 'number' && size > 0 && Number.isFinite(size)) || (typeof size === 'string' && /^\d+(\.\d+)?(px|em|rem|%)?$/.test(size)) ? size : 32; }
function wrap(body, P, { size, title, plain, label }) {
  const head = title ? `role="img"><title>${esc(label)}</title>` : 'aria-hidden="true">';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" class="insignia-svg${plain ? ' plain' : ''}" ${head}<defs>${P.defs}</defs>${body}</svg>`;
}
function tierPalette(tier) { return PALETTES[tier && tier.metal] || PALETTES.iron; }

/**
 * The insignia of a rank step as an SVG string.
 *   number   1..30 is the rank; 31+ is Augustus with (number - 30) Triumphs. Garbage is rank 1.
 *   opts     { size = 32, title = true (adds <title> "Rank · Tier" and role="img"), plain = false (flat tones,
 *            no gradients or glints: for very small or single-colour uses) }
 */
export function insigniaSvg(number, opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const n = stepOf(number); const rank = Math.min(n, TOP_RANK); const triumphs = n - rank;
  const t = Math.floor((rank - 1) / 5); const k = ((rank - 1) % 5) + 1; const tier = TIERS[t];
  const plain = !!o.plain; const P = paints('ins' + (++uid), plain); const ctx = { P, plain, pal: tierPalette(tier) };
  const title = RANKS[rank - 1].title;
  const label = triumphs ? `${title} · Triumph ${triumphs <= 3999 ? roman(triumphs) : triumphs} · ${tier.name}` : `${title} · ${tier.name}`;
  let body;
  if (triumphs) body = `<g transform="translate(32 20.2) scale(0.6) translate(-32 -31)">${rulers(0, ctx, { eagle: true, ribbon: false })}</g>${plaque(triumphs, P)}`;
  else if (t === 5) body = rulers(k, ctx, { eagle: rank === TOP_RANK });
  else body = DEVICES[t](k, ctx);
  return wrap(body, P, { size: sizeOf(o.size), title: o.title !== false, plain, label });
}
/** The tier's device with no count, for tier headers. tierIndex 0..5 (garbage is 0). Same opts as insigniaSvg. */
export function tierBadgeSvg(tierIndex, opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {};
  let t = Math.floor(Number(tierIndex)); if (!Number.isFinite(t) || t < 0) t = 0; t = Math.min(t, TIERS.length - 1);
  const tier = TIERS[t]; const plain = !!o.plain; const P = paints('tb' + (++uid), plain); const ctx = { P, plain, pal: tierPalette(tier) };
  return wrap(DEVICES[t](0, ctx), P, { size: sizeOf(o.size), title: o.title !== false, plain, label: `${tier.name} (${tier.latin})` });
}
/** A <span class="insignia"> holding the SVG. Returns null where there is no document (node). */
export function insigniaEl(number, opts = {}) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const el = document.createElement('span'); el.className = 'insignia';
  const n = stepOf(number); el.dataset.rank = String(n); el.dataset.tier = TIERS[Math.floor((Math.min(n, TOP_RANK) - 1) / 5)].key;
  el.innerHTML = insigniaSvg(n, opts);
  if (opts && opts.title === false) el.setAttribute('aria-hidden', 'true');
  return el;
}
