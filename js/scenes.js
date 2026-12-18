// Hesperia – scenes: the living world, its pieces and its great moments (art round 3).
// Everything here is drawing only: no rule of the game is changed.
'use strict';

// ---------- the Garden of Hesperia: a golden apple tree on the volcano ----------
// The tree shows the golden apples waiting to be picked (one grows every season, 15 in all).
function gardenTreeSVG() {
  const k = hkey(0, 0); if (!G.cells[k]) return '';
  const left = G.gardenApples !== undefined ? G.gardenApples : Math.max(0, 9 - (G.applesYear || 0));
  const spots = [[-9, -31], [9, -32], [0, -40], [-14, -23], [13, -24], [3, -28], [-5, -24], [7, -38], [-9, -38]];
  const apples = spots.slice(0, Math.min(9, left)).map(([x, y], i) => `<circle class="gapple" style="${liveDelay(3.2, i / 9)}" cx="${x}" cy="${y}" r="3.1" fill="#f5c518" stroke="#8a6200" stroke-width=".8"/>`).join('');
  const crown = [[-10, -28, 11], [10, -29, 11], [0, -36, 12], [0, -25, 11]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${['#5f9a32', '#6aa83a', '#79b843', '#5a922f'][i]}" stroke="#2f5a18" stroke-width=".8"/>`).join('');
  return `<g pointer-events="none" transform="translate(${f1(S * 0.42)},${f1(-S * 0.02)}) scale(.78)"><title>The golden apple tree: ${left} golden apple${left === 1 ? '' : 's'} waiting</title>${left > 9 ? `<text x="14" y="-44" font-size="11" font-weight="800" fill="#8a5a08">+${left - 9}</text>` : ''}
    <ellipse cx="2" cy="1" rx="14" ry="3.5" fill="#000" opacity=".3"/>
    <g class="sway" style="${liveDelay(6)}"><path d="M-2,0 Q-1,-10 -3,-18 M2,0 Q1,-10 3,-18 M0,-12 Q-6,-16 -9,-20 M0,-10 Q6,-14 9,-19" stroke="#5a3a1a" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${crown}<g fill="#e8d36a" opacity=".55">${[[-12, -32], [6, -40], [12, -27], [-3, -30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2"/>`).join('')}</g>${apples}</g></g>`;
}
// the apple counter on the Garden: how many golden apples wait on the tree, and how many are still to grow
function gardenCounterSVG() {
  const k = hkey(0, 0); if (!G.cells[k] || G.gardenApples === undefined || G.gameOver) return '';
  const n = G.gardenApples, grow = Math.max(0, APPLES_TOTAL - (G.applesGrown || 0));
  if (ui.gcG !== G) { ui.gcG = G; ui.gcSeen = n; }
  const bump = n !== ui.gcSeen; ui.gcSeen = n;
  if (bump) fxAdd('gbump', {}, 700);
  const f = fxActive('gbump')[0];
  const tip = `Garden of Hesperia: ${n} golden apple${n === 1 ? '' : 's'} waiting on the tree. ${grow ? `${grow} more will grow (one each season).` : 'No more apples will grow.'} Each of your Explorers and Ships here picks one in your Collect phase.`;
  return `<g class="gcount" transform="translate(${f1(-S * 0.36)},${f1(-S * 0.5)})"><title>${tip}</title><g class="${f ? 'gbump' : ''}" style="${f ? fxDelay(f) : ''}">
    <rect x="-27" y="-13" width="54" height="26" rx="13" fill="#fff6d6" stroke="#8a5a08" stroke-width="1.8"/>
    <svg x="-23" y="-10" width="20" height="20" viewBox="0 0 24 24"><use href="#i-apple"/></svg>
    <text x="9" y="5.5" text-anchor="middle" font-size="16" font-weight="800" fill="#5a3a08">${n}</text>
    <text x="0" y="-17" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fff6d6" stroke="#3b2410" stroke-width="2.4" paint-order="stroke">${grow ? `+${grow} to grow` : 'last apples'}</text></g></g>`;
}
// the volcano breathes: the crater pulses; now and then it rumbles and throws embers
function craterPulseSVG() { return G.cells[hkey(0, 0)] ? `<ellipse class="lavapulse" rx="7" ry="6" fill="#ffd36a" pointer-events="none"/>` : ''; }
function volcanoRumble() {
  if (!G.cells[hkey(0, 0)] || reducedMotion()) return;
  fxAdd('rumble', {}, 1900); renderMap();
  const m = $('#map'); m.classList.remove('quake'); void m.offsetWidth; m.classList.add('quake'); setTimeout(() => m.classList.remove('quake'), 900);
  if (typeof sndPlay === 'function') sndPlay('boom', { gain: 0.3, rate: 0.7 });
}
function rumbleSVG() {
  const f = fxActive('rumble')[0]; if (!f) return '';
  return `<g pointer-events="none">${Array.from({ length: 16 }, (_, i) => { const a = -90 + (i - 7.5) * 11, d = 26 + (i * 7) % 22; return `<circle class="ember" style="${fxDelay(f)};--ex:${f1(Math.cos(a * Math.PI / 180) * d)}px;--ey:${f1(Math.sin(a * Math.PI / 180) * d * 1.6)}px" r="${1.2 + (i % 3) * 0.5}" fill="${i % 2 ? '#ffb340' : '#fff0a0'}"/>`; }).join('')}</g>`;
}

