// The legionary (V3 Phase 3): one layered, shaded, full-body figure drawn by one renderer for the HUD, the Atrium,
// the rankings, battles, duels and the world map. Everything a player can wear is a layer here, driven by the
// parameters of the catalogue item in that slot (app/catalogue.js): helmet, crest, armour, cloak, shield, emblem,
// weapon, and, around a portrait, the frame; beside a full figure, the banner; behind it, the backdrop.
//
// avatarSvg(loadout, opts) returns an SVG string (no DOM needed, so node can test every item);
// avatarEl(loadout, opts) wraps it in a span for the page. `loadout` is catalogue.loadout(cosmetics).
// opts: { size, view: 'bust' | 'full', frame: bool, banner: bool, backdrop: bool, title }
// Light comes from the upper left on every layer. Figure space is 200 x 300, feet on y = 272.
import { baseOf } from './catalogue.js';

let uid = 0;
const METALS = {
  iron: ['#B9BCC2', '#7E838C', '#3F434B'], steel: ['#DADDE2', '#9AA0AA', '#4C515A'], bronze: ['#E6C078', '#B0813A', '#5E3F16'],
  silver: ['#F4F5F7', '#B9BEC6', '#6A6F78'], gold: ['#FFE9A6', '#D9A927', '#7A5A0E'], purple: ['#B46AA0', '#66023C', '#2E0119'],
  laurel: ['#C9D98A', '#6E8C3A', '#2E4418'], marble: ['#FBF8F1', '#D9D2C4', '#8E8674'],
};
const SKIN = ['#E9BC92', '#C98F62', '#8A5A3C'];
const dark = (hex, k = 0.6) => { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.min(255, Math.round(c * k))); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(c => f(c).toString(16).padStart(2, '0')).join(''); };
const light = (hex, k = 0.35) => { const n = parseInt(hex.slice(1), 16); const f = c => Math.round(c + (255 - c) * k); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(c => f(c).toString(16).padStart(2, '0')).join(''); };

/** Gradient definitions for one render. Returns { defs, m(metal) -> url, c(hex) -> url }. */
function paints(id) {
  const made = new Map(); let defs = '';
  const grad = (key, stops, x2 = 1, y2 = 1) => { if (!made.has(key)) { const gid = `${id}g${made.size}`; made.set(key, gid); defs += `<linearGradient id="${gid}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`; } return `url(#${made.get(key)})`; };
  return {
    get defs() { return defs; },
    m: metal => { const s = METALS[metal] || METALS.iron; return grad('m' + metal, [[0, s[0]], [0.45, s[1]], [1, s[2]]]); },
    c: hex => grad('c' + hex, [[0, light(hex, 0.28)], [0.5, hex], [1, dark(hex, 0.55)]]),
    skin: () => grad('skin', [[0, SKIN[0]], [0.6, SKIN[1]], [1, SKIN[2]]]),
    edge: metal => (METALS[metal] || METALS.iron)[2],
  };
}

// ---- layers ---------------------------------------------------------------------------------------------------
function cloakBack(p, P) {
  const c = p.colour || '#8B1E1E'; const b = p.border ? `<path d="M 50 236 Q 100 250 152 238" stroke="${p.border}" stroke-width="4" fill="none"/>` : '';
  const fur = p.fur ? `<path d="M 60 92 q 8 -10 18 -4 q 8 -8 20 -2 q 12 -8 22 2 q 12 -6 20 6 l -6 10 q -36 -12 -70 0 z" fill="${light(c, 0.25)}" stroke="${dark(c)}" stroke-width="1"/>` : '';
  const stars = p.stars ? [[70, 150], [128, 172], [84, 206], [118, 222], [60, 190], [140, 208]].map(([x, y]) => `<path d="M ${x} ${y - 3} l 1 2 2 1 -2 1 -1 2 -1 -2 -2 -1 2 -1 z" fill="${p.border || '#E3C76A'}"/>`).join('') : '';
  return `<path d="M 66 90 Q 100 82 134 90 Q 150 150 152 238 Q 100 252 50 236 Q 50 150 66 90 Z" fill="${P.c(c)}" stroke="${dark(c, 0.45)}" stroke-width="1.5"/>
    <path d="M 74 110 Q 70 170 66 236 M 100 96 Q 98 170 100 244 M 126 110 Q 132 170 138 238" stroke="${dark(c, 0.5)}" stroke-opacity="0.55" stroke-width="2" fill="none"/>${b}${stars}${fur}`;
}
function cloakClasp(p) { const c = p.colour || '#8B1E1E'; return `<path d="M 68 92 Q 84 86 96 96 Q 82 104 70 100 Z" fill="${light(c, 0.12)}" stroke="${dark(c, 0.45)}" stroke-width="1"/><circle cx="92" cy="96" r="4" fill="#E3C76A" stroke="#7A5A0E" stroke-width="1"/>`; }

