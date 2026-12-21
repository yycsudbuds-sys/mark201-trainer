// World and moment skins (V3 Phase 3): renderers, previews and CSS variables for the ten slots app/avatar.js does not
// draw: table, map, field, army, capital, triumph, seal, horn, emote, title.
//
// Every drawing is read from the item's parameters (`p` in app/catalogue.js), never from its id, so a new catalogue row
// with the same parameter shape is drawn for free. Unknown or missing values fall back to the slot's own default
// drawing; nothing here throws on bad data. Where a slot has no parameter for something the picture needs, the renderer
// reads it from the colours (a near-black sky is night, a gold edge is gilt) and accepts an optional override in `p`:
//   table   p.finish 'wood' | 'stone' | 'metal' | 'glass', p.border 'plain' | 'relief' | 'mosaic' | 'gilt'
//   field   p.weather 'sun' | 'dusk' | 'night' | 'torch' | 'storm' | 'snow'
//   horn    p.instrument 'cornu' | 'tuba' | 'bucina' | 'lituus' | 'drum' | 'lyre', p.metal (any avatar metal)
//   title   p.plaque 'stone' | 'bronze' | 'silver' | 'gold'
// Same hand as the legionary: flat shapes, two or three tone shading lit from the upper left, a light edge, gradient
// ids unique per call, viewBox based, no external assets. Pure strings, so node can test every item.
import { SLOTS, item as catalogueItem, baseOf } from './catalogue.js';
import { AVATAR_SLOTS, renderSlotSample, emblemSvg } from './avatar.js';

export const SKIN_SLOTS = ['table', 'map', 'field', 'army', 'capital', 'triumph', 'seal', 'horn', 'emote', 'title'];
const SLOT_KEYS = new Set(SLOTS.map(s => s.key));