// ---------- sea creatures near the edge of the world ----------
function seaLifeSVG() {
  const tail = `<path d="M0,0 C-4,-10 -14,-14 -20,-12 C-12,-8 -6,-4 -2,4 M0,0 C4,-10 14,-14 20,-12 C12,-8 6,-4 2,4 M-3,2 L-2,16 M3,2 L2,16" fill="#2c4f63" stroke="#0b2433" stroke-width="1.6" stroke-linejoin="round"/>`;
  return `<g pointer-events="none"><g transform="translate(-560,-360) scale(1.4)"><g class="whale" style="${liveDelay(16)}">${tail}<path d="M-22,16 q11,-6 22,0 t22,0" fill="none" stroke="#e6f4f8" stroke-width="2" stroke-linecap="round"/></g></g>
    <g transform="translate(-600,-380)"><g class="spout" style="${liveDelay(16)}">${[-6, 0, 6].map(x => `<path d="M0,0 Q${x},-14 ${x * 2.2},-22" fill="none" stroke="#e6f4f8" stroke-width="2" stroke-linecap="round"/>`).join('')}</g></g></g>`;
}
// dolphins leap beside a ship now and then (called by the wildlife clock)
function dolphinsNear() {
  const ships = G.units.filter(u => u.type === 'ship'); if (!ships.length) return;
  const u = ships[Math.floor(Math.random() * ships.length)]; const at = ui.upos && ui.upos[u.id]; if (!at) return;
  const z = Math.max(0.6, Math.min(1.6, view.k));
  [0, 1].forEach(i => {
    const p = wildAt(at.x - 18 + i * 10, at.y + 8 + i * 4); if (!p || p.x < 0 || p.y < 0 || p.x > p.w || p.y > p.h) return;
    const el = document.createElement('div'); el.className = 'wild'; el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    el.innerHTML = `<svg width="${f1(18 * z)}" height="${f1(9 * z)}" viewBox="0 0 18 9"><path d="M1,7 Q6,0 14,3 L17,1 L16,5 Q10,5 1,7Z M8,2 L10,-1 L11,2.5Z" fill="#6e8fa0" stroke="#2c4a58" stroke-width=".7"/></svg>`;
    wildBox().appendChild(el);
    el.animate([{ transform: 'translate(0,0) rotate(-35deg)', opacity: 0 }, { transform: `translate(${14 * z}px,${-14 * z}px) rotate(0)`, opacity: 1, offset: 0.5 }, { transform: `translate(${28 * z}px,0) rotate(35deg)`, opacity: 0 }], { duration: 1100, delay: i * 260, easing: 'ease-in-out', fill: 'both' }).onfinish = () => el.remove();
  });
}

