// Hesperia – tile artwork drawn in the style of the printed tiles (tiles.docx):
// light-blue sea, sandy coastline, green forest land, grey mountains with dark cave half-hexes,
// brown roads to the sawmill half-hexes, yellow market corners, dashed building spots.
'use strict';

const ART = {
  sea1: '#b7d3f2', sea2: '#8fb7e4', sand: '#fde3a0', sandEdge: '#f0b93a',
  forest: '#70ad47', forestDark: '#5d9a3a', mtn1: '#b4b4b4', mtn2: '#8f8f8f',
  road: '#7a4b12', saw: 'rgba(110,98,24,0.55)', quarry: 'rgba(70,70,70,0.75)',
  market: '#d9d90f', marketIn: '#ffff3a',
};
const SPOT_ART = {
  C: { fill: 'rgba(60,170,70,0.75)' },
  G: { fill: 'rgba(190,180,30,0.75)' },
  L: { fill: 'rgba(196,140,60,0.75)' },
  T: { fill: 'rgba(150,110,210,0.8)' },
  M: { fill: 'rgba(70,130,200,0.85)' },
  V: { fill: '#555' },
};
let artSeq = 0;

function artHash(s) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }
const f1 = n => n.toFixed(1);
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

// Distance from the tile centre to the hex border along angle th (degrees).
function hexBoundary(th) {
  const rel = ((th + 120) % 360 + 360) % 360; const t = (rel % 60) / 60;
  return AP / Math.cos((t - 0.5) * Math.PI / 3);
}
// Land radius along angle th, from the edge terrains: land edges reach the border, ocean edges pull the coast inward.
function makeLandRadius(e, seed) {
  const L = i => e[((i % 6) + 6) % 6] !== 'O';
  const ph1 = (seed % 100) / 16, ph2 = (seed % 37) / 6;
  return th => {
    const rel = ((th + 120) % 360 + 360) % 360; const i = Math.floor(rel / 60) % 6; const t = (rel % 60) / 60;
    const bd = hexBoundary(th);
    let w;
    if (L(i)) w = 1;
    else {
      const a = L(i - 1) ? smooth((1 - t - 0.7) / 0.3) : 0;
      const b = L(i + 1) ? smooth((t - 0.7) / 0.3) : 0;
      w = Math.max(a, b);
    }
    const inset = 0.44;
    const wob = (2.4 * Math.sin(th * Math.PI / 180 * 5 + ph1) + 1.4 * Math.sin(th * Math.PI / 180 * 11 + ph2)) * (1 - w);
    return { r: bd * (inset + (1 - inset) * w) + wob, w, bd };
  };
}
function polar(th, r) { const a = th * Math.PI / 180; return { x: r * Math.cos(a), y: r * Math.sin(a) }; }
function radialPath(fr) {
  let d = '';
  for (let k = 0; k < 120; k++) { const th = k * 3; const p = polar(th, fr(th)); d += (k ? 'L' : 'M') + f1(p.x) + ',' + f1(p.y); }
  return d + 'Z';
}

