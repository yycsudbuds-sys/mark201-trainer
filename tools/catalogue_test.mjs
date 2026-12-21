// The catalogue test (V3 Phase 3): loops the WHOLE Mercatus catalogue and fails if any item has no renderer or
// preview, if the data breaks a rule of the economy, or if the rank insignia stop rendering.
// Run: node tools/catalogue_test.mjs   (exit code 1 on any failure)
import { SLOTS, CATALOGUE, SETS, LEGACY_IDS, itemsOf, baseOf, setItems, loadout, marketDay, catalogueProblems, item } from '../app/catalogue.js';
import { priceInBand } from '../app/economy.js';
import { AVATAR_SLOTS } from '../app/avatar.js';
import { SKIN_SLOTS, previewSvg, skinSampleSvg, hasRenderer, skinVars, applySkins, hornSpec, titleText, triumphFx } from '../app/skins.js';
import { insigniaSvg, tierBadgeSvg, insigniaEl } from '../app/insignia.js';

let failures = 0;
function check(name, ok, detail = '') { if (ok) console.log(`PASS ${name}`); else { failures++; console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`); } }
function attempt(fn) { try { return { value: fn() }; } catch (e) { return { error: e }; } }
const LEAK = /undefined|NaN|\[object/;
/** Gradient and clip ids differ on every call; strip them so two drawings can be compared as pictures. */
const norm = s => String(s).replace(/(?:ins|tb|sk|av|fr|bd)\d+/g, 'ID');
const svgOk = s => typeof s === 'string' && s.startsWith('<svg') && s.endsWith('</svg>') && !LEAK.test(s);

// ---- the data ----------------------------------------------------------------------------------------------------
const problems = catalogueProblems();
check('catalogueProblems() is empty', problems.length === 0, problems.join('; '));
check(`at least 120 items (${CATALOGUE.length})`, CATALOGUE.length >= 120);
const slotKeys = SLOTS.map(s => s.key); const usedSlots = new Set(CATALOGUE.map(i => i.slot));
check(`exactly 20 slots (${slotKeys.length} defined, ${usedSlots.size} used)`, slotKeys.length === 20 && new Set(slotKeys).size === 20 && usedSlots.size === 20 && [...usedSlots].every(s => slotKeys.includes(s)));
for (const s of slotKeys) {
  const bases = itemsOf(s).filter(i => i.base);
  check(`slot ${s} has exactly one free base item`, bases.length === 1 && bases[0].price === 0 && bases[0].laurels === 0 && baseOf(s) === bases[0], `${bases.length} base items`);
}
const ids = new Set(); let badIds = [];
for (const it of CATALOGUE) { if (ids.has(it.id) || it.id !== `${it.slot}:${it.key}` || !/^[a-z]+:[a-z0-9]+$/.test(it.id)) badIds.push(it.id); ids.add(it.id); }
check('ids are unique and of the form slot:key', badIds.length === 0, badIds.join(', '));
const outOfBand = CATALOGUE.filter(it => !it.base && !it.earned && !priceInBand(it.rarity, it.price, it.laurels)).map(it => `${it.id} ${it.rarity} ${it.price}/${it.laurels}`);
check('every priced item is inside its rarity band', outOfBand.length === 0, outOfBand.join('; '));
const isSentence = s => typeof s === 'string' && s.trim().length >= 8 && /\s/.test(s.trim()) && /^[A-Z]/.test(s.trim()) && !LEAK.test(s);
const badEarned = CATALOGUE.filter(it => it.earned && !(isSentence(it.earned.how) && it.price === 0 && it.laurels === 0 && typeof it.earned.by === 'string')).map(it => it.id);
check(`every earned item says how it is earned and costs nothing (${CATALOGUE.filter(i => i.earned).length} earned)`, badEarned.length === 0, badEarned.join(', '));
const legacyBad = LEGACY_IDS.filter(id => { const it = item(id); const [slot, key] = id.split(':'); return !it || it.slot !== slot || it.key !== key; });
check(`every legacy id still exists with the same slot (${LEGACY_IDS.length})`, legacyBad.length === 0, legacyBad.join(', '));
for (const s of SETS) { const pieces = setItems(s.key).filter(it => ids.has(it.id)); check(`set ${s.key} has at least three pieces (${pieces.length})`, pieces.length >= 3); }
const strays = CATALOGUE.filter(it => it.set && !SETS.some(s => s.key === it.set)).map(it => it.id);
check('every item set names a real set', strays.length === 0, strays.join(', '));

// ---- Market Day and loadout ----------------------------------------------------------------------------------------
const d1 = marketDay('2026-12-21'), d1b = marketDay('2026-12-21'), d2 = marketDay('2026-12-22');
const key = list => list.map(i => i.id).join(',');
check('marketDay gives six distinct items', d1.length === 6 && new Set(d1.map(i => i.id)).size === 6, key(d1));
check('marketDay items are all purchasable', d1.concat(d2).every(i => !i.base && !i.earned && i.price > 0));
check('marketDay is the same for the same day', key(d1) === key(d1b));
check('marketDay differs between two days', key(d1) !== key(d2), `${key(d1)} vs ${key(d2)}`);
const lo0 = loadout({});
check('loadout({}) gives the base item for every slot', slotKeys.every(s => lo0[s] && lo0[s] === baseOf(s)));
const loNone = loadout({ equipped: { crest: 'gold', table: 'marble' }, owned: ['table:marble'] });
check('loadout ignores an equipped key the player does not own', loNone.crest === baseOf('crest') && loNone.table === item('table:marble'));
const loBad = loadout({ equipped: { helmet: 'nosuchthing', map: 'nightink' }, owned: ['helmet:nosuchthing'] });
check('loadout ignores an equipped key that is not in the catalogue', loBad.helmet === baseOf('helmet') && loBad.map === baseOf('map'));
check('loadout(null) still gives every base item', slotKeys.every(s => loadout(null)[s] === baseOf(s)));

// ---- every item has a renderer and a preview ------------------------------------------------------------------------
check('avatar.js and skins.js between them cover the 20 slots exactly once', slotKeys.every(s => AVATAR_SLOTS.includes(s) !== SKIN_SLOTS.includes(s)) && AVATAR_SLOTS.length + SKIN_SLOTS.length === 20);
const noPreview = [];
for (const it of CATALOGUE) {
  const r = attempt(() => previewSvg(it, { size: 120 }));
  if (r.error) noPreview.push(`${it.id} threw ${r.error.message}`);
  else if (!r.value) noPreview.push(`${it.id} empty`);
  else if (!svgOk(r.value)) noPreview.push(`${it.id} ${LEAK.test(r.value) ? 'leaks ' + r.value.match(LEAK)[0] : 'is not an svg'}`);
  else if (!hasRenderer(it)) noPreview.push(`${it.id} hasRenderer false`);
  else if (previewSvg(it.id) === '') noPreview.push(`${it.id} by id empty`);
}
check(`every one of the ${CATALOGUE.length} items has a preview`, noPreview.length === 0, noPreview.join('; '));
for (const s of slotKeys) {   // two items of one slot must not draw the same picture
  const seen = new Map(); const same = [];
  for (const it of itemsOf(s)) { const k = norm(previewSvg(it)); if (seen.has(k)) same.push(`${seen.get(k)} = ${it.id}`); else seen.set(k, it.id); }
  check(`slot ${s}: every item draws a different picture`, same.length === 0, same.join(', '));
}
check('previewSvg returns "" for things that are not catalogue items', [null, undefined, 42, 'nope:nothing', {}, { slot: 'nowhere', p: {} }].every(x => previewSvg(x) === ''));
// unknown or broken parameters fall back to a drawing, never a throw
const junk = [{}, { colour: 'red', wood: 12, sky: 'blue', ground: null, piece: 'dragon', style: 'pagoda', fx: 'glitter', colours: 'gold', wax: [], device: 'ufo', wave: 'noise', base: 'loud', voices: -3, glyph: 'wink', says: 42, text: { a: 1 }, stone: '#12' },
  { wood: '#fff', edge: '#000', land: '#abc', sea: '#123456', ink: '#FFF', sky: ['#000', '#000'], ground: '#000', colour: '#FFF', stone: '#000', colours: ['#000'], wax: '#FFF', voices: 99, base: 1e9, says: 'x'.repeat(300), text: 'A very long title that will not fit on any plaque at all' }];
const fallbacks = [];
for (const s of SKIN_SLOTS) for (const p of junk) for (const shape of [{ slot: s, p }, { slot: s }, { slot: s, p: null }]) {
  const r = attempt(() => skinSampleSvg(s, shape)); if (r.error || !svgOk(r.value)) fallbacks.push(`${s} ${JSON.stringify(shape.p || null).slice(0, 40)} ${r.error ? r.error.message : 'bad svg'}`);
  const pr = attempt(() => previewSvg(shape)); if (pr.error || !svgOk(pr.value)) fallbacks.push(`preview ${s} ${pr.error ? pr.error.message : 'bad svg'}`);
}
check('skin renderers fall back on unknown or broken parameters', fallbacks.length === 0, fallbacks.slice(0, 6).join('; '));

// ---- the helpers the game reads --------------------------------------------------------------------------------------
const vars = skinVars(lo0); const entries = Object.entries(vars);
check(`skinVars(loadout({})) has no undefined values (${entries.length} properties)`, entries.length >= 10 && entries.every(([k, v]) => k.startsWith('--skin-') && typeof v === 'string' && /^#[0-9A-F]{6}$/.test(v)), JSON.stringify(vars));
for (const bad of [null, undefined, {}, { table: { slot: 'map', p: {} } }, { table: { slot: 'table', p: { wood: 'oops' } } }]) {
  const r = attempt(() => skinVars(bad)); check(`skinVars(${JSON.stringify(bad)}) is complete`, !r.error && Object.keys(r.value).length === entries.length && Object.values(r.value).every(v => /^#[0-9A-F]{6}$/.test(v)));
}
const everyLoadout = attempt(() => SLOTS.every(() => true) && CATALOGUE.every(it => Object.values(skinVars(loadout({ equipped: { [it.slot]: it.key }, owned: [it.id] }))).every(v => /^#[0-9A-F]{6}$/.test(v))));
check('skinVars is complete with every item equipped in turn', !everyLoadout.error && everyLoadout.value);
check('applySkins is a no-op without a DOM and returns the variables', !attempt(() => applySkins(lo0)).error && Object.keys(applySkins(lo0)).length === entries.length);
const horns = itemsOf('horn').concat([{ slot: 'horn', p: { wave: 'noise', base: 'x', voices: 0 } }, { slot: 'horn' }, null]).map(it => attempt(() => hornSpec(it)));
check('hornSpec gives a playable spec for every horn and for junk', horns.every(r => !r.error && typeof r.value.wave === 'string' && ['sine', 'square', 'sawtooth', 'triangle'].includes(r.value.osc) && r.value.base >= 40 && r.value.base <= 2000 && Number.isInteger(r.value.voices) && r.value.voices >= 1));
check('titleText is "" for no title and the text otherwise', titleText(baseOf('title')) === '' && itemsOf('title').filter(i => !i.base).every(i => titleText(i) === i.p.text) && titleText(null) === '' && titleText({ p: { text: 5 } }) === '');
const fxs = itemsOf('triumph').concat([{ slot: 'triumph', p: { fx: 7, colours: 'x' } }, null]).map(it => attempt(() => triumphFx(it)));
check('triumphFx gives { fx, colours } for every ceremony and for junk', fxs.every(r => !r.error && typeof r.value.fx === 'string' && r.value.fx && Array.isArray(r.value.colours) && r.value.colours.length > 0 && r.value.colours.every(c => /^#[0-9A-F]{6}$/.test(c))));

// ---- rank insignia ---------------------------------------------------------------------------------------------------
const steps = [...Array(40).keys()].map(i => i + 1).concat([131, 2000]);
const garbage = [undefined, null, NaN, 0, -5, 3.7, 'abc', '12', {}, [], true, Infinity, -Infinity, 1e12, Number.MAX_SAFE_INTEGER];
const insBad = [];
for (const n of steps.concat(garbage)) for (const size of [64, 32, 20]) for (const plain of [false, true]) {
  const r = attempt(() => insigniaSvg(n, { size, plain })); if (r.error || !svgOk(r.value)) insBad.push(`${String(n)}@${size}${plain ? ' plain' : ''} ${r.error ? r.error.message : (r.value.match(LEAK) || ['bad svg'])[0]}`);
}
check('insigniaSvg renders 1..40, 131, 2000 and garbage without throwing or leaking', insBad.length === 0, insBad.slice(0, 8).join('; '));
const thirty = steps.slice(0, 30).map(n => norm(insigniaSvg(n)));
check('the 30 rank insignia are 30 distinct drawings', new Set(thirty).size === 30);
check('Triumphs differ from Augustus and from each other', new Set([30, 31, 34, 68].map(n => norm(insigniaSvg(n)))).size === 4);
check('garbage is drawn as rank 1', [undefined, 'abc', -5, 0, NaN].every(n => norm(insigniaSvg(n)) === norm(insigniaSvg(1))));
check('insignia carry a title "Rank · Tier" and role="img"', insigniaSvg(9).includes('<title>Signifer · Principales</title>') && insigniaSvg(9).includes('role="img"') && insigniaSvg(34).includes('Triumph IV') && !insigniaSvg(9, { title: false }).includes('<title>'));
check('size is honoured', insigniaSvg(5, { size: 20 }).includes('width="20" height="20"') && insigniaSvg(5, { size: 'huge' }).includes('width="32"'));
const badges = [0, 1, 2, 3, 4, 5, -1, 9, 'x', null].map(t => attempt(() => tierBadgeSvg(t)));
check('tierBadgeSvg renders every tier and garbage', badges.every(r => !r.error && svgOk(r.value)) && new Set([0, 1, 2, 3, 4, 5].map(t => norm(tierBadgeSvg(t)))).size === 6);
check('insigniaEl returns null in node instead of throwing', attempt(() => insigniaEl(5)).value === null);

console.log(failures ? `catalogue test FAILED (${failures})` : 'catalogue test passed');
process.exit(failures ? 1 : 0);