// ---------- the seasons change: a wash of colour sweeps the map, with a moment of weather ----------
const SEASON_WASH = ['rgba(255,190,215,.38)', 'rgba(255,226,140,.38)', 'rgba(235,140,60,.38)', 'rgba(215,232,255,.5)'];
function seasonMoment() {
  if (!G || G.gameOver) return;
  const key = `${G.year}.${G.season}`, feed = G.season === 3 && G.phase === 'feed' ? `${key}.${G.turnIdx}` : '';
  if (ui.momG !== G) { ui.momG = G; ui.momKey = key; ui.momFeed = feed; return; }
  if (feed && feed !== ui.momFeed) { ui.momFeed = feed; weatherBurst(4, 1800); }
  if (key === ui.momKey) return; ui.momKey = key;
  if (reducedMotion()) return;
  const box = wildBox();
  const w = document.createElement('div'); w.className = 'swash'; w.style.setProperty('--wc', SEASON_WASH[G.season]); box.appendChild(w); setTimeout(() => w.remove(), 2300);
  // a drift of the season's own things blown across the map
  const bits = [['#f7b6c8', '#fff0f4'], ['#fff3b0', '#ffe27a'], ['#d9772b', '#c9541f', '#e8a63a'], ['#ffffff', '#eaf4ff']][G.season];
  for (let i = 0; i < 22; i++) {
    const el = document.createElement('div'); el.className = 'wild';
    const y = Math.random() * box.clientHeight, sz = 6 + Math.random() * 6, c = bits[i % bits.length];
    el.innerHTML = G.season === 2 ? `<svg width="${sz * 1.4}" height="${sz}" viewBox="-7 -6 14 12"><path d="M-6,4 C-6,-2 -1,-5 6,-5 C6,1 1,5 -6,4Z" fill="${c}"/></svg>` : `<svg width="${sz}" height="${sz * 0.7}" viewBox="0 0 10 7"><ellipse cx="5" cy="3.5" rx="${G.season === 3 ? 3 : 5}" ry="${G.season === 3 ? 3 : 3}" fill="${c}"/></svg>`;
    el.style.left = '-20px'; el.style.top = y + 'px'; box.appendChild(el);
    el.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 0 }, { opacity: 1, offset: 0.1 }, { transform: `translate(${box.clientWidth * 0.55}px,${(Math.random() - 0.5) * 120}px) rotate(260deg)`, offset: 0.55 }, { transform: `translate(${box.clientWidth + 40}px,${(Math.random() - 0.5) * 200}px) rotate(540deg)`, opacity: 0 }], { duration: 2600 + Math.random() * 1400, delay: Math.random() * 700, easing: 'ease-in-out', fill: 'both' }).onfinish = () => el.remove();
  }
  setTimeout(() => weatherBurst(G.season, 0), 700);
}
// a short burst of weather: a spring shower and a rainbow, summer haze, autumn fog, a winter blizzard
function weatherBurst(kind, delay) {
  const box = wildBox(); const el = document.createElement('div'); el.className = 'wburst wb' + kind; el.setAttribute('aria-hidden', 'true');
  if (kind === 0) {
    el.innerHTML = Array.from({ length: 46 }, (_, i) => `<b class="rain" style="left:${(i * 21.7) % 100}%;animation-delay:-${((i * 0.37) % 0.8).toFixed(2)}s"></b>`).join('')
      + `<svg class="rainbow" viewBox="0 0 400 200" preserveAspectRatio="none">${['#e8464a', '#f39a3a', '#f4d84a', '#5cbf5a', '#4a8fe0', '#7a5ad0'].map((c, i) => `<path d="M${20 + i * 9},200 A${180 - i * 9},${170 - i * 9} 0 0 1 ${380 - i * 9},200" fill="none" stroke="${c}" stroke-width="9"/>`).join('')}</svg>`;
  } else if (kind === 1) el.innerHTML = '<div class="haze"></div>';
  else if (kind === 2) el.innerHTML = [0, 1, 2, 3].map(i => `<div class="fog" style="top:${10 + i * 22}%;animation-delay:${i * 0.35}s"></div>`).join('');
  else el.innerHTML = Array.from({ length: 70 }, (_, i) => `<b class="flake" style="top:${(i * 13.3) % 100}%;animation-delay:-${((i * 0.29) % 1.2).toFixed(2)}s;width:${2 + (i % 3)}px;height:${2 + (i % 3)}px"></b>`).join('');
  setTimeout(() => { box.appendChild(el); setTimeout(() => el.remove(), kind === 0 ? 6500 : 4200); }, delay);
  if (kind >= 3 && typeof sndGust === 'function') sndGust();
}