// ---------- small glyphs ----------
// A tile is drawn in its own (unrotated) frame inside rotate(60·rot), so its coast keeps the same shape when turned;
// glyphs are counter-rotated (UP) to stay upright.
let artRot = 0;
const UP = () => (artRot ? ` rotate(${-artRot})` : '');
function gTree(x, y, sc = 1) {
  return `<g transform="translate(${f1(x)},${f1(y)})${UP()} scale(${sc})"><ellipse cx="1.6" cy="5" rx="5.6" ry="1.7" fill="#173d0c" opacity="0.35"/><rect x="-1.1" y="0" width="2.2" height="5.2" rx="0.6" fill="#7a4214" stroke="#3e2006" stroke-width="0.4"/>`
    + `<g stroke="#1c5a12" stroke-width="0.6"><circle class="lf1" cx="-2.7" cy="-1.1" r="3.3" fill="#2a7d1e"/><circle class="lf2" cx="2.7" cy="-1.1" r="3.3" fill="#24721a"/><circle class="lf3" cx="0" cy="-4.1" r="3.8" fill="#38a02a"/></g>`
    + `<circle class="lfh" cx="-1" cy="-5" r="1.5" fill="#8fd866" opacity="0.85"/><circle class="lfh" cx="-3.4" cy="-1.8" r="0.9" fill="#7cc95a" opacity="0.7"/></g>`;
}
function gFishGroup(x, y, rot = -20) {
  const fish = (fx, fy) => `<g transform="translate(${fx},${fy})"><ellipse rx="3.4" ry="1.3" fill="#1f4e9a"/><path d="M3,0 L5.4,-1.6 L5.4,1.6 Z" fill="#1f4e9a"/></g>`;
  return `<g transform="translate(${f1(x)},${f1(y)})${UP()} rotate(${f1(rot)})">${fish(-3, -3.2)}${fish(4, -2.4)}${fish(-4, 1.4)}${fish(3, 2.6)}</g>`;
}
function gBigFish(x, y, rot = -10) {
  return `<g transform="translate(${f1(x)},${f1(y)})${UP()} rotate(${f1(rot)})"><g transform="translate(-1.7,0)"><path d="M8,0 L12,-3.6 L12,3.6 Z" fill="#d9591a"/><ellipse rx="8.6" ry="3.4" fill="#f07d22"/>`
    + `<path d="M-2,-3 L2,-5.5 L4,-2.6 Z" fill="#d9591a"/><circle cx="-5.4" cy="-0.8" r="0.9" fill="#222"/></g></g>`;
}
function gRocks(x, y) {
  return `<g transform="translate(${f1(x)},${f1(y)})${UP()}" stroke="#6d6d6d" stroke-width="0.6"><ellipse cx="-3" cy="1.5" rx="3.2" ry="2.3" fill="#d6d6d6"/><ellipse cx="3" cy="1.6" rx="3" ry="2.2" fill="#c6c6c6"/><ellipse cx="0" cy="-1.8" rx="3" ry="2.3" fill="#e2e2e2"/></g>`;
}
function gMetal(x, y) {
  return `<g transform="translate(${f1(x)},${f1(y)})${UP()}"><path d="M-6,3 L-3,-3 L5,-3 L6,3 Z" fill="#8e3f22" stroke="#5a2510" stroke-width="0.6"/>`
    + `<path d="M-3.5,1 L4.5,1 M-2,-1.2 L4,-1.2" stroke="#e3a27a" stroke-width="0.8"/></g>`;
}
// resources printed on the lands as round tokens, one token per resource (a big fish shows as two fish tokens)
const TOKEN_ART = {
  w: '<circle r="13" fill="#8a5a2b" stroke="#3f2810" stroke-width="2"/><rect x="-8" y="-4.5" width="15" height="9" rx="4.5" fill="#f1dcb2"/><circle cx="7" r="4.5" fill="#d9b77c" stroke="#8a5a2b" stroke-width="1"/><circle cx="7" r="1.6" fill="none" stroke="#8a5a2b" stroke-width="0.8"/>',
  f: '<circle r="13" fill="#2d6c9c" stroke="#163a57" stroke-width="2"/><path d="M-8,0 Q-1,-7 5,0 Q-1,7 -8,0 Z M5,0 L10,-4.5 L10,4.5 Z" fill="#eaf4fb"/><circle cx="-4" cy="-1" r="1" fill="#2d6c9c"/>',
  s: '<circle r="13" fill="#77736b" stroke="#3a3833" stroke-width="2"/><path d="M-9,5 L-6,-2 L0,-4 L3,2 L1,6 Z" fill="#ece8df"/><path d="M1,6 L4,-3 L9,-1 L9,6 Z" fill="#d1ccc1"/>',
  t: '<circle r="13" fill="#b8860b" stroke="#5c3d05" stroke-width="2"/><circle r="10.4" fill="none" stroke="#ffe28a" stroke-width="0.9" opacity="0.8"/><path d="M0,-8.6 L2.4,-2.9 L8.4,-2.6 L3.8,1.3 L5.3,7.2 L0,4 L-5.3,7.2 L-3.8,1.3 L-8.4,-2.6 L-2.4,-2.9 Z" fill="#fff3b8" stroke="#7a5306" stroke-width="0.7" stroke-linejoin="round"/>',
  m: '<circle r="13" fill="#46525d" stroke="#1f262c" stroke-width="2"/><path d="M-9,5 L-5,-4 L6,-4 L9,5 Z" fill="#dfe6ec"/><path d="M-5,-4 L6,-4 L4,-1 L-3,-1 Z" fill="#ffffff"/>',
};
const TOKEN_R = 6.8;
function gToken(kind, x, y) {
  return `<g class="rtok" transform="translate(${f1(x)},${f1(y)})${UP()} scale(${f1(TOKEN_R / 13)})"><circle cx="2.4" cy="3" r="13" fill="#0b1f12" opacity="0.3"/>${TOKEN_ART[kind]}</g>`;
}
function gChest(x, y) {
  return `<g transform="translate(${f1(x)},${f1(y)})${UP()}"><rect x="-5" y="-2" width="10" height="6" rx="1" fill="#7a4818" stroke="#3d2208" stroke-width="0.6"/>`
    + `<path d="M-5,-2 Q0,-6.5 5,-2 Z" fill="#94591f" stroke="#3d2208" stroke-width="0.6"/><rect x="-1.2" y="-1.6" width="2.4" height="2.6" fill="#ffd23d"/></g>`;
}
function gHarbor(x, y, th) {
  // dock on the coastline, long side along the coast (as on the printed tiles)
  return `<g transform="translate(${f1(x)},${f1(y)}) rotate(${f1(th + 90)})"><rect x="-7" y="-4.4" width="14" height="8.8" rx="1.4" fill="rgba(120,140,170,0.55)" stroke="#555" stroke-width="0.6" stroke-dasharray="1.6 1"/>`
    + `<path d="M-5,-3 L5,-3 L4,3 L-4,3 Z" fill="#1f3864" stroke="#9db4e2" stroke-width="0.6"/></g>`;
}
function gSpotIcon(spot) {
  switch (spot) {
    case 'C': return `<path d="M-6,6 L6,6 L6,-1 L0,-7 L-6,-1 Z" fill="#4f7f32" stroke="#2c4a1a" stroke-width="0.8"/>`;
    case 'G': return `<path d="M-7,5 L7,5 L4,-4 L-4,-4 Z" fill="#ffc000" stroke="#9a7300" stroke-width="0.8"/>`;
    case 'L': return `<path d="M-4,7 L4,7 L2,-7 L-2,-7 Z" fill="#f46d1f" stroke="#9a3c00" stroke-width="0.8"/><rect x="-2.6" y="-9" width="5.2" height="2.4" fill="#f9a35d"/>`;
    case 'T': return `<path d="M-6,6 L-6,-1 A6,6 0 0 1 6,-1 L6,6 Z" fill="#7030a0" stroke="#3e145e" stroke-width="0.8"/><path d="M-2.6,6 L-2.6,1 A2.6,2.6 0 0 1 2.6,1 L2.6,6 Z" fill="#4a1a6e"/>`;
    case 'M': return `<path d="M-7,4 L0,-3 L7,4 L7,-0.5 L0,-7.5 L-7,-0.5 Z" fill="#1859a8" stroke="#0c3466" stroke-width="0.8"/>`;
    case 'V': return `<circle r="5.6" fill="#f5c518" stroke="#a07800"/><path d="M0,-5.5 Q2.5,-9 5,-8" stroke="#3a7a20" stroke-width="1.4" fill="none"/>`;
  }
  return '';
}