function legs(P, toga) {
  if (toga) return `<path d="M 84 262 h 14 v 8 h -16 z M 104 262 h 14 l 2 8 h -16 z" fill="#5A3F22" stroke="#2A1C0E" stroke-width="1"/>`;
  const leg = x => `<path d="M ${x} 186 h 13 l -1 76 h -11 z" fill="${P.skin()}" stroke="${SKIN[2]}" stroke-width="1"/>
    <path d="M ${x - 1} 240 h 15 M ${x - 1} 248 h 15 M ${x - 1} 256 h 15" stroke="#4A3018" stroke-width="2"/>
    <path d="M ${x - 3} 262 h 18 l 3 9 h -22 z" fill="#5A3F22" stroke="#2A1C0E" stroke-width="1"/>`;
  return leg(83) + leg(104);
}
function skirt(P, colour = '#7A2A1E') {
  let s = `<path d="M 72 156 h 56 l 4 34 h -64 z" fill="${P.c(colour)}" stroke="${dark(colour, 0.45)}" stroke-width="1"/>`;
  for (let i = 0; i < 7; i++) s += `<path d="M ${74 + i * 8} 158 h 6 l 1 30 q -4 4 -8 0 z" fill="${P.c('#8A6A3A')}" stroke="#4A3414" stroke-width="0.8"/>`;
  return s;
}
function arm(P, side, sleeve) {
  // side -1 = the sword arm (viewer's left), +1 = the shield arm
  const x = side < 0 ? 70 : 130; const dx = side < 0 ? -12 : 12;
  return `<path d="M ${x} 92 q ${dx} 4 ${dx} 22 l ${side < 0 ? -2 : 2} 42 q ${-dx * 0.5} 6 ${-dx} 0 l ${side < 0 ? 2 : -2} -40 z" fill="${P.skin()}" stroke="${SKIN[2]}" stroke-width="1"/>
    ${sleeve ? `<path d="M ${x} 90 q ${dx * 1.2} 4 ${dx * 1.2} 20 q ${-dx * 0.6} 8 ${-dx * 1.2} 2 z" fill="${sleeve}" stroke="#2A1C0E" stroke-width="1"/>` : ''}
    <circle cx="${x + dx * 0.9}" cy="158" r="6.5" fill="${P.skin()}" stroke="${SKIN[2]}" stroke-width="1"/>`;
}
function armour(p, P) {
  const body = 'M 72 88 Q 100 80 128 88 L 130 150 Q 100 162 70 150 Z';
  const belt = `<path d="M 69 148 Q 100 160 131 148 l 0 9 Q 100 169 69 157 z" fill="${P.c('#5A3F22')}" stroke="#2A1C0E" stroke-width="1"/><rect x="95" y="151" width="10" height="11" rx="2" fill="${P.m('gold')}" stroke="#7A5A0E" stroke-width="0.8"/>`;
  const metal = p.metal || 'iron';
  if (p.kind === 'tunic') return `<path d="${body}" fill="${P.c(p.cloth || '#B9A27C')}" stroke="${dark(p.cloth || '#B9A27C', 0.5)}" stroke-width="1.2"/><path d="M 88 88 q 12 14 24 0" stroke="${dark(p.cloth || '#B9A27C', 0.55)}" stroke-width="1.5" fill="none"/>${skirtCloth(P, p.cloth || '#B9A27C')}${belt}`;
  if (p.kind === 'toga') {
    const c = p.cloth || '#66023C', t = p.trim || '#C9A227';
    return `<path d="M 70 88 Q 100 78 130 88 L 136 262 Q 100 272 66 262 Z" fill="${P.c(c)}" stroke="${dark(c, 0.45)}" stroke-width="1.4"/>
      <path d="M 128 90 Q 92 130 72 200 Q 70 232 74 262" stroke="${t}" stroke-width="5" fill="none"/><path d="M 84 96 Q 80 170 86 258 M 112 110 Q 116 190 112 264" stroke="${dark(c, 0.5)}" stroke-opacity="0.6" stroke-width="2" fill="none"/>
      ${[[92, 150], [108, 186], [90, 222], [118, 232], [100, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${t}"/>`).join('')}`;
  }
  if (p.kind === 'manica') {
    return `<path d="${body}" fill="${P.skin()}" stroke="${SKIN[2]}" stroke-width="1.2"/><path d="M 86 104 q 14 8 28 0 M 88 122 q 12 6 24 0" stroke="${SKIN[2]}" stroke-opacity="0.6" stroke-width="1.5" fill="none"/>
      <path d="M 72 90 L 128 146 l -6 6 L 70 100 Z" fill="${P.c('#5A3F22')}" stroke="#2A1C0E" stroke-width="1"/>${skirtCloth(P, '#7A2A1E')}${belt}
      ${[0, 1, 2, 3, 4].map(i => `<path d="M ${57 - i * 0.4} ${98 + i * 11} q 8 -5 15 0 l 0 9 q -8 -5 -15 0 z" fill="${P.m(metal)}" stroke="${P.edge(metal)}" stroke-width="0.8"/>`).join('')}`;
  }
  let s = `<path d="${body}" fill="${P.m(metal)}" stroke="${P.edge(metal)}" stroke-width="1.4"/>`;
  if (p.kind === 'mail') { for (let y = 94; y < 150; y += 5) s += `<path d="M ${73 + (y % 10 ? 0 : 2)} ${y} Q 100 ${y + 8} ${127 - (y % 10 ? 0 : 2)} ${y}" stroke="${P.edge(metal)}" stroke-opacity="0.55" stroke-width="1.1" stroke-dasharray="2 2" fill="none"/>`; s += `<path d="M 72 88 q 10 12 22 8 l -2 12 q -12 2 -20 -8 z M 128 88 q -10 12 -22 8 l 2 12 q 12 2 20 -8 z" fill="${P.m(metal)}" stroke="${P.edge(metal)}" stroke-width="1"/>`; }
  else if (p.kind === 'bands') { for (let i = 0; i < 6; i++) s += `<path d="M 71 ${104 + i * 8} Q 100 ${112 + i * 8} 129 ${104 + i * 8}" stroke="${P.edge(metal)}" stroke-width="1.4" fill="none"/><path d="M 73 ${101 + i * 8} Q 100 ${109 + i * 8} 127 ${101 + i * 8}" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1" fill="none"/>`; s += `<path d="M 64 90 q 16 -8 30 0 l -2 12 q -14 -6 -26 2 z M 136 90 q -16 -8 -30 0 l 2 12 q 14 -6 26 2 z" fill="${P.m(metal)}" stroke="${P.edge(metal)}" stroke-width="1.2"/><circle cx="100" cy="100" r="2.4" fill="${P.m('bronze')}"/><circle cx="100" cy="124" r="2.4" fill="${P.m('bronze')}"/>`; }
  else if (p.kind === 'scale') { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const x = 74 + c * 7 + (r % 2 ? 3.5 : 0), y = 92 + r * 7; if (x > 126) continue; s += `<path d="M ${x} ${y} h 7 v 4 q -3.5 5 -7 0 z" fill="${P.m(metal)}" stroke="${P.edge(metal)}" stroke-width="0.7"/>`; } }
  else if (p.kind === 'muscle') {
    s += `<path d="M 100 92 V 146 M 80 104 q 10 12 20 2 q 10 10 20 -2 M 84 124 q 8 6 16 0 q 8 6 16 0 M 86 138 q 7 5 14 0 q 7 5 14 0" stroke="${P.edge(metal)}" stroke-opacity="0.75" stroke-width="1.6" fill="none"/>
      <path d="M 78 100 q 10 10 20 2 M 102 102 q 10 8 20 -2" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="1.2" fill="none"/>
      <path d="M 66 90 q 14 -8 26 2 l -4 10 q -12 -6 -22 2 z M 134 90 q -14 -8 -26 2 l 4 10 q 12 -6 22 2 z" fill="${P.m(metal)}" stroke="${P.edge(metal)}" stroke-width="1.2"/>`;
    if (p.trim) s += `<path d="M 72 90 Q 100 100 128 90" stroke="${p.trim}" stroke-width="3" fill="none"/><path d="M 71 146 Q 100 158 129 146" stroke="${p.trim}" stroke-width="3" fill="none"/>`;
  }
  return s + skirt(P, p.trim || '#7A2A1E') + belt;
}
function skirtCloth(P, c) { return `<path d="M 70 152 h 60 l 6 38 q -36 8 -72 0 z" fill="${P.c(c)}" stroke="${dark(c, 0.5)}" stroke-width="1"/><path d="M 84 160 l -2 30 M 100 162 v 30 M 116 160 l 2 30" stroke="${dark(c, 0.55)}" stroke-opacity="0.6" stroke-width="1.5"/>`; }