// ---------- pieces with personality ----------
// a ship moored at its owner's Harbor: sails furled
function shipDocked(u) { return G.buildings.some(b => b.type === 'harbor' && b.owner === u.owner && b.loc.cell === u.cell); }
function furledShip(col) {
  const dk = shadeHex(col, 0.55);
  return `<g transform="translate(0,6)"><ellipse cx="2" cy="0.5" rx="15" ry="2.6" fill="#06180f" opacity=".28"/><path d="M-14,-7 L14,-7 L10.5,0 L-10.5,0Z" fill="${col}" stroke="${shadeHex(col, 0.4)}" stroke-width=".6"/><path d="M-13,-5 L13,-5" stroke="${dk}"/>
    <path d="M-1,-7 L-1,-27" stroke="#5a3a1a" stroke-width="1.4"/><rect x="-10" y="-25" width="18" height="3.4" rx="1.7" fill="#efe2c2" stroke="#8a7a5a" stroke-width=".6"/><path d="M-6,-25 v3.4 M-1,-25 v3.4 M4,-25 v3.4" stroke="${col}" stroke-width="1"/></g>`;
}
// an explorer's lantern in winter
function lanternSVG() { return `<g transform="translate(9,-2)"><path d="M0,-12 L0,-6" stroke="#3b2814" stroke-width=".9"/><rect x="-2" y="-6" width="4" height="5" rx="1" fill="#ffd76a" stroke="#5a3a14" stroke-width=".7"/><circle class="lglow" cy="-3.5" r="4" fill="#ffe9a0" opacity=".25"/></g>`; }
// buildings grow with the years: an old camp becomes a lodge, a market fills with goods, a forge glows while its owner collects
function growSVG(b, x, y, col) {
  const age = G.year - (b.y || 1); let s = '';
  if (false && b.type === 'camp' && age >= 2) { // pieces keep their board look: no lodge beside old camps
    s += `<g transform="translate(${f1(x - S * 0.36)},${f1(y + S * 0.06)})"><rect x="-8" y="-9" width="16" height="9" fill="#8a5a2b" stroke="#3b2814" stroke-width=".8"/><path d="M-8,-6 h16 M-8,-3 h16" stroke="#5a3a1a" stroke-width=".6"/><path d="M-10,-9 L0,-16 L10,-9Z" fill="${col}" stroke="#3b2814" stroke-width=".8"/><rect x="4" y="-17" width="3" height="5" fill="#6b5a4a"/><circle class="smoke" style="${liveDelay(3.6, hash01('g' + b.id))}" cx="5.5" cy="-19" r="2.6" fill="#d8d2c8"/></g>`;
  }
  if (false && b.type === 'market' && age >= 1) { // ...and no crates beside markets
    s += `<g transform="translate(${f1(x + S * 0.2)},${f1(y + S * 0.1)})"><rect x="-4" y="-5" width="6" height="5" fill="#b07a3a" stroke="#5a3a1a" stroke-width=".6"/><rect x="1" y="-8" width="5" height="4" fill="#c99a4a" stroke="#5a3a1a" stroke-width=".6"/><circle cx="-7" cy="-2" r="2.2" fill="#3a8fd6"/><circle cx="-6" cy="-5" r="1.8" fill="#e8a63a"/></g>`;
  }
  if (b.type === 'forge' && !G.gameOver && G.phase === 'collect' && cur().id === b.owner) s += `<circle class="forgeglow" cx="${f1(x - S * 0.06)}" cy="${f1(y + S * 0.12)}" r="${f1(S * 0.22)}" fill="url(#tqForgeGlow)"/>`;
  return s ? `<g pointer-events="none">${s}</g>` : '';
}
// a small flag in the owner's colour on every land they hold; a conquered land's flag falls and the new one rises
function flagsSVG() {
  if (ui.flagG !== G) { ui.flagG = G; ui.flagOwner = null; }
  const own = {}; live().forEach(q => controlledCells(q).forEach(k => { own[k] = q.id; }));
  if (ui.flagOwner) Object.entries(own).forEach(([k, pid]) => { const was = ui.flagOwner[k]; if (was !== undefined && was !== pid) fxAdd('flag', { k, was }, 1600); });
  ui.flagOwner = own;
  const changing = new Map(fxActive('flag').map(f => [f.k, f]));
  const flag = (col, cls, st) => `<g class="${cls}" style="${st}"><path d="M0,0 L0,-17" stroke="#3b2814" stroke-width="1.2"/><path class="cloth" style="${liveDelay(1.6)}" d="M0.5,-17 Q5,-18.5 10,-16 L10,-10 Q5,-12.5 0.5,-11Z" fill="${col}" stroke="${shadeHex(col, 0.45)}" stroke-width=".6"/></g>`;
  let s = '';
  Object.entries(own).forEach(([k, pid]) => {
    const { x, y } = cellPx(k); const v = vPt(4, S * 0.7); const f = changing.get(k);
    s += `<g transform="translate(${f1(x + v.x)},${f1(y + v.y + 6)})">${f && G.players[f.was] ? flag(pcol(f.was), 'flagfall', fxDelay(f)) : ''}${flag(pcol(pid), f ? 'flagrise' : 'flag', f ? fxDelay(f) : '')}</g>`;
  });
  return `<g pointer-events="none">${s}</g>`;
}