// ---- colour ------------------------------------------------------------------------------------------------------
const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
/** A safe #RRGGBB: anything that is not a hex colour becomes the fallback. */
function hex(c, fb) { if (typeof c === 'string') { const m = c.trim().match(HEX); if (m) { let h = m[1]; if (h.length === 3) h = [...h].map(x => x + x).join(''); return '#' + h.toUpperCase(); } } return fb; }
const rgbOf = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const toHex = a => '#' + a.map(c => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0')).join('').toUpperCase();
const mix = (a, b, t) => { const x = rgbOf(a), y = rgbOf(b); return toHex(x.map((c, i) => c + (y[i] - c) * t)); };
const dark = (h, k = 0.6) => toHex(rgbOf(h).map(c => c * k));
const light = (h, k = 0.35) => toHex(rgbOf(h).map(c => c + (255 - c) * k));
const lum = h => { const [r, g, b] = rgbOf(h); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
function hsl(h) {
  const [r, g, b] = rgbOf(h).map(c => c / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn; const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hh * 60, s, l];
}
const hueGap = (a, b) => { const d = Math.abs(hsl(a)[0] - hsl(b)[0]) % 360; return d > 180 ? 360 - d : d; };
const ink = bg => (lum(bg) > 0.45 ? '#2A1C0E' : '#F6E9C8');   // legible line or text colour on a background
const METALS = {
  iron: ['#B9BCC2', '#7E838C', '#3F434B'], steel: ['#DADDE2', '#9AA0AA', '#4C515A'], bronze: ['#E6C078', '#B0813A', '#5E3F16'],
  silver: ['#F4F5F7', '#B9BEC6', '#6A6F78'], gold: ['#FFE9A6', '#D9A927', '#7A5A0E'], purple: ['#B46AA0', '#66023C', '#2E0119'],
  laurel: ['#C9D98A', '#6E8C3A', '#2E4418'], marble: ['#FBF8F1', '#D9D2C4', '#8E8674'], stone: ['#EEDCB0', '#CDB47C', '#7E6A40'],
};
const SKIN = ['#E9BC92', '#C98F62', '#8A5A3C'];
const LINE = '#2A1C0E';
const RARITY_STEP = { common: 0, rare: 1, epic: 2, legendary: 3 };

// ---- small helpers -----------------------------------------------------------------------------------------------
const f = v => +(+v).toFixed(1);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rad = d => (d * Math.PI) / 180;
/** A small seeded random source, so every preview is the same picture every time. */
function rng(seed) {
  let h = 2166136261 >>> 0; for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return () => { h = (h + 0x6D2B79F5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
let uid = 0;
/** Gradients and clip paths for one render; ids are unique per call. */
function paints(id) {
  const made = new Map(); let defs = '';
  const add = (key, make) => { if (!made.has(key)) { const gid = `${id}g${made.size}`; made.set(key, gid); defs += make(gid); } return `url(#${made.get(key)})`; };
  const stops = list => list.map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op != null ? ` stop-opacity="${op}"` : ''}/>`).join('');
  const lin = (key, list, x2 = 1, y2 = 1) => add('l' + key, gid => `<linearGradient id="${gid}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`);
  return {
    get defs() { return defs; },
    c: h => lin('c' + h, [[0, light(h, 0.28)], [0.5, h], [1, dark(h, 0.55)]]),
    m: name => { const s = METALS[name] || METALS.bronze; return lin('m' + name, [[0, s[0]], [0.45, s[1]], [1, s[2]]]); },
    v: (key, list) => lin('v' + key, list, 0, 1),
    lin,
    radial: (key, list, cx = 0.5, cy = 0.5, r = 0.5) => add('r' + key, gid => `<radialGradient id="${gid}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`),
    clip: (key, shape) => add('k' + key, gid => `<clipPath id="${gid}">${shape}</clipPath>`),
    skin: () => lin('skin', [[0, SKIN[0]], [0.6, SKIN[1]], [1, SKIN[2]]]),
  };
}
const TILE = '<rect x="0" y="0" width="120" height="120" rx="12"/>';
function svg(inner, P, size, label) {
  const aria = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}" class="skin-sample" ${aria}><defs>${P.defs}</defs><g clip-path="${P.clip('tile', TILE)}">${inner}</g></svg>`;
}
const pOf = it => (it && it.p && typeof it.p === 'object' ? it.p : {});
const baseP = slot => { const b = baseOf(slot); return (b && b.p) || {}; };
function colourList(list, fb) { const out = (Array.isArray(list) ? list : []).map(c => hex(c, null)).filter(Boolean); return out.length ? out : fb.slice(); }
/** A dark tile with a warm glow, the stage for objects (horn, emote, title). */
function stage(P, glow = '#E3C76A') {
  return `<rect width="120" height="120" fill="${P.v('stage', [[0, '#2F241C'], [1, '#140F0B']])}"/><circle cx="60" cy="58" r="62" fill="${P.radial('glow' + glow, [[0, glow, 0.26], [1, glow, 0]])}"/>`;
}
/** A parchment campaign-map patch (army, capital): grid, a river and a road. */
function mapPatch(P) {
  let s = `<rect width="120" height="120" fill="${P.lin('parch', [[0, '#E8D9B0'], [0.6, '#D9C79A'], [1, '#B9A574']])}"/>`;
  s += `<path d="M 0 30 H 120 M 0 60 H 120 M 0 90 H 120 M 30 0 V 120 M 60 0 V 120 M 90 0 V 120" stroke="#8E7A4E" stroke-opacity="0.22" stroke-width="0.8"/>`;
  s += `<path d="M -4 22 C 20 30 30 14 52 20 S 92 10 124 18" fill="none" stroke="#6F8A8E" stroke-width="4" stroke-opacity="0.55" stroke-linecap="round"/><path d="M 0 106 C 30 98 50 112 80 102 S 110 96 120 100" fill="none" stroke="#7E6A40" stroke-width="1.4" stroke-dasharray="4 3" stroke-opacity="0.6"/>`;
  return s + `<rect width="120" height="120" fill="${P.radial('vig', [[0.55, '#000000', 0], [1, '#3B2A17', 0.4]])}"/>`;
}

// ---- table: a corner of the war table top -----------------------------------------------------------------------
const FINISHES = ['wood', 'stone', 'metal', 'glass'], BORDERS = ['plain', 'relief', 'mosaic', 'gilt'];
function inferFinish(top, edge, rarity) {
  if (lum(top) > 0.62) return 'stone';
  if (lum(top) < 0.11) return 'glass';
  const [, s, l] = hsl(top);
  return (RARITY_STEP[rarity] || 0) >= 1 && hueGap(top, edge) < 25 && s > 0.2 && l > 0.3 ? 'metal' : 'wood';
}
function inferBorder(top, edge, rarity) {
  const [h, s, l] = hsl(edge);
  if (h >= 36 && h <= 58 && s > 0.45 && l > 0.35) return 'gilt';
  if (hueGap(top, edge) > 60 && s > 0.25) return 'mosaic';
  return (RARITY_STEP[rarity] || 0) >= 1 ? 'relief' : 'plain';
}
function tableSample(it, P) {
  const p = pOf(it), b = baseP('table'); const top = hex(p.wood, hex(b.wood, '#6B4B2A')), edge = hex(p.edge, hex(b.edge, '#3B2A17'));
  const finish = FINISHES.includes(p.finish) ? p.finish : inferFinish(top, edge, it.rarity);
  const border = BORDERS.includes(p.border) ? p.border : inferBorder(top, edge, it.rarity);
  const X = 98, Y = 84, DX = 8, DY = 12;   // the corner of the top, and the depth of the edge
  let s = `<rect width="120" height="120" fill="${P.v('floor', [[0, '#2A1F17'], [1, '#100B08']])}"/>`;
  s += `<path d="M -4 ${Y + DY} H ${X + DX} V -4 H 124 V 124 H -4 Z" fill="#000000" fill-opacity="0.25"/>`;
  // the leg under the corner, then the two faces of the edge
  s += `<path d="M ${X - 6} ${Y + DY} h 14 l -2 6 q 4 6 0 12 l 2 12 h -14 l 2 -12 q -4 -6 0 -12 z" fill="${P.c(edge)}" stroke="${dark(edge, 0.4)}" stroke-width="1"/>`;
  s += `<path d="M ${X} -4 L ${X + DX} ${-4 + DY} V ${Y + DY} L ${X} ${Y} Z" fill="${dark(edge, 0.72)}" stroke="${dark(edge, 0.4)}" stroke-width="1"/>`;
  s += `<path d="M -4 ${Y} H ${X} L ${X + DX} ${Y + DY} H -4 Z" fill="${P.v('face' + edge, [[0, light(edge, 0.18)], [1, dark(edge, 0.7)]])}" stroke="${dark(edge, 0.4)}" stroke-width="1"/>`;
  s += `<path d="M -4 ${Y + 4} H ${X + 2.6} M ${X + 2.6} ${Y + 4} L ${X + 2.6} -4" stroke="${dark(edge, 0.45)}" stroke-width="1.2" fill="none"/><path d="M -4 ${Y + 1.2} H ${X + 0.8}" stroke="${light(edge, 0.4)}" stroke-opacity="0.7" stroke-width="1"/>`;
  // the top
  const topPath = `M -4 -4 H ${X} V ${Y} H -4 Z`;
  const fill = finish === 'metal' ? P.lin('metal' + top, [[0, light(top, 0.5)], [0.32, top], [0.5, light(top, 0.3)], [0.72, top], [1, dark(top, 0.55)]])
    : finish === 'glass' ? P.lin('glass' + top, [[0, light(top, 0.16)], [0.5, top], [1, dark(top, 0.5)]]) : P.c(top);
  s += `<path d="${topPath}" fill="${fill}" stroke="${dark(top, 0.45)}" stroke-width="1"/>`;
  const R = rng('table' + top + edge);
  if (finish === 'wood') {
    for (let i = 0; i < 8; i++) { const y = 4 + i * 10.5 + R() * 3; s += `<path d="M -4 ${f(y)} C 24 ${f(y - 3 - R() * 3)} 52 ${f(y + 3 + R() * 3)} ${X} ${f(y + R() * 2)}" fill="none" stroke="${dark(top, 0.7)}" stroke-opacity="0.5" stroke-width="${f(0.8 + R() * 0.8)}"/><path d="M -4 ${f(y + 3.6)} C 30 ${f(y + 1)} 60 ${f(y + 6)} ${X} ${f(y + 4)}" fill="none" stroke="${light(top, 0.2)}" stroke-opacity="0.3" stroke-width="0.7"/>`; }
    s += `<ellipse cx="66" cy="47" rx="7" ry="2.8" fill="${dark(top, 0.75)}" stroke="${dark(top, 0.55)}" stroke-width="0.8"/><ellipse cx="66" cy="47" rx="11" ry="4.6" fill="none" stroke="${dark(top, 0.7)}" stroke-opacity="0.45" stroke-width="0.8"/>`;
  } else if (finish === 'stone') {
    const vein = mix(top, '#5E574C', 0.55);
    for (let i = 0; i < 4; i++) { let x = R() * 40 + i * 24 - 10, y = -4; let d = `M ${f(x)} ${y}`; while (y < Y) { x += (R() - 0.35) * 14; y += 8 + R() * 10; d += ` L ${f(x)} ${f(Math.min(y, Y))}`; } s += `<path d="${d}" fill="none" stroke="${vein}" stroke-opacity="${f(0.35 + R() * 0.3)}" stroke-width="${f(0.6 + R() * 0.8)}" stroke-linejoin="round"/>`; }
    for (let i = 0; i < 40; i++) s += `<circle cx="${f(R() * X)}" cy="${f(R() * Y)}" r="${f(0.4 + R() * 0.6)}" fill="${vein}" fill-opacity="0.25"/>`;
  } else if (finish === 'glass') {
    s += `<path d="M 20 -4 L 46 -4 L -4 46 L -4 20 Z" fill="#FFFFFF" fill-opacity="0.08"/><path d="M 54 -4 L 62 -4 L -4 62 L -4 54 Z" fill="#FFFFFF" fill-opacity="0.06"/><path d="M 64 ${Y - 6} L ${X - 4} ${Y - 30}" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.2" stroke-linecap="round"/>`;
    for (let i = 0; i < 14; i++) s += `<circle cx="${f(R() * X)}" cy="${f(R() * Y)}" r="${f(0.4 + R() * 0.5)}" fill="${light(edge, 0.3)}" fill-opacity="${f(0.3 + R() * 0.4)}"/>`;
  } else {   // metal: a hammered, polished plate
    for (let i = 0; i < 46; i++) s += `<circle cx="${f(R() * X)}" cy="${f(R() * Y)}" r="${f(1 + R() * 1.6)}" fill="${dark(top, 0.7)}" fill-opacity="0.16"/>`;
  }
  // the border band along the near edges
  const bx = X - 9, by = Y - 9;
  if (border === 'relief') {
    s += `<path d="M -4 ${by - 5} H ${bx + 5} V -4" fill="none" stroke="${dark(top, 0.55)}" stroke-width="11"/><path d="M -4 ${by - 5} H ${bx + 5} V -4" fill="none" stroke="${P.lin('rel' + top, [[0, light(top, 0.3)], [1, dark(top, 0.75)]])}" stroke-width="9"/>`;
    for (let x = -2; x < bx - 2; x += 9) s += `<path d="M ${x} ${by - 2} v -6 h 6 v 4 h -3 v -1" fill="none" stroke="${dark(top, 0.45)}" stroke-width="1.3"/><path d="M ${x - 0.6} ${by - 2.6} v -6 h 6" fill="none" stroke="${light(top, 0.45)}" stroke-opacity="0.7" stroke-width="0.7"/>`;
    for (let y = -2; y < by - 10; y += 9) s += `<path d="M ${bx + 2} ${y} h 6 v 6 h -4 v -3 h 1" fill="none" stroke="${dark(top, 0.45)}" stroke-width="1.3"/>`;
    s += `<circle cx="${bx + 5}" cy="${by - 5}" r="4.4" fill="${P.c(top)}" stroke="${dark(top, 0.45)}" stroke-width="1"/>`;
  } else if (border === 'mosaic') {
    const tones = [edge, light(edge, 0.55), '#F0E6D2', dark(edge, 0.7)];
    for (let x = -4, i = 0; x < bx + 8; x += 4.2, i++) for (let r = 0; r < 2; r++) s += `<rect x="${f(x)}" y="${f(by - 8 + r * 4.2)}" width="3.6" height="3.6" fill="${tones[(i + r * 2) % 4]}"/>`;
    for (let y = -4, i = 0; y < by - 8; y += 4.2, i++) for (let r = 0; r < 2; r++) s += `<rect x="${f(bx + r * 4.2)}" y="${f(y)}" width="3.6" height="3.6" fill="${tones[(i + r * 2 + 1) % 4]}"/>`;
    s += `<path d="M -4 ${by - 9.2} H ${bx - 1.2} V -4 M -4 ${by + 1.2} H ${bx + 9.4} V -4" fill="none" stroke="${dark(edge, 0.6)}" stroke-width="0.9"/>`;
  } else if (border === 'gilt') {
    s += `<path d="M -4 ${by - 3} H ${bx + 3} V -4" fill="none" stroke="${edge}" stroke-width="2.6"/><path d="M -4 ${by - 8} H ${bx - 2} V -4" fill="none" stroke="${edge}" stroke-width="0.9"/>`;
    for (let x = 2; x < bx; x += 6) s += `<circle cx="${x}" cy="${by + 2}" r="1.4" fill="${light(edge, 0.25)}" stroke="${dark(edge, 0.6)}" stroke-width="0.4"/>`;
    for (let y = 2; y < by - 4; y += 6) s += `<circle cx="${bx + 8}" cy="${y}" r="1.4" fill="${light(edge, 0.25)}" stroke="${dark(edge, 0.6)}" stroke-width="0.4"/>`;
    s += `<path d="M ${bx + 3} ${by - 9} l 2.4 4.6 l 4.6 1.4 l -4.6 1.4 l -2.4 4.6 l -2.4 -4.6 l -4.6 -1.4 l 4.6 -1.4 z" fill="${light(edge, 0.2)}" stroke="${dark(edge, 0.55)}" stroke-width="0.6"/>`;
  } else {
    s += `<path d="M -4 ${by - 2} H ${bx + 2} V -4" fill="none" stroke="${edge}" stroke-opacity="0.85" stroke-width="1.4"/><path d="M -4 ${by - 4.2} H ${bx - 0.2} V -4" fill="none" stroke="${light(top, 0.35)}" stroke-opacity="0.45" stroke-width="0.8"/>`;
  }
  // what lies on it: the corner of a campaign map, a legion marker and a stylus
  s += `<g transform="rotate(-7 20 18)"><path d="M -8 -8 H 46 L 44 10 L 47 24 L 40 34 H -8 Z" fill="#000000" fill-opacity="0.3" transform="translate(2 3)"/><path d="M -8 -8 H 46 L 44 10 L 47 24 L 40 34 H -8 Z" fill="${P.lin('mapc', [[0, '#EEDFB6'], [1, '#CDB47C']])}" stroke="#8E7A4E" stroke-width="0.8"/>`;
  s += `<path d="M -8 20 C 6 12 14 26 30 16 S 42 10 46 12" fill="none" stroke="#5E7A86" stroke-width="2.4" stroke-opacity="0.7"/><path d="M 4 4 l 4 -6 l 4 6 M 14 6 l 3 -4 l 3 4" fill="none" stroke="#3B2A17" stroke-width="1"/><path d="M 22 28 l 3 -3 l 3 3 l -3 3 z" fill="#8B1E1E"/></g>`;
  s += `<g transform="translate(40 40)"><ellipse cx="2" cy="9" rx="9" ry="3" fill="#000000" fill-opacity="0.35"/><rect x="-7" y="-4" width="14" height="11" rx="2" fill="${P.c('#8B1E1E')}" stroke="#4E0F0F" stroke-width="0.9"/><path d="M -7 -4 h 14 v 3 h -14 z" fill="#B0302A"/><circle cx="0" cy="2.6" r="1.6" fill="${P.m('gold')}"/></g>`;
  s += `<path d="M 54 66 L 82 56" stroke="#000000" stroke-opacity="0.35" stroke-width="3" stroke-linecap="round" transform="translate(1.5 2.5)"/><path d="M 54 66 L 82 56" stroke="${P.m('bronze')}" stroke-width="2.4" stroke-linecap="round"/><circle cx="82" cy="56" r="1.8" fill="${P.m('bronze')}" stroke="#5E3F16" stroke-width="0.6"/>`;
  return s;
}

// ---- map: a scrap of the campaign map ----------------------------------------------------------------------------
function mapSample(it, P) {
  const p = pOf(it), b = baseP('map');
  const land = hex(p.land, hex(b.land, '#D9C79A')), sea = hex(p.sea, hex(b.sea, '#B9C4B4')), ink2 = hex(p.ink, hex(b.ink, '#3B2A17'));
  const R = rng('map' + land + sea + ink2);
  let edge = ''; const pts = [];
  for (let x = 8; x <= 112; x += 6.5) pts.push([x, 9 + R() * 3.2]);
  for (let y = 12; y <= 108; y += 6.5) pts.push([110 + R() * 3, y]);
  for (let x = 112; x >= 8; x -= 6.5) pts.push([x, 110 - R() * 3.2]);
  for (let y = 108; y >= 12; y -= 6.5) pts.push([8 + R() * 3, y]);
  edge = 'M ' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L ') + ' Z';
  let s = `<rect width="120" height="120" fill="${P.v('desk', [[0, '#3B2A17'], [1, '#1E140B']])}"/><path d="M 0 40 Q 60 30 120 46 M 0 84 Q 60 76 120 90" stroke="#000000" stroke-opacity="0.25" stroke-width="1.2" fill="none"/>`;
  s += `<g transform="rotate(-3 60 60)"><path d="${edge}" fill="#000000" fill-opacity="0.45" transform="translate(2.5 3.5)"/>`;
  const clip = P.clip('scrap' + uid, `<path d="${edge}"/>`);
  const coast = 'M -2 -2 H 90 C 86 14 99 22 90 33 C 81 43 69 38 65 50 C 61 62 75 70 64 81 C 55 89 40 84 32 96 C 26 104 14 101 -2 106 Z';
  const island = 'M 83 71 c 6 -5 15 -2 16 4 c 1 6 -6 10 -12 9 c -6 -1 -8 -9 -4 -13 z';
  const wave = mix(sea, ink2, 0.45);
  s += `<g clip-path="${clip}"><rect width="120" height="120" fill="${P.v('sea' + sea, [[0, light(sea, 0.14)], [1, dark(sea, 0.82)]])}"/>`;
  s += `<path d="${coast}" fill="none" stroke="${wave}" stroke-opacity="0.22" stroke-width="16"/><path d="${coast}" fill="none" stroke="${wave}" stroke-opacity="0.35" stroke-width="7"/><path d="${island}" fill="none" stroke="${wave}" stroke-opacity="0.35" stroke-width="6"/>`;
  for (const [x, y] of [[96, 52], [78, 96], [104, 100], [52, 108], [100, 34]]) s += `<path d="M ${x} ${y} q 2.5 -2.5 5 0 q 2.5 2.5 5 0" fill="none" stroke="${wave}" stroke-opacity="0.8" stroke-width="1"/>`;
  s += `<path d="${coast}" fill="${P.c(land)}"/><path d="${island}" fill="${P.c(land)}"/>`;
  for (let i = 0; i < 60; i++) s += `<circle cx="${f(R() * 90)}" cy="${f(R() * 100)}" r="0.5" fill="${dark(land, 0.6)}" fill-opacity="0.3"/>`;
  s += `<path d="${coast}" fill="none" stroke="${ink2}" stroke-width="1.5"/><path d="${island}" fill="none" stroke="${ink2}" stroke-width="1.3"/>`;
  for (const [x, y, w] of [[18, 30, 9], [30, 24, 11], [44, 32, 8]]) s += `<path d="M ${x - w / 2} ${y} L ${x} ${y - w * 0.8} L ${x + w / 2} ${y}" fill="${light(land, 0.25)}" stroke="${ink2}" stroke-width="1.1" stroke-linejoin="round"/><path d="M ${x} ${y - w * 0.8} L ${x + w * 0.2} ${y}" stroke="${ink2}" stroke-width="0.6" stroke-opacity="0.6"/>`;
  s += `<path d="M 30 34 C 32 46 22 52 30 62 S 46 72 52 70" fill="none" stroke="${wave}" stroke-width="1.6"/>`;
  s += `<path d="M 14 78 C 26 64 40 58 52 48" fill="none" stroke="${ink2}" stroke-width="1.4" stroke-dasharray="3 2.4"/><path d="M 52 48 l -5.6 0.4 m 5.6 -0.4 l -1.6 5.2" stroke="${ink2}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  s += `<rect x="10" y="76" width="7" height="6" fill="${ink2}"/><path d="M 13.5 76 v -7 l 5 2 l -5 2" fill="${ink2}" stroke="${ink2}" stroke-width="0.8"/><path d="M 56 42 l 6 6 m 0 -6 l -6 6" stroke="${ink2}" stroke-width="1.8" stroke-linecap="round"/>`;
  s += `<g transform="translate(96 92)"><circle r="8" fill="none" stroke="${ink2}" stroke-width="0.8"/><path d="M 0 -11 L 2.2 -2.2 L 11 0 L 2.2 2.2 L 0 11 L -2.2 2.2 L -11 0 L -2.2 -2.2 Z" fill="${ink2}"/><path d="M 0 -11 L 2.2 -2.2 L 0 0 Z M 11 0 L 2.2 2.2 L 0 0 Z M 0 11 L -2.2 2.2 L 0 0 Z M -11 0 L -2.2 -2.2 L 0 0 Z" fill="${light(sea, 0.5)}"/></g>`;
  s += `<rect x="14" y="14" width="92" height="92" fill="none" stroke="${ink2}" stroke-opacity="0.65" stroke-width="0.9"/><rect x="16.5" y="16.5" width="87" height="87" fill="none" stroke="${ink2}" stroke-opacity="0.4" stroke-width="0.5"/></g>`;
  s += `<path d="${edge}" fill="none" stroke="${dark(land, 0.5)}" stroke-width="1.2"/></g>`;
  return s;
}

// ---- field: a strip of battlefield ------------------------------------------------------------------------------
const WEATHERS = ['sun', 'dusk', 'night', 'torch', 'storm', 'snow'];
function inferWeather(s1, s2, ground) {
  const [r2, , b2] = rgbOf(s2);
  if (lum(s1) < 0.06) return r2 - b2 > 20 ? 'torch' : 'night';
  if (lum(s1) < 0.22 && hsl(s1)[1] < 0.3 && lum(s2) < 0.45) return 'storm';
  if (r2 - b2 > 60 && lum(s1) < 0.3) return 'dusk';
  if (lum(ground) > 0.75) return 'snow';
  return 'sun';
}
function troops(x0, n, colour, P, y = 74) {
  let s = '';
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const x = x0 + i * 4.2 + r * 2.1, yy = y - r * 2.6; s += `<path d="M ${f(x)} ${f(yy - 7)} V ${f(yy - 11)}" stroke="#2A2420" stroke-width="0.6"/><rect x="${f(x - 1.6)}" y="${f(yy - 5)}" width="3.2" height="4.4" rx="0.8" fill="${colour}" stroke="#1A1410" stroke-width="0.4"/><circle cx="${f(x)}" cy="${f(yy - 5.8)}" r="1.1" fill="#3F434B"/>`; }
  return s;
}
function fieldSample(it, P) {
  const p = pOf(it), b = baseP('field'); const bs = Array.isArray(b.sky) ? b.sky : [];
  const sky = Array.isArray(p.sky) ? p.sky : [];
  const s1 = hex(sky[0], hex(bs[0], '#7FA7C9')), s2 = hex(sky[1], hex(bs[1], '#DDE6E0')), ground = hex(p.ground, hex(b.ground, '#7A8A4A'));
  const weather = WEATHERS.includes(p.weather) ? p.weather : inferWeather(s1, s2, ground);
  const R = rng('field' + s1 + s2 + ground);
  let s = `<rect width="120" height="84" fill="${P.v('sky' + s1 + s2, [[0, s1], [1, s2]])}"/>`;
  if (weather === 'sun') s += `<circle cx="30" cy="26" r="22" fill="${P.radial('sun', [[0, '#FFF4D0', 0.75], [1, '#FFF4D0', 0]])}"/><circle cx="30" cy="26" r="8" fill="#FFF4D0"/><path d="M 70 22 q 6 -6 14 -2 q 8 -4 12 3 q 6 1 4 6 h -32 q -3 -5 2 -7 z" fill="#FFFFFF" fill-opacity="0.65"/>`;
  else if (weather === 'dusk') s += `<circle cx="62" cy="57" r="30" fill="${P.radial('dusk', [[0, '#FFD27A', 0.8], [1, '#FFD27A', 0]])}"/><circle cx="62" cy="57" r="12" fill="#FFE0A0"/><path d="M 10 30 h 34 M 18 36 h 22 M 76 24 h 30" stroke="${light(s1, 0.25)}" stroke-opacity="0.55" stroke-width="2" stroke-linecap="round"/>`;
  else if (weather === 'night' || weather === 'torch') {
    for (let i = 0; i < 22; i++) s += `<circle cx="${f(R() * 120)}" cy="${f(R() * 56)}" r="${f(0.4 + R() * 0.8)}" fill="#F6F0DC" fill-opacity="${f(0.4 + R() * 0.6)}"/>`;
    s += `<circle cx="92" cy="22" r="8" fill="#E6ECF4"/><circle cx="96" cy="19.5" r="7.2" fill="${s1}"/>`;
  } else if (weather === 'storm') {
    s += `<path d="M -6 30 q 10 -14 26 -8 q 10 -12 26 -4 q 14 -10 28 0 q 16 -8 26 4 q 16 0 26 10 v 10 h -132 z" fill="${dark(s2, 0.75)}"/><path d="M -6 42 q 14 -10 30 -4 q 14 -8 30 0 q 16 -8 32 0 q 14 -6 40 6 v 8 h -132 z" fill="${dark(s2, 0.9)}" fill-opacity="0.9"/>`;
    s += `<path d="M 82 44 l -7 12 h 6 l -6 14 l 14 -18 h -6 l 5 -8 z" fill="#F6F0B0" stroke="#FFFFFF" stroke-width="0.6"/>`;
  } else if (weather === 'snow') s += `<circle cx="84" cy="24" r="16" fill="${P.radial('pale', [[0, '#FFFFFF', 0.7], [1, '#FFFFFF', 0]])}"/><circle cx="84" cy="24" r="6" fill="#FFFFFF" fill-opacity="0.85"/>`;
  // hills, the two armies, the ground
  s += `<path d="M 0 66 Q 16 52 34 60 T 70 56 T 104 54 T 124 60 V 84 H 0 Z" fill="${mix(s2, ground, 0.45)}"/>`;
  s += `<path d="M 0 74 Q 30 66 60 72 T 124 70 V 86 H 0 Z" fill="${mix(ground, s2, 0.22)}"/>`;
  s += `<path d="M 30 64 V 52" stroke="#2A2420" stroke-width="0.9"/><path d="M 30 52 h 6 v 5 l -3 -1.4 l -3 1.4 z" fill="#8B1E1E"/>` + troops(14, 7, '#8B1E1E', P) + `<path d="M 92 63 V 52" stroke="#2A2420" stroke-width="0.9"/><path d="M 92 52 h -6 v 5 l 3 -1.4 l 3 1.4 z" fill="#3B2A17"/>` + troops(78, 7, '#5A4A34', P, 73);
  s += `<rect y="78" width="120" height="42" fill="${P.v('ground' + ground, [[0, light(ground, 0.1)], [1, dark(ground, 0.62)]])}"/>`;
  const [gh, gs, gl] = hsl(ground);
  if (lum(ground) > 0.72) for (let i = 0; i < 6; i++) { const y = 84 + i * 6.5; s += `<path d="M ${f(-10 + R() * 30)} ${f(y)} q 20 -5 40 0 t 40 0" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="1.4"/><path d="M ${f(30 + R() * 40)} ${f(y + 3)} q 16 -4 32 0" fill="none" stroke="${dark(ground, 0.82)}" stroke-opacity="0.6" stroke-width="1"/>`; }
  else if (gh >= 22 && gh <= 52 && gs > 0.25 && gl > 0.45) for (let i = 0; i < 5; i++) { const y = 84 + i * 8; s += `<path d="M -4 ${f(y + 4)} Q 30 ${f(y - 4)} 60 ${f(y + 2)} T 124 ${f(y)}" fill="none" stroke="${dark(ground, 0.75)}" stroke-opacity="0.5" stroke-width="1.2"/><path d="M -4 ${f(y + 2.4)} Q 30 ${f(y - 5.6)} 60 ${f(y + 0.4)}" fill="none" stroke="${light(ground, 0.4)}" stroke-opacity="0.5" stroke-width="0.8"/>`; }
  else for (let i = 0; i < 22; i++) { const x = R() * 120, y = 84 + R() * 34, h = 2.5 + (y - 80) * 0.08; s += `<path d="M ${f(x - 2)} ${f(y)} l 1 ${f(-h)} l 1 ${f(h * 0.8)} l 1 ${f(-h)} l 1 ${f(h)}" fill="none" stroke="${dark(ground, 0.6)}" stroke-width="0.9"/>`; }
  s += `<path d="M 6 112 l 26 -16" stroke="#5A3F22" stroke-width="1.8" stroke-linecap="round"/><path d="M 32 96 l 4 -2.6" stroke="#9AA0AA" stroke-width="1.4"/><ellipse cx="92" cy="108" rx="9" ry="3.4" fill="${dark(ground, 0.5)}"/><ellipse cx="91" cy="106.6" rx="7" ry="2.4" fill="${light(ground, 0.15)}"/>`;
  if (weather === 'storm') for (let i = 0; i < 34; i++) { const x = R() * 130 - 5, y = R() * 120; s += `<path d="M ${f(x)} ${f(y)} l -3 8" stroke="#C9D6E2" stroke-opacity="0.55" stroke-width="0.8"/>`; }
  if (weather === 'snow') for (let i = 0; i < 40; i++) s += `<circle cx="${f(R() * 120)}" cy="${f(R() * 120)}" r="${f(0.6 + R() * 1.1)}" fill="#FFFFFF" fill-opacity="${f(0.55 + R() * 0.4)}"/>`;
  if (weather === 'torch') for (const [x, y] of [[18, 104], [60, 100], [102, 104]]) s += `<circle cx="${x}" cy="${y - 18}" r="16" fill="${P.radial('torch', [[0, '#FFB347', 0.55], [1, '#FFB347', 0]])}"/><path d="M ${x} ${y} V ${y - 14}" stroke="#3B2A17" stroke-width="2"/><path d="M ${x} ${y - 26} q 5 6 3 10 q -3 3 -6 0 q -2 -5 3 -10 z" fill="#FFB347"/><path d="M ${x} ${y - 21} q 2 3 1 5 q -1.6 1.4 -2.6 0 q -0.6 -3 1.6 -5 z" fill="#FFF1B0"/>`;
  return s;
}

// ---- army: the legion's piece on the campaign map --------------------------------------------------------------
function armySample(it, P) {
  const p = pOf(it), b = baseP('army'); const c = hex(p.colour, hex(b.colour, '#8B1E1E'));
  const piece = ['cohort', 'figure', 'horse', 'eagle'].includes(p.piece) ? p.piece : 'cohort';
  const e = dark(c, 0.42); const hi = lum(c) < 0.12 ? '#9A948A' : light(c, 0.45);
  let s = mapPatch(P) + `<ellipse cx="60" cy="96" rx="46" ry="10" fill="#000000" fill-opacity="0.3"/>`;
  const base = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy + 3}" rx="${rx}" ry="${f(rx * 0.3)}" fill="${dark(c, 0.3)}"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${f(rx * 0.3)}" fill="${P.c(c)}" stroke="${e}" stroke-width="1"/><ellipse cx="${cx - rx * 0.2}" cy="${cy - rx * 0.08}" rx="${f(rx * 0.55)}" ry="${f(rx * 0.12)}" fill="${hi}" fill-opacity="0.35"/>`;
  if (piece === 'cohort') {
    s += `<path d="M 14 82 L 26 66 H 98 L 108 82 Z" fill="${dark(c, 0.35)}"/><path d="M 14 82 L 26 66 H 98 L 108 82 V 90 H 14 Z" fill="none"/><rect x="14" y="82" width="94" height="8" fill="${dark(c, 0.5)}"/>`;
    s += `<path d="M 30 62 V 22" stroke="#3B2A17" stroke-width="2.2"/><path d="M 30 22 l -3 -6 l 3 -5 l 3 5 z" fill="${P.m('gold')}"/><rect x="21" y="25" width="18" height="2.4" fill="${P.m('gold')}"/><path d="M 22 27.4 h 16 v 15 l -4 -2.4 l -4 2.4 l -4 -2.4 l -4 2.4 z" fill="${P.c(c)}" stroke="${e}" stroke-width="0.8"/><circle cx="30" cy="34" r="2.4" fill="${P.m('gold')}"/>`;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
      const sc = 0.82 + r * 0.09, x = 31 + i * 15 + r * -2.5 + (r === 0 ? 3 : 0), y = 58 + r * 9.5; const w = 11 * sc, h = 15 * sc;
      s += `<circle cx="${f(x + w / 2)}" cy="${f(y - 1.5)}" r="${f(3.4 * sc)}" fill="${P.m('iron')}" stroke="#3F434B" stroke-width="0.6"/><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(2.6 * sc)}" fill="${P.c(c)}" stroke="${e}" stroke-width="0.9"/><path d="M ${f(x + 1.6)} ${f(y + 2)} v ${f(h - 4)}" stroke="${hi}" stroke-opacity="0.6" stroke-width="0.9"/><circle cx="${f(x + w / 2)}" cy="${f(y + h / 2)}" r="${f(1.8 * sc)}" fill="${P.m('gold')}" stroke="#7A5A0E" stroke-width="0.4"/>`;
    }
  } else if (piece === 'figure') {
    const fig = (x, y, sc) => {
      let g = base(0, 0, 13);
      g += `<path d="M 8 -2 V -50" stroke="${e}" stroke-width="3.2"/><path d="M 8 -2 V -50" stroke="${c}" stroke-width="1.8"/><path d="M 8 -56 l 2.4 6 h -4.8 z" fill="${P.c(c)}" stroke="${e}" stroke-width="0.6"/>`;
      g += `<path d="M -6 -2 l 1 -16 h 10 l 1 16 z M -7 -18 q 7 -14 14 0 z" fill="${P.c(c)}" stroke="${e}" stroke-width="0.8"/><circle cx="0" cy="-36" r="5.2" fill="${P.c(c)}" stroke="${e}" stroke-width="0.8"/><path d="M -5.6 -37 q 5.6 -10 11.2 0 z" fill="${P.c(c)}" stroke="${e}" stroke-width="0.8"/><path d="M -3 -44 q 3 -6 6 0" fill="none" stroke="${e}" stroke-width="2"/>`;
      g += `<rect x="-14" y="-30" width="13" height="24" rx="3" fill="${P.c(c)}" stroke="${e}" stroke-width="0.9"/><circle cx="-7.5" cy="-18" r="2" fill="${hi}"/><path d="M -12 -27 v 18" stroke="${hi}" stroke-opacity="0.6" stroke-width="0.9"/>`;
      return `<g transform="translate(${x} ${y}) scale(${sc})">${g}</g>`;
    };
    s += fig(34, 80, 0.9) + fig(86, 80, 0.9) + fig(60, 92, 1.05);
  } else if (piece === 'horse') {
    const knight = (x, y, sc, flip) => {
      let g = base(0, 0, 14) + `<path d="M -10 -2 h 20 l -2 -6 h -16 z" fill="${P.c(c)}" stroke="${e}" stroke-width="0.8"/>`;
      g += `<path d="M -8 -8 C -10 -20 -6 -28 -2 -34 L -6 -42 L 2 -38 C 10 -40 16 -32 14 -24 L 12 -18 L 6 -20 L 2 -16 C 4 -12 8 -10 9 -8 Z" fill="${P.c(c)}" stroke="${e}" stroke-width="1"/>`;
      g += `<path d="M -2 -34 C 2 -30 0 -22 -4 -16" fill="none" stroke="${hi}" stroke-opacity="0.6" stroke-width="1.2"/><circle cx="6" cy="-30" r="1.4" fill="${e}"/><path d="M -6 -40 q -6 4 -6 14 q 2 -4 6 -6 q -2 6 0 10 q 2 -6 5 -8" fill="${dark(c, 0.6)}"/>`;
      g += `<path d="M -12 -6 L 10 -58" stroke="#5A3F22" stroke-width="1.6"/><path d="M 10 -58 l 0.6 -6 l 2.4 5 z" fill="${P.m('steel')}"/><path d="M 9 -54 l 10 2 l -9 4 z" fill="${light(c, 0.2)}" stroke="${e}" stroke-width="0.6"/>`;
      return `<g transform="translate(${x} ${y}) scale(${flip ? -sc : sc} ${sc})">${g}</g>`;
    };
    s += knight(38, 84, 1, false) + knight(82, 92, 1.08, true);
  } else {   // eagle: the legion's standard as a piece
    s += base(60, 94, 22) + `<path d="M 46 92 h 28 l -3 -8 h -22 z" fill="${P.c(c)}" stroke="${e}" stroke-width="0.9"/><rect x="58" y="34" width="4" height="52" fill="${P.c(c)}" stroke="${e}" stroke-width="0.7"/>`;
    s += `<circle cx="60" cy="60" r="8" fill="none" stroke="${P.c(c)}" stroke-width="3"/><circle cx="60" cy="60" r="8" fill="none" stroke="${e}" stroke-width="0.6"/><rect x="50" y="36" width="20" height="4" rx="1.4" fill="${P.c(c)}" stroke="${e}" stroke-width="0.7"/>`;
    s += `<g transform="translate(60 22) scale(1.3)">${emblemSvg('eagle', light(c, 0.15), e)}</g>`;
  }
  return s;
}

// ---- capital: the city taken on the map ---------------------------------------------------------------------------
function capitalSample(it, P) {
  const p = pOf(it), b = baseP('capital'); const st = hex(p.stone, hex(b.stone, '#9A9488'));
  const style = ['fort', 'walls', 'temple', 'forum'].includes(p.style) ? p.style : 'walls';
  const e = dark(st, 0.45), sh = dark(st, 0.72), hi = light(st, 0.5), roof = lum(st) > 0.7 && hsl(st)[1] < 0.3 ? '#B5623A' : dark(st, 0.82);
  let s = mapPatch(P);
  if ((RARITY_STEP[it.rarity] || 0) >= 3) { for (let i = 0; i < 16; i++) { const a = rad(-90 + (i - 7.5) * 12); s += `<path d="M 60 64 L ${f(60 + Math.cos(a - 0.05) * 80)} ${f(64 + Math.sin(a - 0.05) * 80)} L ${f(60 + Math.cos(a + 0.05) * 80)} ${f(64 + Math.sin(a + 0.05) * 80)} Z" fill="#FFE9A6" fill-opacity="0.32"/>`; } }
  s += `<ellipse cx="60" cy="96" rx="52" ry="14" fill="${P.v('mound', [[0, '#8FA05A'], [1, '#56662E']])}" stroke="#3E4A22" stroke-width="1"/><ellipse cx="60" cy="92" rx="44" ry="8" fill="#A4B46A" fill-opacity="0.5"/>`;
  const flag = (x, y) => `<path d="M ${x} ${y} v -18" stroke="#3B2A17" stroke-width="1.4"/><path d="M ${x} ${y - 18} h 11 v 7 l -5.5 -2 l -5.5 2 z" fill="#8B1E1E" stroke="#4E0F0F" stroke-width="0.6"/><circle cx="${x}" cy="${y - 19}" r="1.4" fill="${P.m('gold')}"/>`;
  if (style === 'fort') {
    for (let x = 20; x <= 96; x += 5.2) s += `<path d="M ${f(x)} 94 V 64 l 2.6 -5 l 2.6 5 V 94 z" fill="${P.c(st)}" stroke="${e}" stroke-width="0.8"/>`;
    for (const x of [16, 92]) s += `<rect x="${x}" y="48" width="14" height="46" fill="${P.c(st)}" stroke="${e}" stroke-width="1"/><path d="M ${x - 3} 50 L ${x + 7} 38 L ${x + 17} 50 Z" fill="${dark(st, 0.7)}" stroke="${e}" stroke-width="1"/><rect x="${x + 4}" y="56" width="6" height="7" fill="${dark(st, 0.4)}"/><path d="M ${x} 70 h 14 M ${x} 80 h 14" stroke="${e}" stroke-width="0.8"/>`;
    s += `<path d="M 50 94 V 72 q 10 -8 20 0 V 94 z" fill="${dark(st, 0.35)}"/><path d="M 52 94 V 73 q 8 -6 16 0 V 94 z" fill="${P.c(dark(st, 0.8))}" stroke="${e}" stroke-width="0.8"/><path d="M 56 74 V 94 M 60 72 V 94 M 64 74 V 94" stroke="${e}" stroke-width="0.7"/>`;
    s += flag(23, 38);
  } else if (style === 'walls') {
    s += `<path d="M 34 60 l 10 -8 l 10 8 z M 58 56 l 14 -10 l 14 10 z" fill="${roof}" stroke="${dark(roof, 0.6)}" stroke-width="0.8"/><rect x="36" y="60" width="16" height="12" fill="${hi}"/><rect x="60" y="56" width="24" height="16" fill="${hi}"/>`;
    s += `<rect x="20" y="66" width="80" height="28" fill="${P.c(st)}" stroke="${e}" stroke-width="1"/>`;
    for (let x = 20; x < 100; x += 8) s += `<rect x="${x}" y="61" width="5" height="6" fill="${P.c(st)}" stroke="${e}" stroke-width="0.8"/>`;
    for (let y = 72; y < 94; y += 6) s += `<path d="M 20 ${y} H 100" stroke="${sh}" stroke-width="0.6"/>`;
    for (let y = 66, r = 0; y < 94; y += 6, r++) for (let x = 24 + (r % 2) * 5; x < 100; x += 10) s += `<path d="M ${x} ${y} v 6" stroke="${sh}" stroke-width="0.6"/>`;
    for (const x of [14, 92]) { s += `<rect x="${x}" y="52" width="14" height="42" fill="${P.c(st)}" stroke="${e}" stroke-width="1"/>`; for (let i = 0; i < 3; i++) s += `<rect x="${x + i * 5}" y="47" width="4" height="6" fill="${P.c(st)}" stroke="${e}" stroke-width="0.8"/>`; s += `<path d="M ${x + 5} 62 h 4 v 6 h -4 z" fill="${dark(st, 0.35)}"/>`; }
    s += `<path d="M 50 94 V 80 q 10 -12 20 0 V 94 z" fill="${dark(st, 0.3)}" stroke="${e}" stroke-width="1"/><path d="M 48 80 q 12 -15 24 0" fill="none" stroke="${hi}" stroke-width="1.4"/>`;
    s += flag(98, 48);
  } else if (style === 'temple') {
    s += `<path d="M 18 94 h 84 v -5 h -4 v -4 h -76 v 4 h -4 z" fill="${P.c(st)}" stroke="${e}" stroke-width="1"/><path d="M 22 89 h 76 M 18 94 h 84" stroke="${sh}" stroke-width="0.7"/>`;
    for (let i = 0; i < 6; i++) { const x = 28 + i * 13; s += `<rect x="${x}" y="58" width="7" height="27" fill="${P.lin('col' + st, [[0, hi], [0.5, st], [1, sh]], 1, 0)}" stroke="${e}" stroke-width="0.8"/><path d="M ${x + 2.3} 60 V 84 M ${x + 4.6} 60 V 84" stroke="${sh}" stroke-width="0.5"/><rect x="${x - 1.4}" y="55.6" width="9.8" height="2.8" fill="${P.c(st)}" stroke="${e}" stroke-width="0.6"/>`; }
    s += `<rect x="22" y="48" width="76" height="8" fill="${P.c(st)}" stroke="${e}" stroke-width="1"/><path d="M 22 52 H 98" stroke="${sh}" stroke-width="0.6"/>`;
    s += `<path d="M 18 48 L 60 28 L 102 48 Z" fill="${P.c(st)}" stroke="${e}" stroke-width="1.1"/><path d="M 28 45.6 L 60 31 L 92 45.6 Z" fill="${sh}" fill-opacity="0.55"/><circle cx="60" cy="40" r="3" fill="${hi}" stroke="${e}" stroke-width="0.6"/><path d="M 16 48.4 L 60 27 L 104 48.4" fill="none" stroke="${roof}" stroke-width="2.4"/><path d="M 60 27 v -6 M 18 47 v -5 M 102 47 v -5" stroke="${e}" stroke-width="1.6" stroke-linecap="round"/>`;
    s += flag(100, 42);
  } else {   // forum: a two-storey colonnade round a square, a basilica roof and an honorific column
    s += `<path d="M 14 50 L 30 38 H 90 L 106 50 Z" fill="${roof}" stroke="${dark(roof, 0.6)}" stroke-width="0.9"/>`;
    s += `<rect x="12" y="50" width="96" height="16" fill="${P.c(st)}" stroke="${e}" stroke-width="1"/>`;
    for (let i = 0; i < 9; i++) s += `<path d="M ${f(16 + i * 11)} 66 V 56 q 4.5 -5 9 0 V 66" fill="${dark(st, 0.42)}" stroke="${e}" stroke-width="0.6"/>`;
    s += `<rect x="12" y="66" width="96" height="4" fill="${P.c(st)}" stroke="${e}" stroke-width="0.8"/><rect x="10" y="90" width="100" height="4" fill="${P.c(st)}" stroke="${e}" stroke-width="0.8"/>`;
    for (let i = 0; i < 11; i++) { const x = 13 + i * 9.2; s += `<rect x="${f(x)}" y="70" width="4" height="20" fill="${P.lin('col' + st, [[0, hi], [0.5, st], [1, sh]], 1, 0)}" stroke="${e}" stroke-width="0.6"/>`; }
    s += `<rect x="56" y="58" width="8" height="34" fill="${P.lin('col' + st, [[0, hi], [0.5, st], [1, sh]], 1, 0)}" stroke="${e}" stroke-width="0.9"/><path d="M 56 64 l 8 -3 M 56 72 l 8 -3 M 56 80 l 8 -3 M 56 88 l 8 -3" stroke="${sh}" stroke-width="0.7"/><rect x="54" y="55" width="12" height="3" fill="${P.c(st)}" stroke="${e}" stroke-width="0.6"/>`;
    s += `<circle cx="60" cy="49" r="3" fill="${P.m('bronze')}" stroke="#5E3F16" stroke-width="0.6"/><path d="M 57 55 l 1 -4 h 4 l 1 4 z" fill="${P.m('bronze')}" stroke="#5E3F16" stroke-width="0.6"/>`;
    s += flag(104, 40);
  }
  return s;
}

// ---- triumph: a frozen frame of the celebration --------------------------------------------------------------------
const FX = ['leaves', 'petals', 'coins', 'eagles', 'fire', 'procession'];
function triumphSample(it, P) {
  const { fx, colours } = triumphFx(it);
  const dim = lum(colours[0]) < 0.25 && fx !== 'procession';   // dark particles need a bright sky (the arch needs a dark one)
  const R = rng('triumph' + fx + colours.join(''));
  let s = dim ? `<rect width="120" height="120" fill="${P.v('dawn', [[0, '#FFF3D2'], [0.7, '#F0C27A'], [1, '#D9A441']])}"/>` : `<rect width="120" height="120" fill="${P.v('dusk', [[0, '#21162E'], [0.65, '#5A2A2E'], [1, '#8A4A2A']])}"/>`;
  const city = dim ? '#8A5A2A' : '#150E14';
  s += `<path d="M 0 120 V 98 h 10 v -8 h 12 v 8 h 6 V 84 h 4 l 6 -6 l 6 6 h 4 v 14 h 8 v -10 h 22 v 10 h 6 v -16 l 10 -8 l 10 8 v 16 h 6 v -6 h 10 V 120 Z" fill="${city}"/>`;
  s += `<path d="M 48 98 v -6 q 6 -7 12 0 v 6 z" fill="${dim ? '#F6E6C4' : '#F0A45A'}" fill-opacity="0.5"/>`;
  const col = i => colours[i % colours.length];
  const rot = (x, y, a, body) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})">${body}</g>`;
  if (fx === 'leaves') for (let i = 0; i < 26; i++) { const c = col(i), sz = 0.8 + R() * 0.7; s += rot(R() * 116 + 2, R() * 94 + 3, R() * 360, `<ellipse rx="${f(6 * sz)}" ry="${f(2.5 * sz)}" fill="${P.c(c)}" stroke="${dark(c, 0.5)}" stroke-width="0.5"/><path d="M ${f(-5.5 * sz)} 0 H ${f(5.5 * sz)}" stroke="${dark(c, 0.55)}" stroke-width="0.6"/>`); }
  else if (fx === 'petals') for (let i = 0; i < 30; i++) { const c = col(i), sz = 0.8 + R() * 0.6; s += rot(R() * 116 + 2, R() * 94 + 3, R() * 360, `<path d="M 0 ${f(-5 * sz)} C ${f(4.4 * sz)} ${f(-5 * sz)} ${f(5 * sz)} 0 0 ${f(5 * sz)} C ${f(-5 * sz)} 0 ${f(-4.4 * sz)} ${f(-5 * sz)} 0 ${f(-5 * sz)} Z" fill="${P.c(c)}" stroke="${dark(c, 0.6)}" stroke-width="0.4"/><path d="M 0 ${f(-3 * sz)} q 1.2 2 0 4" stroke="${light(c, 0.4)}" stroke-width="0.7" fill="none"/>`); }
  else if (fx === 'coins') for (let i = 0; i < 20; i++) { const c = col(i), r = 4 + R() * 2.4, sq = 0.3 + R() * 0.7; s += rot(R() * 112 + 4, R() * 92 + 4, R() * 60 - 30, `<g transform="scale(${f(sq)} 1)"><circle r="${f(r)}" fill="${dark(c, 0.55)}" transform="translate(0.8 0.8)"/><circle r="${f(r)}" fill="${P.c(c)}" stroke="${dark(c, 0.5)}" stroke-width="0.6"/><circle r="${f(r * 0.68)}" fill="none" stroke="${dark(c, 0.6)}" stroke-width="0.5"/><circle cx="${f(-r * 0.12)}" cy="${f(-r * 0.12)}" r="${f(r * 0.28)}" fill="${light(c, 0.35)}"/></g>`); }
  else if (fx === 'eagles') {
    const c0 = col(0), c1 = col(1);
    for (const [x, y, sc, a] of [[34, 30, 1.25, -8], [82, 20, 0.95, 6], [90, 58, 0.8, -4], [22, 66, 0.7, 10], [58, 50, 1.05, -2]]) s += rot(x, y, a, `<g transform="scale(${sc})"><path d="M 0 2 C -6 -4 -14 -8 -22 -4 C -16 -3 -12 0 -8 3 C -12 4 -15 6 -16 9 C -10 6 -5 6 -2 6 L -3 12 L 0 9 L 3 12 L 2 6 C 5 6 10 6 16 9 C 15 6 12 4 8 3 C 12 0 16 -3 22 -4 C 14 -8 6 -4 0 2 Z" fill="${P.c(c0)}" stroke="${dark(c0, 0.5)}" stroke-width="0.6"/><circle cx="0" cy="0.6" r="2.4" fill="${c1}"/><path d="M -1.4 0 l -2.6 1.2 l 2.4 0.6 z" fill="${c1}"/><path d="M -20 -4 C -14 -6 -8 -4 -3 1 M 20 -4 C 14 -6 8 -4 3 1" fill="none" stroke="${c1}" stroke-width="0.9"/></g>`);
    for (let i = 0; i < 8; i++) s += rot(R() * 110 + 5, R() * 90 + 5, R() * 360, `<path d="M 0 -4 q 2 4 0 8 q -2 -4 0 -8 z" fill="${col(i)}" fill-opacity="0.8"/>`);
  } else if (fx === 'fire') {
    for (const [x, h, w] of [[22, 46, 16], [60, 64, 22], [98, 42, 15]]) s += `<path d="M ${x - w} 120 C ${x - w} ${120 - h * 0.5} ${x - w * 0.2} ${120 - h * 0.6} ${x} ${120 - h} C ${x + w * 0.3} ${120 - h * 0.6} ${x + w} ${120 - h * 0.55} ${x + w} 120 Z" fill="${col(1)}" fill-opacity="0.85"/><path d="M ${x - w * 0.6} 120 C ${x - w * 0.6} ${120 - h * 0.35} ${x} ${120 - h * 0.45} ${x} ${120 - h * 0.72} C ${x + w * 0.4} ${120 - h * 0.4} ${x + w * 0.6} ${120 - h * 0.35} ${x + w * 0.6} 120 Z" fill="${col(0)}"/><path d="M ${x - w * 0.25} 120 C ${x - w * 0.25} ${120 - h * 0.2} ${x} ${120 - h * 0.25} ${x} ${120 - h * 0.42} C ${x + w * 0.2} ${120 - h * 0.25} ${x + w * 0.25} ${120 - h * 0.2} ${x + w * 0.25} 120 Z" fill="${col(2)}"/>`;
    for (let i = 0; i < 34; i++) { const x = R() * 116 + 2, y = R() * 84 + 4, c = col(i); s += R() < 0.5 ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.8 + R() * 1.6)}" fill="${c}"/>` : `<path d="M ${f(x)} ${f(y)} l ${f(R() * 4 - 2)} ${f(-4 - R() * 5)}" stroke="${c}" stroke-width="1.2" stroke-linecap="round"/>`; }
  } else if (fx === 'procession') {
    const stone = '#E6D3A8';
    s += `<path d="M 20 112 V 44 H 100 V 112 H 76 V 78 Q 60 56 44 78 V 112 Z" fill="${P.c(stone)}" stroke="#7E6A40" stroke-width="1"/><rect x="16" y="34" width="88" height="11" fill="${P.c(stone)}" stroke="#7E6A40" stroke-width="1"/><rect x="34" y="24" width="52" height="10" fill="${P.c(stone)}" stroke="#7E6A40" stroke-width="1"/>`;
    s += `<path d="M 24 44 V 112 M 96 44 V 112 M 30 50 V 112 M 90 50 V 112" stroke="#B9A274" stroke-width="1"/><path d="M 40 29 H 80" stroke="#7E6A40" stroke-width="1"/>`;
    s += `<g transform="translate(60 18)">${emblemSvg('wreath', col(1), dark(col(1), 0.5))}</g>`;
    for (const x of [26, 86]) s += `<path d="M ${x} 46 h 8 v 22 l -4 -3 l -4 3 z" fill="${P.c(col(0))}" stroke="${dark(col(0), 0.5)}" stroke-width="0.6"/><path d="M ${x} 46 h 8" stroke="${col(1)}" stroke-width="1.6"/><path d="M ${x + 1} 68 l 3 -2.4 l 3 2.4" stroke="${col(1)}" stroke-width="1" fill="none"/>`;
    s += `<path d="M 46 112 l 2 -12 h 16 l 4 4 h 4 l -2 8 z" fill="${col(1)}" stroke="${dark(col(1), 0.5)}" stroke-width="0.8"/><circle cx="56" cy="112" r="5" fill="none" stroke="${dark(col(1), 0.4)}" stroke-width="1.6"/><path d="M 52 100 v -8 l 4 -3 l 2 3 v 8 z" fill="${col(0)}"/>`;
    for (let i = 0; i < 30; i++) s += rot(R() * 116 + 2, R() * 100 + 2, R() * 360, `<rect x="-2" y="-1" width="4" height="2.2" fill="${col(i)}"/>`);
  } else for (let i = 0; i < 40; i++) s += rot(R() * 116 + 2, R() * 100 + 2, R() * 360, `<rect x="-2.4" y="-1.2" width="4.8" height="2.4" fill="${col(i)}"/>`);
  return s;
}

