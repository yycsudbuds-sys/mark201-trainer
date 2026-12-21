// FIN 201 FINAL: the two provinces the older maps did not have, painted with the same kit.
import { KIT } from '../../scenes.js';

const { W, H, svg, lin, sky, sun, ridge, cypress, palm, temple, tower, ground, mist, motes } = KIT;

export const FINAL_SCENES = {
  /** Africa: the double harbour of Carthage at dusk, warehouses on the mole, palms in the foreground. */
  africa(s, d, a) {
    sky(s, d, [[0, '#3A2A5E'], [0.45, '#B4583C'], [0.78, '#F0A45A'], [1, '#F9DFA8']]);
    sun(s, d, 980, 520, 74, '#FFE2A6', 3.6);
    ridge(s, 560, 26, '#9A6A52', 97, 0.6, 0.18);
    s.appendChild(svg('rect', { x: 0, y: 610, width: W, height: 290, fill: lin(d, [[0, '#F0A45A', 0.75], [0.3, '#3F7088'], [1, '#162F42']]) }));
    for (let i = 0; i < 16; i++) s.appendChild(svg('path', { d: `M ${i * 108 - 30} ${650 + (i % 3) * 44} q 26 -6 52 0`, stroke: '#F6E7C8', 'stroke-opacity': 0.32, 'stroke-width': 2, fill: 'none' }));
    s.appendChild(svg('path', { d: 'M 0 900 L 0 650 L 300 612 L 760 600 L 980 640 L 980 900 Z', fill: '#7A5E48' }));
    s.appendChild(svg('ellipse', { cx: 470, cy: 690, rx: 250, ry: 46, fill: '#2F5E78' }));
    s.appendChild(svg('ellipse', { cx: 470, cy: 690, rx: 70, ry: 16, fill: '#8E7458' }));
    for (let i = 0; i < 9; i++) s.appendChild(svg('rect', { x: 236 + i * 54, y: 600, width: 40, height: 46, fill: '#B49A78' }));
    temple(s, 760, 600, 170, 104, '#C2AE8C', 6, '#E0D2B4');
    [150, 900].forEach(x => tower(s, x, 610, 52, 128, '#84694E'));
    [[1150, 720], [1360, 760]].forEach(([x, y]) => { s.appendChild(svg('path', { d: `M ${x - 44} ${y} q 44 14 88 0 l -10 -10 h -68 z`, fill: '#3B2A17' })); s.appendChild(svg('path', { d: `M ${x} ${y - 10} l 0 -50 l 36 32 z`, fill: '#F0E1BC' })); });
    [[70, 880, 190], [1480, 890, 210], [1560, 880, 150]].forEach(([x, b, hgt]) => palm(s, x, b, hgt, '#1E2A12'));
    ground(s, d, 872, '#3E2C22', '#150F0C');
    mist(a, d, 640, 48, '#FFD9A0', 0.2, 26); motes(a, 20, '#FFE4B0', 211, [0, 220, W, 600]);
  },
  /** Mauretania: the Atlas above the coast road, a watch tower, cedars and cypress, a cold blue evening. */
  mauretania(s, d, a) {
    sky(s, d, [[0, '#1F2A52'], [0.5, '#6A5A86'], [0.82, '#D8946A'], [1, '#F4D2A0']]);
    sun(s, d, 300, 560, 58, '#FFD6A0', 3.2);
    ridge(s, 470, 70, '#6E6A86', 61, 0.9, 0.34);
    ridge(s, 560, 46, '#8A6E62', 173, 0.8, 0.26);
    ridge(s, 640, 30, '#A47E5E', 29, 0.7, 0.2);
    s.appendChild(svg('path', { d: `M 0 ${H} L 0 720 Q 400 660 800 706 T 1600 690 L 1600 ${H} Z`, fill: lin(d, [[0, '#B48A5A'], [1, '#5E4630']]) }));
    s.appendChild(svg('path', { d: 'M 0 800 Q 420 742 820 774 T 1600 752', stroke: '#E6D2A8', 'stroke-opacity': 0.55, 'stroke-width': 9, fill: 'none' }));
    tower(s, 1120, 700, 60, 150, '#7E6A54');
    temple(s, 560, 716, 130, 82, '#BBA78A', 5, '#DCCFB2');
    [[220, 800, 150], [300, 812, 118], [1330, 790, 170], [1420, 806, 130], [900, 770, 96]].forEach(([x, b, hgt]) => cypress(s, x, b, hgt, '#1C2616'));
    ground(s, d, 874, '#36281E', '#130E0B');
    mist(a, d, 690, 44, '#E8C8A0', 0.18, 30); motes(a, 18, '#F6E2B8', 87, [0, 260, W, 560]);
  },
};