// ---------- playability: what you can reach, what you could build, where your harvest comes from, what is at risk ----------
// range shadows: with a unit selected, the lands it cannot reach fall into shade
function rangeShadeSVG(reach, unitCell) {
  if (!reach || !reach.size) return '';
  let s = ''; for (const k of Object.keys(G.cells)) if (!reach.has(k) && k !== unitCell) { const { x, y } = cellPx(k); s += `<polygon points="${hexPts(S, x, y)}"/>`; }
  return `<g class="hl-dim" pointer-events="none">${s}</g>`;
}
// where a building would stand
function locPos(loc) {
  if (loc.kind === 'center') return cellPx(loc.cell);
  if (loc.kind === 'harbor') { const c = cellPx(loc.cell), cell = G.cells[loc.cell]; const d = harborDock(cell.def, cell.rot, loc.spot !== undefined ? loc.spot : harborsAt(loc.cell).length); return { x: c.x + d.x, y: c.y + d.y }; }
  if (loc.kind === 'edge') { const [a, c] = loc.key.split('|').map(cellPx); return { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 }; }
  if (loc.kind === 'vertex') { const cs = loc.key.split('|').map(cellPx); return { x: (cs[0].x + cs[1].x + cs[2].x) / 3, y: (cs[0].y + cs[1].y + cs[2].y) / 3 }; }
  return null;
}
// ghost preview: the building you point at in the Build list stands see-through on its spot
function ghostSVG(p, o) {
  if (!o || !o.type || o.type === 'bridge' || !o.loc || G.gameOver) return '';
  let pos; try { pos = locPos(o.loc); } catch (e) { return ''; } if (!pos) return '';
  const R = S * (o.type === 'camp' ? 0.27 : o.loc.kind === 'harbor' ? 0.21 : o.loc.kind === 'edge' ? 0.26 : o.loc.kind === 'vertex' ? 0.27 : 0.36);
  return `<g class="ghost" pointer-events="none" transform="translate(${f1(pos.x)},${f1(pos.y)})">${buildingPiece(o.type, pcol(p.id), R)}</g>`;
}
// resource rivers: before you Collect, the harvest flows in dotted streams from each land to your Base Camp
const RIVER_COL = { f: '#3a8fd6', w: '#8a5a2b', s: '#7d7d7d', m: '#4a5a6a' };
function riversSVG(p) {
  if (G.gameOver || G.phase !== 'collect' || G.turn.collected || p.bot) return '';
  const base = G.buildings.find(b => b.owner === p.id && b.base); if (!base) return '';
  const B = cellPx(base.loc.cell); let s = '';
  collectPreview(p).src.forEach((src, i) => {
    if (!src.cells || !src.cells.length) return;
    const ps = src.cells.map(cellPx); const x = ps.reduce((a, q) => a + q.x, 0) / ps.length, y = ps.reduce((a, q) => a + q.y, 0) / ps.length;
    if (Math.hypot(x - B.x, y - B.y) < 4) return;
    const r = RES.filter(k => src.c && src.c[k]).sort((a, b) => src.c[b] - src.c[a])[0] || 'w';
    const mx = (x + B.x) / 2 + (B.y - y) * 0.18, my = (y + B.y) / 2 - (B.x - x) * 0.18;
    s += `<path class="river" style="${liveDelay(1.2, i / 7)}" d="M${f1(x)},${f1(y)} Q${f1(mx)},${f1(my)} ${f1(B.x)},${f1(B.y)}" stroke="${RIVER_COL[r]}"/>`;
  });
  return s ? `<g pointer-events="none" fill="none">${s}</g>` : '';
}
// danger marks: your pieces a rival stands next to (they could be conquered), and your own chances to conquer
function dangerSVG(p) {
  if (G.gameOver || p.bot) return '';
  const risk = new Set(), chance = new Set();
  live().forEach(q => { if (q.id !== p.id) conflicts(q).forEach(c => { if (c.obj.owner === p.id) risk.add(c.cell); }); });
  if (G.phase === 'conquer') conflicts(p).forEach(c => chance.add(c.cell));
  let s = '';
  risk.forEach(k => { const { x, y } = cellPx(k); s += `<polygon class="hl-danger" points="${hexPts(S - 5, x, y)}"><title>At risk: a rival stands here and could conquer your piece</title></polygon>`; });
  chance.forEach(k => { if (risk.has(k)) return; const { x, y } = cellPx(k); s += `<polygon class="hl-chance" points="${hexPts(S - 5, x, y)}"/>`; });
  return s ? `<g pointer-events="none">${s}</g>` : '';
}