// ---- seal: the wax stamp on a correct answer -----------------------------------------------------------------------
const DEVICES = ['check', 'laurel', 'eagle', 'spqr', 'wreath', 'bolt', 'boar', 'wolf', 'sol', 'scorpion', 'capricorn', 'medusa', 'legio', 'draco', 'wings'];
function sealSample(it, P) {
  const p = pOf(it), b = baseP('seal'); const wax = hex(p.wax, hex(b.wax, '#8B1E1E'));
  const device = DEVICES.includes(p.device) ? p.device : 'check';
  const R = rng('seal' + wax + device);
  let s = `<rect width="120" height="120" fill="${P.v('desk', [[0, '#3B2A17'], [1, '#1E140B']])}"/>`;
  s += `<g transform="rotate(-6 56 52)"><rect x="12" y="12" width="88" height="78" rx="2" fill="#000000" fill-opacity="0.4" transform="translate(2 3)"/><rect x="12" y="12" width="88" height="78" rx="2" fill="${P.lin('slip', [[0, '#F6EAC9'], [1, '#D9C79A']])}" stroke="#A8925E" stroke-width="0.8"/>`;
  s += `<path d="M 20 24 H 70" stroke="#3B2A17" stroke-width="2.2" stroke-linecap="round"/>`;
  for (let i = 0; i < 5; i++) s += `<path d="M 20 ${34 + i * 8} H ${f(50 + R() * 40)}" stroke="#6E5A3E" stroke-opacity="0.6" stroke-width="1.3" stroke-linecap="round" stroke-dasharray="${f(4 + R() * 6)} 1.6 ${f(2 + R() * 6)} 1.6"/>`;
  s += `</g>`;
  // the cord, then the wax
  s += `<path d="M 70 84 C 68 98 58 104 52 118 M 76 86 C 80 100 88 106 90 120" fill="none" stroke="#5A4A30" stroke-width="3.6" stroke-linecap="round"/><path d="M 70 84 C 68 98 58 104 52 118 M 76 86 C 80 100 88 106 90 120" fill="none" stroke="#C8B48A" stroke-width="2.2" stroke-linecap="round"/>`;
  let blob = ''; const n = 16;
  for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * Math.PI, r = 26 + (R() - 0.5) * 3.4 + (i % 5 === 2 ? 2.4 : 0); const x = 74 + Math.cos(a) * r, y = 72 + Math.sin(a) * r; blob += i ? ` L ${f(x)} ${f(y)}` : `M ${f(x)} ${f(y)}`; }
  blob += ' Z';
  s += `<path d="${blob}" fill="#000000" fill-opacity="0.45" transform="translate(2 3)" stroke="#000000" stroke-opacity="0.45" stroke-width="3" stroke-linejoin="round"/>`;
  s += `<path d="${blob}" fill="${P.radial('wax' + wax, [[0, light(wax, 0.3)], [0.55, wax], [1, dark(wax, 0.55)]], 0.36, 0.32, 0.75)}" stroke="${dark(wax, 0.6)}" stroke-width="3" stroke-linejoin="round"/>`;
  s += `<circle cx="74" cy="72" r="18.5" fill="${dark(wax, 0.88)}" stroke="${dark(wax, 0.55)}" stroke-width="2.2"/><path d="M 61.5 84.5 A 18.5 18.5 0 0 0 86.5 59.5" fill="none" stroke="${light(wax, 0.3)}" stroke-opacity="0.6" stroke-width="1.2" transform="translate(0.8 0.8)"/>`;
  s += `<g transform="translate(74.8 72.9) scale(1.05)">${emblemSvg(device, dark(wax, 0.5), dark(wax, 0.5))}</g><g transform="translate(74 72) scale(1.05)">${emblemSvg(device, light(wax, 0.32), dark(wax, 0.45))}</g>`;
  s += `<ellipse cx="62" cy="58" rx="6" ry="3" transform="rotate(-35 62 58)" fill="#FFFFFF" fill-opacity="0.32"/>`;
  return s;
}