function head(P) {
  return `<rect x="92" y="74" width="16" height="16" rx="5" fill="${P.skin()}" stroke="${SKIN[2]}" stroke-width="1"/>
    <ellipse cx="100" cy="60" rx="16" ry="18" fill="${P.skin()}" stroke="${SKIN[2]}" stroke-width="1.2"/>
    <path d="M 91 58 q 3 -2 6 0 M 103 58 q 3 -2 6 0" stroke="#3A2616" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="94" cy="61" r="1.4" fill="#2A1C0E"/><circle cx="106" cy="61" r="1.4" fill="#2A1C0E"/>
    <path d="M 100 61 v 6 q -2 2 -3 1" stroke="${SKIN[2]}" stroke-width="1.2" fill="none"/><path d="M 95 71 q 5 3 10 0" stroke="#7A3A2A" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
}
function helmet(p, P) {
  const m = p.metal || 'iron'; const f = P.m(m), e = P.edge(m); const trim = p.trim ? `<path d="M 83 50 h 34" stroke="${p.trim}" stroke-width="2.5"/>` : '';
  const cheeks = `<path d="M 84 54 q -2 14 6 22 l 3 -3 q -4 -8 -3 -18 z M 116 54 q 2 14 -6 22 l -3 -3 q 4 -8 3 -18 z" fill="${f}" stroke="${e}" stroke-width="1"/>`;
  const shine = `<path d="M 88 44 q 4 -10 14 -12" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  if (p.shape === 'monte') return `<path d="M 82 54 Q 82 30 100 26 Q 118 30 118 54 Z" fill="${f}" stroke="${e}" stroke-width="1.3"/><circle cx="100" cy="24" r="3.5" fill="${f}" stroke="${e}" stroke-width="1"/><path d="M 80 53 h 40 v 4 h -40 z" fill="${f}" stroke="${e}" stroke-width="1"/>${cheeks}${shine}`;
  if (p.shape === 'coolus') return `<path d="M 82 54 Q 80 32 100 30 Q 120 32 118 54 Z" fill="${f}" stroke="${e}" stroke-width="1.3"/><circle cx="100" cy="28" r="3" fill="${f}" stroke="${e}" stroke-width="1"/><path d="M 78 50 q 22 -8 44 0 v 5 q -22 -7 -44 0 z" fill="${f}" stroke="${e}" stroke-width="1"/>${cheeks}${shine}`;
  if (p.shape === 'attic') return `<path d="M 82 56 Q 80 30 100 28 Q 120 30 118 56 Z" fill="${f}" stroke="${e}" stroke-width="1.3"/><path d="M 81 48 q 19 -10 38 0 l 0 8 q -19 -9 -38 0 z" fill="${f}" stroke="${e}" stroke-width="1"/><path d="M 84 52 q 5 -6 9 0 M 107 52 q 4 -6 9 0" stroke="${e}" stroke-width="1.4" fill="none"/>${trim}${cheeks}${shine}`;
  if (p.shape === 'murmillo') return `<path d="M 80 58 Q 78 30 100 28 Q 122 30 120 58 Z" fill="${f}" stroke="${e}" stroke-width="1.3"/><path d="M 68 56 q 32 -12 64 0 l 0 6 q -32 -10 -64 0 z" fill="${f}" stroke="${e}" stroke-width="1.2"/>
    <path d="M 84 62 h 32 v 16 q -16 8 -32 0 z" fill="${f}" stroke="${e}" stroke-width="1.2"/>${[0, 1, 2, 3].map(i => `<path d="M ${88 + i * 8} 64 v 14" stroke="${e}" stroke-width="1.6"/>`).join('')}<path d="M 86 70 h 28" stroke="${e}" stroke-width="1.6"/>
    <path d="M 94 28 q 6 -14 12 0 z" fill="${f}" stroke="${e}" stroke-width="1"/>${shine}`;
  if (p.shape === 'pelt') return `<path d="M 82 54 Q 82 34 100 32 Q 118 34 118 54 Z" fill="${f}" stroke="${e}" stroke-width="1.2"/>
    <path d="M 78 58 Q 74 30 100 24 Q 126 30 122 58 q -4 -10 -8 -12 q -14 -6 -28 0 q -4 2 -8 12 z" fill="${P.c('#6E6A62')}" stroke="#2E2A26" stroke-width="1.2"/>
    <path d="M 82 32 l -4 -12 l 10 6 z M 118 32 l 4 -12 l -10 6 z" fill="${P.c('#6E6A62')}" stroke="#2E2A26" stroke-width="1"/><path d="M 94 40 q 6 4 12 0 l -2 6 h -8 z" fill="#2E2A26"/><circle cx="92" cy="36" r="1.6" fill="#E3C76A"/><circle cx="108" cy="36" r="1.6" fill="#E3C76A"/>
    <path d="M 78 56 q -8 16 -4 34 l 8 -4 q -4 -14 2 -26 z M 122 56 q 8 16 4 34 l -8 -4 q 4 -14 -2 -26 z" fill="${P.c('#6E6A62')}" stroke="#2E2A26" stroke-width="1"/>${cheeks}`;
  // gallic and italic: dome, brow bar, flared neck guard seen at the sides
  const ribs = p.shape === 'italic' ? `<path d="M 86 36 L 114 50 M 114 36 L 86 50" stroke="${e}" stroke-opacity="0.8" stroke-width="1.6"/>` : `<path d="M 86 44 q 14 -8 28 0" stroke="${e}" stroke-opacity="0.7" stroke-width="1.4" fill="none"/>`;
  return `<path d="M 76 58 q 6 -4 10 -2 v 4 q -6 0 -10 2 z M 124 58 q -6 -4 -10 -2 v 4 q 6 0 10 2 z" fill="${f}" stroke="${e}" stroke-width="1"/>
    <path d="M 82 55 Q 80 30 100 28 Q 120 30 118 55 Z" fill="${f}" stroke="${e}" stroke-width="1.3"/>${ribs}<path d="M 80 50 q 20 -7 40 0 v 6 q -20 -6 -40 0 z" fill="${f}" stroke="${e}" stroke-width="1.1"/>${trim}${cheeks}${shine}`;
}
function crest(p, P, helmetShape) {
  if (helmetShape === 'pelt' || helmetShape === 'murmillo') return p.style === 'wreath' ? wreath(P, 100, 40, 21) : '';   // the pelt and the fin leave no room for horsehair
  const c = p.colour || '#8B1E1E', f = P.c(c), e = dark(c, 0.45);
  if (p.style === 'wreath') return wreath(P, 100, 42, 20);
  if (p.style === 'plume') return [-9, 0, 9].map((dx, i) => `<path d="M ${100 + dx * 0.4} 30 q ${dx - 4} -22 ${dx} -30 q ${6 + dx * 0.2} 10 2 30 z" fill="${i === 1 ? f : P.c(light(c, 0.1))}" stroke="${e}" stroke-width="1"/><path d="M ${100 + dx * 0.5} 28 q ${dx * 0.6} -14 ${dx * 0.9} -24" stroke="${e}" stroke-opacity="0.5" stroke-width="0.9" fill="none"/>`).join('');
  if (p.style === 'transverse') {
    let s = `<path d="M 62 34 Q 100 -8 138 34 Q 100 20 62 34 Z" fill="${f}" stroke="${e}" stroke-width="1.2"/>`;
    for (let i = 0; i < 9; i++) s += `<path d="M ${70 + i * 7.5} ${31 - Math.sin((i / 8) * Math.PI) * 4} l ${(i - 4) * 1.6} ${-14 - Math.sin((i / 8) * Math.PI) * 10}" stroke="${e}" stroke-opacity="0.5" stroke-width="1"/>`;
    return s + `<path d="M 68 34 Q 100 22 132 34 l 0 4 Q 100 26 68 38 z" fill="${P.m('bronze')}" stroke="#5E3F16" stroke-width="0.8"/>`;
  }
  const band = p.colour2 ? [0.25, 0.5, 0.75].map(t => `<path d="M ${84 + t * 32} ${27 - Math.sin(t * Math.PI) * 4} l ${(t - 0.5) * 6} ${-12 - Math.sin(t * Math.PI) * 9}" stroke="${p.colour2}" stroke-width="4"/>`).join('') : '';
  let s = `<path d="M 80 32 Q 100 -6 120 32 Q 100 22 80 32 Z" fill="${f}" stroke="${e}" stroke-width="1.2"/>${band}`;
  for (let i = 0; i < 6; i++) s += `<path d="M ${84 + i * 6.4} ${29 - Math.sin((i / 5) * Math.PI) * 3} l ${(i - 2.5) * 1.5} ${-12 - Math.sin((i / 5) * Math.PI) * 9}" stroke="${e}" stroke-opacity="0.45" stroke-width="0.9"/>`;
  return s + `<path d="M 84 32 Q 100 24 116 32 l 0 3 Q 100 27 84 35 z" fill="${P.m('bronze')}" stroke="#5E3F16" stroke-width="0.8"/>`;
}
function wreath(P, cx, cy, r) { let s = ''; for (let i = 0; i < 12; i++) { const a = Math.PI + (i / 11) * Math.PI; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.62; const rot = (a * 180) / Math.PI + 90; s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5.5" ry="2.4" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${P.m('gold')}" stroke="#7A5A0E" stroke-width="0.6"/>`; } return s; }

/** A shield emblem centred on (0, 0), about 28 units across, drawn in gold. */
export function emblemSvg(device, gold = '#E3C76A', line = '#5E3F16') {
  const g = `fill="${gold}" stroke="${line}" stroke-width="0.7" stroke-linejoin="round"`; const l = `fill="none" stroke="${gold}" stroke-width="2" stroke-linecap="round"`;
  switch (device) {
    case 'bolt': return `<path d="M 2 -14 l -8 13 h 5 l -3 13 l 10 -16 h -5 l 4 -10 z" ${g}/>`;
    case 'boar': return `<path d="M -13 2 q 1 -10 12 -9 q 8 -2 12 4 l 3 5 l -5 1 l -2 6 h -3 l -1 -5 h -8 l -1 5 h -3 l -1 -6 q -4 -2 -3 -6 z" ${g}/><path d="M 9 0 l 4 -3" ${l}/>`;
    case 'eagle': return `<path d="M 0 -6 l -14 -6 l 4 8 l -5 2 l 8 3 l -3 9 l 6 -4 l 4 6 l 4 -6 l 6 4 l -3 -9 l 8 -3 l -5 -2 l 4 -8 z" ${g}/><circle cx="0" cy="-9" r="3" ${g}/>`;
    case 'laurel': return [-1, 1].map(s => [0, 1, 2, 3, 4].map(i => { const a = (-70 + i * 35) * Math.PI / 180; const x = s * (4 + Math.cos(a) * 9), y = Math.sin(a) * 11; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4.4" ry="2" transform="rotate(${(s * (i * 35 - 20)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" ${g}/>`; }).join('')).join('');
    case 'wolf': return `<path d="M -13 4 l 2 -9 l 5 -4 l 2 -5 l 3 4 l 9 1 l 5 5 l -3 2 l 0 8 h -3 l -1 -6 h -9 l -1 6 h -3 l -1 -7 z" ${g}/><path d="M -6 8 q 3 4 6 0" ${l}/>`;
    case 'sol': { let s = `<circle r="6" ${g}/>`; for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; s += `<path d="M ${(Math.cos(a) * 8).toFixed(1)} ${(Math.sin(a) * 8).toFixed(1)} L ${(Math.cos(a) * (i % 2 ? 12 : 14)).toFixed(1)} ${(Math.sin(a) * (i % 2 ? 12 : 14)).toFixed(1)}" ${l}/>`; } return s; }
    case 'scorpion': return `<ellipse cx="0" cy="2" rx="5" ry="7" ${g}/><path d="M 0 -5 q 0 -8 8 -8 q 5 1 3 6" ${l}/><path d="M -5 -1 l -7 -5 M 5 -1 l 7 -5 M -5 4 l -8 0 M 5 4 l 8 0 M -4 8 l -6 5 M 4 8 l 6 5" ${l}/>`;
    case 'capricorn': return `<path d="M -12 0 q 2 -10 12 -8 l 4 -6 l 1 7 q 6 2 6 9 q 0 6 -6 8 q 6 -6 0 -9 q -4 6 -12 5 l 0 6 h -3 z" ${g}/><path d="M -2 -8 q -6 -8 -10 -3" ${l}/>`;
    case 'medusa': return `<circle r="7" ${g}/><path d="M -3 -1 h 0.1 M 3 -1 h 0.1 M -3 3 q 3 2 6 0" fill="none" stroke="${line}" stroke-width="1.6" stroke-linecap="round"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = (i / 8) * 2 * Math.PI; const x = Math.cos(a) * 8, y = Math.sin(a) * 8; return `<path d="M ${x.toFixed(1)} ${y.toFixed(1)} q ${(Math.cos(a + 1) * 5).toFixed(1)} ${(Math.sin(a + 1) * 5).toFixed(1)} ${(Math.cos(a) * 6).toFixed(1)} ${(Math.sin(a) * 6).toFixed(1)}" ${l}/>`; }).join('');
    case 'spqr': return `<text x="0" y="4" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="10" fill="${gold}" stroke="${line}" stroke-width="0.3">SPQR</text>`;
    case 'legio': return `<text x="0" y="-1" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="7.5" fill="${gold}">LEGIO</text><text x="0" y="9" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="9" fill="${gold}">IX</text>`;
    case 'draco': return `<path d="M -13 -4 q 6 -6 12 0 q 6 6 12 0 l 2 6 q -8 6 -14 0 q -6 -6 -12 0 z" ${g}/><circle cx="-9" cy="-2" r="1.3" fill="${line}"/>`;
    case 'wreath': return emblemSvg('laurel', gold, line) + `<circle r="3" ${g}/>`;
    case 'check': return `<path d="M -8 0 l 5 6 l 11 -12" fill="none" stroke="${gold}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    default: return `<path d="M -2 -2 l -11 -9 M 2 -2 l 11 -9 M -3 3 l -11 6 M 3 3 l 11 6" ${l}/><path d="M 0 -12 l -3 10 h 2 l -2 12 l 6 -14 h -2 l 2 -8 z" ${g}/>`;   // wings and bolts
  }
}
function shield(p, emblemP, P) {
  const f = P.c(p.field || '#8B1E1E'), rim = p.rim || '#C9A227', e = dark(p.field || '#8B1E1E', 0.4); const cx = 142, cy = 152;
  const shape = p.shape === 'round' ? `<circle cx="${cx}" cy="${cy}" r="33"` : p.shape === 'oval' ? `<ellipse cx="${cx}" cy="${cy}" rx="27" ry="42"`
    : p.shape === 'hex' ? `<path d="M ${cx} ${cy - 46} l 26 16 v 60 l -26 16 l -26 -16 v -60 z"` : p.shape === 'long' ? `<path d="M ${cx - 22} ${cy - 40} q 22 -18 44 0 v 80 q -22 18 -44 0 z"`
    : `<path d="M ${cx - 27} ${cy - 46} q 27 -8 54 0 v 92 q -27 8 -54 0 z"`;
  return `${shape} fill="${f}" stroke="${rim}" stroke-width="3.2"/>${shape} fill="none" stroke="${e}" stroke-width="1"/>
    <path d="M ${cx - 16} ${cy - 30} q 4 -6 12 -8" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g transform="translate(${cx} ${cy})">${emblemSvg(emblemP.device)}</g><circle cx="${cx}" cy="${cy}" r="${emblemP.device === 'wings' || !emblemP.device ? 5 : 0}" fill="${P.m(p.boss ? 'gold' : 'bronze')}" stroke="#5E3F16" stroke-width="0.8"/>`;
}
function weapon(p, P) {
  const m = p.metal || 'steel'; const x = 56;
  const hilt = (y, gold) => `<rect x="${x - 7}" y="${y}" width="14" height="4" rx="1.5" fill="${P.m(gold ? 'gold' : 'bronze')}" stroke="#5E3F16" stroke-width="0.8"/><rect x="${x - 2.5}" y="${y + 4}" width="5" height="13" rx="2" fill="${P.c('#5A3F22')}" stroke="#2A1C0E" stroke-width="0.8"/><circle cx="${x}" cy="${y + 19}" r="3.4" fill="${P.m(gold ? 'gold' : 'bronze')}" stroke="#5E3F16" stroke-width="0.8"/>`;
  const blade = (top, y, w) => `<path d="M ${x} ${top} l ${w} 10 V ${y} h ${-2 * w} V ${top + 10} z" fill="${P.m(m)}" stroke="${P.edge(m)}" stroke-width="1"/><path d="M ${x} ${top + 4} V ${y}" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="1"/>`;
  switch (p.kind) {
    case 'pugio': return blade(118, 146, 4.5) + hilt(146, false);
    case 'spatha': return blade(62, 146, 4) + hilt(146, false);
    case 'pilum': return `<rect x="${x - 2}" y="40" width="4" height="232" rx="1.5" fill="${P.c('#8A6A3A')}" stroke="#4A3414" stroke-width="0.8"/><path d="M ${x} 10 l 3.5 12 h -7 z" fill="${P.m('iron')}" stroke="#3F434B" stroke-width="0.8"/><rect x="${x - 1.2}" y="22" width="2.4" height="40" fill="${P.m('iron')}"/><rect x="${x - 4}" y="60" width="8" height="12" fill="${P.m('iron')}" stroke="#3F434B" stroke-width="0.8"/>`;
    case 'vitis': return `<path d="M ${x} 96 q 5 20 0 40 q -5 20 0 40 q 5 20 0 40 q -4 16 0 30" fill="none" stroke="#5A3F22" stroke-width="5" stroke-linecap="round"/><path d="M ${x} 96 q 5 20 0 40 q -5 20 0 40 q 5 20 0 40 q -4 16 0 30" fill="none" stroke="#8A6A3A" stroke-width="2" stroke-linecap="round"/><circle cx="${x}" cy="94" r="4" fill="#5A3F22"/>`;
    case 'trident': return `<rect x="${x - 2}" y="50" width="4" height="222" rx="1.5" fill="${P.c('#5A3F22')}" stroke="#2A1C0E" stroke-width="0.8"/><path d="M ${x - 12} 22 v 22 q 12 10 24 0 v -22 l -3 6 v 14 q -9 6 -18 0 v -14 z M ${x - 1.6} 14 l 1.6 -6 l 1.6 6 v 34 h -3.2 z" fill="${P.m(m)}" stroke="${P.edge(m)}" stroke-width="0.9"/>`;
    case 'aquila': return `<rect x="${x - 2}" y="46" width="4" height="226" rx="1.5" fill="${P.c('#5A3F22')}" stroke="#2A1C0E" stroke-width="0.8"/><rect x="${x - 9}" y="42" width="18" height="5" rx="1.5" fill="${P.m('gold')}" stroke="#7A5A0E" stroke-width="0.8"/>
      <path d="M ${x} 40 l -18 -12 l 6 -2 l -8 -8 l 12 2 l 4 -8 l 4 6 l 4 -6 l 4 8 l 12 -2 l -8 8 l 6 2 z" fill="${P.m('gold')}" stroke="#7A5A0E" stroke-width="0.9"/><circle cx="${x}" cy="16" r="3.2" fill="${P.m('gold')}" stroke="#7A5A0E" stroke-width="0.8"/>`;
    case 'fasces': return `<rect x="${x - 6}" y="70" width="12" height="150" rx="3" fill="${P.c('#8A6A3A')}" stroke="#4A3414" stroke-width="1"/>${[0, 1, 2, 3, 4].map(i => `<path d="M ${x - 6} ${84 + i * 30} l 12 8 M ${x + 6} ${84 + i * 30} l -12 8" stroke="#8B1E1E" stroke-width="2"/>`).join('')}<path d="M ${x + 5} 76 q 20 -4 18 22 q -8 -6 -18 -4 z" fill="${P.m('steel')}" stroke="#4C515A" stroke-width="1"/>`;
    default: return blade(96, 146, 5.5) + hilt(146, m === 'gold');
  }
}
function banner(p, P) {
  const x = 18, c = p.cloth || '#8B1E1E';
  return `<rect x="${x - 2}" y="34" width="4" height="238" rx="1.5" fill="${P.c('#5A3F22')}" stroke="#2A1C0E" stroke-width="0.8"/><path d="M ${x} 34 l -5 -12 l 5 -8 l 5 8 z" fill="${P.m('gold')}" stroke="#7A5A0E" stroke-width="0.8"/>
    <rect x="${x - 22}" y="42" width="44" height="4" rx="1.5" fill="${P.m('bronze')}" stroke="#5E3F16" stroke-width="0.8"/><path d="M ${x - 20} 46 h 40 v 52 l -6 6 l -7 -6 l -7 6 l -7 -6 l -7 6 l -6 -6 z" fill="${P.c(c)}" stroke="${p.fringe || dark(c, 0.45)}" stroke-width="${p.fringe ? 2 : 1.2}"/>
    <g transform="translate(${x} 72) scale(0.9)">${emblemSvg(p.device)}</g>`;
}
/** A backdrop for a 200 x 300 figure: sky bands and one silhouette. */
export function backdropSvg(p, id = 'bd' + (++uid)) {
  const [a, b, c] = p.sky || ['#2B2440', '#B4573A', '#F0C27A'];
  const sil = { camp: 'M 0 230 l 30 -40 l 30 40 l 20 -30 l 24 30 l 30 -46 l 34 46 l 32 -30 V 300 H 0 Z', hall: 'M 0 300 V 120 h 14 V 300 M 46 300 V 120 h 14 V 300 M 140 300 V 120 h 14 V 300 M 186 300 V 120 h 14 V 300 M 0 112 h 200 v 10 H 0 Z',
    forum: 'M 0 240 h 200 V 300 H 0 Z M 20 240 V 170 h 60 v 70 M 16 170 l 34 -24 l 34 24 Z M 120 240 V 190 h 60 v 50 M 116 190 l 34 -18 l 34 18 Z', alps: 'M 0 250 l 40 -90 l 26 40 l 34 -80 l 40 70 l 24 -30 l 36 90 V 300 H 0 Z',
    fleet: 'M 0 236 h 200 V 300 H 0 Z M 30 236 q 20 14 44 0 l -4 -8 h -36 z M 50 228 V 190 l 22 24 z M 120 240 q 24 16 52 0 l -5 -9 h -42 z M 144 231 V 184 l 26 30 z', arena: 'M 0 300 V 190 q 100 -50 200 0 V 300 Z M 10 210 q 90 -40 180 0 M 14 236 q 86 -34 172 0',
    palatine: 'M 0 250 h 200 V 300 H 0 Z M 40 250 V 160 h 120 v 90 M 34 160 l 66 -40 l 66 40 Z M 56 250 V 172 M 78 250 V 172 M 100 250 V 172 M 122 250 V 172 M 144 250 V 172' }[p.scene] || '';
  const line = p.scene === 'arena' || p.scene === 'hall' || p.scene === 'palatine';
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>
    <rect x="0" y="0" width="200" height="300" fill="url(#${id})"/><path d="${sil}" fill="${dark(c, 0.42)}" fill-opacity="0.82" ${line ? `stroke="${dark(c, 0.3)}" stroke-width="2"` : ''}/>`;
}
/** The ring around a portrait: centre (100, 66), radius 62. */
export function frameSvg(p, P = paints('fr' + (++uid)), withDefs = true) {
  const m = p.metal || 'bronze'; const cx = 100, cy = 66, r = 60;
  let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${P.m(m)}" stroke-width="9"/><circle cx="${cx}" cy="${cy}" r="${r + 4.5}" fill="none" stroke="${P.edge(m)}" stroke-width="1.2"/><circle cx="${cx}" cy="${cy}" r="${r - 4.5}" fill="none" stroke="${P.edge(m)}" stroke-width="1.2"/>`;
  const around = (n, fn) => { let o = ''; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI - Math.PI / 2; o += fn(cx + Math.cos(a) * r, cy + Math.sin(a) * r, (a * 180) / Math.PI + 90, i); } return o; };
  if (p.ring === 'studs') s += around(16, (x, y) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="${P.m('steel')}" stroke="${P.edge(m)}" stroke-width="0.7"/>`);
  else if (p.ring === 'meander') s += around(24, (x, y, rot) => `<path d="M -3 2 v -4 h 6 v 3 h -3" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)})" fill="none" stroke="${P.edge(m)}" stroke-width="1.3"/>`);
  else if (p.ring === 'laurel') s += around(26, (x, y, rot, i) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6.5" ry="2.6" transform="rotate(${(rot + (i % 2 ? 35 : -35)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${P.m('laurel')}" stroke="#2E4418" stroke-width="0.6"/>`);
  else if (p.ring === 'marble') s += around(8, (x, y) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="${P.m('gold')}" stroke="#7A5A0E" stroke-width="0.7"/>`);
  else if (p.ring === 'torque') s += around(36, (x, y, rot) => `<path d="M -3 -4 l 6 8" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)})" stroke="${P.edge(m)}" stroke-width="1.4"/>`) + `<circle cx="${cx - 9}" cy="${cy + r}" r="5.5" fill="${P.m('gold')}" stroke="#7A5A0E"/><circle cx="${cx + 9}" cy="${cy + r}" r="5.5" fill="${P.m('gold')}" stroke="#7A5A0E"/>`;
  else if (p.ring === 'tier') s += around(4 + (p.tier || 1) * 2, (x, y, rot) => `<path d="M 0 -6 l 4.5 6 l -4.5 6 l -4.5 -6 z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)})" fill="${P.m(p.tier >= 5 ? 'gold' : m)}" stroke="${P.edge(m)}" stroke-width="0.8"/>`);
  else if (p.ring === 'oldladder') s += around(11, (x, y, rot) => `<path d="M -4 4 h 8 M 0 4 v -8" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)})" stroke="${P.edge(m)}" stroke-width="1.6"/>`) + `<path d="M ${cx - 16} ${cy + r + 2} l 16 9 l 16 -9 l -4 14 h -24 z" fill="${P.m('gold')}" stroke="#7A5A0E" stroke-width="1"/><text x="${cx}" y="${cy + r + 14}" text-anchor="middle" font-family="Georgia, serif" font-size="8" font-weight="700" fill="#3E2D0C">XI</text>`;
  return withDefs ? `<defs>${P.defs}</defs>${s}` : s;
}

// ---- the whole figure -------------------------------------------------------------------------------------------
const SLOT_LAYERS = ['helmet', 'crest', 'armour', 'cloak', 'shield', 'emblem', 'weapon'];
const part = (lo, slot) => (lo && lo[slot] && lo[slot].p) || baseOf(slot).p;

/** The figure's layers, back to front, as one string in 200 x 300 space (no <svg> wrapper, no frame). */
export function figureSvg(lo, P, { banner: withBanner = false } = {}) {
  const a = part(lo, 'armour'); const h = part(lo, 'helmet'); const toga = a.kind === 'toga';
  return (withBanner ? banner(part(lo, 'banner'), P) : '') + cloakBack(part(lo, 'cloak'), P) + legs(P, toga)
    + arm(P, -1, a.kind === 'manica' || toga ? null : P.c('#7A2A1E')) + arm(P, 1, toga ? null : P.c('#7A2A1E')) + armour(a, P) + cloakClasp(part(lo, 'cloak'))
    + weapon(part(lo, 'weapon'), P) + head(P) + helmet(h, P) + crest(part(lo, 'crest'), P, h.shape) + shield(part(lo, 'shield'), part(lo, 'emblem'), P);
}

/**
 * The avatar as an SVG string.
 *   view 'bust'  a round portrait (head, shoulders, the top of the shield), optionally inside the equipped frame
 *   view 'full'  the whole figure, optionally with banner and backdrop
 */
export function avatarSvg(lo, { size = 64, view = 'bust', frame = true, banner: withBanner = false, backdrop = false, label = '' } = {}) {
  const id = 'av' + (++uid); const P = paints(id);
  const fig = figureSvg(lo, P, { banner: withBanner && view === 'full' });
  const aria = label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
  if (view === 'full') {
    const bd = backdrop ? backdropSvg(part(lo, 'backdrop'), id + 'bd') : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" width="${Math.round(size * 2 / 3)}" height="${size}" ${aria}>${bd}<ellipse cx="100" cy="274" rx="62" ry="7" fill="#000" fill-opacity="0.28"/>${fig}<defs>${P.defs}</defs></svg>`;
  }
  const fr = frame ? frameSvg(part(lo, 'frame'), P, false) : '';
  const bd = part(lo, 'backdrop'); const sky = (bd.sky || ['#2B2440', '#B4573A', '#F0C27A']);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="30 -4 140 140" width="${size}" height="${size}" ${aria}><defs>${`<clipPath id="${id}c"><circle cx="100" cy="66" r="58"/></clipPath><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>`}</defs>
    <circle cx="100" cy="66" r="58" fill="url(#${id}s)"/><g clip-path="url(#${id}c)"><g transform="translate(100 66) scale(1.12) translate(-100 -74)">${fig}</g></g>${fr}<defs>${P.defs}</defs></svg>`;
}
/** A page element holding the avatar. */
export function avatarEl(lo, opts = {}) {
  const w = document.createElement('span'); w.className = 'avatar v-avatar' + (opts.view === 'full' ? ' full' : ''); if (!opts.label) w.setAttribute('aria-hidden', 'true');
  w.innerHTML = avatarSvg(lo, opts); return w;
}
/** Which slots this renderer draws, and with what: used by the catalogue test (every item must change the picture). */
export const AVATAR_SLOTS = [...SLOT_LAYERS, 'banner', 'frame', 'backdrop'];
export function renderSlotSample(slot, it) {
  const lo = { [slot]: it };
  if (slot === 'frame') return frameSvg(it.p);
  if (slot === 'backdrop') return backdropSvg(it.p);
  if (slot === 'banner') return avatarSvg(lo, { view: 'full', banner: true });
  return avatarSvg(lo, { view: 'full' });
}