// ---------- moments: a treasure comes out of the ground ----------
function treasureSVG() {
  const f = fxActive('treasure')[0]; if (!f || !G.cells[f.k]) return '';
  const { x, y } = cellPx(f.k);
  return `<g pointer-events="none" transform="translate(${f1(x)},${f1(y + S * 0.15)})">
    <path class="crack" style="${fxDelay(f)}" d="M-16,2 L-8,-2 L-3,4 L3,-3 L9,3 L17,-1 M-3,4 L-5,11 M3,-3 L5,-9" fill="none" stroke="#2a1a0a" stroke-width="2" stroke-linecap="round"/>
    <path class="beam" style="${fxDelay(f)}" d="M-12,0 L-26,-120 L26,-120 L12,0Z" fill="url(#tqBeam)"/>
    <g class="tcard" style="${fxDelay(f)}"><rect x="-9" y="-13" width="18" height="26" rx="2.5" fill="#f6e6b8" stroke="#b8860b" stroke-width="1.6"/><text y="5" text-anchor="middle" font-size="14" fill="#b8860b">★</text></g></g>`;
}

// ---------- the year in review: a summary card after Winter, with the new order of play ----------
function yearReviewHTML(y) {
  const moments = (G.tale || []).filter(e => e.y === y && e.t);
  const by = {}; moments.forEach(e => { if (e.pid !== undefined) (by[e.pid] = by[e.pid] || []).push(e.t); });
  const rows = G.players.filter(q => by[q.id]).map(q => `<div class="rvrow">${crestSVG(q, 26)}<div><b style="color:${pcol(q.id)}">${esc(q.name)}</b><ul>${by[q.id].slice(0, 4).map(t => `<li>${esc(t.replace(q.name + ' ', ''))}</li>`).join('')}${by[q.id].length > 4 ? `<li class="hint">… and ${by[q.id].length - 4} more</li>` : ''}</ul></div></div>`).join('');
  // what each expedition gained during the year: prestige (track and buildings), apples and conquering tokens
  const a = G.yearSnap && G.yearSnap[y], b = G.yearSnap && G.yearSnap[y + 1];
  let gains = '';
  if (a && b) {
    const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);
    const list = G.players.map(q => ({ q, pp: b[q.id].pp - a[q.id].pp, ap: b[q.id].apples - a[q.id].apples, cq: b[q.id].conq - a[q.id].conq, tot: b[q.id].pp })).sort((u, v) => v.pp - u.pp);
    const best = list[0];
    gains = `<h4>The year's harvest</h4><table class="rvgain"><tr><th>Expedition</th><th title="Prestige gained this year on the track and from buildings on the map">⭐ this year</th><th>🍏</th><th>⚔️</th><th title="Prestige on the track and from buildings now">⭐ now</th></tr>${list.map(g => `<tr${g === best && g.pp > 0 ? ' class="top"' : ''}><td>${crestSVG(g.q, 16)} <b style="color:${pcol(g.q.id)}">${esc(g.q.name)}</b></td><td>${sg(g.pp)}</td><td>${g.ap ? '+' + g.ap : '–'}</td><td>${g.cq > 0 ? '+' + g.cq : g.cq < 0 ? sg(g.cq) : '–'}</td><td>${g.tot}</td></tr>`).join('')}</table>`;
  }
  const order = G.order.map((pid, i) => `<span class="rvord" style="--pc:${pcol(pid)}"><b>${i + 1}</b>${crestSVG(G.players[pid], 18)}${esc(G.players[pid].name)}</span>`).join('<span class="rvarrow">→</span>');
  return `<div class="review">${gains}${gains ? '<h4>Great moments</h4>' : ''}${rows || '<p class="hint">A quiet year: the expeditions gathered their strength.</p>'}<h4>The King sets the new order of play</h4><p class="hint">Whoever is behind goes first.</p><div class="rvorder">${order}</div></div>`;
}