// ---- horn: the instrument, sounding --------------------------------------------------------------------------------
const INSTRUMENTS = ['cornu', 'tuba', 'bucina', 'lituus', 'drum', 'lyre'];
const BY_WAVE = { sawtooth: 'cornu', square: 'tuba', triangle: 'bucina', drum: 'drum', sine: 'lyre' };
function soundArcs(x, y, dir, n, base, colour = '#F6E9C8') {
  const gap = Math.max(5, Math.min(12, 13 - (base - 80) / 40)); let s = '';
  for (let i = 0; i < n; i++) {
    const r = 8 + i * gap, a0 = rad(dir - 34), a1 = rad(dir + 34);
    s += `<path d="M ${f(x + Math.cos(a0) * r)} ${f(y + Math.sin(a0) * r)} A ${f(r)} ${f(r)} 0 0 1 ${f(x + Math.cos(a1) * r)} ${f(y + Math.sin(a1) * r)}" fill="none" stroke="${colour}" stroke-opacity="${f(0.9 - i * 0.16)}" stroke-width="${f(2.4 - i * 0.3)}" stroke-linecap="round"/>`;
  }
  return s;
}
function tube(d, P, metal, w) { const s = METALS[metal] || METALS.bronze; return `<path d="${d}" fill="none" stroke="${s[2]}" stroke-width="${w + 2}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${s[1]}" stroke-width="${w}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${s[0]}" stroke-opacity="0.7" stroke-width="${f(w * 0.3)}" stroke-linecap="round" transform="translate(-0.7 -0.7)"/>`; }
/** A flared bell from (x, y) pointing at `dir` degrees, `len` long, opening to `w`. */
function bell(x, y, dir, len, w, P, metal) {
  const s = METALS[metal] || METALS.bronze; const a = rad(dir), n = [-Math.sin(a), Math.cos(a)], t = [Math.cos(a), Math.sin(a)];
  const P0 = [x + n[0] * 2.2, y + n[1] * 2.2], P1 = [x - n[0] * 2.2, y - n[1] * 2.2];
  const E0 = [x + t[0] * len + n[0] * w / 2, y + t[1] * len + n[1] * w / 2], E1 = [x + t[0] * len - n[0] * w / 2, y + t[1] * len - n[1] * w / 2];
  const C0 = [x + t[0] * len * 0.75 + n[0] * 2.6, y + t[1] * len * 0.75 + n[1] * 2.6], C1 = [x + t[0] * len * 0.75 - n[0] * 2.6, y + t[1] * len * 0.75 - n[1] * 2.6];
  const d = `M ${f(P0[0])} ${f(P0[1])} Q ${f(C0[0])} ${f(C0[1])} ${f(E0[0])} ${f(E0[1])} L ${f(E1[0])} ${f(E1[1])} Q ${f(C1[0])} ${f(C1[1])} ${f(P1[0])} ${f(P1[1])} Z`;
  const mouth = [x + t[0] * len, y + t[1] * len];
  return { svg: `<path d="${d}" fill="${P.m(metal)}" stroke="${s[2]}" stroke-width="1"/><ellipse cx="${f(mouth[0])}" cy="${f(mouth[1])}" rx="${f(w / 2)}" ry="${f(w * 0.16)}" transform="rotate(${f(dir + 90)} ${f(mouth[0])} ${f(mouth[1])})" fill="${s[2]}" stroke="${s[1]}" stroke-width="1"/>`, mouth };
}
function instrumentSvg(kind, P, metal) {
  const m = METALS[metal] || METALS.bronze;
  if (kind === 'tuba') {
    const b = bell(80, 40, -45, 20, 18, P, metal);
    return { svg: `<path d="M 22 98 L 80 40" stroke="${m[2]}" stroke-width="6" stroke-linecap="round"/><path d="M 22 98 L 80 40" stroke="${m[1]}" stroke-width="4" stroke-linecap="round"/><path d="M 22 96 L 78 40" stroke="${m[0]}" stroke-opacity="0.7" stroke-width="1.2"/><circle cx="40" cy="80" r="3.4" fill="${P.m(metal)}" stroke="${m[2]}" stroke-width="0.8"/><circle cx="62" cy="58" r="3.4" fill="${P.m(metal)}" stroke="${m[2]}" stroke-width="0.8"/><path d="M 18 102 l 5 -1 l -1 5 z" fill="${m[2]}"/>` + b.svg, x: b.mouth[0], y: b.mouth[1], dir: -45 };
  }
  if (kind === 'bucina') {
    const d = 'M 18 100 C 6 70 20 40 54 32 C 62 30 68 30 74 32';
    const b = bell(74, 32, -14, 13, 16, P, metal);
    return { svg: `<path d="M 18 100 C 6 70 20 40 54 32 L 56 40 C 28 48 16 72 22 98 Z" fill="${P.m(metal)}" stroke="${m[2]}" stroke-width="1"/>` + tube(d, P, metal, 3.4) + `<path d="M 22 74 l 7 2 M 32 52 l 5 5 M 46 38 l 2 6" stroke="${m[2]}" stroke-width="2"/>` + b.svg, x: b.mouth[0], y: b.mouth[1], dir: -14 };
  }
  if (kind === 'lituus') {
    const b = bell(80, 30, -20, 16, 16, P, metal);
    return { svg: tube('M 38 104 L 38 40 Q 38 22 56 24 Q 70 26 80 30', P, metal, 4) + `<circle cx="38" cy="70" r="3.2" fill="${P.m(metal)}" stroke="${m[2]}" stroke-width="0.8"/>` + b.svg, x: b.mouth[0], y: b.mouth[1], dir: -20 };
  }
  if (kind === 'drum') {
    const wood = '#7A2A1E';
    let s = `<path d="M 26 54 V 92 Q 56 106 86 92 V 54 Z" fill="${P.c(wood)}" stroke="#3B140E" stroke-width="1"/>`;
    for (let i = 0; i < 7; i++) { const x = 30 + i * 9; s += `<path d="M ${x} 60 L ${x + 4.5} 90 L ${x + 9} 60" fill="none" stroke="#E6D3A8" stroke-width="1.2"/>`; }
    s += `<path d="M 26 58 Q 56 70 86 58 M 26 90 Q 56 102 86 90" fill="none" stroke="${m[1]}" stroke-width="3"/><ellipse cx="56" cy="54" rx="30" ry="9" fill="${P.lin('head', [[0, '#F6EAC9'], [1, '#C8B48A']])}" stroke="${m[2]}" stroke-width="2"/>`;
    s += `<path d="M 30 22 L 60 50 M 84 20 L 58 48" stroke="#5A3F22" stroke-width="3" stroke-linecap="round"/><circle cx="30" cy="22" r="3.6" fill="#E6D3A8" stroke="#5A3F22" stroke-width="1"/><circle cx="84" cy="20" r="3.6" fill="#E6D3A8" stroke="#5A3F22" stroke-width="1"/>`;
    return { svg: s, x: 56, y: 52, dir: -90 };
  }
  if (kind === 'lyre') {
    let s = `<path d="M 26 92 C 14 70 26 46 24 26 Q 22 18 30 18 Q 36 20 34 30 C 32 46 40 66 50 82 Z" fill="${P.m(metal)}" stroke="${m[2]}" stroke-width="1"/><path d="M 74 92 C 86 70 74 46 76 26 Q 78 18 70 18 Q 64 20 66 30 C 68 46 60 66 50 82 Z" fill="${P.m(metal)}" stroke="${m[2]}" stroke-width="1"/>`;
    s += `<path d="M 22 84 Q 50 98 78 84 L 74 100 Q 50 110 26 100 Z" fill="${P.c('#7A4A1E')}" stroke="#3B2A17" stroke-width="1"/><rect x="26" y="28" width="48" height="4" rx="2" fill="${P.c('#5A3F22')}" stroke="#2A1C0E" stroke-width="0.8"/>`;
    for (let i = 0; i < 6; i++) s += `<path d="M ${36 + i * 5.6} 32 L ${38 + i * 4.8} 92" stroke="#F6E9C8" stroke-width="0.9"/>`;
    s += `<g transform="translate(90 64) rotate(12)">`; for (let i = 0; i < 5; i++) s += `<rect x="${-10 + i * 4.4}" y="-14" width="3.6" height="${f(30 - i * 4)}" rx="1.6" fill="${P.c('#C8A26A')}" stroke="#5E3F16" stroke-width="0.6"/>`; s += `<path d="M -11 -4 H 12" stroke="#5E3F16" stroke-width="2"/></g>`;
    return { svg: s, x: 50, y: 22, dir: -90 };
  }
  // cornu: a great G of tube round a wooden brace, the bell over the top
  const cx = 52, cy = 72, R = 27; const a0 = 200, a1 = 200 + 320;
  const p0 = [cx + Math.cos(rad(a1)) * R, cy + Math.sin(rad(a1)) * R], p1 = [cx + Math.cos(rad(a0)) * R, cy + Math.sin(rad(a0)) * R];
  const coil = `M ${f(p0[0])} ${f(p0[1])} A ${R} ${R} 0 1 0 ${f(p1[0])} ${f(p1[1])}`;
  const dir = -58; const b = bell(p1[0], p1[1], dir, 38, 19, P, metal);
  let s = `<path d="M 34 94 L 72 52" stroke="#3B2A17" stroke-width="5.4" stroke-linecap="round"/><path d="M 34 94 L 72 52" stroke="#8A6A3A" stroke-width="3.4" stroke-linecap="round"/>`;
  s += tube(coil, P, metal, 4.4) + `<path d="M ${f(p0[0])} ${f(p0[1])} l -8 -4" stroke="${m[1]}" stroke-width="3" stroke-linecap="round"/><circle cx="${f(p0[0] - 9)}" cy="${f(p0[1] - 4.6)}" r="2.6" fill="${P.m(metal)}" stroke="${m[2]}" stroke-width="0.8"/>` + b.svg;
  return { svg: s, x: b.mouth[0], y: b.mouth[1], dir };
}
function hornSample(it, P) {
  const spec = hornSpec(it); const p = pOf(it);
  const metal = METALS[p.metal] ? p.metal : (RARITY_STEP[it.rarity] || 0) >= 2 ? 'gold' : 'bronze';
  let s = stage(P, METALS[metal][1]);
  const brass = ['cornu', 'tuba', 'bucina', 'lituus'].includes(spec.instrument);
  if (brass && spec.voices >= 4) {   // a full fanfare: a second horn crossed behind, hung with a banner
    s += `<g transform="translate(120 0) scale(-1 1)">${instrumentSvg('tuba', P, metal).svg}</g>`;
    s += `<path d="M 74 52 l 2 -2 h 18 l 2 2 v 22 l -5 -4 l -6 4 l -6 -4 l -5 4 z" fill="${P.c('#66023C')}" stroke="#2E0119" stroke-width="0.8"/><path d="M 74 52 h 22" stroke="${METALS.gold[1]}" stroke-width="1.6"/><g transform="translate(85 61) scale(0.42)">${emblemSvg('wreath')}</g>`;
  }
  const ins = instrumentSvg(spec.instrument, P, metal);
  s += ins.svg + soundArcs(ins.x, ins.y, ins.dir, Math.max(1, Math.min(5, spec.voices)), spec.base);
  return s;
}