// the centre island: a basalt cone with lava running to the sea and a glowing crater holding the golden apple
function volcanoCone(LR) {
  let s = `<path d="${radialPath(th => LR(th).r)}" fill="url(#tqBasalt)"/>`;
  // ridges from the rim to the shore
  for (let k = 0; k < 14; k++) {
    const th = k * 360 / 14 + 7; const a = polar(th, 9), b = polar(th + 5, LR(th + 5).r - 1);
    s += `<path d="M${f1(a.x)},${f1(a.y)} L${f1(b.x)},${f1(b.y)}" stroke="#14100e" stroke-opacity="0.55" stroke-width="1.1"/>`;
  }
  // lava rivers: a hot glow under a bright core
  [[-62, 1], [38, -1], [150, 1], [-150, -1], [95, 1]].forEach(([th, w]) => {
    const r1 = LR(th).r + 3.5; let d = '';
    for (let i = 0; i <= 8; i++) { const t = i / 8; const p = polar(th + w * Math.sin(t * 6) * 9 * t, 8 + (r1 - 8) * t); d += (i ? 'L' : 'M') + f1(p.x) + ',' + f1(p.y); }
    s += `<path d="${d}" fill="none" stroke="#ff7a1a" stroke-opacity="0.45" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<path d="${d}" fill="none" stroke="#ffc94a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    const e = polar(th, r1); s += `<circle cx="${f1(e.x)}" cy="${f1(e.y)}" r="3" fill="#fff" fill-opacity="0.55"/>`; // steam where lava meets the sea
  });
  // the cone and its crater
  s += `<circle r="12.5" fill="url(#tqCone)" stroke="#120d0b" stroke-width="0.9"/>`;
  s += `<ellipse rx="8" ry="7" fill="url(#tqLava)" stroke="#2a0e04" stroke-width="1.2"/><ellipse cx="-2" cy="-2" rx="3" ry="2.2" fill="#fff6c0" opacity="0.75"/>`;
  s += `<g${artRot ? ` transform="rotate(${-artRot})"` : ''}><g transform="scale(0.62)">${gSpotIcon('V')}</g></g>`;
  return s;
}

// a Volcano Island (a land tile with ocean on all sides): a small cone whose crater holds the building spot,
// with lava running down to a dark beach
function smallVolcano(LR) {
  let s = `<circle r="${f1(S * 0.39)}" fill="url(#tqCone)" stroke="#120d0b" stroke-width="0.8"/>`;
  [[-20, 1], [100, -1], [215, 1]].forEach(([th, w]) => {
    const r0 = S * 0.31, r1 = Math.max(LR(th).r + 2.5, S * 0.42); let d = '';
    for (let i = 0; i <= 5; i++) { const t = i / 5; const p = polar(th + w * Math.sin(t * 5) * 6 * t, r0 + (r1 - r0) * t); d += (i ? 'L' : 'M') + f1(p.x) + ',' + f1(p.y); }
    s += `<path d="${d}" fill="none" stroke="#ff7a1a" stroke-opacity="0.55" stroke-width="3.6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffd25a" stroke-width="1.3" stroke-linecap="round"/>`;
  });
  s += `<circle r="${f1(S * 0.32)}" fill="none" stroke="#ff8a2a" stroke-opacity="0.7" stroke-width="1.8"/>`;
  // a wisp of smoke drifting from the crater rim
  [[0, 0, 4.2], [4, -5, 5], [9, -11, 5.8]].forEach(([x, y, r], i) => { const o = polar(-55, S * 0.36);
    s += `<circle cx="${f1(o.x + x)}" cy="${f1(o.y + y)}" r="${r}" fill="${i % 2 ? '#8a7e78' : '#a59a94'}" fill-opacity="${0.85 - i * 0.18}"/>`; });
  return s;
}

// ---------- geometry shared with the map (harbor docks, bridge spots, ship water) ----------
const SAND = 4.2;
const lrCache = {};
function tileLR(defId, rot = 0) { // land radius along a map angle for a land turned by rot
  const L0 = lrCache[defId] || (lrCache[defId] = makeLandRadius(TILES[defId].edges, artHash(defId)));
  return th => L0(th - 60 * rot);
}
function harborDock(defId, rot, j) { // position of harbor spot j in tile coordinates
  const sp = harborSpots(defId, rot)[j] || harborSpots(defId, rot)[0]; if (!sp) return { x: 0, y: 0, th: 0 };
  const p = polar(sp.th, tileLR(defId, rot)(sp.th).r + 1.6); return { x: p.x, y: p.y, th: sp.th };
}
// a point in the water at angle th, halfway between the shore and the edge of the land (in front of a harbor)
function waterAt(defId, rot, th) { const LR = tileLR(defId, rot); const r0 = LR(th).r + SAND, r1 = hexBoundary(th); return polar(th, Math.max(r0 + 4, (r0 + r1) / 2)); }
function waterPoint(defId, rot, run, slot = 0) { // a point in open water of the bay `run` (edge list)
  let th;
  if (run.length === 6) th = 150;
  else { let x = 0, y = 0; run.forEach(i => { const p = polar(-90 + 60 * i, 1); x += p.x; y += p.y; }); th = Math.atan2(y, x) * 180 / Math.PI; }
  th += slot * 24 * (slot % 2 ? 1 : -1);
  const LR = tileLR(defId, rot); const r0 = LR(th).r + SAND, r1 = hexBoundary(th);
  return polar(th, Math.max(r0 + 4, (r0 + r1) / 2));
}

// ---------- the tile ----------
function tileArt(defId, rot, opts = {}) {
  const def = TILES[defId];
  if (def.sea) return `<polygon points="${hexPts(S + 1)}" fill="url(#tqSeaR)"/><polygon points="${hexPts(S + 1)}" fill="url(#tqSeaRip)"/><path d="M-26,-14 q6,-4 12,0 t12,0 M4,18 q6,-4 12,0 t12,0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>${gToken('f', 0, 0)}`; // open sea
  const e = def.edges;               // drawn in the land's own frame, then turned
  const seed = artHash(defId);
  const id = 'ta' + (++artSeq);
  const LR = tileLR(defId, 0);
  const R = 60 * (rot || 0); artRot = R;
  const island = e.every(x => x === 'O');
  const hasF = e.includes('F');
  const volcIsle = island && def.spot !== 'V'; // the island tiles are Volcano Islands
  const baseLand = def.spot === 'V' || volcIsle ? ART.mtn1 : (hasF ? ART.forest : ART.mtn1);
  const landPath = radialPath(th => { const o = LR(th); return o.r + (o.w > 0.999 ? 2 : 0); });
  const sandPath = radialPath(th => LR(th).r + SAND);
  const tr = opts.tr !== undefined ? opts.tr : 0;
  const turn = R ? ` transform="rotate(${R})"` : '';

  let s = `<defs><clipPath id="${id}h"><polygon points="${hexPts(S + 0.3)}"/></clipPath><clipPath id="${id}l"><path d="${landPath}"/></clipPath></defs>`;
  s += `<g clip-path="url(#${id}h)">`;
  s += `<polygon points="${hexPts(S + 1)}" fill="url(#tqSeaR)"/><polygon points="${hexPts(S + 1)}" fill="url(#tqSeaRip)"/>`;
  s += `<g${turn}>`;
  // shallows and surf hugging the coast, then the beach
  s += `<path d="${sandPath}" fill="none" stroke="#c9eef5" stroke-opacity="0.55" stroke-width="9" stroke-linejoin="round"/>`;
  s += `<path d="${sandPath}" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="3.6" stroke-dasharray="5 2.2" stroke-linejoin="round"/>`;
  const volc = def.spot === 'V';
  if (volc) s += `<polygon points="${hexPts(S + 1)}" fill="url(#tqHotSea)"/>`;
  s += volc || volcIsle ? `<path d="${sandPath}" fill="#3b302b" stroke="#1d1613" stroke-width="0.6"/><path d="${sandPath}" fill="url(#tqSandDots)"/>`
    : `<path d="${sandPath}" fill="url(#tqSand)" stroke="#d9a94e" stroke-width="0.6"/><path d="${sandPath}" fill="url(#tqSandDots)"/>`;
  const isMtn = baseLand === ART.mtn1;
  s += `<path d="${landPath}" fill="${isMtn ? 'url(#tqMtn)' : 'url(#tqGrass)'}"/><path d="${landPath}" fill="${isMtn ? 'url(#tqMtnTex)' : 'url(#tqGrassTex)'}"/>`;
  s += `<path d="${landPath}" fill="none" stroke="${isMtn ? '#6b6457' : '#3d7a26'}" stroke-opacity="0.7" stroke-width="0.9"/>`;
  if (volc) s += volcanoCone(LR);
  if (volcIsle) s += smallVolcano(LR);

  // mountain areas inside forest land (grey petals toward mountain edges)
  if (baseLand === ART.forest) {
    let petals = '';
    for (let i = 0; i < 6; i++) {
      if (e[i] !== 'M') continue;
      const a = vPt((i + 5) % 6, S * 1.08), b = vPt(i, S * 1.08);
      const mid = -90 + 60 * i; const c1 = polar(mid - 34, S * 0.36), c2 = polar(mid + 34, S * 0.36);
      petals += `<path d="M${f1(a.x)},${f1(a.y)} L${f1(b.x)},${f1(b.y)} C${f1(c2.x)},${f1(c2.y)} ${f1(c1.x)},${f1(c1.y)} ${f1(a.x)},${f1(a.y)} Z" fill="url(#tqMtn)" stroke="#6b6457" stroke-width="0.9"/>`;
    }
    if (petals) s += `<g clip-path="url(#${id}l)">${petals}<g fill="url(#tqMtnTex)">${petals.replace(/fill="url\(#tqMtn\)" stroke="#6b6457" stroke-width="0.9"/g, '')}</g></g>`;
  }

  // market thirds on corners
  def.mk.forEach(v => {
    const p = vPt(v);
    s += `<polygon points="${hexPts(S * 0.22, p.x, p.y)}" fill="url(#tqMarket)" stroke="#5a4a10" stroke-width="0.7" stroke-dasharray="2 1.5"/>`;
    s += `<polygon points="${hexPts(S * 0.12, p.x, p.y)}" fill="#fff3a0" stroke="#a88a10" stroke-width="0.6"/>`;
  });

  // roads to forest edges
  for (let i = 0; i < 6; i++) {
    if (e[i] !== 'F') continue;
    const mid = -90 + 60 * i; const end = polar(mid, AP * 0.96); const c = polar(mid + 14, AP * 0.5); const st = polar(mid, S * 0.18);
    const rd = `M${f1(st.x)},${f1(st.y)} Q${f1(c.x)},${f1(c.y)} ${f1(end.x)},${f1(end.y)}`;
    s += `<path d="${rd}" stroke="#4a2c0c" stroke-width="5" fill="none" stroke-linecap="round" stroke-opacity="0.75"/><path d="${rd}" stroke="#b07a3c" stroke-width="3.6" fill="none" stroke-linecap="round"/>`
      + `<path d="${rd}" stroke="#e0b878" stroke-width="0.8" fill="none" stroke-dasharray="2 2.6" stroke-linecap="round"/>`;
  }
  // half sawmill (forest) / half quarry (mountain) spots on edges
  for (let i = 0; i < 6; i++) {
    if (e[i] === 'O') continue;
    const m = ePt(i);
    s += `<polygon points="${hexPts(S * 0.2, m.x, m.y)}" fill="${e[i] === 'F' ? ART.saw : ART.quarry}" stroke="#222" stroke-width="0.7" stroke-dasharray="2 1.5"/>`;
    const inner = ePt(i, AP * 0.9);
    if (e[i] === 'F') s += `<g transform="translate(${f1(inner.x)},${f1(inner.y)})${UP()}"><ellipse rx="4.2" ry="2.6" fill="#7a4b12" stroke="#4a2a06" stroke-width="0.6"/><ellipse cy="-0.8" rx="2.6" ry="1.4" fill="#a8732e"/></g>`;
    else {
      const ang = -90 + 60 * i + 180; const p1 = polar(ang, 6), p2 = polar(ang + 120, 6), p3 = polar(ang - 120, 6);
      s += `<polygon points="${f1(inner.x + p1.x * 0.9)},${f1(inner.y + p1.y * 0.9)} ${f1(inner.x + p2.x)},${f1(inner.y + p2.y)} ${f1(inner.x + p3.x)},${f1(inner.y + p3.y)}" fill="#1f1f1f"/>`;
    }
  }
  s += `</g><polygon points="${hexPts(S + 1)}" fill="url(#tqShade)"/></g>`; // end turn, rim shading, end hex clip

  s += `<g${turn}>`;
  // coast markings: harbor docks on the coast at a corner of the water, bridge spots facing each ocean edge
  const docks = harborSpots(defId, 0).map(sp => { const p = polar(sp.th, LR(sp.th).r + 1.6); return { x: p.x, y: p.y, th: sp.th }; });
  docks.forEach(d => { s += gHarbor(d.x, d.y, d.th); });
  const oceanEdges = [0, 1, 2, 3, 4, 5].filter(i => e[i] === 'O');
  const bspots = oceanEdges.map(i => { const mid = -90 + 60 * i; return { ...polar(mid, LR(mid).r + BRIDGE_SPOT_OUT), mid }; });
  bspots.forEach(q => {
    s += `<rect x="-2.2" y="-2.2" width="4.4" height="4.4" rx="0.6" transform="translate(${f1(q.x)},${f1(q.y)}) rotate(${q.mid + 45})" fill="#d9d9d9" stroke="#7a7a7a" stroke-width="0.6" stroke-dasharray="1.2 0.6"/>`;
  });

  // centre building spot
  const sp = def.spot;
  if (sp === 'V') { /* the crater is the spot: drawn by volcanoCone */ }
  else if (sp) {
    s += `<polygon points="${hexPts(S * 0.31)}" fill="#fff8e2" fill-opacity="0.55" stroke="#5a4a2a" stroke-opacity="0.35" stroke-width="0.7"/>`;
    s += `<polygon points="${hexPts(S * 0.25)}" fill="${SPOT_ART[sp].fill}" stroke="${sp === 'V' ? '#111' : '#222'}" stroke-width="${sp === 'V' ? 1.6 : 0.9}" ${sp === 'V' ? '' : 'stroke-dasharray="2.2 1.6"'}/>`;
    s += `<g${R ? ` transform="rotate(${-R})"` : ''}>${gSpotIcon(sp)}</g>`;
  }

  // fish: in open water, lying along the coast, clear of the sand, docks and bridge spots
  const inWater = (x, y) => { const r = Math.hypot(x, y), th = Math.atan2(y, x) * 180 / Math.PI; return r > LR(th).r + SAND + 1.2 && r < hexBoundary(th) - 2; };
  const fishOk = (c, half, hh) => {
    const t = polar(c.th + 90, 1), n = polar(c.th, 1);
    for (const a of [-half, 0, half]) for (const b of [-hh, hh]) if (!inWater(c.x + t.x * a + n.x * b, c.y + t.y * a + n.y * b)) return false;
    return true;
  };
  const cands = [];
  for (let th = 0; th < 360; th += 6) {
    const r0 = LR(th).r + SAND, r1 = hexBoundary(th); if (r1 - r0 < 7) continue;
    const p = polar(th, (r0 + r1) / 2); cands.push({ x: p.x, y: p.y, th, depth: r1 - r0 });
  }
  cands.sort((a, b) => b.depth - a.depth);
  const placed = [...docks.map(d => ({ x: d.x, y: d.y, rad: 9 })), ...bspots.map(q => ({ x: q.x, y: q.y, rad: 5 }))];
  const putFish = (half, hh, rad) => {
    const free = c => placed.every(p => Math.hypot(p.x - c.x, p.y - c.y) > p.rad + rad);
    const c = cands.find(c => free(c) && fishOk(c, half, hh)) || cands.find(free) || cands[0];
    if (!c) return null;
    placed.push({ x: c.x, y: c.y, rad }); return c;
  };
  const upright = a => { a = ((a + 90) % 180 + 180) % 180 - 90; return a; }; // keep fish the right way up on the map
  for (let i = 0; i < def.res.f; i++) { const c = putFish(6, 6, TOKEN_R + 1); if (c) s += gToken('f', c.x, c.y); } // a big fish counts as two

  // land resources
  const spots = [];
  const tryAt = (th, r) => { const o = LR(th); if (r < o.r - 6 && r > S * 0.3) spots.push(polar(th, r)); };
  for (let i = 0; i < 6; i++) { tryAt((i - 1) * 60, S * 0.52); }
  for (let i = 0; i < 6; i++) { if (e[i] !== 'O') { tryAt(-90 + 60 * i + 26, AP * 0.6); tryAt(-90 + 60 * i - 26, AP * 0.6); } }
  for (let k = 0; k < 12; k++) tryAt(k * 30 + 15, S * 0.4);
  for (let k = 0; k < 12; k++) { const th = k * 30 + 15; const o = LR(th); if (o.r > S * 0.38) spots.push(polar(th, Math.max(S * 0.33, o.r - 7))); }
  const used = [];
  const take = () => {
    for (const p of spots) if (!used.some(u => Math.hypot(u.x - p.x, u.y - p.y) < 2 * TOKEN_R + 1.5)) { used.push(p); return p; }
    const p = polar(30 + used.length * 70, S * 0.34); used.push(p); return p;
  };
  for (let i = 0; i < def.res.w; i++) { const p = take(); s += gToken('w', p.x, p.y); }
  for (let i = 0; i < def.res.s; i++) { const p = take(); s += gToken('s', p.x, p.y); }
  for (let i = 0; i < def.res.m; i++) { const p = take(); s += gToken('m', p.x, p.y); }
  for (let i = 0; i < tr; i++) { const p = take(); s += gToken('t', p.x, p.y); } // treasure: a gold star token
  s += `</g>`;
  artRot = 0;
  return s;
}

// ---------- bridges: neutral, spot-to-spot across a shared ocean edge ----------
const BRIDGE_SPOT_OUT = 3.5;
function bridgeSpotLocal(defId, rot, i) {
  const mid = -90 + 60 * i;
  return polar(mid, tileLR(defId, rot)(mid).r + BRIDGE_SPOT_OUT);
}
// Bridges are drawn as small painted figurines seen from above at a slight angle, like the wooden pieces:
// a cast shadow, the bridge's thickness in a darker tone, then the deck in its material.
// Gold pips on the deck = crossings left (hollow pips = already spent).
function bridgeSVG(key, mat, ghost, dur, fx) { // fx: a bridge being laid plank by plank
  const [a, b] = key.split('|'); const ca = G.cells[a], cb = G.cells[b]; if (!ca || !cb) return '';
  let i = 0; while (i < 6 && nbKey(a, i) !== b) i++; if (i === 6) return '';
  const A = cellPx(a), B = cellPx(b);
  const sa = bridgeSpotLocal(ca.def, ca.rot, i), sb = bridgeSpotLocal(cb.def, cb.rot, (i + 3) % 6);
  const x1 = A.x + sa.x, y1 = A.y + sa.y, x2 = B.x + sb.x, y2 = B.y + sb.y;
  const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
  const L = len + 6, h = 4.6, x0 = -L / 2;
  const lay = fx ? `<g class="lay" style="transform-origin:${f1(-(len + 6) / 2)}px 0px;${fxDelay(fx)}">` : '';
  const R = (inner, dy = 0, extra = '') => `<g transform="translate(${f1(cx)},${f1(cy + dy)}) rotate(${f1(ang)})" ${extra}>${lay}${inner}${lay ? '</g>' : ''}</g>`;
  const deckPath = `<rect x="${f1(x0)}" y="${-h}" width="${f1(L)}" height="${2 * h}" rx="1"/>`;
  let s = '';
  const depth = mat === 'stone' ? 3.4 : mat === 'metal' ? 2.6 : 2.2;
  const sideCol = mat === 'stone' ? '#77746d' : mat === 'metal' ? '#3a4654' : '#6a3e16';
  const edgeCol = mat === 'stone' ? '#4f4c47' : mat === 'metal' ? '#232c36' : '#4a2a0c';
  if (!ghost) s += `<g transform="translate(2.2,${f1(depth + 2.2)})" opacity="0.32" fill="#06180f">${R(deckPath)}</g>`;
  for (let d = depth; d > 0; d -= 0.8) s += R(deckPath, d, `fill="${d === depth ? edgeCol : sideCol}" stroke="${edgeCol}" stroke-width="0.6"`);
  let top = '';
  if (mat === 'wood') {
    top += `<rect x="${f1(x0)}" y="${-h}" width="${f1(L)}" height="${2 * h}" fill="#a86d34" stroke="${edgeCol}" stroke-width="0.6"/>`;
    for (let x = x0 + 0.4, k = 0; x < L / 2 - 0.6; x += 2.1, k++) top += `<rect x="${f1(x)}" y="${f1(-h + 0.5)}" width="1.75" height="${f1(2 * h - 1)}" fill="${k % 3 === 0 ? '#c58a4c' : k % 3 === 1 ? '#b27a3e' : '#9d6630'}"/>`;
    [-h + 0.3, h - 0.3].forEach(y => {
      top += `<path d="M${f1(x0 + 1)},${f1(y)} Q${f1(x0 / 2)},${f1(y + (y < 0 ? 1.4 : -1.4))} 0,${f1(y)} Q${f1(-x0 / 2)},${f1(y + (y < 0 ? 1.4 : -1.4))} ${f1(-x0 - 1)},${f1(y)}" fill="none" stroke="#e8d3a0" stroke-width="0.6"/>`;
      [x0 + 1, 0, -x0 - 1].forEach(x => { top += `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.25" fill="#5a3512"/><circle cx="${f1(x - 0.3)}" cy="${f1(y - 0.3)}" r="0.55" fill="#a3703c"/>`; });
    });
  } else if (mat === 'stone') {
    top += `<rect x="${f1(x0)}" y="${-h}" width="${f1(L)}" height="${2 * h}" fill="#b9b5ab" stroke="${edgeCol}" stroke-width="0.6"/>`;
    for (let row = 0; row < 3; row++) {
      const y = -h + 1.6 + row * 2.1;
      for (let x = x0 + (row % 2 ? 1.2 : 0.2); x < L / 2 - 0.8; x += 2.6) top += `<rect x="${f1(x)}" y="${f1(y)}" width="2.2" height="1.8" rx="0.35" fill="${(row + Math.round(x)) % 3 ? '#c9c5bb' : '#aaa69c'}"/>`;
    }
    [-h, h - 1.5].forEach(y => {
      top += `<rect x="${f1(x0)}" y="${f1(y)}" width="${f1(L)}" height="1.5" fill="#dcd8cd" stroke="#6f6b63" stroke-width="0.45"/>`;
      for (let x = x0 + 2.4; x < L / 2 - 1; x += 2.4) top += `<line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x)}" y2="${f1(y + 1.5)}" stroke="#8a867d" stroke-width="0.4"/>`;
    });
  } else {
    top += `<rect x="${f1(x0)}" y="${-h}" width="${f1(L)}" height="${2 * h}" fill="#7f91a4" stroke="${edgeCol}" stroke-width="0.6"/>`;
    for (let x = x0 + 3; x < L / 2 - 1; x += 3) top += `<line x1="${f1(x)}" y1="${f1(-h + 1.4)}" x2="${f1(x)}" y2="${f1(h - 1.4)}" stroke="#55677a" stroke-width="0.5"/>`;
    [-h, h - 1.4].forEach(y => {
      top += `<rect x="${f1(x0)}" y="${f1(y)}" width="${f1(L)}" height="1.4" fill="#4d5f72" stroke="#232c36" stroke-width="0.4"/>`;
      let zig = `M${f1(x0)},${f1(y + 1.4)}`; for (let x = x0, up = true; x < L / 2; x += 1.6, up = !up) zig += ` L${f1(Math.min(x + 1.6, L / 2))},${f1(up ? y : y + 1.4)}`;
      top += `<path d="${zig}" fill="none" stroke="#b9c8d6" stroke-width="0.4"/>`;
      for (let x = x0 + 0.9; x < L / 2; x += 3) top += `<circle cx="${f1(x)}" cy="${f1(y + 0.7)}" r="0.35" fill="#e6eef5"/>`;
    });
  }
  top += `<rect x="${f1(x0)}" y="${-h}" width="${f1(L)}" height="${2 * h}" rx="1" fill="url(#pcShine)"/>`;
  s += R(top);
  if (ghost) return `<g opacity="0.75">${s}${R(`<rect x="${f1(x0 - 1)}" y="${-h - 1}" width="${f1(L + 2)}" height="${2 * h + 2}" rx="2" fill="none" stroke="#2e9d4a" stroke-width="0.9" stroke-dasharray="2.5 1.5"/>`)}</g>`;
  const max = (BRIDGES[mat] || BRIDGES.wood).dur, left = dur === undefined ? max : dur;
  let pips = '';
  for (let k = 0; k < max; k++) { const px = cx + (k - (max - 1) / 2) * 3.6; pips += k < left ? `<circle cx="${f1(px)}" cy="${f1(cy)}" r="1.35" fill="#f6c936" stroke="#5a3a00" stroke-width="0.6"/>` : `<circle cx="${f1(px)}" cy="${f1(cy)}" r="1.1" fill="rgba(0,0,0,.35)" stroke="#fff" stroke-width="0.4"/>`; }
  let tools = '';
  if (fx) { // dust at both ends, a hammer working on the deck, then the durability pips appear
    const d = fxDelay(fx);
    tools = [[x1, y1], [x2, y2]].map(([x, y], j) => [-3, 3].map((o, i) => `<circle cx="${f1(x + o)}" cy="${f1(y + 3)}" r="3.2" class="dust" style="--bx:${o * 1.2}px;${d.replace(/-(\d+)ms/, (m, n) => '-' + (+n + (j * 2 + i) * 160) + 'ms')}"/>`).join('')).join('')
      + `<g transform="translate(${f1(cx + 5)},${f1(cy - 3)})"><g class="hammer" style="${d}"><path d="M0,0 L0,-9" stroke="#6b4318" stroke-width="1.6" stroke-linecap="round"/><rect x="-3.2" y="-11.5" width="6.4" height="3" rx="0.6" fill="#8d97a0" stroke="#3b4248" stroke-width="0.6"/></g></g>`;
    pips = `<g class="pipsin" style="${d}">${pips}</g>`;
  }
  return `<g class="bridge"><title>${(BRIDGES[mat] || BRIDGES.wood).name} bridge: ${left} crossing${left === 1 ? '' : 's'} left</title>${s}${pips}${tools}</g>`;
}

// ---------- drawn icons (replace the resource and game emoji) ----------
const ICON_SYMBOLS = `
<symbol id="i-f" viewBox="0 0 24 24"><path d="M16.5,12 L22.5,6.5 L21.3,12 L22.5,17.5 Z" fill="#2c6cb8" stroke="#163f73" stroke-width="1"/><path d="M2,12 C5,5.5 13,5 17.5,12 C13,19 5,18.5 2,12 Z" fill="#3f8ae0" stroke="#163f73" stroke-width="1.1"/><path d="M8,7.5 Q11,4 14,7.8" fill="#2c6cb8" stroke="#163f73" stroke-width="0.8"/><path d="M5,13.6 C8,16.6 12,16.4 15,13.4" stroke="#bfe3ff" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="6.2" cy="10.6" r="1.5" fill="#fff"/><circle cx="6.4" cy="10.7" r="0.8" fill="#111"/><path d="M9,8.5 Q9.8,12 9,15.5" stroke="#163f73" stroke-width="0.8" fill="none"/></symbol>
<symbol id="i-w" viewBox="0 0 24 24"><path d="M3.5,8.5 L17,6.8 L18.5,16.8 L5,18.3 Z" fill="#9b5b22" stroke="#4e2a0b" stroke-width="1.1" stroke-linejoin="round"/><path d="M6,11 L15,10 M6.5,14.8 L14,14" stroke="#6b3a12" stroke-width="1" stroke-linecap="round"/><ellipse cx="17.6" cy="11.8" rx="3.4" ry="5.1" transform="rotate(-8 17.6 11.8)" fill="#e9be7f" stroke="#4e2a0b" stroke-width="1.1"/><ellipse cx="17.6" cy="11.8" rx="1.9" ry="3" transform="rotate(-8 17.6 11.8)" fill="none" stroke="#b07a3a" stroke-width="0.9"/><circle cx="17.6" cy="11.8" r="0.7" fill="#b07a3a"/><path d="M5,7 Q7,4 9.5,6.3" fill="#5d9a3a" stroke="#2f5a1a" stroke-width="0.8"/></symbol>
<symbol id="i-s" viewBox="0 0 24 24"><path d="M2.5,18.5 L5,11 L11,8.5 L15,12 L14,18.5 Z" fill="#9a9da2" stroke="#3f4246" stroke-width="1.1" stroke-linejoin="round"/><path d="M5,11 L11,8.5 L10,13 L4,14.5 Z" fill="#cfd2d6"/><path d="M11.5,18.5 L13.5,9.5 L18.5,6.5 L22,11 L21,18.5 Z" fill="#84888e" stroke="#3f4246" stroke-width="1.1" stroke-linejoin="round"/><path d="M13.5,9.5 L18.5,6.5 L19.5,10.5 L14.5,12 Z" fill="#c1c4c9"/><path d="M1.5,19 L22.5,19" stroke="#3f4246" stroke-width="1.1" stroke-linecap="round"/></symbol>
<symbol id="i-m" viewBox="0 0 24 24"><path d="M2.5,15 L7,9 L21.5,9 L17,15 Z" fill="#d7e0e8" stroke="#2c3a48" stroke-width="1.1" stroke-linejoin="round"/><path d="M2.5,15 L17,15 L17,19 L2.5,19 Z" fill="#7f93a6" stroke="#2c3a48" stroke-width="1.1" stroke-linejoin="round"/><path d="M17,15 L21.5,9 L21.5,13 L17,19 Z" fill="#5b6e80" stroke="#2c3a48" stroke-width="1.1" stroke-linejoin="round"/><path d="M8,11 L16,11" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></symbol>
<symbol id="i-star" viewBox="0 0 24 24"><path d="M12,1.8 L14.9,8.4 L22,9 L16.6,13.6 L18.3,20.6 L12,16.8 L5.7,20.6 L7.4,13.6 L2,9 L9.1,8.4 Z" fill="#f4c43c" stroke="#8e5d06" stroke-width="1.2" stroke-linejoin="round"/><path d="M12,4.5 L13.9,9.6 L12,13.5 Z" fill="#fff3b8" opacity="0.8"/></symbol>
<symbol id="i-apple" viewBox="-12 -14 24 26"><path d="M0,-6 C-4,-10 -11,-8 -11,0 C-11,7 -5,11 0,9 C5,11 11,7 11,0 C11,-8 4,-10 0,-6Z" fill="#eab53a" stroke="#7a4f08" stroke-width="1.3"/><path d="M-6,-2 C-5,-5 -3,-6 -1,-6" stroke="#fff6c8" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M0,-6 Q1,-11 3,-13" stroke="#5a3a10" stroke-width="1.8" fill="none"/><path d="M2,-10 C6,-14 10,-11 9,-9 C6,-8 4,-9 2,-10Z" fill="#4c9a3a"/></symbol>
<symbol id="i-swords" viewBox="0 0 24 24"><g stroke="#2a2f36" stroke-width="1" stroke-linejoin="round"><path d="M4,3 L6,3 L17,14.5 L15,16.5 L3.5,5 Z" fill="#dfe6ee"/><path d="M20,3 L18,3 L7,14.5 L9,16.5 L20.5,5 Z" fill="#c9d3de"/><path d="M13.5,15.5 L18,20 M16,14.5 L19.5,18" stroke="#8a5a1a" stroke-width="2.2" stroke-linecap="round"/><path d="M10.5,15.5 L6,20 M8,14.5 L4.5,18" stroke="#8a5a1a" stroke-width="2.2" stroke-linecap="round"/></g></symbol>
<symbol id="i-cards" viewBox="0 0 24 24"><rect x="3" y="5" width="11" height="15" rx="1.6" transform="rotate(-12 8.5 12.5)" fill="#f3e1b0" stroke="#6b4a1a" stroke-width="1.1"/><rect x="9" y="3.5" width="11" height="15" rx="1.6" transform="rotate(8 14.5 11)" fill="#fdf4dc" stroke="#6b4a1a" stroke-width="1.1"/><path d="M14.5,7.5 L16.3,10.8 L14.5,14 L12.7,10.8 Z" fill="#cf4a33" transform="rotate(8 14.5 11)"/></symbol>
<symbol id="i-bag" viewBox="0 0 24 24"><path d="M8,7 Q5,10 4,15 Q4,21 12,21 Q20,21 20,15 Q19,10 16,7 Z" fill="#b5803f" stroke="#5a3a12" stroke-width="1.1"/><path d="M8,7 L6.5,3.5 L10,5 L12,3 L14,5 L17.5,3.5 L16,7" fill="#c8945a" stroke="#5a3a12" stroke-width="1"/><path d="M7.5,7.5 Q12,9 16.5,7.5" stroke="#3a2408" stroke-width="1.6" fill="none"/><path d="M8,14 l2,-2 l2,2 l2,-2 l2,2" stroke="#e9c98f" stroke-width="1" fill="none"/></symbol>
<symbol id="i-scroll" viewBox="0 0 24 24"><path d="M6,4 L18,4 Q20,4 20,6 L20,18 Q20,20 18,20 L6,20" fill="#f6e3b4" stroke="#6b4a1a" stroke-width="1.1"/><path d="M6,4 Q4,4 4,6 Q4,8 6,8 L8,8 L8,6 Q8,4 6,4 Z M6,20 Q4,20 4,18 Q4,16 6,16 L8,16" fill="#e5c98a" stroke="#6b4a1a" stroke-width="1.1"/><path d="M10,9 L17,9 M10,12 L17,12 M10,15 L15,15" stroke="#8a6a3a" stroke-width="1" stroke-linecap="round"/></symbol>
<symbol id="i-chest" viewBox="0 0 24 24"><path d="M3,11 L21,11 L21,20 L3,20 Z" fill="#8a5222" stroke="#3d2208" stroke-width="1.1"/><path d="M3,11 Q12,2 21,11 Z" fill="#a8672c" stroke="#3d2208" stroke-width="1.1"/><path d="M3,11 L21,11" stroke="#e0b040" stroke-width="1.6"/><rect x="10.2" y="10" width="3.6" height="4.5" rx="0.6" fill="#f3c23c" stroke="#7a5306" stroke-width="0.8"/></symbol>
<symbol id="i-step" viewBox="0 0 24 24"><g fill="#6b4a1a"><path d="M12.3 8.6c2.9.2 4.4 2.6 4.1 5.9-.2 2.4-1 3.9-1.2 5.6-.2 1.9-1.4 3.2-3.2 3-1.9-.2-2.8-1.6-2.7-3.5.1-1.6-.7-3-.9-5.1-.4-3.6 1.3-6.1 3.9-5.9z"/><ellipse cx="8.4" cy="6.4" rx="1.5" ry="1.8"/><ellipse cx="11" cy="4.4" rx="1.4" ry="1.7"/><ellipse cx="13.6" cy="3.9" rx="1.3" ry="1.6"/><ellipse cx="15.9" cy="4.9" rx="1.2" ry="1.5"/><ellipse cx="17.6" cy="6.9" rx="1.1" ry="1.3"/></g></symbol>
<symbol id="i-sprout" viewBox="0 0 24 24"><path d="M12,21 L12,11" stroke="#3f7f28" stroke-width="2" stroke-linecap="round"/><path d="M12,13 C6,13 4,9 4,6 C9,6 12,8 12,13Z" fill="#6cbf45" stroke="#2f5a1a" stroke-width="1"/><path d="M12,11 C14,6 18,4 21,5 C20,10 16,12 12,11Z" fill="#86d35a" stroke="#2f5a1a" stroke-width="1"/><path d="M6,21 L18,21" stroke="#7a4a1a" stroke-width="2" stroke-linecap="round"/></symbol>
<symbol id="i-sun" viewBox="-12 -12 24 24"><g fill="#f0a92a">${Array.from({ length: 8 }, (_, i) => `<path d="M0,-11 L2.4,-6.5 L-2.4,-6.5Z" transform="rotate(${i * 45})"/>`).join('')}</g><circle r="5.6" fill="#ffd34d" stroke="#b7700a" stroke-width="1"/></symbol>
<symbol id="i-leaf" viewBox="0 0 24 24"><path d="M4,20 C4,10 10,4 20,4 C20,14 14,20 4,20Z" fill="#d9772b" stroke="#7a3a0a" stroke-width="1.1"/><path d="M4,20 L15,9 M9,15 L9,11 M12,12 L15,13" stroke="#7a3a0a" stroke-width="1" fill="none" stroke-linecap="round"/></symbol>
<symbol id="i-snow" viewBox="-12 -12 24 24"><g stroke="#5aa6d6" stroke-width="1.8" stroke-linecap="round" fill="none">${[0, 60, 120].map(a => `<g transform="rotate(${a})"><path d="M0,-10 L0,10"/><path d="M-3,-7 L0,-4.5 L3,-7 M-3,7 L0,4.5 L3,7"/></g>`).join('')}</g></symbol>
<symbol id="i-wheel" viewBox="-12 -12 24 24"><g stroke="#5a3510" stroke-width="2" stroke-linecap="round"><path d="M0,-11 L0,11 M-11,0 L11,0 M-7.8,-7.8 L7.8,7.8 M-7.8,7.8 L7.8,-7.8"/></g><circle r="7" fill="none" stroke="#8a5a1a" stroke-width="2.6"/><circle r="2.4" fill="#c8945a" stroke="#5a3510" stroke-width="1"/></symbol>`;

function ensureArtDefs() {
  if (document.getElementById('tqArtDefs')) return;
  const div = document.createElement('div');
  div.innerHTML = `<svg id="tqArtDefs" width="0" height="0" style="position:absolute"><defs>
    <linearGradient id="tqSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ART.sea1}"/><stop offset="1" stop-color="${ART.sea2}"/></linearGradient>
    <linearGradient id="tqMtn" x1="0" y1="0" x2="1" y2="1"><stop class="mt0" offset="0" stop-color="#cfc8ba"/><stop class="mt1" offset="0.55" stop-color="#aaa294"/><stop class="mt2" offset="1" stop-color="#857d70"/></linearGradient>
    <radialGradient id="tqSeaR" cx="0.5" cy="0.5" r="0.62"><stop offset="0" stop-color="#b4e3f2"/><stop offset="0.55" stop-color="#86c6e2"/><stop offset="1" stop-color="#4e93c2"/></radialGradient>
    <pattern id="tqSeaRip" width="22" height="16" patternUnits="userSpaceOnUse"><path d="M2,5 q3,-2.4 6,0 t6,0" fill="none" stroke="#fff" stroke-opacity="0.4" stroke-width="0.8" stroke-linecap="round"/><path d="M12,13 q2.5,-2 5,0" fill="none" stroke="#fff" stroke-opacity="0.3" stroke-width="0.7" stroke-linecap="round"/><path d="M4,12.5 q2,-1.4 4,0" fill="none" stroke="#2c6a9a" stroke-opacity="0.18" stroke-width="0.7" stroke-linecap="round"/></pattern>
    <linearGradient id="tqSand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdebb8"/><stop offset="1" stop-color="#eec57a"/></linearGradient>
    <pattern id="tqSandDots" width="7" height="6" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="0.45" fill="#a87a30" opacity="0.4"/><circle cx="5" cy="4.2" r="0.35" fill="#fff" opacity="0.6"/></pattern>
    <linearGradient id="tqGrass" x1="0" y1="0" x2="1" y2="1"><stop class="gr0" offset="0" stop-color="#9ccf62"/><stop class="gr1" offset="0.5" stop-color="#78b546"/><stop class="gr2" offset="1" stop-color="#5a9734"/></linearGradient>
    <pattern id="tqGrassTex" width="15" height="13" patternUnits="userSpaceOnUse"><g class="gtx" stroke="#2f6a1c" stroke-opacity="0.4" stroke-width="0.6" stroke-linecap="round" fill="none"><path d="M2,6 l0.6,-2.2 M3.4,6 l-0.2,-2.6 M4.6,6 l-0.7,-2"/><path d="M10,12 l0.5,-1.9 M11.2,12 l-0.1,-2.3 M12.3,12 l-0.6,-1.7"/></g><circle cx="8.5" cy="3" r="0.6" fill="#d8f0a0" opacity="0.6"/><circle cx="1" cy="11" r="0.5" fill="#f4e27a" opacity="0.7"/></pattern>
    <pattern id="tqMtnTex" width="19" height="17" patternUnits="userSpaceOnUse"><g fill="none" stroke-linecap="round"><path d="M2,4 l3,1.6 l2.2,-1 M12,12 l2.6,1.8 l2,-0.6 M7,14 l1.8,-1.2" stroke="#5d564a" stroke-opacity="0.45" stroke-width="0.7"/><path d="M2.4,3.2 l2.8,1.4 M12.3,11.2 l2.4,1.6" stroke="#fff" stroke-opacity="0.4" stroke-width="0.6"/></g><circle cx="15" cy="4" r="1" fill="#7d7568" opacity="0.4"/><circle cx="5" cy="10" r="0.7" fill="#f2ede4" opacity="0.5"/></pattern>
    <radialGradient id="tqHotSea" cx="0.5" cy="0.5" r="0.55"><stop offset="0.3" stop-color="#ff8a3a" stop-opacity="0.55"/><stop offset="0.65" stop-color="#d9603a" stop-opacity="0.18"/><stop offset="1" stop-color="#d9603a" stop-opacity="0"/></radialGradient>
    <radialGradient id="tqBasalt" cx="0.45" cy="0.4" r="0.65"><stop offset="0" stop-color="#5b4c45"/><stop offset="0.7" stop-color="#3a2f2a"/><stop offset="1" stop-color="#221b18"/></radialGradient>
    <radialGradient id="tqCone" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="#7a6658"/><stop offset="0.6" stop-color="#47392f"/><stop offset="1" stop-color="#241b16"/></radialGradient>
    <radialGradient id="tqLava" cx="0.45" cy="0.42" r="0.6"><stop offset="0" stop-color="#fff3a0"/><stop offset="0.45" stop-color="#ffab2e"/><stop offset="0.8" stop-color="#e8420f"/><stop offset="1" stop-color="#7a1a06"/></radialGradient>
    <linearGradient id="tqMarket" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4dc5a"/><stop offset="1" stop-color="#cfa41c"/></linearGradient>
    <radialGradient id="tqShade" cx="0.42" cy="0.38" r="0.7"><stop offset="0.55" stop-color="#fff" stop-opacity="0.08"/><stop offset="0.8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1a1000" stop-opacity="0.28"/></radialGradient>
    <linearGradient id="tqFrame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#145a72"/><stop offset="1" stop-color="#0b3344"/></linearGradient>
    <radialGradient id="tqInner" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#7fc3dc"/><stop offset="1" stop-color="#3f95b5"/></radialGradient>
    <pattern id="tqFog" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="12" height="12" fill="#e4d4a8"/><path d="M0,6 L12,6" stroke="#cfb97f" stroke-width="1"/></pattern>
    <radialGradient id="tqMist" cx="0.5" cy="0.45" r="0.75"><stop offset="0" stop-color="#dde6e8"/><stop offset="0.65" stop-color="#c2d0d5"/><stop offset="1" stop-color="#a7bac2"/></radialGradient>
    <filter id="tqMistBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="tqPaperGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.32  0 0 0 0 0.15  0 0 0 0.22 0"/></filter>
    <pattern id="tqParchment" patternUnits="userSpaceOnUse" width="160" height="160"><rect width="160" height="160" fill="#ead9b0"/><rect width="160" height="160" filter="url(#tqPaperGrain)"/><path d="M0,40 Q40,30 80,45 T160,38 M0,120 Q50,112 90,126 T160,118" stroke="#c9ad78" stroke-width="0.8" fill="none" opacity="0.5"/></pattern>
    <filter id="tqMistSoft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3.5"/></filter>
    <radialGradient id="tqAppleGlow"><stop offset="0" stop-color="#fff0a0" stop-opacity="0.95"/><stop offset="0.5" stop-color="#ffd34d" stop-opacity="0.45"/><stop offset="1" stop-color="#ffd34d" stop-opacity="0"/></radialGradient>
    <linearGradient id="tqTileSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0.55" stop-color="#cbb487"/><stop offset="0.8" stop-color="#a68a5c"/><stop offset="1" stop-color="#6e5634"/></linearGradient>
    <pattern id="woodGrain" width="16" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)"><path d="M0,2.5 q4,-1.4 8,0 t8,0" fill="none" stroke="#2a1405" stroke-opacity="0.16" stroke-width="0.55"/><path d="M3,4.6 q3,-0.8 6,0" fill="none" stroke="#fff" stroke-opacity="0.12" stroke-width="0.5"/></pattern>
    <linearGradient id="pcShine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.22"/></linearGradient>
    ${ICON_SYMBOLS}
    <pattern id="tqWaves" width="90" height="60" patternUnits="userSpaceOnUse"><path d="M6,20 q10,-8 20,0 t20,0" fill="none" stroke="#d6eef6" stroke-opacity="0.22" stroke-width="2" stroke-linecap="round"/><path d="M50,48 q10,-8 20,0" fill="none" stroke="#d6eef6" stroke-opacity="0.16" stroke-width="2" stroke-linecap="round"/></pattern>
  </defs></svg>`;
  document.body.appendChild(div.firstChild);
}
window.addEventListener('DOMContentLoaded', ensureArtDefs);