// ---------- the Royal Challenge: the King's herald and the winner's seal ----------
function heraldHTML(winner) {
  const trumpet = flip => `<svg class="trumpet${flip ? ' flip' : ''}" viewBox="0 0 80 30" width="80" height="30"><path d="M2,13 L54,11 L76,2 L76,28 L54,19 L2,17Z" fill="#e2b93b" stroke="#7a5208" stroke-width="1.2"/><rect x="18" y="13" width="18" height="12" fill="#c0392b" stroke="#7a1a10"/><path d="M18,25 L22,29 L26,25 L30,29 L34,25" fill="none" stroke="#e2b93b" stroke-width="1.2"/></svg>`;
  const w = winner !== undefined && winner !== null && G.players[winner];
  return `<div class="herald">${trumpet(false)}${w ? `<div class="stamp" title="${esc(w.name)} wins">${crestSVG(w, 46)}</div>` : '<div class="stamp none">👑</div>'}${trumpet(true)}</div>`;
}

// ---------- the map is drawn at the start of an expedition ----------
// the first lands appear one by one, as if a cartographer were sketching the Unknown World
function introStagger() {
  if (ui.introG === G) return; ui.introG = G;
  if (!(G.year === 1 && G.season === 0 && G.turnIdx === 0 && G.phase === 'collect' && !G.turn.collected && (G.logN || 0) < 12) || reducedMotion()) return;
  const keys = Object.keys(G.cells).sort((a, b) => { const A = cellPx(a), B = cellPx(b); return Math.hypot(A.x, A.y) - Math.hypot(B.x, B.y); });
  ui.cellG = G; ui.cellSeen = new Set(keys);
  keys.forEach((k, i) => { fxAdd('reveal', { k }, 1500 + i * 140); const f = ui.fx[ui.fx.length - 1]; if (f) { f.t0 += i * 140; f.dur = 1500; } });
}