// ---- emote: the gesture in a speech scroll --------------------------------------------------------------------------
const GLYPHS = ['salute', 'hand', 'up', 'down', 'laurel', 'bash', 'scroll', 'dice'];
function sleeve(P) { return `<rect x="-9" y="14" width="18" height="9" rx="2" fill="${P.c('#8B1E1E')}" stroke="#4E0F0F" stroke-width="0.8"/>`; }
function glyphSvg(glyph, P) {
  const sk = `fill="${P.skin()}" stroke="${SKIN[2]}" stroke-width="1"`;
  switch (glyph) {
    case 'salute': return `<g transform="rotate(32)"><rect x="-5" y="-14" width="10" height="34" rx="5" ${sk}/><path d="M -5.6 -14 C -6 -24 -4 -30 0 -32 C 4 -30 6 -24 5.6 -14 Z" ${sk}/><path d="M -2 -28 V -18 M 1.6 -29 V -18" stroke="${SKIN[2]}" stroke-width="0.8"/><rect x="-6.5" y="14" width="13" height="9" rx="2" fill="${P.c('#8B1E1E')}" stroke="#4E0F0F" stroke-width="0.8"/></g>`;
    case 'up': case 'down': return `<g transform="rotate(${glyph === 'down' ? 180 : 0})"><rect x="-11" y="-4" width="22" height="18" rx="6" ${sk}/><path d="M -3 -4 v 18 M 3 -4 v 18" stroke="${SKIN[2]}" stroke-width="0.9"/><rect x="-11.5" y="-21" width="8" height="21" rx="4" ${sk}/><path d="M -9.5 -17 h 4" stroke="${SKIN[2]}" stroke-width="0.8"/>${sleeve(P)}</g>`;
    case 'laurel': return `<g transform="rotate(-14)">${emblemSvg('laurel', '#8FAA5A', '#2E4418').replace(/rx="4.4" ry="2"/g, 'rx="6" ry="2.7"')}</g><path d="M -20 14 Q -26 0 -18 -14 M -24 18 Q -32 2 -24 -16" fill="none" stroke="#C9A227" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3 3"/>`;
    case 'bash': return `<rect x="-16" y="-18" width="22" height="34" rx="4" fill="${P.c('#8B1E1E')}" stroke="#C9A227" stroke-width="2.2"/><circle cx="-5" cy="-1" r="3.6" fill="${P.m('gold')}" stroke="#5E3F16" stroke-width="0.6"/><path d="M -12 -14 q 3 -3 8 -3" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="2" fill="none"/><path d="M 10 -14 l 6 -6 M 12 -2 h 10 M 10 10 l 7 6 M 16 -8 l 6 -2 M 16 4 l 6 2" stroke="#E3C76A" stroke-width="2.2" stroke-linecap="round"/>`;
    case 'scroll': return `<rect x="-14" y="-12" width="28" height="24" fill="${P.lin('pap', [[0, '#F6EAC9'], [1, '#CDB47C']])}" stroke="#8E7A4E" stroke-width="0.8"/><rect x="-17" y="-15" width="6" height="30" rx="3" fill="${P.c('#8A6A3A')}" stroke="#4A3414" stroke-width="0.8"/><rect x="11" y="-15" width="6" height="30" rx="3" fill="${P.c('#8A6A3A')}" stroke="#4A3414" stroke-width="0.8"/><path d="M -8 -6 H 8 M -8 -1 H 6 M -8 4 H 8" stroke="#3B2A17" stroke-width="1.4"/><circle cx="4" cy="9" r="3.4" fill="${P.c('#8B1E1E')}"/>`;
    case 'dice': { const die = (x, y, a, pips) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-9" y="-9" width="18" height="18" rx="3.4" fill="${P.lin('bone', [[0, '#FBF6E8'], [1, '#CDBE98']])}" stroke="#7E6A40" stroke-width="1"/>${pips.map(([px, py]) => `<circle cx="${px * 4.6}" cy="${py * 4.6}" r="1.9" fill="#2A1C0E"/>`).join('')}</g>`; return die(-9, 4, -14, [[-1, -1], [0, 0], [1, 1]]) + die(11, -6, 18, [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]); }
    default: return `<rect x="-10" y="-2" width="20" height="18" rx="6" ${sk}/>` + [[-9.5, -16, -8], [-4.2, -20, -3], [1.2, -20, 3], [6.4, -17, 8]].map(([x, y, a]) => `<rect x="${x}" y="${y}" width="5" height="${f(-y + 2)}" rx="2.5" transform="rotate(${a} ${x + 2.5} 0)" ${sk}/>`).join('') + `<rect x="-19" y="-2" width="6" height="14" rx="3" transform="rotate(-38 -16 8)" ${sk}/><path d="M -24 -12 q -4 6 0 12 M 24 -12 q 4 6 0 12" fill="none" stroke="#F6E9C8" stroke-width="1.6" stroke-linecap="round"/>${sleeve(P)}`;
  }
}
/** Text fitted to a width: one line if it stays big enough, else two. Returns SVG <text> elements centred on cx. */
function fitText(text, cx, cy, width, { max = 13, min = 7, ratio = 0.55, family = 'Georgia, serif', weight = 400, italic = false, fill = LINE, upper = false } = {}) {
  const est = t => [...t].reduce((a, ch) => a + (ch === ' ' ? 0.3 : /[A-Z]/.test(ch) ? ratio * 1.25 : /[.,!']/.test(ch) ? 0.3 : ratio), 0);
  const attrs = (fs, w) => `text-anchor="middle" font-family="${family}" font-size="${f(fs)}" font-weight="${weight}"${italic ? ' font-style="italic"' : ''} fill="${fill}"${w ? ` textLength="${f(w)}" lengthAdjust="spacingAndGlyphs"` : ''}`;
  const one = Math.min(max, width / Math.max(1, est(text)));
  const words = text.split(/\s+/);
  if (one >= max * 0.78 || words.length < 2) { const fs = Math.max(min, one); const w = est(text) * fs > width ? width : 0; return `<text x="${cx}" y="${f(cy + fs * 0.36)}" ${attrs(fs, w)}>${esc(upper ? text.toUpperCase() : text)}</text>`; }
  let best = null; for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '); const m = Math.max(est(a), est(b)); if (!best || m < best.m) best = { a, b, m }; }
  const fs = Math.max(min, Math.min(max * 0.92, width / best.m)); const lh = fs * 1.12;
  return [best.a, best.b].map((t, i) => { const w = est(t) * fs > width ? width : 0; return `<text x="${cx}" y="${f(cy - lh / 2 + i * lh + fs * 0.36)}" ${attrs(fs, w)}>${esc(upper ? t.toUpperCase() : t)}</text>`; }).join('');
}
function emoteSample(it, P) {
  const p = pOf(it); const glyph = GLYPHS.includes(p.glyph) ? p.glyph : 'hand';
  const says = typeof p.says === 'string' ? p.says.trim().slice(0, 60) : '';
  let s = stage(P, '#C9A227');
  const paper = P.lin('scroll', [[0, '#F6EAC9'], [1, '#D9C08A']]);
  s += `<path d="M 16 12 H 104 V 90 H 46 L 26 108 L 32 90 H 16 Z" fill="#000000" fill-opacity="0.4" transform="translate(2 3)"/><path d="M 16 12 H 104 V 90 H 46 L 26 108 L 32 90 H 16 Z" fill="${paper}" stroke="#8E7A4E" stroke-width="1"/>`;
  for (const x of [10, 104]) s += `<rect x="${x}" y="8" width="7" height="86" rx="3.5" fill="${P.lin('rod', [[0, '#C8A26A'], [1, '#6B4B2A']], 1, 0)}" stroke="#4A3414" stroke-width="0.9"/>`;
  s += `<circle cx="60" cy="42" r="24" fill="#E9D7A8" stroke="#B9A274" stroke-width="1"/><g transform="translate(60 42)">${glyphSvg(glyph, P)}</g>`;
  if (says) s += fitText(says, 60, 78, 80, { max: 12.5, min: 7, ratio: 0.5, family: "'EB Garamond', Georgia, serif", weight: 600, italic: true, fill: '#3B2A17' });
  return s;
}

// ---- title: the cognomen on a plaque --------------------------------------------------------------------------------
const PLAQUES = { stone: ['stone', '#3B2A17'], bronze: ['bronze', '#2A1C0E'], silver: ['silver', '#2A2E36'], gold: ['gold', '#3E0A26'] };
const PLAQUE_BY_RARITY = ['stone', 'bronze', 'silver', 'gold'];
function titleSample(it, P) {
  const p = pOf(it); const text = titleText(it);
  const kind = PLAQUES[p.plaque] ? p.plaque : PLAQUE_BY_RARITY[RARITY_STEP[it.rarity] || 0];
  const [metal, txt] = PLAQUES[kind]; const m = METALS[metal];
  let s = `<rect width="120" height="120" fill="#2A241D"/>`;
  for (let r = 0; r < 6; r++) for (let c = -1; c < 4; c++) { const x = c * 34 + (r % 2) * 17, y = r * 20; s += `<rect x="${x + 1}" y="${y + 1}" width="32" height="18" rx="1.5" fill="${['#3A322A', '#352D25', '#42382E'][(r + c + 3) % 3]}"/>`; }
  s += `<rect width="120" height="120" fill="${P.radial('wall', [[0.4, '#000000', 0], [1, '#000000', 0.5]])}"/>`;
  const shape = 'M 16 36 H 104 V 44 L 114 36 V 84 L 104 76 V 84 H 16 V 76 L 6 84 V 36 L 16 44 Z';
  s += `<path d="${shape}" fill="#000000" fill-opacity="0.5" transform="translate(2 3)"/><path d="${shape}" fill="${P.m(metal)}" stroke="${m[2]}" stroke-width="1.2"/>`;
  s += `<rect x="19" y="39" width="82" height="42" rx="2" fill="none" stroke="${m[2]}" stroke-width="1"/><rect x="20.5" y="40.5" width="79" height="39" rx="1.5" fill="none" stroke="${m[0]}" stroke-opacity="0.7" stroke-width="0.8"/>`;
  s += `<circle cx="11" cy="60" r="2" fill="${m[2]}"/><circle cx="109" cy="60" r="2" fill="${m[2]}"/>`;
  if (text) s += `<g transform="translate(0.5 0.7)" opacity="0.55">${fitText(text, 60, 60, 74, { max: 12.5, min: 6.5, ratio: 0.62, family: "Cinzel, Georgia, serif", weight: 700, fill: m[0] })}</g>` + fitText(text, 60, 60, 74, { max: 12.5, min: 6.5, ratio: 0.62, family: "Cinzel, Georgia, serif", weight: 700, fill: txt });
  else s += `<path d="M 34 61 H 86" stroke="${m[2]}" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="2 3"/>`;
  return s;
}

// ---- public API ------------------------------------------------------------------------------------------------------
const RENDER = { table: tableSample, map: mapSample, field: fieldSample, army: armySample, capital: capitalSample, triumph: triumphSample, seal: sealSample, horn: hornSample, emote: emoteSample, title: titleSample };
const sizeOf = o => { const v = o && o.size; return (typeof v === 'number' && v > 0 && Number.isFinite(v)) || (typeof v === 'string' && /^\d+(\.\d+)?(px|em|rem|%)?$/.test(v)) ? v : 120; };

/** A small scene showing what a world or moment skin is. slot is one of SKIN_SLOTS; '' for any other slot. */
export function skinSampleSvg(slot, it, opts = { size: 120 }) {
  const draw = RENDER[slot]; if (!draw) return '';
  const item = it && typeof it === 'object' ? it : (baseOf(slot) || { slot, p: {} });
  const P = paints('sk' + (++uid)); const label = opts && opts.label ? String(opts.label) : '';
  return svg(draw(item, P), P, sizeOf(opts), label);
}
/** Wraps avatar.js fragments (frame, backdrop) and resizes its full-figure samples. */
function avatarPreview(slot, it, size) {
  const raw = renderSlotSample(slot, it);
  if (!raw) return '';
  if (slot === 'frame') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="24 -10 152 152" width="${size}" height="${size}" class="skin-sample" aria-hidden="true">${raw}</svg>`;
  if (slot === 'backdrop') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" width="${size}" height="${size}" class="skin-sample" aria-hidden="true">${raw}</svg>`;
  return raw.replace(/^<svg([^>]*?) width="[^"]*" height="[^"]*"/, `<svg$1 width="${size}" height="${size}"`);
}
/** The large preview for ANY catalogue item (an item object or its id): '' only if it is not a catalogue item. */
export function previewSvg(it, opts = { size: 120 }) {
  const item = typeof it === 'string' ? catalogueItem(it) : it;
  if (!item || typeof item !== 'object' || !SLOT_KEYS.has(item.slot)) return '';
  const size = sizeOf(opts);
  return AVATAR_SLOTS.includes(item.slot) ? avatarPreview(item.slot, item, size) : skinSampleSvg(item.slot, item, Object.assign({}, opts, { size }));
}
/** True when previewSvg draws this item without throwing. */
export function hasRenderer(it) { try { const s = previewSvg(it); return typeof s === 'string' && s.startsWith('<svg') && s.length > 60; } catch { return false; } }

/** The colours of the equipped skins as CSS custom properties. `lo` is catalogue.loadout(cosmetics); gaps use base items. */
export function skinVars(lo) {
  const pick = slot => { const it = lo && lo[slot]; return it && it.slot === slot && it.p && typeof it.p === 'object' ? it.p : baseP(slot); };
  const t = pick('table'), m = pick('map'), fl = pick('field'), a = pick('army'), c = pick('capital'), se = pick('seal');
  const bt = baseP('table'), bm = baseP('map'), bf = baseP('field'), ba = baseP('army'), bc = baseP('capital'), bs = baseP('seal');
  const sky = Array.isArray(fl.sky) ? fl.sky : [], bsky = Array.isArray(bf.sky) ? bf.sky : [];
  const wood = hex(t.wood, hex(bt.wood, '#6B4B2A')), army = hex(a.colour, hex(ba.colour, '#8B1E1E')), wax = hex(se.wax, hex(bs.wax, '#8B1E1E'));
  const fx = triumphFx({ slot: 'triumph', p: pick('triumph') }).colours;
  return {
    '--skin-table-wood': wood, '--skin-table-wood-light': light(wood, 0.25), '--skin-table-wood-dark': dark(wood, 0.6), '--skin-table-edge': hex(t.edge, hex(bt.edge, '#3B2A17')),
    '--skin-map-land': hex(m.land, hex(bm.land, '#D9C79A')), '--skin-map-sea': hex(m.sea, hex(bm.sea, '#B9C4B4')), '--skin-map-ink': hex(m.ink, hex(bm.ink, '#3B2A17')),
    '--skin-field-sky-1': hex(sky[0], hex(bsky[0], '#7FA7C9')), '--skin-field-sky-2': hex(sky[1], hex(bsky[1], '#DDE6E0')), '--skin-field-ground': hex(fl.ground, hex(bf.ground, '#7A8A4A')),
    '--skin-army': army, '--skin-army-light': light(army, 0.35), '--skin-army-dark': dark(army, 0.5),
    '--skin-capital-stone': hex(c.stone, hex(bc.stone, '#6B4B2A')),
    '--skin-seal-wax': wax, '--skin-seal-wax-light': light(wax, 0.3), '--skin-seal-wax-dark': dark(wax, 0.55),
    '--skin-triumph-1': fx[0], '--skin-triumph-2': fx[1 % fx.length], '--skin-triumph-3': fx[2 % fx.length],
  };
}
/** Sets skinVars(lo) on the root element (the document's by default). No-op without a DOM. Returns the variables. */
export function applySkins(lo, root = typeof document !== 'undefined' ? document.documentElement : null) {
  const vars = skinVars(lo);
  if (root && root.style && typeof root.style.setProperty === 'function') for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  return vars;
}
/** The horn's sound for the Web Audio fanfare: p passed through, with safe defaults.
 *  wave: as written in the catalogue ('drum' included); osc: a valid OscillatorType for it; percussive: true for drums;
 *  base: Hz (40..2000); voices: 1..6; instrument: what the preview draws. */
export function hornSpec(it) {
  const p = pOf(it); const b = baseP('horn');
  const wave = typeof p.wave === 'string' && p.wave ? p.wave : (typeof b.wave === 'string' ? b.wave : 'sawtooth');
  const osc = ['sine', 'square', 'sawtooth', 'triangle'].includes(wave) ? wave : wave === 'drum' ? 'triangle' : 'sawtooth';
  const num = (v, fb, lo, hi) => { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : fb; };
  const base = num(p.base, num(b.base, 196, 40, 2000), 40, 2000), voices = Math.round(num(p.voices, num(b.voices, 2, 1, 6), 1, 6));
  const instrument = INSTRUMENTS.includes(p.instrument) ? p.instrument : BY_WAVE[wave] || 'cornu';
  return Object.assign({}, p, { wave, osc, base, voices, percussive: wave === 'drum', instrument });
}
/** The title string an item grants ('' for none). */
export function titleText(it) { const t = pOf(it).text; return typeof t === 'string' ? t.trim() : ''; }
/** The celebration layer's recipe: { fx, colours, known }. Unknown fx strings pass through (known: false). */
export function triumphFx(it) {
  const p = pOf(it), b = baseP('triumph');
  const fx = typeof p.fx === 'string' && p.fx ? p.fx : (typeof b.fx === 'string' && b.fx ? b.fx : 'leaves');
  return { fx, colours: colourList(p.colours, colourList(b.colours, ['#4F6A3F', '#8FAA5A', '#C9A227'])), known: FX.includes(fx) };
}
