// Hesperia – player board drawn after the printed "Red Player Board" design:
// four camp houses (camp + explorer) with their storehouses beneath,
// distant-discovery compasses and spyglass markers, the ship boat, markets, sawmills/quarries/forges and wonders.
// A component still sitting on its spot = not built yet; an empty grey spot = that component is on the map.
'use strict';

function pieceSVG(type, fill, size = 24, ghost = false) {
  // the same miniatures as on the map: buildings on their hex base, explorers and ships on their own.
  // A piece out on the map leaves an empty hex hollow (buildings) or a faint outline (units) on the board.
  if (typeof MINI === 'undefined' || !MINI[type]) return `<svg class="pc" viewBox="-11 -11 24 24" width="${size}" height="${size}">${pieceShape(type, fill, ghost)}</svg>`;
  const unit = type === 'explorer' || type === 'ship';
  const vb = unit ? [-14, -21, 29, 31] : [-12, -23, 25, 35];
  let body;
  if (!ghost) body = unit ? mini3D(type, fill) : buildingPiece(type, fill, 10.5);
  else if (unit) body = `<g opacity="0.32">${mini3D(type, '#9c8f74')}</g>`;
  else body = `<polygon points="${hexPts(10.5, 0, 2.4)}" fill="#cdbf9f" stroke="#8f7f5c" stroke-width="0.8"/><polygon points="${hexPts(10.5, 0.8, 3.4)}" fill="none" stroke="#fff7e0" stroke-width="0.8" opacity="0.7"/>`
    + `<g opacity="0.22" transform="translate(0,${f1(miniOnBase(10.5).ty)}) scale(${f1(miniOnBase(10.5).k)})">${mini3D(type, '#9c8f74')}</g>`;
  return `<svg class="pc pc3d" viewBox="${vb.join(' ')}" width="${f1(size * vb[2] / 24)}" height="${f1(size * vb[3] / 24)}">${body}</svg>`;
}
// Pieces look like painted wooden tokens: a cast shadow, the body in the player's colour, a soft shine from the top left.
// An empty spot (piece on the map) is an engraved hollow in the board.
function pieceGeom(type) {
  switch (type) {
    case 'camp': return '<path d="M-8,8 L8,8 L8,-1 L0,-8.5 L-8,-1 Z"/>';
    case 'explorer': return '<circle cy="-5.2" r="3.3"/><path d="M-7.5,9 L-5,0 L-8,-0.5 L-3.5,-2.8 L3.5,-2.8 L8,-0.5 L5,0 L7.5,9 L2,9 L0,4 L-2,9 Z"/>';
    case 'harbor': return '<path d="M-9.5,-5 L-5,-5 L-5,0 L5,0 L5,-5 L9.5,-5 L7,5 L-7,5 Z"/>';
    case 'ship': return '<path d="M-9,-4.5 L4,-4.5 L9.5,0 L4,4.5 L-9,4.5 Z"/>';
    case 'sawmill': { const pts = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; const r = i % 2 ? 6.6 : 9; pts.push(`${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`); } return `<polygon points="${pts.join(' ')}"/>`; }
    case 'quarry': return '<path d="M0,-9 L9,0 L0,9 L-9,0 Z"/>';
    case 'forge': return '<path d="M-8.5,6 L8.5,6 L5,-6 L-5,-6 Z"/>';
    case 'market': return '<rect x="-8" y="-8" width="16" height="16" rx="1.2"/>';
    case 'lighthouse': return '<path d="M-4.5,9 L4.5,9 L2.2,-7 L-2.2,-7 Z"/><path d="M-3.2,-7 L3.2,-7 L0,-10 Z"/>';
    case 'temple': return '<path d="M-7.5,8 L-7.5,-1 A7.5,7.5 0 0 1 7.5,-1 L7.5,8 Z"/>';
    case 'monument': return '<path d="M-8,5 L0,-2.5 L8,5 L8,-0.5 L0,-8 L-8,-0.5 Z"/>';
  }
  return '';
}
const PIECE_DETAIL = { // small carved details drawn on top of the body
  camp: '<rect x="-2.2" y="2" width="4.4" height="6" fill="rgba(0,0,0,.35)"/>',
  market: '<rect x="-4" y="-4" width="8" height="8" fill="rgba(255,255,255,.28)" stroke="rgba(0,0,0,.45)" stroke-width="0.8"/>',
  temple: '<path d="M-2.6,8 L-2.6,3 A2.6,2.6 0 0 1 2.6,3 L2.6,8 Z" fill="rgba(0,0,0,.3)"/>',
  lighthouse: '<rect x="-1.6" y="-5" width="3.2" height="2.2" fill="#ffe680"/>',
  forge: '<rect x="-2" y="0" width="4" height="6" fill="rgba(0,0,0,.3)"/>',
};
function pieceShape(type, fill, ghost = false) {
  if (type === 'apple') return '<circle r="6.5" fill="#f5c518" stroke="#8a6500" stroke-width="0.9"/><path d="M0,-6 Q3,-10 6,-9" stroke="#2e7d32" stroke-width="1.6" fill="none"/>';
  const g = pieceGeom(type);
  if (ghost) return `<g fill="#cdbf9f" stroke="#8f7f5c" stroke-width="0.8">${g}</g><g transform="translate(0.8,1)" fill="none" stroke="#fff7e0" stroke-width="0.8" opacity="0.7">${g}</g>`;
  return `<g transform="translate(0,-1)">${wood3D(type, fill, 2.2)}</g>`;
}
// ---------- 3D wooden components on the map ----------
// Seen from above at a slight angle: a soft cast shadow, the darker wooden side (the piece's thickness),
// then the painted top with wood grain, a highlight on the top-left edge and its carved detail.
function shadeHex(hex, f) {
  const n = parseInt(hex.replace('#', ''), 16); const ch = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return '#' + ((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0');
}
function wood3D(type, col, depth = 3.2) {
  const g = pieceGeom(type); const side = shadeHex(col, 0.55), edge = shadeHex(col, 0.38);
  let s = `<g transform="translate(2.6,${f1(depth + 2.4)})" fill="#06180f" opacity="0.32">${g}</g>`;
  const steps = Math.max(2, Math.round(depth / 0.8));
  for (let i = steps; i >= 1; i--) s += `<g transform="translate(0,${f1(depth * i / steps)})" fill="${i === steps ? edge : side}" stroke="${edge}" stroke-width="0.7">${g}</g>`;
  s += `<g fill="${col}" stroke="${edge}" stroke-width="0.7">${g}</g>`;
  s += `<g fill="url(#woodGrain)">${g}</g>`;
  s += PIECE_DETAIL[type] || '';
  s += `<g fill="url(#pcShine)">${g}</g>`;
  s += `<g transform="translate(-0.5,-0.6)" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="0.6">${g}</g>`;
  return s;
}
// a small drawn compass rose (board placeholders and the map's sea decoration)
function compassRose(x, y, r, dark, light, noRing) {
  const pts = (a, R, w) => { const p = k => { const t = (a + k) * Math.PI / 180; return k === 0 ? [R * Math.cos(t), R * Math.sin(t)] : [w * Math.cos(t), w * Math.sin(t)]; };
    const [x1, y1] = p(0), [x2, y2] = p(90), [x3, y3] = p(-90); return [`0,0 ${f1(x1)},${f1(y1)} ${f1(x2)},${f1(y2)}`, `0,0 ${f1(x1)},${f1(y1)} ${f1(x3)},${f1(y3)}`]; };
  let s = `<g transform="translate(${f1(x)},${f1(y)})">` + (noRing ? '' : `<circle r="${f1(r * 0.78)}" fill="none" stroke="${dark}" stroke-width="${f1(r * 0.05)}"/><circle r="${f1(r * 0.66)}" fill="none" stroke="${dark}" stroke-width="${f1(r * 0.02)}"/>`);
  [45, 135, 225, 315].forEach(a => { const [h1, h2] = pts(a, r * 0.6, r * 0.12); s += `<polygon points="${h1}" fill="${light}"/><polygon points="${h2}" fill="${dark}"/>`; });
  [-90, 0, 90, 180].forEach(a => { const [h1, h2] = pts(a, r, r * 0.16); s += `<polygon points="${h1}" fill="${dark}"/><polygon points="${h2}" fill="${light}"/>`; });
  return s + (noRing ? '' : `<circle r="${f1(r * 0.08)}" fill="${dark}"/>`) + '</g>';
}
const QHEX = '<span class="qhex">?</span>';
const BEN = {
  campBase: '🐟1 🪵1', camp: QHEX, explorer: '👣' + QHEX, harbor: '🐟2', ship: '☸️' + QHEX, market: '⇄' + QHEX,
  sawmill: '🪵1', quarry: '🪨1', forge: '🔩1', lighthouse: '☸️☸️', temple: '🐟🪵🪨🔩', monument: '👣👣',
};
function bCost(c) { return RES.filter(r => c[r]).map(r => `<span class="bc">${c[r]}${RES_ICON[r]}</span>`).join('') || '&nbsp;'; }
function pent(n, small) { return `<div class="pent${small ? ' sm' : ''}">${n}</div>`; }

// one component spot: pale-yellow prestige (left, bright when it counts), green benefits (top), piece / grey shape, grey cost (bottom), red feed (right)
function bSlot(p, type, i, opts = {}) {
  const B = BOARD[type]; const n = countOf(p, type);
  const onBoard = i >= n;                // piece still on its spot = not yet built / invoked
  const next = i === n && i < B.max;
  const col = pcol(p.id);
  const pair = PAIRED[type]; const got = i < n && (!pair || i < countOf(p, pair));
  const ppTitle = pair ? `counts while ${B.name} ${i + 1} and ${BOARD[pair].name} ${i + 1} are both on the map` : 'gained when built, lost if it returns to the board';
  const pp = B.pp && B.pp[i] ? `<div class="s-pp${got ? ' got' : ''}" title="${ppTitle}">${B.pp[i]}</div>` : (opts.ppSpace ? '<div class="s-pp empty"></div>' : '');
  const feed = B.feed ? `<div class="s-feed">${B.feed[i]}${type === 'explorer' ? '🐟' : '🪵'}</div>` : '';
  const ben = opts.ben || BEN[type];
  return `<div class="slot${onBoard ? '' : ' out'}${next ? ' next' : ''}" title="${esc(B.name)} ${i + 1}: ${onBoard ? (next ? 'next to build/invoke' : 'still on the board') : 'on the map'}">
    ${pp}<div class="s-main"><div class="s-ben">${ben}</div><div class="s-mid">${pieceSVG(type, col, 21, !onBoard)}</div><div class="s-cost">${bCost(B.cost[i])}</div></div>${feed}</div>`;
}

function boardHTML(p) {
  const col = pcol(p.id); const light = PLAYER_COLORS[p.color].light;
  const cap = capacity(p);
  const built = type => countOf(p, type), max = type => BOARD[type].max;
  // a labelled panel: plate with the title, how many are out on the map, and the bonus for completing the set
  const panel = (cls, title, body, info = '') => `<section class="bp ${cls}"><header class="bp-h"><span class="bp-t">${title}</span>${info}</header><div class="bp-b">${body}</div></section>`;
  // purple = end-of-expedition prestige; the row's pentagon sits just right of its group and lights up while the row is complete
  const endPent = (n, done, title) => `<div class="endpent${done ? ' done' : ''}" title="${title}">${pent(n)}</div>`;
  const rowN = type => PAIRED[type] ? Math.min(built(type), built(PAIRED[type])) : built(type); // a camp/harbor row counts with its explorers/ships
  const rowPent = type => endPent(BOARD[type].bonus, rowN(type) >= max(type), `end of the expedition: +${BOARD[type].bonus} prestige if all ${max(type)} ${plural(BOARD[type].name)} are on the map`);

  // ----- camps and explorers: four houses; beneath each house its storehouse (5 of each resource) -----
  // As on the printed board: a resource goes into the houses from left to right, and a house's
  // storehouse opens only while its camp stands on the map (the base camp always does).
  const openH = Math.max(1, built('camp'));
  let houses = `<div class="hlegend top"><span class="bp-n" title="storage limit for each resource">limit ${cap}</span></div>`;
  for (let h = 0; h < 4; h++) {
    const campOpts = h === 0 ? { ben: BEN.campBase } : {};
    houses += `<div class="roof${h < openH ? ' open' : ''}"><div class="pair">${bSlot(p, 'camp', h, campOpts)}${bSlot(p, 'explorer', h)}</div></div>`;
  }
  houses += `<div class="hpent">${rowPent('camp')}</div>`;
  houses += `<div class="hlegend">${RES.map(r => `<div class="hl t-${r}" title="${RES_NAME[r]}: ${p.res[r]} of ${cap}"><span class="hl-i">${RES_ICON[r]}</span><b>${p.res[r]}</b></div>`).join('')}</div>`;
  for (let h = 0; h < 4; h++) {
    const open = h < openH;
    const rows = RES.map(r => {
      let cells = '';
      for (let c = 1; c <= CAPACITY_PER_CAMP; c++) {
        const u = h * CAPACITY_PER_CAMP + c, last = c === CAPACITY_PER_CAMP;
        cells += `<i class="${u <= p.res[r] ? 'f' : ''}${last ? ' num' : ''}">${last ? u : ''}</i>`;
      }
      return `<div class="sh t-${r}">${cells}</div>`;
    }).join('');
    houses += `<div class="wall${open ? ' open' : ' shut'}" title="${open ? `storehouse open: room up to ${(h + 1) * CAPACITY_PER_CAMP} of each resource` : `opens when camp ${h + 1} stands on the map`}">${rows}${open ? '' : '<span class="lock">🔒</span>'}</div>`;
  }
  houses += '<div></div>';

  // ----- distant discoveries and spyglass markers -----
  let comp = '';
  for (let i = 0; i < 5; i++) {
    const d = p.distant[i];
    // a hex-shaped space, as the land tile placed there
    comp += `<div class="compass${d ? ' full' : ''}">${d ? `<svg viewBox="-56 -50 112 100" width="50" height="45">${tileArt(d.def, 0, { tr: TILES[d.def].tr })}</svg><div class="mk eg">${d.marker}</div>` : `<svg viewBox="-30 -30 60 60" width="30" height="30" class="rose">${compassRose(0, 0, 26, '#7a6a4a', '#e8dcc0', true)}</svg>`}</div>`;
  }
  const extras = p.distant.slice(5);
  const spy = `<div class="spybox" title="extra distant lands: −10 prestige each at the end"><div class="s-pp eg">−10</div><div class="spyin">${extras.length ? extras.map(d => `<svg viewBox="-56 -50 112 100" width="34" height="30">${tileArt(d.def, 0, {})}</svg>`).join('') : `<svg viewBox="-30 -30 60 60" width="26" height="26" class="rose">${compassRose(0, 0, 26, '#4a6a8a', '#dbe7f4', true)}</svg>`}<div class="s-cost">${bCost(MARKER_COST['-10'])}</div></div></div>`;
  // spyglass markers: a stack, −1 on top; each Distant Discovery takes the top one, so only the unused ones remain
  const left = MARKERS.filter(m => p.markers.includes(m));
  const markers = left.map((m, i) => `<div class="marker" style="z-index:${10 - i}" title="${i === 0 ? 'top of the stack: the next Distant Discovery takes this marker (prestige lost at the end)' : 'spyglass marker'}"><span class="mv eg">${m}</span><div class="mcost">${bCost(MARKER_COST[String(m)])}</div></div>`).join('') || '<div class="mempty" title="all five markers are in use">empty</div>';

  // ----- harbors and ships, workshops, wonders -----
  const ships = [...Array(max('harbor')).keys()].map(i => `<div class="pair">${bSlot(p, 'harbor', i)}${bSlot(p, 'ship', i)}</div>`).join('');
  const slotsOf = type => [...Array(max(type)).keys()];
  const shop = type => `<div class="shop"><div class="shop-h">${plural(BOARD[type].name)}</div><div class="grp"><div class="bgroup f-${type}">${slotsOf(type).map(i => bSlot(p, type, i)).join('')}</div>${rowPent(type)}</div></div>`;
  const WT = ['lighthouse', 'temple', 'monument'];
  const allW = WT.every(t => built(t) >= 1);
  const wonders = `<div class="grp"><div class="bgroup f-wonders">${WT.map(t => `<div class="wcol"><div class="wname">${BOARD[t].name}</div>${bSlot(p, t, 0)}</div>`).join('')}</div>${endPent(WONDERS_ALL_BONUS, allW, `end of the expedition: +${WONDERS_ALL_BONUS} prestige for one Lighthouse, Temple and Monument on the map`)}</div>`;

  const phases = PHASES.map(ph => `<li class="${G && G.phase === ph && cur().id === p.id ? 'on' : ''}">${PHASE_LABEL[ph].split('. ')[1]}</li>`).join('');
  const crest = `<svg viewBox="-12 -13 24 26" width="26" height="28" aria-hidden="true"><path d="M-10,-11 L10,-11 L10,1 Q10,9 0,13 Q-10,9 -10,1 Z" fill="${col}" stroke="#2a1a08" stroke-width="1.3"/><path d="M-10,-11 L10,-11 L10,-6 L-10,-6Z" fill="#f2c94c" stroke="#2a1a08" stroke-width="1"/><g transform="translate(0,2) scale(0.42)"><use href="#i-apple" x="-12" y="-14" width="24" height="26"/></g></svg>`;

  return `<div class="pboard" style="--pc:${col};--pl:${light}">
    <div class="bhead">${crest}<span class="bname">${esc(p.name)}'s expedition</span><ol class="bphase">${phases}</ol>
      <span class="bscore" title="prestige now (track + buildings on the map; pentagon bonuses count at the end)">⭐ ${p.pp + buildingPP(p)}</span><span class="bapples" title="golden apples">🍏 ${p.apples}</span><span class="btok" title="conquering tokens, 1 prestige each at the end">⚔️ ${p.conquest}</span>${p.freeBuild ? `<span title="free buildings">free ×${p.freeBuild}</span>` : ''}</div>
    <div class="bgrid">
      ${panel('p-camps', 'Camps, Explorers &amp; Storehouses', `<div class="houses">${houses}</div>`)}
      ${panel('p-harbor', 'Harbors &amp; Ships', `<div class="grp"><div class="boat">${ships}</div>${rowPent('harbor')}</div>`)}
      ${panel('p-dist', 'Distant Discoveries', `<div class="compasses">${comp}${spy}</div><div class="markers">${markers}</div>`)}
      ${panel('p-shops', 'Workshops', `${shop('market')}${shop('sawmill')}${shop('quarry')}${shop('forge')}`)}
      ${panel('p-wonders', 'Wonders', wonders)}
      <div class="bstats"><span><b>${buildingPP(p)}</b> prestige from buildings now</span><span><b>${p.conquest}</b> conquering token${p.conquest === 1 ? '' : 's'} = ${p.conquest * CONQUEST_PP} at the end</span><span><b>${p.markers.length}</b> spyglass markers left</span></div>
    </div>
    ${feedStrip(p)}
    ${turnStrip(p)}
  </div>`;
}

// ----- feeding strip: what this expedition's explorers and ships eat at the end of the turn -----
function feedStrip(p) {
  const ne = countOf(p, 'explorer'), ns = countOf(p, 'ship'); const need = feedNeed(p);
  const sum = (type, n) => n ? BOARD[type].feed.slice(0, n).join('+') : '0';
  const short = p.res.f < need.f || p.res.w < need.w;
  return `<div class="bfeed${short ? ' short' : ''}" title="The 1st explorer eats 1 fish, the 2nd 2, the 3rd 3, the 4th 4; ships need wood alike. Events and skills can lower it.">
    <span class="bf-t">🍽️ Feeding (V)</span>
    <span>🚶 ${ne} explorer${ne === 1 ? '' : 's'}: ${sum('explorer', ne)} → <b>${need.f}🐟</b></span>
    <span>⛵ ${ns} ship${ns === 1 ? '' : 's'}: ${sum('ship', ns)} → <b>${need.w}🪵</b></span>
    <span class="bf-have">you have ${p.res.f}🐟 ${p.res.w}🪵${short ? ' – not enough: the last unit returns to the board' : ''}</span></div>`;
}

// ----- turn summary along the board's edge -----
const PHASE_RULE = {
  collect: 'Take resources from your base camp, explorers, ships and workshops; units in the Garden of Hesperia pick golden apples.',
  explore: 'Draw a land and place it next to one of your explorers or ships (mandatory).',
  conquer: 'Move explorers and ships, cross bridges, and conquer one rival piece per unit.',
  build: 'Build next to your units: each piece gives prestige and opens its income; bridges too.',
  feed: 'Pay 1+2+3+4 fish for explorers and wood for ships, or they return to the board.',
};
function turnStrip(p) {
  const mine = G && !G.gameOver && cur().id === p.id;
  return `<ol class="bturn">${PHASES.map(ph => `<li class="${mine && G.phase === ph ? 'on' : ''}"><b>${PHASE_LABEL[ph]}</b><span>${PHASE_RULE[ph]}</span></li>`).join('')}</ol>`;
}
