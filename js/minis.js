// Hesperia – painted miniatures for the map. Every piece is a small 3D model seen from the front-left and lit
// from the upper left: lit faces lighter, faces turned away darker, a soft shadow on the ground. The owner's
// colour always covers the biggest surface (cloak, sail, tent, roof, awning, bands) so pieces are easy to tell apart.
'use strict';

function tint(hex, f) { // mix a colour toward white
  const n = parseInt(hex.replace('#', ''), 16); const ch = s => { const v = (n >> s) & 255; return Math.round(v + (255 - v) * f); };
  return '#' + ((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0');
}
const MN = {
  ink: '#2b1b0d', wood: '#9a6a36', woodL: '#c38f52', woodD: '#5e3a17', woodDD: '#3e2610',
  stone: '#bdb5a5', stoneL: '#e0d9cb', stoneD: '#857d6f', metal: '#a9b3bc', metalD: '#5d6870', skin: '#f0c69a', cloth: '#f6ecd4',
};
const mnO = (w = 0.55) => `stroke="${MN.ink}" stroke-width="${w}" stroke-linejoin="round"`;
const mnPoly = (pts, fill, extra = '') => `<polygon points="${pts}" fill="${fill}" ${mnO()} ${extra}/>`;
const mnShadow = (rx, cy = 9, cx = 2) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${f1(rx * 0.34)}" fill="#071a10" opacity="0.28"/><ellipse cx="${cx}" cy="${cy}" rx="${f1(rx * 0.7)}" ry="${f1(rx * 0.22)}" fill="#071a10" opacity="0.22"/>`;
// a gable house seen from the front-left: front wall, side wall, gable and the coloured roof plane
function mnHouse({ x0, x1, yTop, yBase, depth = 4, rise = 3, wall, wallD, gable, roof, roofD, ridgeUp = 6 }) {
  const mx = (x0 + x1) / 2;
  let s = mnPoly(`${x1},${yTop} ${x1 + depth},${yTop - rise} ${x1 + depth},${yBase - rise} ${x1},${yBase}`, wallD);
  s += mnPoly(`${x0},${yTop} ${x1},${yTop} ${x1},${yBase} ${x0},${yBase}`, wall);
  s += mnPoly(`${x0},${yTop} ${mx},${yTop - ridgeUp} ${x1},${yTop}`, gable);
  s += mnPoly(`${mx},${yTop - ridgeUp} ${mx + depth},${yTop - ridgeUp - rise} ${x1 + depth + 0.8},${yTop - rise + 0.4} ${x1 + 0.8},${yTop + 0.4}`, roof);
  s += `<path d="M${x0 - 0.8},${yTop + 0.5} L${mx},${yTop - ridgeUp} L${x1 + 0.8},${yTop + 0.4}" fill="none" stroke="${roofD}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<path d="M${mx + 0.6},${yTop - ridgeUp + 0.3} L${mx + depth},${yTop - ridgeUp - rise + 0.4}" stroke="${tint(roof, 0.45)}" stroke-width="0.7"/>`;
  return s;
}

const MINI = {
  explorer(c) {
    const cD = shadeHex(c, 0.62), cDD = shadeHex(c, 0.45), cL = tint(c, 0.4);
    return mnShadow(7.5, 9, 1)
      + `<path d="M6.6,-9.5 L5,9" stroke="${MN.woodD}" stroke-width="1.3" stroke-linecap="round"/>`
      + `<rect x="-7" y="-6.2" width="5" height="8.2" rx="1.6" fill="${MN.wood}" ${mnO()}/><path d="M-6.4,-3 L-2.6,-3" stroke="${MN.woodDD}" stroke-width="0.7"/>`
      + `<path d="M-3,3 L-3.6,9 L-1.1,9 L-0.5,3 Z M0.8,3 L1.4,9 L3.9,9 L3.3,3 Z" fill="#3b2a1c" ${mnO(0.4)}/>`
      + `<path d="M-4.6,4.6 Q-5.2,-3 -2.8,-5.6 L2.8,-5.6 Q5.2,-3 4.6,4.6 Q0,6.2 -4.6,4.6 Z" fill="${c}" ${mnO()}/>`
      + `<path d="M0.6,-5.6 L2.8,-5.6 Q5.2,-3 4.6,4.6 Q2.6,5.5 0.6,5.5 Z" fill="${cDD}" opacity="0.45"/>`
      + `<path d="M-3.7,3.4 Q-4.2,-2.4 -2.2,-4.7" fill="none" stroke="${cL}" stroke-width="1" stroke-linecap="round"/>`
      + `<path d="M-4.4,0.9 Q0,2.2 4.4,0.9" fill="none" stroke="${MN.woodDD}" stroke-width="1.1"/><rect x="-0.9" y="0.6" width="1.8" height="1.6" fill="#e2b93b"/>`
      + `<path d="M3.4,-3.2 L6.1,-1.2" stroke="${cD}" stroke-width="2" stroke-linecap="round"/><circle cx="6.2" cy="-1.1" r="0.95" fill="${MN.skin}"/>`
      + `<circle cy="-8.6" r="2.9" fill="${MN.skin}" ${mnO()}/><path d="M0.6,-11.2 A2.9,2.9 0 0 1 0.6,-6" fill="none" stroke="#c99a6c" stroke-width="1"/>`
      + `<ellipse cy="-10.1" rx="4.8" ry="1.35" fill="${cDD}" ${mnO(0.45)}/><path d="M-2.7,-10.2 Q-2.5,-13.8 0,-13.8 Q2.5,-13.8 2.7,-10.2 Z" fill="${cD}" ${mnO(0.45)}/>`
      + `<path d="M-2.6,-11 Q0,-10.2 2.6,-11" stroke="${MN.woodDD}" stroke-width="0.7" fill="none"/>`;
  },
  ship(c) {
    const cD = shadeHex(c, 0.62), cL = tint(c, 0.45);
    return `<ellipse cx="0" cy="8.4" rx="14" ry="2.8" fill="#06232f" opacity="0.32"/>`
      + `<path d="M-12,1 L12.5,1 Q11.4,6 7,8 L-9,8 Q-12,6 -12,1 Z" fill="${MN.wood}" ${mnO()}/>`
      + `<path d="M-11.6,4.4 L11.8,4.4 Q10.4,7 7,8 L-9,8 Q-11.4,6.8 -11.6,4.4 Z" fill="${MN.woodD}"/>`
      + `<path d="M-11.8,2.6 L12,2.6" stroke="${c}" stroke-width="1.5"/><path d="M-12,1 L12.5,1" stroke="${MN.woodL}" stroke-width="0.9"/>`
      + [-7, -3, 1, 5].map(x => `<circle cx="${x}" cy="5.8" r="0.6" fill="${MN.woodDD}"/>`).join('')
      + `<path d="M12.3,1 L15.6,-2.4" stroke="${MN.woodD}" stroke-width="1"/>`
      + `<path d="M-1,1 L-1,-17" stroke="${MN.woodD}" stroke-width="1.4"/>`
      + `<path d="M-7.6,-14.4 Q-1.2,-12.8 5.2,-14.4 Q6.8,-8.6 5.2,-2.8 Q-1.2,-1.2 -7.6,-2.8 Q-6.2,-8.6 -7.6,-14.4 Z" fill="${c}" ${mnO()}/>`
      + `<path d="M-1.2,-13.3 Q5.2,-14.4 5.2,-14.4 Q6.8,-8.6 5.2,-2.8 Q2,-2 -1.2,-1.9 Q0.4,-7.6 -1.2,-13.3 Z" fill="${cD}" opacity="0.5"/>`
      + `<path d="M-6.4,-12.4 Q-5.4,-8.6 -6.4,-4.4" fill="none" stroke="${cL}" stroke-width="1" stroke-linecap="round"/>`
      + `<path d="M-8.4,-14.6 L6,-14.6" stroke="${MN.woodD}" stroke-width="1.1" stroke-linecap="round"/>`
      + `<path d="M6.6,-11.4 L13,0.2 L6.8,0.2 Z" fill="${MN.cloth}" ${mnO(0.45)}/><path d="M6.7,-7 L10.6,-4" stroke="${c}" stroke-width="0.8"/>`
      + `<path d="M-1,-17 L4.6,-18.6 L-1,-20.2 Z" fill="${c}" ${mnO(0.4)}/>`;
  },
  camp(c) {
    // a low canvas tent: light canvas at the front, the owner's colour on the roof side, the pennant and the trim
    const cD = shadeHex(c, 0.6), cL = tint(c, 0.4), clothD = '#d9c9a3', clothDD = '#b5a37c';
    return mnShadow(11, 8.4, 2)
      + `<path d="M-1,-6 L-12,8.2 M5,-8.4 L14,6.4" stroke="#e8d9b0" stroke-width="0.45"/>`
      + mnPoly('-1,-6 5,-8.4 13,5 6,8', c)
      + `<path d="M5,-8.4 L13,5" stroke="${cD}" stroke-width="1.2" stroke-linecap="round"/><path d="M1.6,-6.4 L8.6,6.6" stroke="${cL}" stroke-width="0.8" opacity="0.7"/>`
      + mnPoly('-1,-6 -9.5,8 6,8', MN.cloth)
      + `<path d="M-1,-6 L-9.5,8 M-1,-6 L6,8" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/>`
      + `<path d="M-1.4,-4 L-6.8,5.4" stroke="#fff" stroke-width="0.9" stroke-linecap="round" opacity="0.7"/>`
      + `<path d="M-1,0 L-3.8,8 L1.8,8 Z" fill="#4a3520"/><path d="M-1,0 L1.8,8 L3.2,8 Z" fill="${clothD}" ${mnO(0.35)}/>`
      + `<path d="M-9.5,8 L6,8" stroke="${clothDD}" stroke-width="0.8"/>`
      + `<path d="M-1,-6 L5,-8.4" stroke="${MN.woodD}" stroke-width="1"/><path d="M5,-8.4 L5.2,-14.2" stroke="${MN.woodD}" stroke-width="0.9"/>`
      + `<path d="M5.2,-14.2 L11,-12.8 L5.2,-11.2 Z" fill="${c}" ${mnO(0.4)}/>`;
  },
  harbor(c) {
    const cD = shadeHex(c, 0.6);
    return mnShadow(12, 8.8, 1)
      + [-10, -3.5, 3, 9].map(x => `<rect x="${x}" y="3" width="1.7" height="5.8" fill="${MN.woodDD}" ${mnO(0.35)}/>`).join('')
      + mnPoly('8,1 12,-2.6 12,0 8,3.6', MN.woodD) + mnPoly('-11,1 8,1 8,3.6 -11,3.6', MN.wood)
      + mnPoly('-11,1 8,1 12,-2.6 -7,-2.6', MN.woodL)
      + [-6, -1, 4].map(x => `<path d="M${x},1 L${x + 4},-2.6" stroke="${MN.wood}" stroke-width="0.5"/>`).join('')
      + mnHouse({ x0: -8, x1: -0.5, yTop: -7.5, yBase: -1.4, depth: 3, rise: 2.6, wall: MN.stoneL, wallD: MN.stoneD, gable: MN.stone, roof: c, roofD: cD, ridgeUp: 4.5 })
      + `<rect x="-5.4" y="-5.2" width="2.2" height="3.8" fill="${MN.woodDD}"/>`
      + `<path d="M6.2,-1.6 L6.2,-14.6 L12,-12.4" fill="none" stroke="${MN.woodD}" stroke-width="1.2" stroke-linejoin="round"/><path d="M11.4,-12.6 L11.4,-7" stroke="#e8d9b0" stroke-width="0.5"/>`
      + mnPoly('9.8,-7 13,-7 13,-4 9.8,-4', MN.woodL) + `<path d="M6.2,-14.6 L6.2,-18 L10.4,-16.8 L6.2,-15.6" fill="${c}" ${mnO(0.35)}/>`;
  },
  sawmill(c) {
    const cD = shadeHex(c, 0.6);
    const teeth = []; for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; const r = i % 2 ? 3.6 : 4.6; teeth.push(`${f1(7.4 + r * Math.cos(a))},${f1(3 + r * Math.sin(a))}`); }
    return mnShadow(12, 8.8, 1)
      + [[-10.2, 6.4], [-6.6, 6.6], [-8.4, 3.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="#d9a55e" ${mnO(0.5)}/><circle cx="${x}" cy="${y}" r="0.8" fill="none" stroke="#a8742f" stroke-width="0.45"/>`).join('')
      + mnHouse({ x0: -5, x1: 4.5, yTop: -3.5, yBase: 8, depth: 4, rise: 3, wall: MN.woodL, wallD: MN.woodD, gable: MN.wood, roof: c, roofD: cD, ridgeUp: 6 })
      + [-2.6, -0.2, 2.2].map(x => `<path d="M${x},-3 L${x},8" stroke="${MN.wood}" stroke-width="0.5"/>`).join('')
      + `<rect x="-1.6" y="3" width="3.2" height="5" fill="${MN.woodDD}"/>`
      + `<polygon points="${teeth.join(' ')}" fill="${MN.metal}" ${mnO(0.45)}/><circle cx="7.4" cy="3" r="2.6" fill="none" stroke="#dfe6ec" stroke-width="0.6"/><circle cx="7.4" cy="3" r="1.1" fill="${MN.metalD}"/>`;
  },
  quarry(c) {
    const cube = (x, y, w, h, band) => mnPoly(`${x},${y} ${x + w},${y - w * 0.45} ${x + 2 * w},${y} ${x + w},${y + w * 0.45}`, MN.stoneL)
      + mnPoly(`${x},${y} ${x + w},${y + w * 0.45} ${x + w},${y + w * 0.45 + h} ${x},${y + h}`, MN.stone)
      + mnPoly(`${x + w},${y + w * 0.45} ${x + 2 * w},${y} ${x + 2 * w},${y + h} ${x + w},${y + w * 0.45 + h}`, MN.stoneD)
      + (band ? `<path d="M${x},${y + h * 0.45} L${x + w},${y + w * 0.45 + h * 0.45} L${x + 2 * w},${y + h * 0.45}" fill="none" stroke="${c}" stroke-width="2"/>` : '');
    return mnShadow(12, 8.8, 1)
      + mnPoly('-11,8 -10,-1.6 -5,-9 0.5,-7 6,-11.4 11,-2 10.6,8', MN.stone)
      + mnPoly('-10,-1.6 -5,-9 0.5,-7 -1.6,0.6', MN.stoneL, 'stroke-opacity="0.4"') + mnPoly('6,-11.4 11,-2 10.6,8 4.8,1.6', MN.stoneD, 'stroke-opacity="0.4"')
      + `<path d="M-6,-4 L-2,-3.2 M2.4,-5.6 L5.6,-4.2 M-8,1.6 L-4.2,2.6" stroke="${MN.stoneD}" stroke-width="0.6"/>`
      + cube(-8, 3, 4, 4, true) + cube(1, 4.2, 3.4, 3.4, true)
      + `<path d="M6,-11.4 L6,-20" stroke="${MN.woodD}" stroke-width="1.1"/><path d="M6,-20 Q10,-20.6 14,-18.6 Q10,-17.2 6,-15.4 Z" fill="${c}" ${mnO(0.45)}/>`
      + `<path d="M-1.6,-6.6 L2.6,-11.2" stroke="${MN.woodD}" stroke-width="1"/><path d="M1,-12.2 Q3,-11.8 4.4,-9.6" fill="none" stroke="${MN.metalD}" stroke-width="1.3" stroke-linecap="round"/>`;
  },
  forge(c) {
    const cD = shadeHex(c, 0.6);
    return mnShadow(11, 8.8, 1)
      + mnHouse({ x0: -7, x1: 4, yTop: -3, yBase: 8, depth: 4, rise: 3, wall: MN.stone, wallD: MN.stoneD, gable: MN.stoneL, roof: c, roofD: cD, ridgeUp: 6 })
      + `<path d="M-6,0.6 L-3,0.6 M-1,-0.8 L2.6,-0.8 M-6.2,4.4 L-4.4,4.4 M2,3.6 L3.4,3.6" stroke="${MN.stoneD}" stroke-width="0.6"/>`
      + mnPoly('5.4,-13.6 8,-13.6 8,-4.6 5.4,-3.6', MN.stoneD) + mnPoly('5,-14.6 8.4,-14.6 8.4,-13.4 5,-13.4', MN.stone)
      + `<circle cx="7.4" cy="-17" r="1.7" fill="#8a807a" opacity="0.8"/><circle cx="9.2" cy="-19.6" r="2.2" fill="#a59a94" opacity="0.6"/>`
      + `<path d="M-4.6,8 L-4.6,2.4 Q-2,-0.6 0.6,2.4 L0.6,8 Z" fill="#ff8a2a" ${mnO(0.5)}/><path d="M-3.4,8 L-3.4,3.2 Q-2,1.4 -0.6,3.2 L-0.6,8 Z" fill="#ffd25a"/>`
      + `<path d="M6.4,6.2 L10.6,6.2 L9.6,7.4 L10,8.6 L7,8.6 L7.4,7.4 Z" fill="#3a3f44" ${mnO(0.35)}/>`;
  },
  market(c) {
    const stripes = 5; let aw = '';
    const A = [-7.4, -12.4], B = [10.6, -12.4], C = [8.8, -7], D = [-10.8, -7];
    for (let i = 0; i < stripes; i++) {
      const t0 = i / stripes, t1 = (i + 1) / stripes; const lerp = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
      const p = [lerp(A, B, t0), lerp(A, B, t1), lerp(D, C, t1), lerp(D, C, t0)];
      aw += `<polygon points="${p.map(q => q.map(f1).join(',')).join(' ')}" fill="${i % 2 ? MN.cloth : c}"/>`;
    }
    let sc = ''; for (let i = 0; i < stripes; i++) { const x = -10.8 + (19.6 / stripes) * (i + 0.5); sc += `<circle cx="${f1(x)}" cy="-7" r="${f1(19.6 / stripes / 2)}" fill="${i % 2 ? MN.cloth : c}" ${mnO(0.45)}/>`; }
    return mnShadow(12, 8.8, 1)
      + `<path d="M-8.6,8 L-8.6,-7 M6.6,8 L6.6,-7 M9.8,5.8 L9.8,-11.8" stroke="${MN.woodD}" stroke-width="1.1"/>`
      + mnPoly('7,2 10.2,0 10.2,6 7,8', MN.woodD) + mnPoly('-9.4,2 7,2 7,8 -9.4,8', MN.woodL) + mnPoly('-9.4,2 7,2 10.2,0 -6.2,0', MN.wood)
      + [-6, -2.4, 1.2, 4.6].map(x => `<path d="M${x},2.4 L${x},7.8" stroke="${MN.wood}" stroke-width="0.5"/>`).join('')
      + `<circle cx="-6" cy="0.2" r="1.3" fill="#e8a33a" ${mnO(0.35)}/><circle cx="-3.4" cy="0.6" r="1.3" fill="#c0392b" ${mnO(0.35)}/><circle cx="-0.6" cy="0.2" r="1.3" fill="#6aa84f" ${mnO(0.35)}/><rect x="2" y="-1.6" width="3.2" height="2.4" fill="${MN.woodL}" ${mnO(0.35)}/>`
      + `<g ${mnO()}>${aw.replace(/<polygon /g, `<polygon stroke="${MN.ink}" stroke-width="0.4" `)}</g>` + sc;
  },
  lighthouse(c) {
    const cD = shadeHex(c, 0.6); let bands = '';
    const xAt = (y, side) => side * (4.6 - (5 - y) / 16 * 1.6);
    for (let i = 0; i < 4; i++) { const y0 = 5 - i * 4, y1 = y0 - 4; bands += `<polygon points="${f1(xAt(y0, -1))},${y0} ${f1(xAt(y0, 1))},${y0} ${f1(xAt(y1, 1))},${y1} ${f1(xAt(y1, -1))},${y1}" fill="${i % 2 ? MN.cloth : c}"/>`; }
    return mnShadow(10, 8.8, 1)
      + mnPoly('-9,8 -7,3.4 7.6,3.4 9.6,8', MN.stoneD) + mnPoly('-7,3.4 -4,1.6 5,1.6 7.6,3.4', MN.stone)
      + `<g ${mnO()}>${bands}</g><polygon points="0.4,5 4.6,5 3,-11 0.4,-11" fill="#000" opacity="0.22"/>`
      + `<polygon points="-4.6,5 4.6,5 3,-11 -3,-11" fill="none" ${mnO()}/>`
      + `<circle cy="-14" r="7" fill="#ffe680" opacity="0.28"/>`
      + mnPoly('-4.2,-11 4.2,-11 4.2,-12.2 -4.2,-12.2', MN.woodDD) + mnPoly('-2.4,-12.2 2.4,-12.2 2.4,-16 -2.4,-16', '#ffe680')
      + `<path d="M0,-12.2 L0,-16" stroke="${MN.woodDD}" stroke-width="0.5"/>` + mnPoly('-3.3,-16 3.3,-16 0,-19.6', cD);
  },
  temple(c) {
    const cD = shadeHex(c, 0.6);
    return mnShadow(12, 8.8, 1)
      + mnPoly('10,5.4 12.4,3.6 12.4,6.2 10,8', MN.stoneD) + mnPoly('-11,5.4 10,5.4 10,8 -11,8', MN.stone) + mnPoly('-11,5.4 10,5.4 12.4,3.6 -8.6,3.6', MN.stoneL)
      + mnPoly('8.4,-5 11,-6.8 11,3.6 8.4,3.6', MN.stoneD)
      + [-8.6, -4.2, 0.2, 4.6].map(x => `<rect x="${x}" y="-5" width="2.4" height="8.6" fill="#f2ecdf" ${mnO(0.45)}/><rect x="${x + 1.4}" y="-5" width="1" height="8.6" fill="#000" opacity="0.15"/>`).join('')
      + mnPoly('-10,-7.6 8.6,-7.6 8.6,-5 -10,-5', MN.stoneL) + mnPoly('8.6,-7.6 11.4,-9.4 11.4,-6.8 8.6,-5', MN.stone)
      + mnPoly('-1,-13.2 2,-15 11.6,-9.4 8.8,-7.6', cD) + mnPoly('-10.6,-7.6 -1,-13.2 8.8,-7.6', c)
      + `<polygon points="-6.6,-8.4 -1,-11.6 4.6,-8.4" fill="${tint(c, 0.35)}" opacity="0.8"/>`;
  },
  monument(c) {
    const cD = shadeHex(c, 0.6);
    return mnShadow(10, 8.8, 1)
      + mnPoly('4,3 7,1 7,6 4,8', cD) + mnPoly('-6.4,3 4,3 4,8 -6.4,8', c) + mnPoly('-6.4,3 4,3 7,1 -3.4,1', MN.stoneL)
      + `<path d="M-5.6,4 L3.2,4 M-5.6,7 L3.2,7" stroke="${tint(c, 0.45)}" stroke-width="0.6"/>`
      + mnPoly('1.4,1.8 3.2,0.8 2.2,-13.4 0.8,-13', MN.stoneD) + mnPoly('-2.8,1.8 1.4,1.8 0.8,-13 -2.2,-13', MN.stoneL)
      + mnPoly('-2.2,-13 0.8,-13 2.2,-13.4 -0.6,-17.4', '#e8c24a')
      + `<path d="M-1.6,-9 L0.4,-9 M-1.8,-5 L0.6,-5" stroke="${MN.stoneD}" stroke-width="0.5"/>`
      + `<path d="M-5.4,3 L-5.4,-4.4" stroke="${MN.woodD}" stroke-width="0.8"/><path d="M-5.4,-4.4 L-1.2,-3.4 L-5.4,-2.2 Z" fill="${c}" ${mnO(0.35)}/>`
      + `<path d="M-2.4,-6.6 Q-0.6,-5.4 1.2,-6.8" fill="none" stroke="${cD}" stroke-width="0.9"/>`;
  },
};
function mini3D(type, col) { return MINI[type] ? MINI[type](col) : wood3D(type, col); }

// Buildings stand on a hexagonal base in the owner's colour, the size of the building's spot on the tile,
// so a placed building covers its printed marking. Origin = centre of the hex.
function hexBase(R, col) {
  const t = Math.max(2, R * 0.2); const top = tint(col, 0.42), side = shadeHex(col, 0.55), edge = shadeHex(col, 0.35);
  return `<polygon points="${hexPts(R, 2.2, t + 2.4)}" fill="#071a10" opacity="0.3"/>`
    + `<polygon points="${hexPts(R, 0, t * 0.5)}" fill="${side}" stroke="${edge}" stroke-width="0.8" stroke-linejoin="round"/>`
    + `<polygon points="${hexPts(R, 0, -t * 0.5)}" fill="${top}" stroke="${edge}" stroke-width="0.8" stroke-linejoin="round"/>`
    + `<polygon points="${hexPts(R * 0.84, 0, -t * 0.5)}" fill="none" stroke="${tint(col, 0.45)}" stroke-opacity="0.75" stroke-width="${f1(Math.max(0.6, R * 0.06))}"/>`
    + `<polygon points="${hexPts(R, 0, -t * 0.5)}" fill="url(#pcShine)" opacity="0.6"/>`;
}
// ---------- wooden bits ----------
// Every piece is one painted wooden shape in the player's colour with a visible thickness, like the bits in a box.
// Drawn standing on y = 0 in "bit units"; height follows importance: wonders tallest, camps lowest.
const BIT = {
  camp: { w: 20, h: 28, d: 'M-20,0 L-3,-28 L20,0 Z', det: '<path d="M-3,-10 L-8,0 L2,0 Z" fill="DK"/>' },
  harbor: { w: 20, h: 38, d: 'M-20,0 L-20,-6 L-13,-6 L-13,-26 L0,-38 L13,-26 L13,-6 L20,-6 L20,0 Z', det: '<rect x="-4" y="-18" width="8" height="12" rx="4" fill="DK"/>' },
  sawmill: { w: 22, h: 42, d: 'M-22,0 L-22,-26 L0,-42 L22,-26 L22,0 Z', det: '<circle cy="-17" r="9" fill="none" stroke="DK" stroke-width="2.4" stroke-dasharray="3 2"/><circle cy="-17" r="2.6" fill="DK"/>' },
  quarry: { w: 22, h: 36, d: 'M-22,0 L-18,-24 L-6,-36 L10,-32 L22,-14 L22,0 Z', det: '<path d="M-10,-6 L6,-22 M2,-26 Q10,-24 12,-16" fill="none" stroke="DK" stroke-width="2.6" stroke-linecap="round"/>' },
  market: { w: 28, h: 38, d: 'M-22,0 L-22,-22 L-28,-22 L-22,-38 L22,-38 L28,-22 L22,-22 L22,0 Z', det: '<path d="M-22,-22 L22,-22" stroke="DK" stroke-width="2"/><path d="M-11,-38 L-14,-22 M0,-38 L0,-22 M11,-38 L14,-22" stroke="DK" stroke-width="1.6"/><rect x="-14" y="-14" width="28" height="6" rx="1.5" fill="DK"/>' },
  forge: { w: 24, h: 54, d: 'M-24,0 L-24,-30 L-4,-48 L8,-37 L8,-54 L17,-54 L17,-29 L24,-24 L24,0 Z', det: '<rect x="-14" y="-20" width="12" height="20" rx="6" fill="DK"/><rect x="5" y="-22" width="10" height="9" fill="DK"/>' },
  lighthouse: { w: 15, h: 88, d: 'M-15,0 L-10,-62 L-13,-62 L-13,-68 L-8,-68 L-8,-80 L0,-88 L8,-80 L8,-68 L13,-68 L13,-62 L10,-62 L15,0 Z', det: '<rect x="-6" y="-78" width="12" height="8" fill="#ffe58a"/><path d="M-12,-40 L12,-40 M-11,-20 L11,-20" stroke="DK" stroke-width="3"/>' },
  temple: { w: 36, h: 66, d: 'M-34,0 L-34,-7 L-29,-7 L-29,-42 L-36,-42 L0,-66 L36,-42 L29,-42 L29,-7 L34,-7 L34,0 Z', det: '<path d="M-20,-38 L-20,-8 M-7,-38 L-7,-8 M7,-38 L7,-8 M20,-38 L20,-8" stroke="DK" stroke-width="2.6"/><path d="M-29,-42 L29,-42" stroke="DK" stroke-width="2"/>' },
  monument: { w: 20, h: 88, d: 'M-20,0 L-20,-12 L-11,-12 L-8,-76 L0,-88 L8,-76 L11,-12 L20,-12 L20,0 Z', det: '<path d="M0,-70 L0,-22" stroke="DK" stroke-width="1.6"/><path d="M-20,-12 L20,-12" stroke="DK" stroke-width="2"/>' },
  explorer: { w: 15, h: 56, d: 'M-13,0 L-3,0 L-1.5,-17 L1.5,-17 L3,0 L13,0 L12,-4 L8.5,-5 L8,-24 L13,-27 L14,-36 Q10,-40 6,-39.5 Q9.5,-42 9,-45.5 L13,-46 L9,-49 L6,-56 L-6,-56 L-9,-49 L-13,-46 L-9,-45.5 Q-9.5,-42 -6,-39.5 Q-10,-40 -14,-36 L-13,-27 L-8,-24 L-8.5,-5 L-12,-4 Z', det: '<path d="M-12,-46 L12,-46" stroke="DK" stroke-width="2"/><path d="M-8.5,-24 L8.5,-24" stroke="DK" stroke-width="2.4"/><path d="M15,-30 L18,0" stroke="#6e4a24" stroke-width="2.6" stroke-linecap="round"/>' },
  ship: { w: 28, h: 56, d: 'M-28,-14 L28,-14 L21,0 L-21,0 Z M-2,-16 L-2,-54 L22,-19 Z M-6,-16 L-6,-44 L-24,-19 Z', det: '<path d="M-26,-10 L26,-10" stroke="DK" stroke-width="2"/><path d="M-4,-14 L-4,-56" stroke="#6e4a24" stroke-width="2.4"/>' },
};
const BIT_ON_BASE = 0.42; // buildings, a little smaller so their base shows around them
const BIT_U = 0.5; // bit units -> map pixels (small enough for three figures on one land)
// one wooden bit: cast shadow, the darker side (its thickness), the painted face, a shine and its carved details
function bitSVG(type, col, { shadow = true } = {}) {
  const b = BIT[type]; if (!b) return '';
  const dk = shadeHex(col, 0.55), ed = shadeHex(col, 0.4);
  let s = shadow ? `<ellipse cx="4" cy="0.5" rx="${b.w + 3}" ry="4.5" fill="#06180f" opacity="0.28"/>` : '';
  for (let k = 5; k >= 1; k--) s += `<path d="${b.d}" transform="translate(${f1(k * 1.1)},${f1(-k * 0.9)})" fill="${dk}"/>`;
  s += `<path d="${b.d}" fill="${col}" stroke="${ed}" stroke-width="0.8" stroke-linejoin="round"/><path d="${b.d}" fill="url(#pcShine)" opacity="0.5"/>`;
  return s + b.det.replace(/DK/g, dk);
}
// how far below the spot's centre a piece stands, so it rises over its spot
function bitLift(R) { return R * 0.3; } // the figure stands on its hex base, a little in front of the centre
// a building on the map: a hex base the size of its spot on the tile, with the wooden figure standing upright on it
function buildingPiece(type, col, R) {
  if (!BIT[type]) return mini3D(type, col);
  return hexBase(R, col) + `<g transform="translate(0,${f1(bitLift(R))}) scale(${BIT_ON_BASE})">${bitSVG(type, col)}</g>`;
}