// ---------- hall of fame: the winners of finished expeditions, kept on this device ----------
const FAME_KEY = 'hesperia-fame';
function fameList() { try { return JSON.parse(localStorage.getItem(FAME_KEY)) || []; } catch (e) { return []; } }
function fameRecord() {
  if (!G || !G.gameOver || !G.final || G.fameSaved || G.online) return;
  G.fameSaved = true;
  const f = G.final[0], w = G.players[f.pid];
  const list = fameList(); list.unshift({ name: w.name, crest: w.crest || 0, color: w.color, score: f.total, players: G.players.length, years: G.year, date: new Date().toISOString().slice(0, 10), bot: !!w.bot });
  try { localStorage.setItem(FAME_KEY, JSON.stringify(list.slice(0, 30))); } catch (e) {}
}
function fameHTML() {
  const list = fameList(); if (!list.length) return '';
  const best = list.slice().sort((a, b) => b.score - a.score).slice(0, 5);
  return `<div class="fame"><h4>🏛️ Hall of fame</h4>${best.map((e, i) => `<div class="famerow"><span class="fpos">${i + 1}</span>${crestSVG({ crest: e.crest, color: e.color }, 18)}<b>${esc(e.name)}</b>${e.bot ? ' 🤖' : ''}<span class="fsc">${e.score} ⭐</span><span class="hint">${e.players} players · ${e.date}</span></div>`).join('')}</div>`;
}

// ---------- the rule book's living examples ----------
function ruleAnim(kind) {
  const hex = (x, y, fill) => `<polygon points="${hexPts(26, x, y)}" fill="${fill}" stroke="#3b2814" stroke-width="1.2"/>`;
  if (kind === 'ship') return `<svg class="ranim" viewBox="0 0 220 80" width="220" height="80">${hex(40, 40, '#8dbde8')}${hex(79, 40, '#8dbde8')}${hex(118, 40, '#8dbde8')}${hex(157, 40, '#6dab4c')}<g class="ra-ship"><g transform="scale(.9)">${bitSVG('ship', '#2f6fd6')}</g></g><text x="110" y="76" text-anchor="middle" font-size="10" fill="#3b2410">A ship sails through connected water</text></svg>`;
  if (kind === 'camp') return `<svg class="ranim" viewBox="0 0 220 80" width="220" height="80">${hex(70, 38, '#6dab4c')}${hex(150, 38, '#6dab4c')}<g transform="translate(150,40) scale(.5)">${bitSVG('camp', '#d63a3a')}</g><g class="ra-walk"><g transform="scale(.42)">${bitSVG('explorer', '#d63a3a')}</g></g><text class="ra-ok" x="150" y="12" text-anchor="middle" font-size="11" font-weight="700" fill="#2e7d32">+ scores!</text><text x="110" y="76" text-anchor="middle" font-size="10" fill="#3b2410">A Camp scores once an Explorer joins it</text></svg>`;
  if (kind === 'conquer') return `<svg class="ranim" viewBox="0 0 220 80" width="220" height="80">${hex(110, 38, '#a9a59c')}<g transform="translate(98,46) scale(.42)">${bitSVG('explorer', '#2f6fd6')}</g><g class="ra-foe"><g transform="translate(122,46) scale(.42)">${bitSVG('explorer', '#d63a3a')}</g></g><g class="ra-swords" transform="translate(110,18)"><path d="M-8,-8 L8,8 M8,-8 L-8,8" stroke="#555" stroke-width="3" stroke-linecap="round"/></g><text x="110" y="76" text-anchor="middle" font-size="10" fill="#3b2410">Stand where a rival piece is, pay, and take it</text></svg>`;
  if (kind === 'collect') return `<svg class="ranim" viewBox="0 0 220 80" width="220" height="80">${hex(50, 38, '#6dab4c')}${hex(170, 38, '#a9a59c')}<g transform="translate(110,44) scale(.5)">${bitSVG('camp', '#2e9e4f')}</g><circle class="ra-res" cx="50" cy="38" r="5" fill="#8a5a2b"/><circle class="ra-res2" cx="170" cy="38" r="5" fill="#7d7d7d"/><text x="110" y="76" text-anchor="middle" font-size="10" fill="#3b2410">Each Collect, your lands send their resources home</text></svg>`;
  return '';
}
function mvNow(id) { return fxActive('move').some(f => f.id === id); }
