// Hesperia – browser UI
'use strict';

const S = 54;                 // hex radius in px
const SQ3 = Math.sqrt(3);
const AP = S * SQ3 / 2;       // apothem
const TERRAIN = { O: '#8dbde8', F: '#6dab4c', M: '#a9a59c' };
const view = { x: 0, y: 0, k: 1 };
let ui = { hover: null, hoverOpt: null, toast: null, showLog: true, viewPlayer: null, showBoard: true };

const $ = sel => document.querySelector(sel);
function cellPx(k) { const { q, r } = hparse(k); return { x: S * 1.5 * q, y: S * SQ3 * (r + q / 2) }; }
function vPt(i, sz = S) { const a = (i - 1) * Math.PI / 3; return { x: sz * Math.cos(a), y: sz * Math.sin(a) }; }
function ePt(i, d = AP) { const a = (-90 + 60 * i) * Math.PI / 180; return { x: d * Math.cos(a), y: d * Math.sin(a) }; }
function hexPts(sz = S, cx = 0, cy = 0) { return [0, 1, 2, 3, 4, 5].map(i => { const p = vPt(i, sz); return `${(cx + p.x).toFixed(1)},${(cy + p.y).toFixed(1)}`; }).join(' '); }
function pcol(pid) { return PLAYER_COLORS[G.players[pid].color].hex; }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function emo(x, y, ch, size = 12, extra = '') { return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" text-anchor="middle" dominant-baseline="central" ${extra}>${ch}</text>`; }


// ---------- prestige track (120 spaces around the world, 0 at the top corner, clockwise) ----------
const TRACK_N = 120, TRACK_SIDE = 20, TRACK_D = 505;      // TRACK_D = distance of the track line from the centre at a side's middle
const TRACK_RC = TRACK_D / Math.cos(Math.PI / 6);         // ... and at a corner
function trackPt(n, off = 0) {
  n = ((n % TRACK_N) + TRACK_N) % TRACK_N;
  const s = Math.floor(n / TRACK_SIDE), t = (n % TRACK_SIDE) / TRACK_SIDE;
  const a0 = (-90 + 60 * s) * Math.PI / 180, a1 = (-90 + 60 * (s + 1)) * Math.PI / 180;
  const R = TRACK_RC + off;
  return { x: R * Math.cos(a0) * (1 - t) + R * Math.cos(a1) * t, y: R * Math.sin(a0) * (1 - t) + R * Math.sin(a1) * t };
}
function liveScore(p) { if (G.gameOver && G.final) { const f = G.final.find(x => x.pid === p.id); if (f) return f.total; } return p.pp + buildingPP(p); }
function turnStamp() { return `${G.year}.${G.season}.${G.turnIdx}`; }
// notice every change of a player's prestige and remember it as a move on the track
function trackUpdate() {
  if (!G.track) G.track = {}; if (!G.ppMoves) G.ppMoves = [];
  G.players.forEach(p => {
    const sc = liveScore(p); const old = G.track[p.id];
    if (old === undefined) { G.track[p.id] = sc; return; }
    if (sc === old) return;
    const why = (G.log[0] ? G.log[0].msg : '').replace(/<[^>]+>/g, '');
    G.ppMoves.push({ pid: p.id, from: old, to: sc, why: G.gameOver ? 'Final scoring' : why, stamp: turnStamp(), t: `Y${G.year} ${SEASONS[G.season]}` });
    if (G.ppMoves.length > 200) G.ppMoves.shift();
    G.track[p.id] = sc;
  });
}
// a turned wooden disc seen from slightly above: cast shadow, its rim (thickness), the painted top with grain and shine
function woodDisc(col, r, h) {
  const side = shadeHex(col, 0.55), edge = shadeHex(col, 0.38);
  let s = `<ellipse cx="2.4" cy="${f1(h + 2.4)}" rx="${f1(r + 0.6)}" ry="${f1(r * 0.92)}" fill="#04141c" opacity="0.4"/>`;
  s += `<path d="M${-r},0 L${-r},${f1(h)} A${r},${r} 0 0 0 ${r},${f1(h)} L${r},0 Z" fill="${side}" stroke="${edge}" stroke-width="0.8"/>`;
  s += `<path d="M${f1(-r + 1.5)},${f1(h * 0.55)} A${r},${r} 0 0 0 ${f1(r - 1.5)},${f1(h * 0.55)}" fill="none" stroke="#000" stroke-opacity="0.18" stroke-width="0.6"/>`;
  s += `<circle r="${r}" fill="${col}" stroke="${edge}" stroke-width="0.8"/><circle r="${r}" fill="url(#woodGrain)"/>`;
  s += `<circle r="${f1(r * 0.62)}" fill="none" stroke="${edge}" stroke-opacity="0.35" stroke-width="0.7"/>`;
  s += `<circle r="${r}" fill="url(#pcShine)"/><path d="M${f1(-r * 0.8)},${f1(-r * 0.45)} A${r},${r} 0 0 1 ${f1(r * 0.3)},${f1(-r * 0.93)}" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="1.1" stroke-linecap="round"/>`;
  return s;
}
function trackSVG() {
  let s = '';
  const band = off => [0, 1, 2, 3, 4, 5].map(i => { const a = (-90 + 60 * i) * Math.PI / 180; const R = TRACK_RC + off / Math.cos(Math.PI / 6); return `${f1(R * Math.cos(a))},${f1(R * Math.sin(a))}`; }).join(' ');
  // a gilded frame of deep sea around the known world
  s += `<polygon points="${band(34)}" fill="#082b3a" transform="translate(4,8)" opacity="0.45"/>`;
  s += `<polygon points="${band(30)}" fill="url(#tqFrame)" stroke="#e8c46a" stroke-width="3"/><polygon points="${band(-25)}" fill="url(#tqInner)" stroke="#e8c46a" stroke-width="2"/>`;
  for (let n = 0; n < TRACK_N; n++) {
    const p = trackPt(n); const big = n % 5 === 0, corner = n % TRACK_SIDE === 0;
    s += `<polygon points="${hexPts(corner ? 19 : big ? 15.5 : 12.5, p.x, p.y)}" fill="${corner ? '#f2c94c' : big ? '#f6e7bf' : '#e9d6a6'}" stroke="${corner ? '#8a5a0a' : '#b8964a'}" stroke-width="${corner ? 1.6 : 1}"/>`;
    if (big) s += `<text x="${f1(p.x)}" y="${f1(p.y + 0.5)}" font-size="${corner ? 15 : 11.5}" font-weight="800" font-family="Cinzel, Georgia, serif" fill="${corner ? '#4a2c02' : '#0b3344'}" text-anchor="middle" dominant-baseline="central">${n}</text>`;
  }
  // movement trails: this turn's moves bright, each player's earlier last move faint
  const now = turnStamp(); const moves = G.ppMoves || [];
  const lastOf = {}; moves.forEach(m => { lastOf[m.pid] = m; });
  const shown = moves.filter(m => m.stamp === now).concat(Object.values(lastOf).filter(m => m.stamp !== now));
  shown.forEach(m => {
    const a = Math.max(0, m.from), b = Math.max(0, m.to); if (a === b) return;
    const lo = Math.min(a, b), hi = Math.min(Math.max(a, b), lo + TRACK_N);
    const pts = []; for (let n = lo; n <= hi; n++) { const q = trackPt(n, -30); pts.push(`${f1(q.x)},${f1(q.y)}`); }
    const fresh = m.stamp === now; const col = pcol(m.pid);
    s += `<polyline points="${pts.join(' ')}" fill="none" stroke="${col}" stroke-width="${fresh ? 6 : 4}" stroke-linecap="round" stroke-linejoin="round" opacity="${fresh ? 0.85 : 0.3}"${b < a ? ' stroke-dasharray="6 5"' : ''}><title>${esc(G.players[m.pid].name)}: ${m.from} → ${m.to} (${esc(m.why)})</title></polyline>`;
    if (fresh) { const q = trackPt(b, -52); const d = m.to - m.from; s += `<g transform="translate(${f1(q.x)},${f1(q.y)})"><rect x="-17" y="-10" width="34" height="20" rx="10" fill="${col}" stroke="#fff" stroke-width="1.5"/><text font-size="12" font-weight="700" fill="#fff" text-anchor="middle" dominant-baseline="central">${d > 0 ? '+' : ''}${d}</text></g>`; }
  });
  // player markers: wooden discs, stacked outward when they share a space
  const at = {};
  G.order.forEach(pid => {
    const p = G.players[pid]; const sc = liveScore(p); const v = Math.max(0, sc); const n = v % TRACK_N; const lap = Math.floor(v / TRACK_N);
    const k = at[n] = (at[n] || 0) + 1; const q = trackPt(n, 2 + (k - 1) * 13);
    const hist = (G.ppMoves || []).filter(m => m.pid === pid).slice(-6).reverse().map(m => `${m.t}: ${m.from} → ${m.to} – ${m.why}`).join('\n');
    s += `<g transform="translate(${f1(q.x)},${f1(q.y)})" class="trackmk"><title>${esc(p.name)}: ${sc} prestige${hist ? '\n' + esc(hist) : ''}</title>${woodDisc(pcol(pid), 10.5, 4.2)}`
      + (lap ? `<text y="-1" font-size="8.5" font-weight="800" fill="#fff" stroke="#000" stroke-opacity="0.45" stroke-width="2" paint-order="stroke" text-anchor="middle" dominant-baseline="central">+${lap * TRACK_N}</text>` : '') + `</g>`;
  });
  return s;
}

// ---------- year track on the frame: 4 years x 4 seasons, now and the expected end ----------
// Every expedition draws one land a turn, so the bag empties after about (lands left / expeditions) more seasons.
function expectedEnd() {
  const n = G.order.length, L = G.bag.length, t = G.turn || {};
  const leftNow = Math.max(0, n - G.turnIdx - (t.explored ? 1 : 0)); // draws still to come this season
  let y = G.year, s = G.season;
  if (L > leftNow) { const more = Math.ceil((L - leftNow) / n); s += more; y += Math.floor(s / 4); s %= 4; }
  return { y, s };
}

// ---------- drawn icons in place of emoji ----------
// Every emoji below that appears in the page's text (outside SVG pictures) is swapped for a drawn icon.
const ICON_OF = { '🐟': 'f', '🪵': 'w', '🪨': 's', '🔩': 'm', '⭐': 'star', '🍏': 'apple', '⚔': 'swords', '🃏': 'cards', '🎒': 'bag', '📜': 'scroll',
  '🎁': 'chest', '👣': 'step', '☸': 'wheel', '🌱': 'sprout', '☀': 'sun', '🍂': 'leaf', '❄': 'snow' };
const ICON_RE = new RegExp('(' + Object.keys(ICON_OF).join('|') + ')\uFE0F?', 'g');
function iconSVG(id, cls = '') { return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${id}"/></svg>`; }
function iconizeNode(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (ICON_RE.lastIndex = 0, ICON_RE.test(n.nodeValue) && !n.parentElement.closest('svg, script, style, option, textarea, title')) ? 1 : 2 });
  const list = []; while (w.nextNode()) list.push(w.currentNode);
  for (const n of list) {
    const span = document.createElement('span'); span.className = 'icx';
    span.innerHTML = esc(n.nodeValue).replace(ICON_RE, (m, e) => iconSVG(ICON_OF[e], 'r-' + ICON_OF[e]));
    n.replaceWith(...span.childNodes);
  }
}
new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType === 1) iconizeNode(n); else if (n.nodeType === 3 && n.parentElement) iconizeNode(n.parentElement); } })
  .observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', () => { ensureArtDefs(); iconizeNode(document.body); });

// ---------- map art: units, sea and decorations ----------
function unitSprite(type, col, sel) {
  // wooden bits: a hatted pawn for explorers, a boat with two sails for ships
  const ring = sel ? `<ellipse cx="1" cy="${type === 'explorer' ? 7 : 6}" rx="${type === 'explorer' ? 10 : 16}" ry="6" fill="none" stroke="#ffe24a" stroke-width="3"/>` : '';
  return `${ring}<g transform="translate(0,${type === 'explorer' ? 7 : 6}) scale(${BIT_U})">${bitSVG(type, col)}</g>`;
}
// a sailing ship picture for the scenery (not a game piece)
function sailSprite(col) {
  return `<ellipse cx="2" cy="9" rx="15" ry="3.5" fill="#06232f" opacity="0.35"/>
    <path d="M-14,1 L14,1 L10,8 L-10,8 Z" fill="${col}" stroke="#1a1a1a" stroke-width="1"/><path d="M-12,3 L12,3" stroke="#fff" stroke-opacity="0.4" stroke-width="1.2"/>
    <path d="M0,1 L0,-17" stroke="#4a2c0c" stroke-width="1.6"/><path d="M1,-16 Q10,-9 1,-2 Z" fill="#fbf3df" stroke="#8a7a5a" stroke-width="0.8"/><path d="M-1,-14 Q-8,-8 -1,-3 Z" fill="#efe2c2" stroke="#8a7a5a" stroke-width="0.8"/>
    <path d="M0,-17 L6,-15 L0,-13 Z" fill="${col}"/>`;
}
function seaSerpent() {
  // "here be dragons": a friendly sea serpent drawn like the ink beasts on old sea charts
  const body = 'M-80,2 c-14,-6 -10,-24 4,-20 c8,2 6,12 -2,10 M-56,2 a15,17 0 0 1 30,0 M-14,2 a17,22 0 0 1 34,0 M30,2 c0,-30 12,-46 30,-48';
  const spikes = [[-41, -15], [3, -20], [36, -28], [44, -40]].map(([x, y]) => `<path d="M${x - 4},${y + 3} L${x},${y - 6} L${x + 4},${y + 3}Z" fill="#e0b84a" stroke="#0b3344" stroke-width="1"/>`).join('');
  const waves = [-62, -20, 24, -86].map(x => `<path d="M${x},4 q6,-5 12,0 t12,0" fill="none" stroke="#e6f4f8" stroke-width="2" stroke-linecap="round"/>`).join('');
  return `<g transform="translate(250,560) scale(1.45)" opacity="0.92">
    <path d="${body}" fill="none" stroke="#0b3344" stroke-width="11" stroke-linecap="round"/><path d="${body}" fill="none" stroke="#3f9a7c" stroke-width="7.5" stroke-linecap="round"/>
    <path d="${body}" fill="none" stroke="#8fd1b8" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="1 5" transform="translate(-1,-2)"/>
    ${spikes}<path d="M54,-52 q16,-8 28,2 q-6,8 -26,8 z" fill="#3f9a7c" stroke="#0b3344" stroke-width="1.6"/><path d="M60,-44 q10,1 20,-2" fill="none" stroke="#0b3344" stroke-width="1"/>
    <circle cx="64" cy="-49" r="2.6" fill="#fff" stroke="#0b3344" stroke-width="0.8"/><circle cx="64.6" cy="-49" r="1.2" fill="#0b3344"/>
    <path d="M82,-48 q8,-4 10,2 M82,-46 q7,2 6,7" fill="none" stroke="#cf4a33" stroke-width="1.4" stroke-linecap="round"/>
    ${waves}</g>`;
}
// ---------- the unknown: a bank of mist over every unexplored space ----------
// A soft blurred base sheet, then drifting puffs of cloud (fixed per space, so the mist does not jump on redraw).
// looping animations keep their place when the map is redrawn: a negative delay set from the clock
function liveDelay(dur, h = 0) { return `animation-delay:-${((performance.now() / 1000 + h * dur) % dur).toFixed(2)}s`; }
function hash01(k, n = 0) { let h = 2166136261; for (const ch of k + '#' + n) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; }
// living water: glints of light on the bays of every land
function glintsSVG() {
  let s = '';
  for (const k of Object.keys(G.cells)) {
    const cell = G.cells[k]; const { x, y } = cellPx(k);
    cellRuns(cell).forEach(run => run.forEach(i => {
      if (hash01(k, i) > 0.55) return;
      const e = ePt(i, AP * 0.8); const h = hash01(k, i + 10);
      s += `<path class="glint" style="${liveDelay(4.5, h)}" d="M${f1(x + e.x - 4)},${f1(y + e.y)} h8 M${f1(x + e.x - 1)},${f1(y + e.y + 3)} h5"/>`;
    }));
  }
  return `<g stroke="#fff" stroke-width="1.4" stroke-linecap="round" pointer-events="none">${s}</g>`;
}
// hand-drawn look: an inked outline and a little paper grain on every explored land
function inkSVG(skip) {
  let s = '';
  for (const k of Object.keys(G.cells)) { if (skip.has(k)) continue; const { x, y } = cellPx(k); s += `<polygon points="${hexPts(S - 0.6, x, y)}"/>`; }
  return `<g pointer-events="none"><g fill="url(#tqParchment)" opacity="0.16" style="mix-blend-mode:multiply">${s}</g><g fill="none" stroke="#3b2814" stroke-width="1.3" stroke-opacity="0.5" stroke-linejoin="round">${s}</g></g>`;
}
// worn trails: the routes explorers walk again and again become paths on the map
function trailsSVG() {
  const T = G.trails; if (!T) return '';
  let s = '';
  Object.entries(T).forEach(([key, n]) => {
    const [a, b] = key.split('>'); if (!G.cells[a] || !G.cells[b] || n < 2) return;
    const A = cellPx(a), B = cellPx(b);
    s += `<path d="M${f1(A.x)},${f1(A.y + S * 0.42)} L${f1(B.x)},${f1(B.y + S * 0.42)}" stroke-opacity="${Math.min(0.6, 0.12 + n * 0.07).toFixed(2)}"/>`;
  });
  return s ? `<g stroke="#6b4a22" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="0.1 6" fill="none" pointer-events="none">${s}</g>` : '';
}
// ---------- little life on the map: birds, a jumping fish, a deer at the forest edge (rare, small, never in the way) ----------
function wildStart() { if (ui.wildOn) return; ui.wildOn = true; setInterval(wildTick, 3500); }
function wildBox() { let b = $('#wild'); if (!b) { b = document.createElement('div'); b.id = 'wild'; b.setAttribute('aria-hidden', 'true'); $('#map').after(b); } return b; }
function wildAt(x, y) { const w = $('#world'); const m = w && w.getScreenCTM(); if (!m) return null; const p = new DOMPoint(x, y).matrixTransform(m); const r = wildBox().getBoundingClientRect(); return { x: p.x - r.left, y: p.y - r.top, w: r.width, h: r.height }; }
function wildTick() {
  if (!G || document.hidden || $('#modal').classList.contains('open')) return;
  const keys = Object.keys(G.cells); if (!keys.length) return;
  const box = wildBox(); const r = Math.random(); const k = keys[Math.floor(Math.random() * keys.length)]; const c = cellPx(k); const z = Math.max(0.6, Math.min(1.6, view.k));
  const add = (html, x, y) => { const el = document.createElement('div'); el.className = 'wild'; el.style.left = x + 'px'; el.style.top = y + 'px'; el.innerHTML = html; box.appendChild(el); return el; };
  if (r < 0.12) { // a flock of birds crossing the sky
    const at = { w: box.clientWidth, h: box.clientHeight }; const y = at.h * (0.1 + Math.random() * 0.5); const ltr = Math.random() < 0.5;
    const birds = Array.from({ length: 3 + Math.floor(Math.random() * 3) }, (_, i) => `<svg class="bird" style="left:${i * 16 + (i % 2) * 6}px;top:${(i % 3) * 9}px;animation-delay:-${(i * 0.13).toFixed(2)}s" width="16" height="8" viewBox="0 0 16 8"><path d="M1,6 Q4,1 8,5 Q12,1 15,6" fill="none" stroke="#1c2a33" stroke-width="1.6" stroke-linecap="round"/></svg>`).join('');
    const el = add(birds, ltr ? -120 : at.w + 20, y);
    el.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${ltr ? at.w + 160 : -(at.w + 160)}px,${(Math.random() - 0.5) * 80}px)` }], { duration: 16000, easing: 'linear' }).onfinish = () => el.remove();
    if (!ltr) el.style.transform = 'scaleX(-1)';
  } else if (r < 0.3) { // a fish jumps out of a bay
    const runs = cellRuns(G.cells[k]).flat(); if (!runs.length) return;
    const e = ePt(runs[Math.floor(Math.random() * runs.length)], AP * 0.72); const at = wildAt(c.x + e.x, c.y + e.y); if (!at || at.x < 0 || at.y < 0 || at.x > at.w || at.y > at.h) return;
    const el = add(`<svg width="${f1(16 * z)}" height="${f1(8 * z)}" viewBox="0 0 16 8"><path d="M1,4 Q6,-1 12,4 Q6,9 1,4Z M12,4 L16,1 L16,7Z" fill="#c9d6dc" stroke="#3a5560" stroke-width=".8"/></svg>`, at.x, at.y);
    el.animate([{ transform: 'translate(0,0) rotate(-40deg)', opacity: 0 }, { transform: `translate(${9 * z}px,${-16 * z}px) rotate(0deg)`, opacity: 1, offset: 0.45 }, { transform: `translate(${18 * z}px,0) rotate(50deg)`, opacity: 0 }], { duration: 950, easing: 'ease-in-out' }).onfinish = () => {
      el.innerHTML = `<svg width="${f1(22 * z)}" height="${f1(8 * z)}" viewBox="0 0 22 8"><ellipse cx="11" cy="4" rx="9" ry="3" fill="none" stroke="#fff" stroke-width="1.2"/></svg>`; el.style.left = (at.x + 10 * z) + 'px';
      el.animate([{ opacity: 0.9, transform: 'scale(.5)' }, { opacity: 0, transform: 'scale(1.6)' }], { duration: 700 }).onfinish = () => el.remove();
    };
  } else if (r < 0.42 && r >= 0.36) { dolphinsNear(); return;
  } else if (r < 0.44 && r >= 0.42) { volcanoRumble(); return;
  } else if (r < 0.36) { // a deer at the edge of a forest
    const d = tdef(G.cells[k]); if (!d.res || !d.res.w) return;
    const v = vPt(Math.floor(Math.random() * 6), S * 0.5); const at = wildAt(c.x + v.x, c.y + v.y); if (!at || at.x < 0 || at.y < 0 || at.x > at.w || at.y > at.h) return;
    const el = add(`<svg width="${f1(16 * z)}" height="${f1(16 * z)}" viewBox="0 0 16 16"><path d="M3,9 Q4,6 8,6 L11,6 L12,3 L11,1 M12,3 L14,1 M12,4 L13,6 L12,7 L11,7 L11,9 L11,13 M10,9 L10,13 M5,9 L5,13 M4,9 L3.5,13 M3,9 L2,8" fill="none" stroke="#5a3a1c" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M3,9 Q4,6 8,6 L11,6 L11,9 L4,9Z" fill="#8a5a2b"/></svg>`, at.x - 8 * z, at.y - 14 * z);
    el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 4500 }).onfinish = () => el.remove();
  }
}
// the small badge on a Camp or Harbor that does not score yet
function idleBadge(title) { return `<g class="idlebadge"><title>${title}</title><circle r="6" fill="#fff4d8" stroke="#8a5a1a" stroke-width="1.2"/><text y="3.6" text-anchor="middle" font-size="10" font-weight="800" fill="#8a3a1a">!</text></g>`; }
// a wonder is raised: the view eases to it and a banner with its name unfurls
const WONDERS = ['lighthouse', 'temple', 'monument'];
function wonderReveal(b) {
  if (!G || !b.loc || b.loc.kind !== 'center') return;
  const c = cellPx(b.loc.cell); const from = { x: view.x, y: view.y }, to = { x: -c.x * view.k, y: -c.y * view.k }; const t0 = performance.now();
  const step = now => { const t = Math.min(1, (now - t0) / 800), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; view.x = from.x + (to.x - from.x) * e; view.y = from.y + (to.y - from.y) * e; renderMap(); if (t < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
  const el = document.createElement('div'); el.className = 'wbanner';
  el.innerHTML = `${crestSVG(G.players[b.owner], 26)}<span>${esc(G.players[b.owner].name)} raises the <b>${BOARD[b.type].name}</b></span>`;
  wildBox().appendChild(el); setTimeout(() => el.remove(), 3400);
}
// territory borders: a line in the owner's colour along the outside of the lands each expedition controls
function bordersSVG() {
  let s = '';
  live().forEach(p => {
    const mine = controlledCells(p); if (!mine.size) return;
    let d = '';
    mine.forEach(k => {
      if (!G.cells[k]) return; const { x, y } = cellPx(k);
      for (let i = 0; i < 6; i++) {
        if (mine.has(nbKey(k, i))) continue;
        const a = vPt((i + 5) % 6, S - 3.5), b = vPt(i, S - 3.5);
        d += `M${f1(x + a.x)},${f1(y + a.y)}L${f1(x + b.x)},${f1(y + b.y)}`;
      }
    });
    s += `<path d="${d}" stroke="${pcol(p.id)}" stroke-opacity="0.7" stroke-width="1.6" stroke-dasharray="6 4"/>`;
  });
  return s ? `<g class="borders" fill="none" stroke-linecap="round" pointer-events="none">${s}</g>` : '';
}
// Winter: a white frost settles on the edges of every land
function frostSVG() {
  let s = '';
  for (const k of Object.keys(G.cells)) { const { x, y } = cellPx(k); s += `<polygon points="${hexPts(S, x, y)}"/>`; }
  return `<defs><radialGradient id="tqFrost"><stop offset="55%" stop-color="#fff" stop-opacity="0"/><stop offset="100%" stop-color="#f4fbff" stop-opacity="0.5"/></radialGradient></defs><g fill="url(#tqFrost)" pointer-events="none">${s}</g>`;
}
// the Unknown World is an old sea chart: parchment, inked hex lines and the cartographer's guesses
function chartSketch(k, x, y, h) {
  const v = Math.floor(h * 7), ink = 'stroke="#5e4220" stroke-width="1.3" fill="none" stroke-linecap="round"';
  if (v === 0) return `<path ${ink} d="M${f1(x - 14)},${f1(y)} q4,-4 8,0 t8,0 t8,0 M${f1(x - 8)},${f1(y + 8)} q4,-4 8,0 t8,0"/>`;
  if (v === 1) return `<path ${ink} d="M${f1(x - 16)},${f1(y + 8)} l8,-13 l5,7 l6,-10 l9,16"/>`;
  if (v === 2) return `<g ${ink}><path d="M${f1(x - 6)},${f1(y + 9)} v-7 M${f1(x + 7)},${f1(y + 9)} v-6"/><circle cx="${f1(x - 6)}" cy="${f1(y - 3)}" r="5"/><circle cx="${f1(x + 7)}" cy="${f1(y - 1)}" r="4"/></g>`;
  if (v === 3) return `<text x="${f1(x)}" y="${f1(y + 7)}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="20" fill="#5e4220">?</text>`;
  return '';
}
function mistSVG() {
  const empty = allMapKeys().filter(k => !G.cells[k]); if (!empty.length) return '';
  const hash = (k, n) => { let h = 2166136261; for (const ch of k + n) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
  let base = '', puffA = '', puffB = '', shade = '';
  empty.forEach(k => {
    const { x, y } = cellPx(k);
    base += `<polygon points="${hexPts(S + 6, x, y)}"/>`;
    for (let j = 0; j < 3; j++) {
      const px = x + (hash(k, j) - 0.5) * S * 1.1, py = y + (hash(k, j + 7) - 0.5) * S * 0.9;
      const rx = S * (0.35 + hash(k, j + 3) * 0.35), ry = rx * (0.5 + hash(k, j + 11) * 0.25);
      const e = `<ellipse cx="${f1(px)}" cy="${f1(py)}" rx="${f1(rx)}" ry="${f1(ry)}" opacity="${f1(0.45 + hash(k, j + 5) * 0.45)}"/>`;
      if (j % 2) puffB += e; else puffA += e;
      if (j === 0) shade += `<ellipse cx="${f1(px + 4)}" cy="${f1(py + ry * 0.7)}" rx="${f1(rx * 0.9)}" ry="${f1(ry * 0.55)}"/>`;
    }
  });
  let lines = '', sketch = '';
  empty.forEach(k => { const { x, y } = cellPx(k); lines += `<polygon points="${hexPts(S - 2, x, y)}"/>`; sketch += chartSketch(k, x, y, hash(k, 21)); });
  return `<g class="mist chart" pointer-events="none">
    <g fill="#e4d2a6" filter="url(#tqMistSoft)">${base}</g>
    <g fill="url(#tqParchment)" opacity="0.9">${base}</g>
    <g fill="none" stroke="#7a5a2e" stroke-width="1" stroke-dasharray="5 4" opacity="0.35">${lines}</g>
    <g opacity="0.42">${sketch}</g>
    <g class="mist-a" fill="#fffaf0" opacity="0.35" filter="url(#tqMistBlur)">${puffA}</g>
  </g>`;
}
function seaDecor() {
  // static waves on a wide sea, a compass rose and a far ship outside the frame
  let s = `<rect class="seadrift" style="${liveDelay(24)}" x="-1600" y="-1400" width="3200" height="2800" fill="url(#tqWaves)"/><g class="serpent" style="${liveDelay(7)}">${seaSerpent()}</g>` + seaLifeSVG();
  s += `<g opacity="0.85">${compassRose(-470, 505, 62, '#e8c46a', '#0b3344')}</g>`;
  s += `<g transform="translate(470,-520) scale(2.2)" opacity="0.8">${sailSprite('#a33b2a')}</g>`;
  return s;
}

// ---------- the season you can see: light, weather and drifting cloud shadows over the world ----------
const WEATHER = [
  { tint: 'rgba(190,255,170,0.07)', n: 16, dur: [14, 22], part: () => `<svg width="11" height="8" viewBox="0 0 11 8"><ellipse cx="5.5" cy="4" rx="5" ry="2.8" fill="${['#f7b6c8', '#fbd3df', '#ffffff'][rnd(3)]}" opacity="0.9"/></svg>` },
  { tint: 'rgba(255,214,120,0.09)', n: 12, dur: [18, 28], part: () => `<svg width="6" height="6" viewBox="0 0 6 6"><circle cx="3" cy="3" r="2.2" fill="#fff3b0" opacity="0.8"/></svg>` },
  { tint: 'rgba(235,130,50,0.10)', n: 14, dur: [12, 20], part: () => `<svg width="14" height="12" viewBox="-7 -6 14 12"><path d="M-6,4 C-6,-2 -1,-5 6,-5 C6,1 1,5 -6,4Z" fill="${['#d9772b', '#c9541f', '#e8a63a'][rnd(3)]}"/><path d="M-6,4 L3,-2" stroke="#7a3a0a" stroke-width="0.7"/></svg>` },
  { tint: 'rgba(205,228,255,0.16)', n: 28, dur: [10, 18], part: () => { const r = 1.5 + Math.random() * 2; return `<svg width="${2 * r + 2}" height="${2 * r + 2}"><circle cx="${r + 1}" cy="${r + 1}" r="${r}" fill="#fff" opacity="0.9"/></svg>`; } },
];
function weatherUpdate() {
  let box = $('#weather');
  if (!box) { box = document.createElement('div'); box.id = 'weather'; box.setAttribute('aria-hidden', 'true'); $('#map').after(box); }
  const season = G.gameOver ? 1 : G.season;
  if (box.dataset.season === String(season)) return;
  box.dataset.season = season; const W = WEATHER[season];
  let h = `<div class="tint" style="background:${W.tint}"></div><div class="daylight dl${season}"></div>`;
  if (season === 3) for (let i = 0; i < 26; i++) h += `<b class="star" style="left:${(i * 37.3) % 100}%;top:${(i * 13.7) % 22}%;animation-delay:-${(i * 0.61) % 4}s"></b>`;
  for (let i = 0; i < 3; i++) h += `<div class="cloud" style="top:${10 + i * 30}%;animation-duration:${140 + i * 50}s;animation-delay:-${i * 60}s"></div>`;
  for (let i = 0; i < W.n; i++) {
    const d = W.dur[0] + Math.random() * (W.dur[1] - W.dur[0]);
    h += `<i style="left:${(Math.random() * 100).toFixed(1)}%;animation-duration:${d.toFixed(1)}s;animation-delay:-${(Math.random() * d).toFixed(1)}s;--dx:${(Math.random() * 160 - 80).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg">${W.part()}</i>`;
  }
  box.innerHTML = h;
}

// ---------- the living Garden of Hesperia: a glow around the golden apples and smoke from the crater ----------
function volcanoFX() {
  if (!G.cells[hkey(0, 0)]) return '';
  // a dark ash plume rising from the crater and sparks thrown into the air
  let s = `<g pointer-events="none">`; // no glow: it was confusing on the map (user, 2026-12-15); only smoke and sparks
  for (let i = 0; i < 5; i++) s += `<circle cx="${-3 + i * 2}" cy="-10" r="${5 + i * 1.2}" fill="${i % 2 ? '#5a4c48' : '#7d706a'}" stroke="#3a2f2c" stroke-width="0.7" class="puff" style="animation-delay:${(i * 0.8).toFixed(1)}s"/>`;
  for (let i = 0; i < 9; i++) s += `<circle cx="${(i % 3 - 1) * 2}" cy="-4" r="${i % 2 ? 1 : 1.4}" fill="${i % 3 ? '#ffb340' : '#fff0a0'}" class="spark" style="--sx:${((i * 37) % 30) - 15}px;animation-delay:${(i * 0.43).toFixed(2)}s"/>`;
  return s + `</g>`;
}

// ---------- passing effects: short animations that survive redraws ----------
// Each effect remembers when it started; a redraw replays it with a negative animation-delay, so it simply continues.
const reducedMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function fxAdd(kind, data, dur) {
  if (typeof sndFx === 'function') sndFx(kind, data, dur);
  if (reducedMotion()) return;
  const f = { kind, ...data, t0: performance.now(), dur }; (ui.fx = ui.fx || []).push(f);
  setTimeout(() => { ui.fx = ui.fx.filter(x => x !== f); if (G) renderMap(); }, dur + 40);
}
function fxActive(kind) { const now = performance.now(); return (ui.fx || []).filter(f => f.kind === kind && now - f.t0 < f.dur); }
const fxDelay = f => `animation-delay:${Math.round(f.t0 - performance.now())}ms`;
// a point of the map (average of some cells) on the screen
function mapToScreen(cells) {
  const svg = $('#map'); const r = svg.getBoundingClientRect(); const W = svg.clientWidth || 800, H = svg.clientHeight || 600;
  const ps = cells.map(cellPx); const x = ps.reduce((a, q) => a + q.x, 0) / ps.length, y = ps.reduce((a, q) => a + q.y, 0) / ps.length;
  return { x: r.left + W / 2 + view.x + x * view.k, y: r.top + H / 2 + view.y + y * view.k };
}
// Collect: the harvest flies from the lands and buildings into the supply bar
function collectAct() {
  const pr = collectPreview(cur()); const err = doCollect();
  setTimeout(() => flyHarvest(pr.src), 0);
  return err;
}
function flyHarvest(src) {
  if (reducedMotion()) return;
  const chips = [...document.querySelectorAll('.resbar .res')]; if (chips.length !== RES.length) return;
  let n = 0;
  src.forEach(({ cells, c }) => {
    const from = mapToScreen(cells.filter(k => G.cells[k]).length ? cells.filter(k => G.cells[k]) : cells);
    RES.forEach(r => {
      for (let i = 0; i < Math.min(c[r] || 0, 3); i++) {
        const to = chips[RES.indexOf(r)].getBoundingClientRect(); const tx = to.left + 14, ty = to.top + to.height / 2;
        const el = document.createElement('div'); el.className = 'flyres'; el.innerHTML = iconSVG(r);
        el.style.left = (from.x - 11 + (i - 1) * 9) + 'px'; el.style.top = (from.y - 11) + 'px'; document.body.appendChild(el);
        const dx = tx - from.x - (i - 1) * 9, dy = ty - from.y;
        const a = el.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 0 }, { transform: 'translate(0,-18px) scale(1.15)', opacity: 1, offset: 0.18 },
          { transform: `translate(${dx}px,${dy}px) scale(.75)`, opacity: 0.95 }], { duration: 950, delay: Math.min(n++, 24) * 70, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'both' });
        a.onfinish = () => { el.remove(); const t = document.querySelectorAll('.resbar .res')[RES.indexOf(r)]; if (t) { t.classList.remove('bump'); void t.offsetWidth; t.classList.add('bump'); } };
      }
    });
  });
}
// Conquest: crossed swords flash where the piece was taken
function conquerAct(id) {
  const c = conflicts(cur()).find(x => x.obj.id === id);
  const cells = c ? (c.kind === 'unit' ? [c.obj.cell] : locCells(c.obj.loc)) : null;
  const err = attack(id);
  if (!err && cells) fxAdd('clash', { cells, pid: cur().id }, 1800);
  return err;
}
function clashSVG() {
  const list = fxActive('clash'); if (!list.length) return '';
  const blade = `<rect x="-2.3" y="-25" width="4.6" height="31" rx="1.2" fill="#eef2f6" stroke="#2b1d0e" stroke-width="1.1"/><path d="M-2.3,-25 L0,-30 L2.3,-25Z" fill="#eef2f6" stroke="#2b1d0e" stroke-width="1.1"/><rect x="-9" y="6" width="18" height="4" rx="1.5" fill="#d9a93a" stroke="#2b1d0e" stroke-width="1.1"/><rect x="-2" y="10" width="4" height="9" fill="#6b3e1a" stroke="#2b1d0e" stroke-width="1"/>`;
  let s = `<defs><radialGradient id="tqClashGlow"><stop offset="0" stop-color="#fff7c8"/><stop offset="0.45" stop-color="#ffb23a" stop-opacity="0.8"/><stop offset="1" stop-color="#ff6a1a" stop-opacity="0"/></radialGradient></defs>`;
  list.forEach(f => {
    const ps = f.cells.filter(k => G.cells[k]).map(cellPx); if (!ps.length) return;
    const x = ps.reduce((a, q) => a + q.x, 0) / ps.length, y = ps.reduce((a, q) => a + q.y, 0) / ps.length - S * 0.15;
    s += `<g transform="translate(${f1(x)},${f1(y)})" pointer-events="none"><ellipse class="dust" style="${fxDelay(f)}" cy="14" rx="30" ry="9" fill="#c9a878"/><g class="clash" style="${fxDelay(f)}"><circle r="40" fill="url(#tqClashGlow)"/><g transform="rotate(40)">${blade}</g><g transform="rotate(-40)">${blade}</g></g>${f.pid !== undefined && G.players[f.pid] ? `<g class="crestpop" style="${fxDelay(f)}"><g transform="translate(-12,-62)">${crestG(G.players[f.pid])}</g></g>` : ''}</g>`;
  });
  return s;
}

// a building going up: it rises in stages behind a scaffold while a hammer works and dust puffs from its base
function buildSite(type, col, f, R) {
  const k = R / 12.5 * 0.7, lift = bitLift(R);
  const d = fxDelay(f);
  const dust = [-9, -3, 4, 10].map((x, i) => `<circle cx="${x}" cy="0" r="${3.5 + (i % 2)}" class="dust" style="--bx:${x * 0.6}px;${d.replace(/-(\d+)ms/, (m, n) => '-' + (+n + i * 140) + 'ms')}"/>`).join('');
  const scaf = `<g class="scaf" style="${d}" stroke="#7a5026" stroke-width="1.1" stroke-linecap="round"><path d="M-11,0 L-11,-21 M11,0 L11,-21 M-12,-16 L12,-16 M-12,-8 L12,-8 M-11,0 L11,-16 M-11,-16 L11,-8"/></g>`;
  const hammer = `<g class="hammer" style="${d}"><path d="M0,0 L0,-9" stroke="#6b4318" stroke-width="1.6" stroke-linecap="round"/><rect x="-3.2" y="-11.5" width="6.4" height="3" rx="0.6" fill="#8d97a0" stroke="#3b4248" stroke-width="0.6"/></g>`;
  const sparks = [0, 1, 2].map(i => `<circle r="0.9" class="spk" style="--sx:${[-5, 2, 6][i]}px;${d}" fill="#ffd25a"/>`).join('');
  return `<g class="site" transform="translate(0,${f1(lift)})"><g transform="scale(${f1(k)})">${dust}</g><g class="bld" style="${d}"><g transform="scale(${BIT_U})">${bitSVG(type, col)}</g></g><g transform="scale(${f1(k)})">${scaf}<g transform="translate(13,-14)">${hammer}<g transform="translate(-6,-6)">${sparks}</g></g></g></g>`;
}

// pieces that arrive since the last picture drop onto the table with a small bounce
function dropClass(id) {
  if (ui.seenG !== G) { ui.seenG = G; ui.seen = new Set([...G.buildings.map(b => 'b' + b.id), ...G.units.map(u => 'u' + u.id)]); }
  if (ui.seen.has(id)) return '';
  ui.seen.add(id); return ' drop';
}

// ---------- map ----------
// bevelled tile edge: light catches the upper edges, the lower edges fall into shade
const TILE_THICK = 6;
function tileBevel() {
  const v = i => vPt(i, S - 1.1); const pt = i => `${f1(v(i).x)},${f1(v(i).y)}`;
  return `<polygon points="${hexPts()}" fill="none" stroke="#3e3020" stroke-width="1.2" stroke-opacity="0.75"/>
    <polyline points="${[4, 5, 0, 1].map(pt).join(' ')}" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="2.2" stroke-linejoin="round"/>
    <polyline points="${[1, 2, 3, 4].map(pt).join(' ')}" fill="none" stroke="#1d1408" stroke-opacity="0.35" stroke-width="2.2" stroke-linejoin="round"/>`;
}
function renderMap() {
  if (ui.hoverOpt && ui.hoverAt !== hoverStamp()) ui.hoverOpt = null;
  const svg = $('#map');
  svg.dataset.season = G.gameOver ? 1 : G.season; // the tiles take the colours of the season (see .tiles in the CSS)
  const W = svg.clientWidth || 800, H = svg.clientHeight || 600;
  const p = cur(); const t = G.turn;
  if (ui.trG !== G) { ui.trG = G; ui.trSeen = G.lastTreasure && G.lastTreasure.n; } else if (G.lastTreasure && G.lastTreasure.n !== ui.trSeen) { ui.trSeen = G.lastTreasure.n; fxAdd('treasure', { k: G.lastTreasure.cell }, 2600); }
  let s = `<g id="world" transform="translate(${W / 2 + view.x},${H / 2 + view.y}) scale(${view.k})">`;
  // highlights
  let valid = new Set(), valid2 = new Set(), reach = new Set(), homes = new Set(), optCells = new Set();
  if (!G.gameOver && G.phase === 'explore' && t.draw) {
    placements(p, t.draw).forEach(pl => { if (pl.rot === t.rot) valid.add(pl.k); else valid2.add(pl.k); });
  }
  if (!G.gameOver && G.phase === 'conquer') {
    if (t.sel) { const u = G.units.find(x => x.id === t.sel); if (u) reach = reachable(u); }
    if (t.deploy) homes = new Set(deployHomes(p, t.deploy));
  }
  if (ui.hoverOpt) ui.hoverOpt.cells.forEach(c => optCells.add(c));
  s += seaDecor() + `<defs><radialGradient id="tqForgeGlow"><stop offset="0" stop-color="#ff8a2a" stop-opacity=".75"/><stop offset="1" stop-color="#ff3a0a" stop-opacity="0"/></radialGradient><linearGradient id="tqBeam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff6c0" stop-opacity=".9"/><stop offset="1" stop-color="#fff6c0" stop-opacity="0"/></linearGradient></defs>`;
  introStagger();
  s += trackSVG();
  // the year track on the map was removed: the top bar already shows the year and season (user, 2026-12-15)
  // explored lands are thick cardboard tiles: a cast shadow, then the layered side, then the printed top
  const TH = TILE_THICK;
  if (ui.cellG !== G) { ui.cellG = G; ui.cellSeen = new Set(Object.keys(G.cells)); }
  Object.keys(G.cells).forEach(k => { if (!ui.cellSeen.has(k)) { ui.cellSeen.add(k); fxAdd('reveal', { k }, 1500); } });
  const rising = new Map(fxActive('reveal').map(f => [f.k, f]));
  let sh = '', side = '';
  for (const k of Object.keys(G.cells)) {
    if (rising.has(k)) continue; // drawn with the tile, so it rises with it
    const { x, y } = cellPx(k);
    sh += `<polygon points="${hexPts(S + 1, x + 5, y + TH + 6)}"/>`;
    side += `<polygon points="${hexPts(S, x, y + TH)}" fill="url(#tqTileSide)"/><polygon points="${hexPts(S, x, y + TH * 0.5)}" fill="none" stroke="#6a5536" stroke-width="0.7" stroke-opacity="0.6"/>`;
  }
  s += mistSVG();
  s += `<g fill="#04161e" opacity="0.38">${sh}</g><g stroke="#3e3020" stroke-width="1">${side}</g>`;
  let hl = '';
  s += `<g class="tiles">`;
  for (const k of allMapKeys()) {
    const { x, y } = cellPx(k); const cell = G.cells[k];
    s += `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})" data-cell="${k}" class="cell">`;
    if (cell && rising.has(k)) {
      s += `<g class="rise" style="${fxDelay(rising.get(k))}"><polygon points="${hexPts(S + 1, 5, TH + 6)}" fill="#04161e" opacity="0.38"/><polygon points="${hexPts(S, 0, TH)}" fill="url(#tqTileSide)" stroke="#3e3020"/>`
        + tileArt(cell.def, cell.rot, { tr: cell.tokens }) + tileBevel() + '</g>';
    } else if (cell) {
      s += tileArt(cell.def, cell.rot, { tr: cell.tokens });
      s += tileBevel();
    } else {
      s += `<polygon points="${hexPts(S)}" fill="transparent"/>`; // the mist is drawn beneath; this is the click target
    }
    s += `</g>`;
    const at = `transform="translate(${x.toFixed(1)},${y.toFixed(1)})"`;
    if (valid.has(k)) hl += `<polygon ${at} points="${hexPts(S - 3)}" class="hl-valid"/>`;
    else if (valid2.has(k)) hl += `<polygon ${at} points="${hexPts(S - 3)}" class="hl-valid2"/>`;
    if (reach.has(k)) hl += `<polygon ${at} points="${hexPts(S - 3)}" class="hl-reach"/>`;
    if (homes.has(k)) hl += `<polygon ${at} points="${hexPts(S - 3)}" class="hl-home"/>`;
    if (optCells.has(k)) hl += `<polygon ${at} points="${hexPts(S - 3)}" class="hl-opt"/>`;
  }
  s += inkSVG(new Set(rising.keys()));
  s += `</g>`;
  if (G.season === 3 && !G.gameOver) s += frostSVG();
  s += glintsSVG() + bordersSVG() + trailsSVG() + flagsSVG();
  s += rangeShadeSVG(reach, t && t.sel && (G.units.find(u => u.id === t.sel) || {}).cell) + dangerSVG(p);
  s += `<g pointer-events="none">${hl}</g>` + riversSVG(p);
  // the mist parting around a land that has just been explored
  rising.forEach((f, k) => {
    const { x, y } = cellPx(k);
    s += `<g transform="translate(${f1(x)},${f1(y)})" pointer-events="none" filter="url(#tqMistBlur)">` + [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
      const a = (i * 45 + 20) * Math.PI / 180;
      return `<ellipse class="burst" style="${fxDelay(f)};--bx:${f1(Math.cos(a) * S * 0.9)}px;--by:${f1(Math.sin(a) * S * 0.75)}px" cx="${f1(Math.cos(a) * S * 0.18)}" cy="${f1(Math.sin(a) * S * 0.15)}" rx="${f1(S * 0.6)}" ry="${f1(S * 0.42)}" fill="${i % 2 ? '#e8eef0' : '#fbfdfd'}"/>`;
    }).join('') + '</g>';
  });
  s += volcanoFX() + craterPulseSVG() + gardenTreeSVG() + rumbleSVG();
  // links
  // a new bridge is laid plank by plank from one bank to the other
  if (ui.linkG !== G) { ui.linkG = G; ui.linkSeen = new Set(G.links.map(l => l.key)); }
  G.links.forEach(l => {
    if (!ui.linkSeen.has(l.key)) fxAdd('bridge', { key: l.key }, 1900);
    s += bridgeSVG(l.key, l.mat, false, bridgeDur(l), fxActive('bridge').find(f => f.key === l.key));
  });
  ui.linkSeen = new Set(G.links.map(l => l.key));
  s += closedWaterSVG() + shipWaterSVG(t && t.sel && G.phase === 'conquer' && !G.gameOver ? G.units.find(u => u.id === t.sel) : null);
  if (ui.hoverOpt && ui.hoverOpt.type === 'bridge') s += bridgeSVG(ui.hoverOpt.key, ui.hoverMat || 'wood', true);
  // score preview at the hovered building spot (drawn last, above the pieces)
  ui.spotPrev = '';
  if (ui.hoverOpt && ui.hoverOpt.type && ui.hoverOpt.type !== 'bridge' && !G.gameOver) {
    const txt = previewText(buildPreview(p, ui.hoverOpt));
    if (txt) {
      const pts = ui.hoverOpt.cells.map(cellPx); const x = pts.reduce((a, q) => a + q.x, 0) / pts.length, y = pts.reduce((a, q) => a + q.y, 0) / pts.length - S * 0.75;
      const w = txt.length * 6.4 + 20;
      ui.spotPrev = `<g class="spotprev" pointer-events="none" transform="translate(${f1(x)},${f1(y)})"><rect x="${f1(-w / 2)}" y="-14" width="${f1(w)}" height="26" rx="13" fill="#fff8e0" stroke="#8a5a0a" stroke-width="1.5"/><text y="4" font-size="12.5" font-weight="700" fill="#3b2a10" text-anchor="middle">${esc(txt)}</text></g>`;
    }
  }
  // buildings: the same shapes as on the player board, in the owner's colour
  let dropC = '', site = null;
  const piece = (type, x, y, col, R, title) => `<g transform="translate(${f1(x)},${f1(y)})" class="bpiece"><title>${title}</title>${site ? buildSite(type, col, site, R) : `<g class="pcin${dropC}">${buildingPiece(type, col, R)}</g>`}</g>`;
  const building = fxActive('build');
  // a Camp scores only with an Explorer, a Harbor only with a Ship: the first ones built are the staffed ones
  const staffed = new Set();
  G.players.forEach(q => [['camp', 'explorer'], ['harbor', 'ship']].forEach(([bt, ut]) => buildingsOf(q, bt).slice().sort((a, b) => a.id - b.id).slice(0, countOf(q, ut)).forEach(b => staffed.add(b.id))));
  G.buildings.forEach(b => {
    dropC = dropClass('b' + b.id);
    // a new building is raised on the spot step by step (not the pieces placed when the expedition starts)
    if (dropC && ui.builtOnce) { fxAdd('build', { id: b.id }, 2000); dropC = ''; if (WONDERS.includes(b.type)) { fxAdd('wonder', { id: b.id }, 3400); setTimeout(() => wonderReveal(b), 0); } }
    const wfx = fxActive('wonder').find(f => f.id === b.id);
    if (wfx && b.loc.kind === 'center') { const { x, y } = cellPx(b.loc.cell); s += `<g transform="translate(${f1(x)},${f1(y - S * 0.2)})" pointer-events="none"><g class="rays" style="${fxDelay(wfx)}">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M-5,0 L0,-${f1(S * 1.5)} L5,0Z" fill="#fff2a8"/>`).join('')}</g></g>`; }
    site = building.find(f => f.id === b.id) || (fxActive('build').find(f => f.id === b.id)) || null;
    const col = pcol(b.owner); const B = BOARD[b.type]; const who = esc(G.players[b.owner].name);
    if (b.loc.kind === 'center') {
      const { x, y } = cellPx(b.loc.cell);
      const idle = b.type === 'camp' && !staffed.has(b.id);
      s += (idle ? '<g class="unstaffed">' : '') + piece(b.type, x, y, col, S * (b.type === 'camp' ? 0.27 : 0.36), `${who}: ${b.base ? 'base camp' : B.name}${idle ? ' – not scoring: needs an Explorer' : ''}`) + (idle ? `<g transform="translate(${f1(x + S * 0.2)},${f1(y - S * 0.28)})">${idleBadge('Needs an Explorer to score')}</g></g>` : ''); // camps are the small, common piece; wonders and forges stand tall
      if (b.type === 'camp' && !idle && !b.base) s += `<g pointer-events="none" transform="translate(${f1(x - S * 0.22)},${f1(y + S * 0.12)})"><ellipse rx="4" ry="1.6" fill="#3b2814"/><path class="fire" style="${liveDelay(0.9, hash01('b' + b.id))}" d="M-2.5,0 Q-3,-4 0,-7 Q3,-4 2.5,0Z" fill="#ff9a2a"/></g>`;
      s += growSVG(b, x, y, col);
      if (b.type === 'forge') s += `<g pointer-events="none" transform="translate(${f1(x + S * 0.08)},${f1(y - S * 0.42)})">${[0, 1, 2].map(i => `<circle class="smoke" style="${liveDelay(3.6, i / 3)}" r="4" fill="#d8d2c8"/>`).join('')}</g>`;
      if (b.type === 'camp' && G.season === 3 && !G.gameOver) s += `<circle pointer-events="none" class="window" cx="${f1(x + 2)}" cy="${f1(y - S * 0.05)}" r="3" fill="#ffd76a"/>`;
      if (b.base) s += `<g transform="translate(${f1(x + S * 0.2)},${f1(y - S * 0.62)})" pointer-events="none"><line x1="0" y1="4" x2="0" y2="30" stroke="#3b2a14" stroke-width="1.6"/><g transform="translate(1,0) scale(0.62)">${crestG(G.players[b.owner])}</g></g>`; // the expedition's banner over its Base Camp
    } else if (b.loc.kind === 'harbor') {
      const { x, y } = cellPx(b.loc.cell); const cell = G.cells[b.loc.cell];
      const j = b.loc.spot !== undefined ? b.loc.spot : harborsAt(b.loc.cell).indexOf(b);
      const d = harborDock(cell.def, cell.rot, j);
      const idle = !staffed.has(b.id);
      s += (idle ? '<g class="unstaffed">' : '') + piece('harbor', x + d.x, y + d.y, col, S * 0.21, `${who}: Harbor${idle ? ' – not scoring: needs a Ship' : ''}`) + (idle ? `<g transform="translate(${f1(x + d.x + S * 0.16)},${f1(y + d.y - S * 0.22)})">${idleBadge('Needs a Ship to score')}</g></g>` : `<g pointer-events="none" transform="translate(${f1(x + d.x * 1.12)},${f1(y + d.y * 1.12 + 6)})"><path d="M-6,0 L6,0 L4,3 L-4,3Z" fill="#7a4a22" stroke="#3b2814" stroke-width=".8"/><line x1="-1" y1="1" x2="5" y2="-3" stroke="#3b2814" stroke-width=".8"/></g>`);
    } else if (b.loc.kind === 'edge') {
      const [a, c] = b.loc.key.split('|'); const A = cellPx(a), C = cellPx(c);
      s += piece(b.type, (A.x + C.x) / 2, (A.y + C.y) / 2, col, S * 0.26, `${who}: ${B.name}`);
    } else if (b.loc.kind === 'vertex') {
      const cs = b.loc.key.split('|').map(cellPx);
      s += piece('market', (cs[0].x + cs[1].x + cs[2].x) / 3, (cs[0].y + cs[1].y + cs[2].y) / 3, col, S * 0.27, `${who}: Market`);
    }
  });
  ui.builtOnce = true;
  // units: explorers above the centre, ships in the water (bay) they sail in
  if (ui.uposG !== G) { ui.uposG = G; ui.upos = {}; }
  const moving = fxActive('move'); const upos = {};
  const byCell = {};
  G.units.forEach(u => { (byCell[u.cell] = byCell[u.cell] || []).push(u); });
  Object.entries(byCell).forEach(([k, us]) => {
    const { x, y } = cellPx(k); const cell = G.cells[k];
    const ex = us.filter(u => u.type === 'explorer'); const shipSlots = {};
    us.forEach(u => {
      const sel = t && t.sel === u.id; const moved = t && t.moved.includes(u.id) && u.owner === p.id;
      let px, py;
      if (u.type === 'explorer') { px = x + (ex.indexOf(u) - (ex.length - 1) / 2) * 16; py = y + S * 0.42; } // explorers stand in front of the centre building
      else {
        const run = shipRun(u); const slot = shipSlots[run] = (shipSlots[run] || 0) + 1;
        // a ship floats in front of its harbor when launched, otherwise in the open part of its water, away from bridged edges
        const all = cellRuns(cell)[run] || [0]; const free = all.filter(i => { const nk = nbKey(k, i); return !(G.cells[nk] && linkAt(edgeKey(k, nk))); });
        const w = u.hb !== undefined ? waterAt(cell.def, cell.rot, u.hb + (slot - 1) * 14) : waterPoint(cell.def, cell.rot, free.length ? free : all, slot - 1); px = x + w.x; py = y + w.y;
      }
      // a unit that changed place walks (explorer) or sails (ship) there from where it stood
      const prev = ui.upos[u.id]; upos[u.id] = { x: px, y: py };
      if (prev && Math.hypot(prev.x - px, prev.y - py) > 1.5 && !moving.some(f => f.id === u.id && f.tx === px && f.ty === py)) {
        const far = Math.hypot(prev.x - px, prev.y - py) > 25;
        const f = { id: u.id, dx: prev.x - px, dy: prev.y - py, tx: px, ty: py, ship: u.type === 'ship', far };
        // follow the real route, land by land (explorers) or water by water (ships), never a straight line across the map
        const lm = G.lastMove; const path = lm && lm.id === u.id && lm.path && lm.path.length > 2 && lm.path[lm.path.length - 1].k === u.cell ? lm.path : null;
        if (path) {
          const at = w => { if (w.sea) { const c = cellPx(w.sea); return c; } const c = cellPx(w.k); if (u.type === 'explorer') return { x: c.x, y: c.y + S * 0.42 }; const wc = G.cells[w.k]; const wp = waterPoint(wc.def, wc.rot, cellRuns(wc)[w.run] || [0], 0); return { x: c.x + wp.x, y: c.y + wp.y }; };
          f.pts = path.map((w, i) => i === 0 ? { x: f.dx, y: f.dy } : i === path.length - 1 ? { x: 0, y: 0 } : (q => ({ x: q.x - px, y: q.y - py }))(at(w)));
          f.name = 'tqRoute' + u.id + '_' + Math.floor(Math.random() * 1e6);
        }
        fxAdd('move', f, f.pts ? (f.pts.length - 1) * (f.ship ? 650 : 480) : far ? (f.ship ? 1300 : 1000) : 350); moving.push(...fxActive('move').filter(x => x.id === u.id).slice(-1));
      }
      const mv = moving.filter(f => f.id === u.id && f.tx === px && f.ty === py).slice(-1)[0];
      const dropU = dropClass('u' + u.id); if (dropU && ui.builtOnce) fxAdd('land', { id: u.id }, 1300);
      const landF = fxActive('land').find(f => f.id === u.id);
      // pieces on the map always look as they do on the player board (user, 2026-12-18): no furled sails, no lanterns
      const body = unitSprite(u.type, pcol(u.owner), sel);
      const lamp = '';
      const sprite = (landF ? `<ellipse class="dust" style="${fxDelay(landF)}" cy="8" rx="16" ry="5" fill="#c9a878"/>` : '') + `<g class="pcin${dropU}">${u.type === 'explorer' ? `<g class="look"><g class="idle" style="${liveDelay(2.6, hash01('u' + u.id))}">${body}${lamp}</g></g>` : body}</g>`;
      s += `<g data-unit="${u.id}" class="unit${sel ? ' sel' : ''}${moved ? ' moved' : ''}${retPick(u) ? ' retpick' : ''}" transform="translate(${px.toFixed(1)},${py.toFixed(1)})">`;
      if (mv) {
        const st = `--dx:${f1(mv.dx)}px;--dy:${f1(mv.dy)}px;${fxDelay(mv)}`;
        const oy = mv.ship ? 6 : 12;
        const trail = mv.pts ? `<path d="M${mv.pts.map(q => `${f1(q.x)},${f1(q.y + oy)}`).join(' L')}" class="${mv.ship ? 'wake' : 'steps'}" style="${fxDelay(mv)};animation-duration:${mv.dur}ms"/>`
          : mv.far ? `<path d="M${f1(mv.dx)},${f1(mv.dy + oy)} L0,${oy}" class="${mv.ship ? 'wake' : 'steps'}" style="${fxDelay(mv)}"/>` : '';
        // a route of several steps: its own keyframes, one equal stretch per land or water passed
        const route = mv.pts ? `<style>@keyframes ${mv.name} { ${mv.pts.map((q, i) => `${f1(100 * i / (mv.pts.length - 1))}% { transform:translate(${f1(q.x)}px,${f1(q.y)}px); }`).join(' ')} }</style>` : '';
        const anim = mv.pts ? `;animation:${mv.name} ${mv.dur}ms ease-in-out both;${fxDelay(mv)}` : '';
        s += `${trail}${route}<g class="mv${mv.far ? (mv.ship ? ' sail' : ' walk') : ''}" style="${st}${anim}"><g class="bob" style="${fxDelay(mv)}${mv.pts ? `;animation-iteration-count:${Math.max(2, Math.round(mv.dur / (mv.ship ? 650 : 200)))}` : ''}">${sprite}</g></g>`;
      } else s += (u.type === 'ship' ? `<ellipse class="ripple" style="${liveDelay(3, hash01('u' + u.id))}" cx="0" cy="5" rx="12" ry="4"/>` : '') + sprite;
      s += `</g>`;
    });
  });
  ui.upos = upos;
  s += clashSVG() + treasureSVG();
  // ghost preview
  if (!G.gameOver && G.phase === 'explore' && t.draw && ui.hover && !G.cells[ui.hover] && inMap(ui.hover)) {
    const { x, y } = cellPx(ui.hover); const ok = valid.has(ui.hover);
    s += `<g transform="translate(${x},${y})" opacity="${ok ? 0.92 : 0.45}" pointer-events="none">${tileArt(t.draw, t.rot, { tr: TILES[t.draw].tr })}<polygon points="${hexPts()}" fill="none" stroke="${ok ? '#19c419' : '#e33'}" stroke-width="3"/></g>`;
  }
  s += gardenCounterSVG() + ghostSVG(p, ui.hoverOpt) + (ui.spotPrev || '');
  s += `</g>`;
  svg.innerHTML = s;
}

// ---------- header / players ----------
function renderHeader() {
  $('#yearbox').innerHTML = `Year <b>${G.year}</b>` + SEASONS.map((n, i) => `<span class="season${i === G.season ? ' on' : ''}" title="${n}">${SEASON_ICON[i]} ${i === G.season ? n : ''}</span>`).join('');
  $('#eventbox').innerHTML = yearEventIds().map(id => `<button class="chip ev-${evGroup(id)}" onclick="showEvent(${id})" title="${esc(EVENTS[id].text)}">📜 ${esc(EVENTS[id].name)}</button>`).join('');
  $('#bagbox').innerHTML = `🎒 ${G.bag.length} tiles${G.gardenApples !== undefined ? ` <span title="Golden apples waiting on the tree of the Garden of Hesperia (${APPLES_TOTAL - (G.applesGrown || 0)} more will grow)">· 🍏 ${G.gardenApples} on the tree</span>` : ''}`;
  const me = cur();
  $('#players').innerHTML = G.order.concat(G.players.filter(q => q.out).map(q => q.id)).map((pid, i) => {
    const p = G.players[pid]; const isCur = pid === me.id && !G.gameOver;
    if (p.out) return `<div class="pchip out" style="--pc:${pcol(pid)}" onclick="showPlayer(${pid})" title="Knocked out – lost every building"><div class="pname">💀 ${esc(p.name)}</div><div class="pstats">out of the game</div></div>`;
    return `<div class="pchip${isCur ? ' cur' : ''}" style="--pc:${pcol(pid)}" onclick="showPlayer(${pid})" title="Click for details">
      <div class="pname" title="${p.bot ? (p.style === 'apples' ? 'Bot – hunts the golden apples of the Garden of Hesperia and attacks its rivals' : 'Bot – builder') : ''}">${p.bot ? (p.style === 'apples' ? '🤖🍏 ' : '🤖 ') : ''}${crestSVG(p, 15)} ${esc(p.name)}</div>
      <div class="pstats">⭐${p.pp + buildingPP(p)}${G.gameOver ? '' : ` <span class="pexp" title="${esc(expectTitle(p))}">(~${expectScore(p)})</span>`} 🍏${p.apples} ⚔️${p.conquest} 🃏${p.decrees.length}</div></div>`;
  }).join('');
}

// ---------- side panel ----------
function resBar(p) {
  const cap = capacity(p);
  return `<div class="resbar">${RES.map(r => `<div class="res" title="${RES_NAME[r]} (max ${cap})"><span class="ri">${RES_ICON[r]}</span><b>${p.res[r]}</b><small>/${cap}</small></div>`).join('')}</div>`;
}
function btn(label, onclick, opts = {}) {
  return `<button class="${opts.cls || ''}" onclick="${onclick}" ${opts.disabled ? 'disabled' : ''} ${opts.title ? `title="${esc(opts.title)}"` : ''} ${opts.attrs || ''}>${label}</button>`;
}

function renderSide() {
  const p = cur(); const t = G.turn;
  let s = '';
  if (G.gameOver) { $('#side').innerHTML = finalHTML() + logHTML(); return; }
  s += retBanner();
  s += `<div class="turnhead" style="--pc:${pcol(p.id)}"><div>${crestSVG(p, 24)} <b>${esc(p.name)}</b>'s expedition</div></div>`;
  s += `<div class="phases">${PHASES.map(ph => `<div class="ph${ph === G.phase ? ' on' : ''}${PHASES.indexOf(ph) < PHASES.indexOf(G.phase) ? ' done' : ''}">${PHASE_LABEL[ph]}</div>`).join('')}</div>`;
  s += resBar(p);
  s += `<div class="phasebox">${phaseHTML(p, t)}</div>`;
  s += `<button class="boardbtn" onclick="ui.showBoard=!ui.showBoard;render()">📋 ${ui.showBoard ? 'Hide' : 'Show'} player board (under the map)</button>`;
  s += cardsHTML(p);
  s += logHTML();
  $('#side').innerHTML = s;
}

function phaseHTML(p, t) {
  let s = '';
  if (G.phase === 'collect') {
    if (!t.collected) {
      const pr = collectPreview(p);
      s += `<p class="hint">Collect resources from the territories you control.</p><ul class="mini">${pr.lines.map(l => `<li>${l}</li>`).join('') || '<li>Nothing to collect.</li>'}${pr.pickers ? `<li>🍏 Garden of Hesperia: +${pr.apples} golden apple${pr.apples === 1 ? '' : 's'} to your basket${pr.apples < pr.pickers ? ` <small>(only ${G.gardenApples} waiting on the tree)</small>` : ''}</li>` : ''}</ul>`;
      s += `<div class="total">Total: <b>${costStr(pr.tot)}</b></div>`;
      s += btn('🧺 Collect', 'act(collectAct)', { cls: 'primary' });
    } else {
      const r = t.collectReport;
      s += `<p>Collected <b>${costStr(r.tot)}</b>${r.apples ? ` and 🍏×${r.apples}` : ''}.${resSum(r.lost) ? ` <span class="warn">Storage full – lost ${costStr(r.lost)}.</span>` : ''}</p>`;
      if (t.tradesLeft > 0) {
        s += `<div class="trade"><b>🏪 Market exchange</b> (${t.tradesLeft} left)<br>Give <select id="tgive">${RES.map(r => `<option value="${r}">${MARKET_RATE[r]}${RES_ICON[r]} ${RES_NAME[r]}</option>`).join('')}</select>
          for <select id="trecv">${RES.map(r => `<option value="${r}" ${r === 'm' ? 'selected' : ''}>${MARKET_RATE[r] + (hasSkill(p, 8) ? 1 : 0)}${RES_ICON[r]} ${RES_NAME[r]}</option>`).join('')}</select>
          ${btn('Trade', "act(()=>marketTrade($('#tgive').value,$('#trecv').value))")}</div>`;
      }
      s += btn('Next: II. Explore ▶', 'act(nextPhase)', { cls: 'primary' });
    }
  } else if (G.phase === 'explore') {
    if (t.draw) {
      const pl = placements(p, t.draw);
      const tileSvg = `<svg viewBox="-60 -56 120 112" width="132" height="122">${tileArt(t.draw, t.rot, { tr: TILES[t.draw].tr })}<polygon points="${hexPts()}" fill="none" stroke="#333"/></svg>`;
      if (t.noFit) {
        const marker = p.markers.length ? p.markers[0] : -10;
        s += `<div class="drawn">${tileSvg}<div><p class="warn"><b>This land does not fit</b> next to any of your Explorers or Ships${unitsOf(p).length ? ' in any rotation' : ' (you have none on the map)'}.</p>
          <p class="hint">It goes to your player board as a Distant Discovery, covered by the <b>${marker}</b> spyglass marker (−${-marker} prestige at the end unless you explore it later).</p>
          ${btn(`🔭 Keep as Distant Discovery (${marker})`, 'act(storeDistant)', { cls: 'primary' })}${canSea(p) ? `<p class="hint">Sailors: or return this land to the box and chart <b>open sea</b> here instead (${G.oceanLeft} open-sea tiles left).</p>${btn('🌊 Open sea instead', 'act(seaDraw)')}` : ''}</div></div>`;
      } else {
        s += `<div class="drawn">${tileSvg}
        <div>${btn('⟲', 'act(()=>rotateDraw(-1))', { title: 'Rotate left (Q)' })} ${btn('⟳', 'act(()=>rotateDraw(1))', { title: 'Rotate right (E / R)' })}
        <p class="hint">${pl.some(x => x.rot === t.rot) ? 'Click a <span class="g">green</span> hex on the map to place the land.' : 'No fit in this rotation – rotate (dashed hexes fit other rotations).'}</p>
        ${t.source !== 'distant' ? `<p class="hint">Or keep it for later as a Distant Discovery, under the <b>${p.markers.length ? p.markers[0] : -10}</b> spyglass marker.</p>${btn(`🔭 Keep for later (${p.markers.length ? p.markers[0] : -10})`, 'act(storeDistant)')}` : ''}${canSea(p) ? `<p class="hint">Sailors: or return this land to the box and chart <b>open sea</b> here instead (${G.oceanLeft} open-sea tiles left).</p>${btn('🌊 Open sea instead', 'act(seaDraw)')}` : ''}${t.source === 'sea' ? '<p class="hint">🌊 Open sea: place it next to one of your Explorers or Ships.</p>' : ''}</div></div>`;
      }
    } else if (!t.explored) {
      const noUnits = !unitsOf(p).length;
      s += `<p class="hint">Draw a random land from the bag and place it next to one of your Explorers or Ships – touching edges must match (🌊 ocean / 🌲 forest / ⛰️ mountain), and edges facing the sea around the map must be ocean. If it can't be placed it becomes a Distant Discovery.</p>`;
      s += btn(`🎒 Draw a land (${G.bag.length} left)`, 'act(drawTile)', { cls: 'primary', disabled: !G.bag.length, title: G.bag.length ? 'Draw a land from the bag' : 'The bag of lands is empty.' });
      if (noUnits) s += `<p class="warn">You have no Explorers or Ships on the map, so the land you draw becomes a Distant Discovery. Recruit an explorer in the Conquer phase.</p>`;
      if (p.distant.length) {
        s += `<div class="sub"><b>🔭 Distant exploration</b> – pay the spyglass cost to place one of your stored lands:</div><div class="distlist">`;
        p.distant.forEach((d, i) => {
          const cost = effectiveCost(p, MARKER_COST[String(d.marker)], 'distant'); const can = placements(p, d.def).length > 0;
          s += `<div class="dist"><svg viewBox="-60 -56 120 112" width="58" height="54">${tileArt(d.def, 0, { tr: TILES[d.def].tr })}</svg><div>${d.marker} ⭐<br>${btn(costStr(cost), `act(()=>startDistant(${i}))`, { disabled: !can || !canPay(p, cost, 'distant'), title: can ? 'Explore this land' : 'Cannot be placed yet' })}</div></div>`;
        });
        s += `</div>`;
      }
      if (!G.bag.length) s += btn('Bag is empty – continue ▶', 'act(()=>{G.turn.explored=true;return nextPhase();})');
    } else {
      const le = t.lastExplore;
      if (le) s += `<div class="drawn"><svg viewBox="-60 -56 120 112" width="96" height="88">${tileArt(le.def, le.result === 'placed' ? le.rot : 0, { tr: TILES[le.def].tr })}<polygon points="${hexPts()}" fill="none" stroke="#333"/></svg><p>${le.result === 'placed' ? '✅ Land explored and placed on the map.' : `🔭 Land kept as a Distant Discovery (${le.marker}).`}</p></div>`;
      else s += `<p>Exploration done.</p>`;
      s += btn('Next: III. Conquer ▶', 'act(nextPhase)', { cls: 'primary' });
    }
  } else if (G.phase === 'conquer') {
    s += `<p class="hint">Click one of your units on the map (or below), then a <span class="y">yellow</span> hex to move. Explorers walk over forests/mountains and bridges (roads = forest edges and bridges); ships sail only through connected water – out of their bay through an ocean edge. Treasures are picked up on arrival.</p>`;
    const us = unitsOf(p);
    s += `<div class="units">${us.map(u => {
      const moved = t.moved.includes(u.id); const b = moveBudget(p, u);
      return `<button class="unitbtn${t.sel === u.id ? ' on' : ''}" ${moved ? 'disabled title="Already moved this turn"' : ''} onclick="selectUnit(${u.id})" onmouseenter="hoverCells(['${u.cell}'])" onmouseleave="hoverCells(null)">${u.type === 'ship' ? '⛵' : '🚶'} ${moved ? 'done' : `move ${b.base}${b.road ? `+${b.road}🛤️` : ''}`}</button>`;
    }).join('') || '<i>No units on the map.</i>'}</div>`;
    ['explorer', 'ship'].forEach(type => {
      const err = canDeploy(p, type); const cost = countOf(p, type) < BOARD[type].max ? deployCost(p, type) : null;
      s += btn(`${BOARD[type].icon} ${type === 'ship' ? 'Launch' : 'Recruit'} ${BOARD[type].name}${cost ? ' (' + costStr(cost) + ')' : ''}`, `startDeploy('${type}')`, { disabled: !!err, title: err || 'Place it on one of your ' + (type === 'explorer' ? 'camps' : 'harbors'), cls: t.deploy === type ? 'on' : '' });
    });
    if (t.deploy) s += `<p class="hint">Click a <span class="b">blue</span> highlighted ${t.deploy === 'explorer' ? 'camp' : 'harbor'} to place the ${t.deploy}.</p>`;
    const cf = conflicts(p);
    if (cf.length) {
      s += `<div class="sub"><b>⚔️ Conflicts</b> – each of your Explorers or Ships may conquer one enemy piece on its land. Explorers and Ships guard the buildings on their land.</div>`;
      cf.forEach(c => {
        const cost = conquerCost(p, c); const owner = G.players[c.obj.owner]; const free = attackersFor(p, c).length > 0;
        const guards = guardsOf(c); const name = BOARD[c.obj.type].name;
        let act;
        if (guards.length) act = `<small title="conquer the defenders first">🛡️ guarded by ${guards.map(u => BOARD[u.type].name).join(' + ')}</small>`;
        else if (!free) act = '<small title="each Explorer or Ship conquers only one piece per turn">your unit there has already fought</small>';
        else {
          const r = resolveConquest(p, c, true);
          const res = r.why ? `${r.gainPP ? `+${r.gainPP}⭐ ` : ""}⚔️⚔️ (${r.why})` : `your ${name} here${r.gainPP ? ` +${r.gainPP}⭐` : ''} ⚔️`;
          act = btn('Conquer ' + costStr(cost), `act(()=>conquerAct(${c.obj.id}))`, { disabled: !canPay(p, cost, 'destroy'), title: canPay(p, cost, 'destroy') ? `${owner.name} loses ${r.lost}⭐` : needsText(p, cost) }) + `<small class="cres">→ ${esc(res)}${r.lost ? ` · ${esc(owner.name)} −${r.lost}⭐` : ''}</small>`;
        }
        s += `<div class="row conq" onmouseenter="hoverCells(${esc(JSON.stringify(c.kind === 'unit' ? [c.obj.cell] : locCells(c.obj.loc)))})" onmouseleave="hoverCells(null)"><span style="color:${pcol(owner.id)}">■</span> ${esc(owner.name)}'s ${name} ${act}</div>`;
      });
    }
    s += btn('Next: IV. Build ▶', 'act(nextPhase)', { cls: 'primary' });
  } else if (G.phase === 'build') {
    const opts = buildOptions(p);
    s += `<p class="hint">Build on lands where your Explorers or Ships stand. Hover an option to see it on the map.</p>`;
    if (p.freeBuild > 0) s += `<label class="free"><input type="checkbox" id="usefree" ${ui.useFree ? 'checked' : ''} onchange="ui.useFree=this.checked;render()"> 👑 Royal Help: next building is free (${p.freeBuild})</label>`;
    const groups = {};
    opts.forEach(o => { (groups[o.type] = groups[o.type] || []).push(o); });
    const order = ['camp', 'harbor', 'sawmill', 'quarry', 'forge', 'market', 'lighthouse', 'temple', 'monument', 'bridge'];
    let any = false;
    order.forEach(type => {
      const list = groups[type]; if (!list) return; any = true;
      if (type === 'bridge') {
        list.forEach((o, i) => {
          s += `<div class="row bopt" onmouseenter="hoverOpt('${o.id}')" onmouseleave="hoverOpt(null)">🌉 Bridge #${i + 1}<div class="bmats">${BRIDGE_MATS.map(m => { const B = BRIDGES[m], c = bridgeCost(p, m); return `<span onmouseenter="ui.hoverMat='${m}';hoverOpt('${o.id}')" title="${B.name} bridge: +${B.pp} prestige, lasts ${B.dur} crossing${B.dur === 1 ? '' : 's'}">${btn(`${B.name} ${costStr(c)}<small>+${B.pp}⭐ · lasts ${B.dur}×</small>`, `act(()=>build('${o.id}','${m}'))`, { disabled: !canPay(p, c, 'link'), title: canPay(p, c, 'link') ? `Build a ${B.name.toLowerCase()} bridge` : needsText(p, c) })}</span>`; }).join('')}</div></div>`;
        });
      } else {
        list.forEach((o, i) => {
          const chk = buildCheck(p, o, ui.useFree && p.freeBuild > 0);
          const n = countOf(p, type); const gainPP = (BOARD[type].pp || [])[n] || 0; const pair = PAIRED[type];
          const ppTxt = gainPP ? ` <small title="${pair ? `counts while a ${BOARD[pair].name} is on the map too` : 'immediate prestige'}">+${gainPP}⭐${pair && countOf(p, pair) <= n ? ' with ' + BOARD[pair].icon : ''}</small>` : '';
          s += `<div class="row bopt" onmouseenter="hoverOpt('${o.id}')" onmouseleave="hoverOpt(null)">${BOARD[type].icon} ${BOARD[type].name}${list.length > 1 ? ' #' + (i + 1) : ''}${ppTxt} ${btn(chk.cost ? 'Build ' + costStr(chk.cost) : 'Build', `act(()=>build('${o.id}', ui.useFree?'free':null))`, { disabled: !!chk.err, title: chk.err || '' })}${(pv => pv ? `<div class="bprev">→ ${pv}</div>` : '')(previewText(buildPreview(p, o)))}</div>`;
        });
      }
    });
    if (!any) s += `<p><i>No building spots next to your units.</i></p>`;
    const dem = demolishOptions(p);
    if (dem.length) s += `<details><summary>🔨 Dismantle own buildings (refund)</summary>${dem.map(b => `<div class="row" onmouseenter="hoverCells(${JSON.stringify(locCells(b.loc)).replace(/"/g, "'")})" onmouseleave="hoverCells(null)">${BOARD[b.type].icon} ${BOARD[b.type].name} ${btn('Dismantle', `act(()=>demolish(${b.id}))`)}</div>`).join('')}</details>`;
    s += btn('Next: V. Feed ▶', 'act(nextPhase)', { cls: 'primary' });
  } else if (G.phase === 'feed') {
    s += `<ul class="mini">${(t.feedReport || []).map(l => `<li>${l}</li>`).join('')}</ul>`;
    s += btn('✅ End turn', 'act(nextPhase)', { cls: 'primary' });
  }
  return s;
}

// a small flag in a player's colour (public decrees)
function flagSVG(col, size = 14) {
  return `<svg class="flagic" viewBox="0 0 16 18" width="${size}" height="${size}" aria-hidden="true"><path d="M3,1 L3,17" stroke="#4a2a10" stroke-width="1.8" stroke-linecap="round"/><path d="M3.8,2 Q8,0 10,2.4 T15,2.6 L15,9.4 Q12,11.6 9.8,9.2 T3.8,9 Z" fill="${col}" stroke="rgba(0,0,0,.45)" stroke-width="0.8"/><path d="M4.5,3 Q7.5,1.8 9.5,3.4" stroke="rgba(255,255,255,.55)" stroke-width="0.9" fill="none"/></svg>`;
}
function cardsHTML(p) {
  let s = `<details class="cards" open><summary>🃏 Cards</summary>`;
  const m = metrics(p);
  s += `<div class="sub"><b>📜 Royal Decrees</b> (${flagSVG(pcol(p.id))} ${flagsLeft(p)} flags left)</div>`;
  const pubStatus = (owner, d, D) => {
    if (d.claimedBy === undefined) return '';
    const w = G.players[d.claimedBy];
    return `<div class="dstat ${d.claimedBy === owner.id ? 'won' : 'lost'}">✔ completed by <b style="color:${pcol(w.id)}">${esc(w.name)}</b> (+${D.pubWin}${d.claimedBy === owner.id ? '' : `; ${esc(owner.name)} ${D.pubLose}`})</div>`;
  };
  p.decrees.forEach(d => {
    if (!d.pub && !canSeeSecrets(p.id)) { s += `<div class="decree"><div><b>🔒 Secret decree</b></div><small>${p.bot ? `Hidden while ${esc(p.name)} (bot) plays.` : `Only ${esc(p.name)} can see it.`}</small></div>`; return; }
    const D = DECREES[d.id]; const { val, thr } = decreeProgress(D, m); const ok = val >= thr;
    const thumb = `<div class="dthumb">${cardThumb('decree', D.id)}${d.pub ? `<span class="dflag">${flagSVG(pcol(p.id), 20)}</span>` : ''}</div>`;
    s += `<div class="decree${d.pub ? ' pub' : ''}">${thumb}<div><b>${d.pub ? 'Public' : '🔒 Secret'} #${D.id}:</b> ${esc(D.goal)} ${d.pub && d.claimedBy !== undefined ? '' : `<span class="${ok ? 'ok' : 'no'}">(${val}/${thr})</span>`}</div>
      <small>${d.pub ? (d.claimedBy !== undefined ? '' : `Open to everyone: the first to complete it gains +${D.pubWin}; if that is not you, you lose ${-D.pubLose}. Nobody by the end: ${D.pubLose}.`) : `Secret: +${D.secWin}${D.extraPP ? ` (+${D.extraPP} per extra ${D.extraStep})` : ''}${DECREE_EXTRA_TEXT[D.id] ? ' (' + DECREE_EXTRA_TEXT[D.id] + ')' : ''} / else ${D.secLose}`}</small>${d.pub ? pubStatus(p, d, D) : ''}</div>`;
  });
  // the other players' public decrees: on the table for everyone, each with its owner's flag
  const others = G.players.filter(o => o.id !== p.id).flatMap(o => o.decrees.filter(d => d.pub).map(d => ({ o, d })));
  if (others.length) {
    s += `<div class="sub"><b>🚩 Public decrees of other players</b></div>`;
    others.forEach(({ o, d }) => {
      const D = DECREES[d.id]; const { val, thr } = decreeProgress(D, m); const ok = val >= thr;
      s += `<div class="decree pub other" style="--fc:${pcol(o.id)}"><div class="dthumb">${cardThumb('decree', D.id)}<span class="dflag">${flagSVG(pcol(o.id), 20)}</span></div><div><b style="color:${pcol(o.id)}">${esc(o.name)}'s</b> #${D.id}: ${esc(D.goal)} ${d.claimedBy === undefined ? `<span class="${ok ? 'ok' : 'no'}">(you: ${val}/${thr})</span>` : ''}</div>
        <small>${d.claimedBy === undefined ? `Complete it first: you gain +${D.pubWin} and ${esc(o.name)} loses ${-D.pubLose}.` : ''}</small>${pubStatus(o, d, D)}</div>`;
    });
  }
  s += `<div class="sub"><b>🎓 Skills</b></div>` + (p.skills.map(id => `<div class="skill" title="${esc(SKILLS[id].text)}">${cardThumb('skill', id)}<b>${SKILLS[id].name}</b> – ${esc(SKILLS[id].text)}</div>`).join('') || '<i class="small">Buy skills with conquering tokens.</i>');
  if (p === cur() && !G.gameOver && !p.bot) { const c = skillCost(p); s += `<div class="small">${btn(`🎓 Buy a skill – ${c} ⚔️ (you have ${p.conquest})`, 'act(()=>buySkill())', { cls: 'small', disabled: p.conquest < c || !G.decks.skill.length, title: 'Draw 2 skills and keep 1. Each skill you buy costs 1 token more: 2, 3, 4 …' })}</div>`; }
  s += `<div class="sub"><b>💰 Treasures</b></div>` + (p.treasures.length && !canSeeTreasures(p.id) ? hiddenTreasures(p) : p.treasures.map(tid => {
    const T = TREASURES[tid];
    return `<div class="treasure">${cardThumb('treasure', tid)}<b>${T.name}</b> – <small>${T.text}</small>${T.kind === 'gem' ? ' ' + btn(`Trade for ${T.value + (hasSkill(p, 20) ? 2 : 0)} MV`, `act(()=>tradeGem(${tid}))`, { cls: 'small' }) : ''}</div>`;
  }).join('') || '<i class="small">Move onto ★ tokens to discover treasures.</i>');
  if (hasSkill(p, 19)) {
    s += `<div class="sub"><b>🕵️ Spies report</b></div>` + G.players.filter(o => o.id !== p.id).map(o => `<div class="small"><b>${esc(o.name)}:</b> ${o.decrees.map(d => '#' + d.id + ' ' + DECREES[d.id].goal).join('; ')}</div>`).join('');
    const mine = p.decrees.filter(d => !d.pub);
    if (!p.spySwapped && p === cur() && mine.length) s += `<div class="small">Once per expedition: ${mine.map(d => btn(`Swap #${d.id}`, `act(()=>spySwap(${d.id}))`, { cls: 'small' })).join(' ')}</div>`;
  }
  return s + `</details>`;
}
function tradeGem(tid) {
  const p = cur(); const i = p.treasures.indexOf(tid); if (i < 0) return 'No gem.';
  p.treasures.splice(i, 1);
  const n = TREASURES[tid].value + (hasSkill(p, 20) ? 2 : 0);
  log(`💎 ${p.name} trades ${TREASURES[tid].name} for ${n} MV.`);
  queueMV(p, n, `${TREASURES[tid].name} traded`);
  return null;
}
function logHTML() {
  return `<details class="log" ${ui.showLog ? 'open' : ''} ontoggle="ui.showLog=this.open"><summary>📖 Chronicle</summary><div class="logbox">${G.log.slice(0, 80).map(l => `<div class="l ${l.cls}"><small>${l.t}</small> ${l.msg}</div>`).join('')}</div></details>`;
}
function finalHTML() {
  // one stacked bar per player: where their prestige came from (negatives to the left of zero); the tables stay below as the exact view
  // golden apples lead: the first segment of every bar, in gold (third value = colour)
  const CATS = [['Golden apples', r => r[7], 4], ['Prestige track', r => r[0], 1], ['Buildings', r => r[1], 2], ['Royal Decrees', r => r[3], 3], ['Treasures', r => r[4] + r[5], 5],
    ['Conquering tokens', r => r[6], 6], ['Pentagon bonuses', r => r[2], 7], ['Distant discoveries', r => r[8], 8], ['Resources', r => r[9] || 0, 9]];
  const parts = G.final.map(f => CATS.map(([n, fn, c]) => ({ n, i: c - 1, v: fn(f.rows.map(x => x[1])) })));
  const maxPos = Math.max(1, ...parts.map(ps => ps.filter(x => x.v > 0).reduce((a, x) => a + x.v, 0)));
  const maxNeg = Math.max(0, ...parts.map(ps => -ps.filter(x => x.v < 0).reduce((a, x) => a + x.v, 0)));
  const FIT = 0.84; // the longest positive bar fills this share of its side, leaving room for the total
  const negW = maxNeg ? (maxNeg / (maxNeg + maxPos / FIT)) * 100 : 0; // same prestige-per-pixel on both sides of zero
  const seg = (x, tot) => `<i style="width:${(Math.abs(x.v) / tot) * 100}%;background:var(--fs-${x.i + 1})" title="${esc(x.n)}: ${x.v}"></i>`;
  const legend = `<div class="flegend">${CATS.map(([n, , c]) => `<span><i style="background:var(--fs-${c})"></i>${n}</span>`).join('')}</div>`;
  const apl = G.final.map(f => G.players[f.pid]); const most = Math.max(...apl.map(p => p.apples)); const top = apl.filter(p => p.apples === most);
  const headline = `<div class="fapples"><b>🍏 ${most ? `${top.map(p => esc(p.name)).join(' and ')} picked the most golden apples: ${most}` : 'Nobody reached the Garden of Hesperia'}</b><small>${apl.reduce((a, p) => a + p.apples, 0)} golden apples picked in all</small></div>`;
  const bars = G.final.map((f, k) => {
    const ps = parts[k]; const pos = ps.filter(x => x.v > 0), neg = ps.filter(x => x.v < 0).reverse();
    return `<div class="frow"><div class="fname"><b>${k + 1}.</b> <span class="fdot" style="background:${pcol(f.pid)}"></span>${esc(G.players[f.pid].name)}${f.out ? ' 💀' : ''}<small class="fap">🍏${G.players[f.pid].apples}</small></div>
      <div class="fbar"><div class="fneg" style="width:${negW}%">${neg.map(x => seg(x, maxNeg)).join('')}</div><div class="fzero"></div><div class="fpos"><div class="fsegs" style="width:${(pos.reduce((a, x) => a + x.v, 0) / maxPos) * FIT * 100}%">${pos.map(x => seg(x, pos.reduce((a, y) => a + y.v, 0))).join('')}</div><b class="ftot">${f.total} ⭐</b></div></div></div>`;
  }).join('');
  const tables = G.final.map((f, i) => `<details class="fs" style="--pc:${pcol(f.pid)}"><summary><b>${i + 1}. ${esc(G.players[f.pid].name)}${f.out ? ' 💀 knocked out' : ''} – ${f.total} ⭐</b></summary><table>${f.rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table></details>`).join('');
  return `<div class="final"><h2>🏆 Expedition complete</h2>${podiumHTML()}<p>${esc(G.endReason || '')}</p><div class="fchart">${headline}${legend}${bars}</div>${taleHTML()}${tables}${btn('New expedition', 'showSetup()', { cls: 'primary' })}</div>`;
}

// ---------- modals ----------
// the podium: the top three crests on the steps, a laurel for the winner
function podiumHTML() {
  const top = G.final.slice(0, 3); if (top.length < 2) return '';
  const laurel = `<svg class="laurel" viewBox="0 0 60 30" width="62" height="31"><g fill="#d9a93a" stroke="#7a5208" stroke-width=".6">${[0, 1, 2, 3, 4].map(i => `<ellipse cx="${12 - i * 1.2}" cy="${22 - i * 4.2}" rx="4.2" ry="2" transform="rotate(${-50 + i * 14} ${12 - i * 1.2} ${22 - i * 4.2})"/><ellipse cx="${48 + i * 1.2}" cy="${22 - i * 4.2}" rx="4.2" ry="2" transform="rotate(${50 - i * 14} ${48 + i * 1.2} ${22 - i * 4.2})"/>`).join('')}</g></svg>`;
  const step = (f, place) => { const q = G.players[f.pid]; return `<div class="pod p${place}">${place === 1 ? laurel : ''}${crestSVG(q, place === 1 ? 52 : 40)}<div class="pn">${esc(q.name)}</div><div class="pblock" style="--pc:${pcol(q.id)}"><b>${place}</b><small>${f.total} ⭐</small></div></div>`; };
  return `<div class="podium">${top[1] ? step(top[1], 2) : ''}${step(top[0], 1)}${top[2] ? step(top[2], 3) : ''}</div>`;
}
// the tale of the expedition: the story of the game, year by year, told on a page of the explorers' journal
function taleHTML() {
  const T = G.tale || []; if (!T.length) return '';
  const years = [...new Set(T.map(x => x.y))].sort((a, b) => a - b);
  const body = years.map(y => {
    const items = T.filter(x => x.y === y);
    const head = items.find(x => x.year); const moments = items.filter(x => !x.year);
    // a long year: the great moments first, then at most two conquests and two treasures; seven lines, kept in time order
    const minor = x => / conquers /.test(x.t) ? 'c' : / unearths /.test(x.t) ? 't' : '';
    const pick = new Set(moments.filter(x => !minor(x)).slice(0, 7));
    ['c', 't'].forEach(m => moments.filter(x => minor(x) === m).slice(0, 2).forEach(x => { if (pick.size < 7) pick.add(x); }));
    const shown = moments.filter(x => pick.has(x));
    return `<div class="tyear"><h4>Year ${y}</h4>${head ? `<div class="tev">A year of ${head.year.map(id => `<i>${esc(EVENTS[id].name)}</i>`).join(', ')}.</div>` : ''}
      ${shown.map(x => `<div class="tline">${SEASON_ICON[x.s]} ${x.pid !== undefined && G.players[x.pid] ? crestSVG(G.players[x.pid], 14) + ' ' : ''}${esc(x.t)}</div>`).join('')}${moments.length > shown.length ? `<div class="tmore">… and ${moments.length - shown.length} more deeds.</div>` : ''}</div>`;
  }).join('');
  return `<details class="tale" open><summary>📜 The tale of the expedition</summary><div class="tbody">${body}</div></details>`;
}
function eventCardHTML(id) { return cardImg('event', id, 'big'); }
function showEvent(id) { if (yearEventIds().length) openModal(`<h2>Events of year ${G.year}</h2><div class="evrow">${yearEventIds().map(x => `<div class="${x === id ? 'evsel' : ''}">${eventCardHTML(x)}</div>`).join('')}</div><div class="mbtns">${btn('Close', 'closeModal()', { cls: 'primary' })}</div>`, 'wide'); }
// whose secret decrees the person at the screen may see: their own (or everyone's with Spies), never a bot's
// the score a player would end with if the expedition ended now: the track plus everything counted only at the end
// (another player's secret decrees stay hidden: their chip leaves those out)
function expectScore(p) {
  const key = [G.logN, G.phase, G.turnIdx, RES.map(r => p.res[r]).join(','), canSeeSecrets(p.id), canSeeTreasures(p.id), p.treasures.length].join('|');
  ui.expC = ui.expC || {}; const c = ui.expC[p.id]; if (c && c.key === key) return c.v;
  let v = computeScore(p).total;
  if (!canSeeSecrets(p.id)) { const m = metrics(p); p.decrees.forEach(d => { if (!d.pub) v -= decreeResult(p, d, m).pts; }); }
  if (!canSeeTreasures(p.id)) computeScore(p).rows.forEach(r => { if (r[0] === 'Gemstones' || r[0] === 'Treasure maps') v -= r[1]; });
  ui.expC[p.id] = { key, v }; return v;
}
function expectTitle(p) { return `If the expedition ended now: about ${expectScore(p)} prestige – the track plus buildings, pentagons, decrees, treasures, apples, tokens and leftover resources${canSeeSecrets(p.id) && canSeeTreasures(p.id) ? '' : ` (their ${canSeeSecrets(p.id) ? '' : 'secret decrees and '}treasures are hidden)`}.`; }
// another player's treasures are hidden (user, 2026-12-18): only their owner sees them; Spies do not reveal them
function canSeeTreasures(pid) {
  if (G.gameOver) return true;
  if (typeof NET !== 'undefined' && NET.on && NET.started) return netMySeat() === pid;
  const humans = G.players.filter(q => !q.bot);
  const viewer = !cur().bot ? cur() : humans.length === 1 ? humans[0] : null;
  return !!viewer && viewer.id === pid;
}
const hiddenTreasures = p => `<div class="treasure"><b>🔒 ${p.treasures.length} hidden treasure${p.treasures.length === 1 ? '' : 's'}</b> <small>Only ${esc(p.name)} can see them.</small></div>`;
function canSeeSecrets(pid) {
  if (G.gameOver) return true;
  if (typeof NET !== 'undefined' && NET.on && NET.started) { const me = netMySeat(); return me !== null && (pid === me || hasSkill(G.players[me], 19)); } // online: only your own
  const p = G.players[pid]; const humans = G.players.filter(q => !q.bot);
  const viewer = !cur().bot ? cur() : humans.length === 1 ? humans[0] : null; // a bot's turn: the lone human still watches
  if (!viewer) return false;
  return pid === viewer.id || hasSkill(viewer, 19); // Spies see every secret decree
}
function showPlayer(pid) {
  const p = G.players[pid]; const me = cur();
  const secretVisible = canSeeSecrets(pid);
  openModal(`<h2 style="color:${pcol(pid)}">${esc(p.name)}</h2>${boardHTML(p)}
    <div class="sub"><b>Decrees</b></div><div class="cgrid">${p.decrees.map(d => d.pub || secretVisible ? `<div class="hand">${cardImg('decree', d.id)}<div>${d.pub ? `${flagSVG(pcol(p.id))} Public${d.claimedBy !== undefined ? ` – completed by ${esc(G.players[d.claimedBy].name)}` : ''}` : '🔒 Secret'}</div></div>` : '<div class="hand cback">🔒 Secret decree</div>').join('') || '—'}</div>
    <div class="sub"><b>Skills</b></div><div class="cgrid">${p.skills.map(id => `<div class="hand">${cardImg('skill', id)}</div>`).join('') || '—'}</div>
    <div class="sub"><b>Treasures</b></div><div class="cgrid">${p.treasures.length && !canSeeTreasures(pid) ? hiddenTreasures(p) : p.treasures.map(t => `<div class="hand">${cardImg('treasure', t)}</div>`).join('') || '—'}</div>
    <div class="mbtns">${btn('Close', 'closeModal()', { cls: 'primary' })}</div>`, 'wide');
}
function openModal(html, cls) {
  if (typeof sndPlay === 'function') sndPlay('open');
  $('#modal').innerHTML = `<div class="mbox ${cls || ''}">${html}</div>`; $('#modal').classList.add('open');
  // a parchment scroll keeps its rollers and buttons in view: only the writing in between scrolls
  const box = $('#modal .mbox.scroll');
  if (box) { const body = document.createElement('div'); body.className = 'sbody'; [...box.children].forEach(c => { if (!c.matches('h2, .who, .mbtns')) body.appendChild(c); }); box.insertBefore(body, box.querySelector('.mbtns')); }
  fitBoards();
}
// a click outside a dialog (or Escape) closes it: a message or a turn hand-over is confirmed with its main button,
// a window you opened yourself is closed; a choice you still have to make stays open
function modalOutside() {
  const m = $('#modal'); if (!m.classList.contains('open')) return;
  if (!G || m.querySelector('.setup') && !G.players) return;
  if (typeof NET !== 'undefined' && NET.on && !NET.started) return; // the online lobby
  const it = G.pending && G.pending[0];
  if (it && it.t !== 'info') { const b = m.querySelector('.mbox'); if (b) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); } return; }
  if (it || G.handoff) { const ok = m.querySelector('.mbtns .primary'); if (ok) ok.click(); return; }
  closeModal(); render();
}
// shrink a player board to the width of its box (never enlarge), so it never needs sideways scrolling
function fitBoards() {
  document.querySelectorAll('.pboard').forEach(b => {
    b.style.zoom = 1; const box = b.parentElement; const w = box.clientWidth - 14;
    if (w > 0 && b.scrollWidth > w) b.style.zoom = (w / b.scrollWidth).toFixed(3);
  });
}
window.addEventListener('resize', () => fitBoards());
function closeModal() { $('#modal').classList.remove('open'); $('#modal').innerHTML = ''; }

let mvSel = null;
function renderPending() {
  if (G && typeof netMayAct === 'function' && !netMayAct()) return false; // online: that choice belongs to another player's screen
  if (!G || !G.pending.length) {
    if (G && G.handoff && !G.gameOver) {
      const p = cur();
      openModal(`<div class="handoff" style="--pc:${pcol(p.id)}">${sunMedal(pcol(p.id), G.turnIdx + 1)}<h2><span class="pcname">${esc(p.name)}</span>'s turn</h2><p>${SEASON_ICON[G.season]} ${SEASONS[G.season]} of year ${G.year}. Pass the device to <b>${esc(p.name)}</b>.</p>${btn('Begin turn ▶', 'G.handoff=false;closeModal();render()', { cls: 'primary' })}</div>`);
      return true;
    }
    return false;
  }
  const it = G.pending[0]; const who = it.pid !== undefined ? G.players[it.pid] : null;
  const head = who ? `<div class="who" style="--pc:${pcol(who.id)}">${esc(who.name)}</div>` : '';
  if (it.t === 'info') {
    const royal = /^👑/.test(it.title || '');
    openModal(`${head}${royal && 'winner' in it ? heraldHTML(it.winner) : ''}<h2>${esc(it.title)}</h2>${it.review ? yearReviewHTML(it.review) : it.html}<div class="mbtns">${btn('OK', 'resolvePending()', { cls: 'primary' })}</div>`, it.events ? 'wide' : royal || it.review ? 'scroll' : '');
    if (royal && 'winner' in it && typeof sndDrum === 'function') sndDrum();
  } else if (it.t === 'unitReturn') {
    closeModal(); return false; // chosen on the map: the pieces blink, like recruiting/launching in reverse
  } else if (it.t === 'seat') {
    const order = G.order.slice().reverse(), k = order.indexOf(who.id);
    openModal(`${head}<h2>Choose your start corner</h2><p class="hint">Every corner of the Unknown World holds a start land. The expeditions choose in reverse turn order – ${k === 0 ? 'you choose first, as the last to play' : 'the corners already taken are shown in their colours'}. Your base camp and first explorer go there; the corners nobody takes stay as neutral land anyone may use.</p>${seatMapSVG()}<p class="small">Map: radius ${G.radius} · ${G.bag.length} lands in the bag · ${seasonsFor(G.players.length)} seasons</p>`);
  } else if (it.t === 'mv') {
    if (!mvSel) mvSel = { f: 0, w: 0, s: 0, m: 0 };
    const q = mvQuarters(mvSel), goal = it.n * 4; const cap = capacity(who);
    openModal(`${head}<h2>Take ${it.n} MV (Market Value)</h2><p class="hint">${esc(it.why)}<br>1 MV = 4🐟 = 4🪵 = 2🪨 = 1🔩 – mix them as you like.</p>
      <div class="mvgrid">${RES.map(r => { const room = cap - who.res[r]; return `<div class="mv"><span>${RES_ICON[r]} ${RES_NAME[r]} <small>(${MARKET_RATE[r]} = 1 MV)</small></span><button onclick="mvAdj('${r}',-1)" ${mvSel[r] ? '' : 'disabled'}>−</button><b class="${mvSel[r] > room ? 'warn' : ''}" title="${mvSel[r] > room ? 'more than your storage holds' : ''}">${mvSel[r]}</b><button onclick="mvAdj('${r}',1)" ${q + MV_QUARTERS[r] > goal ? 'disabled' : ''}>+</button><button class="small" onclick="mvAdj('${r}',${MARKET_RATE[r]})" ${q + 4 > goal ? 'disabled' : ''}>+1 MV</button></div>`; }).join('')}</div>
      <p class="small">Storage holds ${cap} of each resource – anything above is lost.</p>
      <div class="mbtns">${btn(`Take ${mvText(q)} / ${it.n} MV`, 'resolveMV()', { cls: 'primary', disabled: q !== goal, title: q === goal ? '' : q < goal ? `Choose resources worth exactly ${it.n} MV first.` : `That is more than ${it.n} MV – take some back.` })}</div>`);
  } else if (it.t === 'decreePick') {
    openModal(`${head}<h2>Royal Decrees</h2><p class="hint">${esc(it.why)}. Decide now whether it is public or secret – it cannot be changed later.</p><div class="cpick">${it.options.map(id => decreeChoice(who, id, `resolvePick(${id},PUB)`)).join('')}</div>`, 'wide scroll');
  } else if (it.t === 'decreeSide') {
    openModal(`${head}<h2>A new Royal Decree</h2><p class="hint">${esc(it.why)}. Decide now whether it is public or secret – it cannot be changed later.</p><div class="cpick">${decreeChoice(who, it.id, 'resolveDecreeSide(PUB)')}</div>`, 'wide scroll');
  } else if (it.t === 'skillPick') {
    openModal(`${head}<h2>Choose a skill</h2><p class="hint">${esc(it.why)}</p><div class="cpick">${it.options.map(id => `<button class="cardbtn" onclick="resolvePick(${id})">${cardImg('skill', id)}</button>`).join('')}</div>`, 'wide');
  } else if (it.t === 'treasurePick') {
    openModal(`${head}<h2>Treasure Hunters</h2><p class="hint">${esc(it.why)}</p><div class="cpick">${it.options.map(id => `<button class="cardbtn" onclick="resolvePick(${id})">${cardImg('treasure', id)}</button>`).join('')}</div>`, 'wide');
  } else if (it.t === 'tilePick') {
    openModal(`${head}<h2>Historians</h2><p class="hint">${esc(it.why)}</p><div class="tilepick">${it.options.map((d, i) => `<svg viewBox="-60 -56 120 112" width="150" height="140" onclick="resolvePick(${i})" class="pick">${tileArt(d, 0, { tr: TILES[d].tr })}<polygon points="${hexPts()}" fill="none" stroke="#333"/></svg>`).join('')}</div>`);
  }
  return true;
}
function mvQuarters(c) { return RES.reduce((a, r) => a + (c[r] || 0) * MV_QUARTERS[r], 0); }
function mvText(q) { const w = Math.floor(q / 4), f = q % 4; return (w || !f ? w : '') + ['', '¼', '½', '¾'][f]; }
function mvAdj(r, d) { mvSel[r] = Math.max(0, mvSel[r] + d); renderPending(); }
function resolveMV() {
  const it = G.pending[0]; const p = G.players[it.pid];
  gain(p, mvSel); capRes(p); log(`${p.name} takes ${costStr(mvSel)} (${it.why}).`);
  mvSel = null; resolvePending();
}
// a decree card with the two ways to take it: public (reward now, fewer points) or secret (more points, bigger risk)
function decreeChoice(p, id, call) {
  const D = DECREES[id]; const can = flagsLeft(p) > 0;
  return `<div class="dchoice">${cardImg('decree', id)}<div class="dbtns">
    ${btn(`🚩 Public – take ${esc(resText(D.gain))} now`, call.replace('PUB', 'true'), { cls: 'primary', disabled: !can, title: can ? `Open to every player: whoever completes it first gains +${D.pubWin}; if someone else does, you lose ${-D.pubLose}. Nobody: ${D.pubLose} at the end.` : 'No flags left (3 public decrees)' })}
    ${btn(`🔒 Secret`, call.replace('PUB', 'false'), { title: `Scores +${D.secWin} / ${D.secLose} at the end` })}</div></div>`;
}
function resolveDecreeSide(pub) {
  const it = G.pending.shift(); const p = G.players[it.pid];
  takeDecree(p, it.id, pub); capRes(p); closeModal(); render();
}
function resolvePick(x, pub) {
  const it = G.pending[0]; const p = G.players[it.pid];
  if (it.t === 'decreePick') {
    it.options.filter(o => o !== x).forEach(o => G.decks.decree.unshift(o));
    G.pending.shift(); takeDecree(p, x, !!pub); capRes(p); closeModal(); render(); return;
  } else if (it.t === 'skillPick') {
    G.pending.shift(); takeSkill(p, x, it.options.filter(o => o !== x)); closeModal(); render(); return;
  } else if (it.t === 'treasurePick') {
    it.options.filter(o => o !== x).forEach(o => G.decks.treasure.unshift(o));
    G.pending.shift(); receiveTreasure(p, x, it.noScholar); closeModal(); render(); return;
  } else if (it.t === 'tilePick') {
    const keep = it.options[x]; const back = it.options[1 - x];
    G.bag.splice(rnd(G.bag.length + 1), 0, back);
    G.pending.shift(); closeModal(); setDraw(keep, 'bag'); render(); return;
  }
  resolvePending();
}
// the corner picker: the whole map in small, the Garden in the middle, free corners to click
function seatMapSVG() {
  const R = G.radius, S = 15, xy = (q, r) => [S * 1.5 * q, S * Math.sqrt(3) * (r + q / 2)];
  const hex = (x, y, s) => Array.from({ length: 6 }, (_, i) => `${f1(x + s * Math.cos(Math.PI / 3 * i))},${f1(y + s * Math.sin(Math.PI / 3 * i))}`).join(' ');
  let s = '';
  for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) {
    if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) > R) continue;
    const [x, y] = xy(q, r); s += `<polygon points="${hex(x, y, S * 0.93)}" fill="${q === 0 && r === 0 ? '#f5c518' : '#efe2bd'}" stroke="#b9a374"/>`;
  }
  [0, 1, 2, 3, 4, 5].forEach(c => {
    const [x, y] = xy(DIRS[c][0] * R, DIRS[c][1] * R); const own = cornerOwner(c);
    if (own !== null) s += `<g><polygon points="${hex(x, y, S * 1.05)}" fill="${pcol(own)}" stroke="#222" stroke-width="1.5"/><text x="${f1(x)}" y="${f1(y + 4)}" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${esc(P(own).name.slice(0, 2))}</text><title>${esc(P(own).name)}</title></g>`;
    else s += `<g class="seatpick" onclick="resolveSeat(${c})"><polygon points="${hex(x, y, S * 1.05)}" fill="#8a6a3a" stroke="#3b2410" stroke-width="1.5"/><path d="M${f1(x - 2)},${f1(y + 5)} v-10 l6,2.5 -6,2.5" fill="#fff6d6" stroke="#fff6d6" stroke-width="1.2"/><title>Settle the ${CORNER_NAME[c]} coast</title></g>`;
  });
  const W = S * (3 * R + 2.5), H = S * Math.sqrt(3) * (2 * R + 1.4);
  return `<svg class="seatmap" viewBox="${f1(-W / 2)} ${f1(-H / 2)} ${f1(W)} ${f1(H)}" width="${Math.round(W * 1.15)}">${s}</svg>`;
}
// a piece that may be sent back now (it blinks on the map)
// a no-ship mark on water whose every ocean edge carries a bridge: ships can neither enter nor be launched there
function closedWaterSVG() {
  if (!G.links.length) return '';
  let s = '';
  Object.keys(G.cells).forEach(k => {
    const c = G.cells[k]; if (TILES[c.def].sea) return;
    cellRuns(c).forEach((run, ri) => {
      if (!runClosed(k, ri)) return;
      const { x, y } = cellPx(k); const w = waterPoint(c.def, c.rot, run, 0);
      s += `<g class="noship" transform="translate(${f1(x + w.x)},${f1(y + w.y)})"><title>Closed to ships: every water edge here carries a bridge</title>
        <circle r="7.5" fill="#fff8e8" stroke="#c0392b" stroke-width="1.8"/><path d="M-1,-4 L-1,3 L-4,3 Z M0,-4 L3.5,2 L0,2 Z M-4.5,3.6 L4.5,3.6" fill="#3a5a7a" stroke="#3a5a7a" stroke-width="0.8"/><path d="M-5.3,-5.3 L5.3,5.3" stroke="#c0392b" stroke-width="1.8"/></g>`;
    });
  });
  return s;
}
// the water a selected ship can sail to: a soft ring where it would float in each reachable land
function shipWaterSVG(u) {
  if (!u || u.type !== 'ship' || u.owner !== cur().id) return '';
  const m = shipReach(u); let s = '';
  m.forEach((run, k) => { const c = G.cells[k]; if (!c) return; const { x, y } = cellPx(k); const w = waterPoint(c.def, c.rot, cellRuns(c)[run] || [0], 0);
    s += `<circle class="shipwater" cx="${f1(x + w.x)}" cy="${f1(y + w.y)}" r="14"/>`; });
  return `<g pointer-events="none">${s}</g>`;
}
function retPick(u) { const it = G && G.pending[0]; return !!(it && it.t === 'unitReturn' && u.owner === it.pid && u.type === it.utype); }
function retBanner() {
  const it = G.pending[0]; if (!it || it.t !== 'unitReturn') return '';
  const who = P(it.pid), n = unitExtra(who, it.utype), kind = BOARD[it.utype].name.toLowerCase(), home = BOARD[UNIT_HOME[it.utype]].name.toLowerCase();
  return `<div class="retbanner" style="--pc:${pcol(who.id)}"><b>↩️ ${esc(who.name)}: return ${n === 1 ? `one ${kind}` : `${n} ${kind}s`} to the board</b><br><small>More ${kind}s than ${home}s. Click a blinking ${kind} on the map to send it back.</small></div>`;
}
function resolveReturn(uid) {
  if (typeof netMayAct === 'function' && !netMayAct()) return;
  const err = returnUnit(G.pending[0].pid, uid); if (err) { toast(err); return; }
  closeModal(); render();
}
function resolveSeat(c) {
  if (typeof netMayAct === 'function' && !netMayAct()) return;
  const err = takeCorner(G.pending[0].pid, c); if (err) { toast(err); return; }
  closeModal(); render();
}
function resolvePending() { G.pending.shift(); closeModal(); render(); }

// ---------- pictures: opening scene and the sun medallion ----------
// the title picture follows the season of the year you play in: spring blossom, summer fireflies, autumn leaves, winter snow
function heroSeason() {
  const m = new Date().getMonth(); const s = m >= 2 && m <= 4 ? 0 : m >= 5 && m <= 7 ? 1 : m >= 8 && m <= 10 ? 2 : 3;
  const fall = (n, draw) => Array.from({ length: n }, (_, i) => `<g class="hfall" style="--fx:${((i * 47) % 90) - 45}px;animation-duration:${(7 + (i * 1.7) % 6).toFixed(1)}s;animation-delay:-${((i * 2.3) % 9).toFixed(1)}s"><g transform="translate(${f1((i * 61.7) % 660)},-12)">${draw(i)}</g></g>`).join('');
  if (s === 0) return `<g transform="translate(222,154)">${[[-14, -48], [10, -40], [-2, -60], [16, -56], [-18, -32], [4, -28]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#f7b6c8"/>`).join('')}</g>${fall(18, i => `<ellipse rx="3" ry="1.8" fill="${i % 2 ? '#f7b6c8' : '#fff0f4'}"/>`)}`;
  if (s === 1) return Array.from({ length: 16 }, (_, i) => `<circle class="twk" style="animation-delay:${((i * 0.43) % 3).toFixed(2)}s" cx="${f1(60 + (i * 83) % 560)}" cy="${f1(150 + (i * 29) % 50)}" r="1.8" fill="#fff59a"/>`).join('');
  if (s === 2) return `<rect width="660" height="320" fill="#ff7a1a" opacity="0.08"/>${fall(16, i => `<path d="M-5,3 C-5,-2 -1,-5 5,-5 C5,1 1,5 -5,3Z" fill="${['#d9772b', '#c9541f', '#e8a63a'][i % 3]}"/>`)}`;
  return `<path d="M298,80 L312,70 L348,70 L362,80 L354,92 L344,86 L334,96 L322,86 L310,94Z" fill="#f2f6fa" opacity="0.92"/><rect width="660" height="320" fill="#9ab8ff" opacity="0.06"/>${fall(34, i => `<circle r="${1.2 + (i % 3) * 0.6}" fill="#fff"/>`)}`;
}
function heroArt() {
  // night over the Unknown World: the volcano of Hesperia erupts, the golden-apple tree glows on its slope, ships set out
  const apples = [[-14, -58], [6, -64], [20, -52], [-4, -46], [12, -40], [-20, -44], [26, -64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.2" fill="#f7cc3e" stroke="#8a5a08" stroke-width="1"/><circle cx="${x - 1.3}" cy="${y - 1.4}" r="1.3" fill="#fff6c8"/>`).join('');
  let stars = ''; for (let i = 0; i < 46; i++) { const x = (i * 137.5) % 660, y = 6 + ((i * 53) % 120); stars += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${i % 5 ? 0.9 : 1.6}" fill="#fff6dc" class="twk" style="animation-delay:${((i * 0.37) % 4).toFixed(2)}s"/>`; }
  let refl = ''; for (let k = 0; k < 12; k++) { const y = 212 + k * 9, w = 70 - k * 4.6; refl += `<path d="M${f1(330 - w)},${y} L${f1(330 + w)},${y}" stroke="#ff9a3a" stroke-opacity="${(0.6 - k * 0.045).toFixed(2)}" stroke-width="2.4" stroke-dasharray="${8 + k} ${5 + k % 3}" stroke-linecap="round"/>`; }
  let embers = ''; for (let i = 0; i < 22; i++) embers += `<circle cx="${f1(318 + (i * 7) % 26)}" cy="70" r="${i % 3 ? 1.3 : 2}" fill="${i % 4 ? '#ffb340' : '#fff0a0'}" class="ember" style="--ex:${((i * 41) % 120) - 50}px;--ey:${-60 - (i * 23) % 70}px;animation-delay:${((i * 0.29) % 4).toFixed(2)}s"/>`;
  const plume = [[318, 40, 20], [340, 24, 26], [306, 22, 18], [362, 6, 30], [392, -8, 34], [330, 2, 24], [428, -14, 36], [470, -6, 30]];
  return `<svg class="hero" viewBox="0 0 660 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="hSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120a2a"/><stop offset="0.38" stop-color="#3d1840"/><stop offset="0.66" stop-color="#9a2f2c"/><stop offset="1" stop-color="#f0903a"/></linearGradient>
      <linearGradient id="hSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2238"/><stop offset="0.35" stop-color="#1c1730"/><stop offset="1" stop-color="#070b16"/></linearGradient>
      <linearGradient id="hMount" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c1a20"/><stop offset="1" stop-color="#0e080b"/></linearGradient>
      <radialGradient id="hLava" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff2a0" stop-opacity="0.95"/><stop offset="0.3" stop-color="#ff8a2a" stop-opacity="0.6"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient>
      <radialGradient id="hGold" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff2a8" stop-opacity="0.9"/><stop offset="0.4" stop-color="#ffd34d" stop-opacity="0.35"/><stop offset="1" stop-color="#ffd34d" stop-opacity="0"/></radialGradient>
      <radialGradient id="hVig" cx="0.5" cy="0.45" r="0.75"><stop offset="0.6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></radialGradient>
      <linearGradient id="hShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0.55" stop-color="#05070e" stop-opacity="0"/><stop offset="1" stop-color="#05070e" stop-opacity="0.85"/></linearGradient>
      <filter id="hBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter></defs>
    <rect width="660" height="320" fill="url(#hSky)"/>${stars}
    <circle cx="330" cy="70" r="170" fill="url(#hLava)" opacity="0.55" class="hpulse"/>
    <g class="plume">${plume.map(([x, y, r]) => `<circle cx="${x}" cy="${y + 5}" r="${r}" fill="#c0482a" opacity="0.45"/>`).join('')}${plume.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2e2030" opacity="0.92"/>`).join('')}</g>
    <path d="M0,206 Q40,188 90,196 T190,192 L190,208 L0,208 Z M470,208 Q540,182 600,194 T660,190 L660,208 Z" fill="#2a1428"/>
    <rect y="204" width="660" height="116" fill="url(#hSea)"/>${refl}
    <path d="M0,232 q30,-5 60,0 t60,0 t60,0 M450,252 q30,-5 60,0 t60,0 t60,0 M40,290 q30,-5 60,0 t60,0" fill="none" stroke="#f0a060" stroke-opacity="0.22" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M140,208 C205,172 252,124 298,80 L312,70 L348,70 L362,80 C408,124 455,172 520,208 Z" fill="url(#hMount)"/>
    <path d="M140,208 C205,172 252,124 298,80 L312,70" fill="none" stroke="#ff8a3a" stroke-opacity="0.45" stroke-width="2"/><path d="M348,70 L362,80 C408,124 455,172 520,208" fill="none" stroke="#ff8a3a" stroke-opacity="0.3" stroke-width="2"/>
    <path d="M305,84 L270,150 M322,78 L300,160 M340,78 L352,170 M356,84 L400,152" stroke="#060405" stroke-opacity="0.6" stroke-width="2"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round" class="hpulse">
      <path d="M318,74 C312,100 322,120 306,150 C296,170 300,188 288,206 M342,74 C352,96 344,122 362,146 C372,164 368,186 382,206 M330,74 C333,108 326,140 334,178" stroke="#ff6a1a" stroke-width="7" opacity="0.6" filter="url(#hBlur)"/>
      <path d="M318,74 C312,100 322,120 306,150 C296,170 300,188 288,206 M342,74 C352,96 344,122 362,146 C372,164 368,186 382,206 M330,74 C333,108 326,140 334,178" stroke="#ffcf5a" stroke-width="2.2"/></g>
    <ellipse cx="330" cy="71" rx="20" ry="5" fill="#ffe27a"/><circle cx="330" cy="64" r="36" fill="url(#hLava)" class="hpulse"/>
    <g fill="#ffb340"><circle cx="322" cy="56" r="3"/><circle cx="336" cy="50" r="2.6"/><circle cx="328" cy="42" r="2"/><circle cx="345" cy="60" r="2"/><circle cx="314" cy="47" r="1.6"/></g>${embers}
    <g transform="translate(222,154)"><circle cy="-34" r="58" fill="url(#hGold)" class="hpulse"/><ellipse cy="2" rx="22" ry="5" fill="#1a1014"/>
      <rect x="-3" y="-20" width="6" height="22" fill="#4a2a12"/><circle cx="0" cy="-34" r="22" fill="#1f4a1c"/><circle cx="-9" cy="-42" r="12" fill="#2e6a26"/><circle cx="8" cy="-28" r="13" fill="#24561f"/>
      <g transform="translate(0,22) scale(0.9)">${apples}</g></g>
    <ellipse cx="330" cy="208" rx="200" ry="7" fill="#120a10"/><path d="M140,210 q20,-3 40,0 t40,0 M440,210 q20,-3 40,0 t40,0" fill="none" stroke="#ffcf9a" stroke-opacity="0.35" stroke-width="1.4"/>
    <g transform="translate(92,224) scale(1.3)" opacity="0.85">${sailSprite('#2f6fd6')}</g>
    <g transform="translate(585,272) scale(2.7)">${sailSprite('#d63a3a')}</g><circle cx="575" cy="262" r="10" fill="url(#hGold)" class="hpulse"/>
    <path d="M0,320 L0,246 Q24,238 46,252 Q66,266 90,282 Q112,300 132,320 Z" fill="#06040a"/>
    <rect width="660" height="320" fill="url(#hShade)"/><rect width="660" height="320" fill="url(#hVig)"/>
  ${heroSeason()}</svg>`;
}
function sunMedal(col, n) {
  let rays = ''; for (let i = 0; i < 16; i++) { const a = i * 22.5; rays += `<path d="M0,-44 L5,-30 L-5,-30 Z" transform="rotate(${a})" fill="${i % 2 ? '#f6d06a' : '#e7a92a'}"/>`; }
  return `<svg class="medal" viewBox="-50 -50 100 100" width="120" height="120" aria-hidden="true"><g>${rays}</g><circle r="30" fill="${col}" stroke="#fff" stroke-width="4"/><circle r="30" fill="none" stroke="#7a4f08" stroke-width="1.5"/>
    <text y="2" font-size="30" font-weight="800" font-family="Cinzel, Georgia, serif" fill="#fff" text-anchor="middle" dominant-baseline="central">${n}</text></svg>`;
}

// ---------- setup / rules ----------
function showSetup() {
  let saved = false; try { saved = !!localStorage.getItem('terraquest-save'); } catch (e) { /* storage unavailable */ }
  openModal(`<div class="setup"><div class="hero-wrap">${heroArt()}<div class="hero-title"><h1>Hesperia</h1><p>The golden apples of the Unknown World</p></div></div><div class="inner"><div class="orn" aria-hidden="true"><span></span><i></i><span></span></div><p class="lead">The King sends 2–6 explorer groups into the Unknown World to find the mystical golden apples of Hesperia. Explore lands, gather resources, raise buildings and earn the most prestige.</p>
    <label>Number of expeditions <select id="np" onchange="setupNames()">${[2, 3, 4, 5, 6].map(n => `<option ${n === 3 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <div class="modes">${modeSwitch('map', 'Map', { settlers: 'The map size follows the number of expeditions – a tight world, full at the end.', explorers: 'The large map with all 84 lands, whatever the number of expeditions – a long voyage.' })}${modeSwitch('sea', 'Seafaring', { landlubbers: 'A land that cannot be placed becomes a Distant Discovery.', sailors: 'You may also return a drawn land to the box and chart open sea in its place – where open sea fits.' })}</div>
    <div id="names"></div>
    <div class="mbtns">${saved ? btn('Continue saved game', 'continueSaved()') : ''}${btn('Rules', 'showRules(true)')}<button class="sndbtn" onclick="sndPanel(this)" title="Music and sound" aria-label="Music and sound">🔊</button>${btn('🎓 Tutorial', 'startTutorial()', { cls: 'tutbtn', title: 'Learn the game step by step in a guided first game' })}${btn('🔗 Join an online game', 'netJoinAsk()', { title: "Play on a friend's online game with their room code" })}${btn('Start expedition ▶', 'startNew()', { cls: 'primary' })}</div>${fameHTML()}</div></div>`);
  setupNames();
}
// the two game modes on the setup screen; the choice is remembered
function setupMode() { if (!ui.mode) { try { ui.mode = JSON.parse(localStorage.getItem('hesperia-mode')) || null; } catch (e) { /* none */ } } ui.mode = ui.mode || { map: 'settlers', sea: 'landlubbers' }; return ui.mode; }
function modeSwitch(key, label, tips) {
  const m = setupMode();
  return `<div class="modesw"><span>${label}</span>${Object.keys(MODES[key]).map(v => `<button type="button" class="${m[key] === v ? 'on' : ''}" title="${esc(tips[v])}" onclick="pickMode('${key}','${v}', this)">${MODES[key][v]}</button>`).join('')}<small>${esc(tips[m[key]])}</small></div>`;
}
function pickMode(key, v, el) {
  setupMode()[key] = v; try { localStorage.setItem('hesperia-mode', JSON.stringify(ui.mode)); } catch (e) { /* storage unavailable */ }
  const box = el.closest('.modesw'); box.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); box.querySelector('small').textContent = el.title;
}
// the crest each seat has chosen on the setup screen (click to cycle)
function setupCrest(i) { ui.crests = ui.crests || []; return ui.crests[i] !== undefined ? ui.crests[i] : i % CRESTS.length; }
function cycleCrest(i) { ui.crests = ui.crests || []; ui.crests[i] = (setupCrest(i) + 1) % CRESTS.length; $('#cr' + i).innerHTML = crestSVG({ id: i, color: i, crest: ui.crests[i] }, 30); }
function setupNames() {
  const n = +$('#np').value;
  $('#names').innerHTML = Array.from({ length: n }, (_, i) => `<div class="nm"><button type="button" class="crestpick" id="cr${i}" onclick="cycleCrest(${i})" title="Click to change your expedition's crest">${crestSVG({ id: i, color: i, crest: setupCrest(i) }, 30)}</button><input id="pn${i}" value="${EXPLORER_NAMES[i]}" maxlength="16"><div class="who2" role="radiogroup" aria-label="${PLAYER_COLORS[i].name} is played by">${['human', 'bot'].map(k => `<label class="${k === (i === 0 ? 'human' : 'bot') ? 'on' : ''}"><input type="radio" name="pt${i}" value="${k}" ${k === (i === 0 ? 'human' : 'bot') ? 'checked' : ''} onchange="seatKind(${i})">${k === 'human' ? '🙂 Human' : '🤖 Bot'}</label>`).join('')}</div>${i === 0 ? '' : `<label class="netseat" id="ns${i}" title="This player joins from their own device with the room code" ${i === 0 ? '' : 'hidden'}><input type="checkbox" id="pon${i}" onchange="seatKind(${i})">🌐 online</label>`}</div></div>`).join('');
}
// a seat is played by a human or a bot; a human seat other than yours may also play online from their own device
function seatKind(i) {
  const g = document.querySelector(`input[name="pt${i}"]:checked`); const human = g && g.value === 'human';
  document.querySelectorAll(`input[name="pt${i}"]`).forEach(r => r.closest('label').classList.toggle('on', r.checked));
  const ns = $('#ns' + i), on = $('#pon' + i);
  if (ns) { ns.hidden = !human; if (!human) on.checked = false; ns.classList.toggle('on', human && on.checked); }
  const nm = $('#pn' + i); if (nm) { nm.disabled = !!(human && on && on.checked); nm.title = nm.disabled ? 'Your friend types their own name when they join' : ''; }
}
function startNew() {
  const n = +$('#np').value; const names = Array.from({ length: n }, (_, i) => $('#pn' + i).value.trim() || EXPLORER_NAMES[i]);
  const kinds = Array.from({ length: n }, (_, i) => { const k = (document.querySelector(`input[name="pt${i}"]:checked`) || {}).value || 'human'; return k === 'human' && $('#pon' + i) && $('#pon' + i).checked ? 'online' : k; });
  if (kinds.includes('online')) { netHost(names, kinds); return; } // friends join over the internet first
  if (typeof netLeave === 'function') netLeave();
  const bots = kinds.map(k => k === 'bot');
  closeModal(); newGame(names, setupMode());
  let nb = 0; G.players.forEach((p, i) => { p.crest = setupCrest(i); p.bot = bots[i]; if (p.bot) p.style = 'apples'; }); // every bot hunts golden apples and attacks its rivals
  view.x = 0; view.y = 0; fitView(); render();
}
function continueSaved() { if (loadGame()) { closeModal(); fitView(); render(); } }
// showRules lives in rules.js

// ---------- interaction ----------
function act(fn) {
  ui.hoverOpt = null;
  if (G && !G.gameOver && cur().bot && !G.pending.length) return; // a bot is playing its turn
  if (G && typeof netMayAct === 'function' && !netMayAct()) { toast(`Wait – it is ${G.players[netActor()].name}'s move.`); return; } // online: not your move
  const err = fn();
  if (typeof err === 'string' && err) toast(err);
  render();
}
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(ui.toastT); ui.toastT = setTimeout(() => el.classList.remove('show'), 2600);
}
function selectUnit(id) { const t = G.turn; t.deploy = null; t.sel = t.sel === id ? null : id; render(); }
function startDeploy(type) { const t = G.turn; t.sel = null; t.deploy = t.deploy === type ? null : type; render(); }
// hover highlights from the side panel: remember when they were set, so a click, a new phase or a new turn clears them
// (a row that is redrawn or removed under the mouse never reports that the mouse left it)
// a player's crest: shield in their colour, a gold rim and their emblem
function crestG(p) {
  const c = CRESTS[(p.crest !== undefined ? p.crest : p.color) % CRESTS.length];
  return `<path d="M2,2H22V13C22,20 17,24 12,27C7,24 2,20 2,13Z" fill="${PLAYER_COLORS[p.color].hex}" stroke="#f2d27a" stroke-width="1.6"/><path d="M2,2H22V6H2Z" fill="#000" opacity="0.18"/><circle cx="12" cy="13" r="7.2" fill="#fff8e6" opacity="0.92"/><use href="#${c[1]}" x="6.5" y="7.5" width="11" height="11"/>`;
}
function crestSVG(p, h = 20) { return `<svg class="crest" viewBox="0 0 24 28" width="${f1(h * 24 / 28)}" height="${h}" aria-label="${esc(CRESTS[(p.crest ?? p.color) % CRESTS.length][0])} crest">${crestG(p)}</svg>`; }
// Collect: little resource tokens fly from each land to the storehouse counters in the panel
function collectFly() {
  if (!G) return; const lc = G.lastCollect;
  if (ui.collectG !== G) { ui.collectG = G; ui.collectSeen = lc ? lc.n : null; return; } // a loaded game: nothing new to show
  if (!lc) return;
  if (ui.collectSeen === lc.n) return; ui.collectSeen = lc.n;
  const world = $('#world'); if (!world || document.hidden) return;
  const m = world.getScreenCTM(); if (!m) return;
  const boxes = document.querySelectorAll('#side .resbar .res'); const chip = document.querySelector('#players .pchip.cur');
  const mapR = $('#map').getBoundingClientRect();
  let i = 0;
  if (lc.apples && typeof sndChime === 'function') sndChime(lc.apples);
  if (lc.apples && G.cells[hkey(0, 0)] && chip) { // golden apples float from the Garden to the player's basket
    const g = cellPx(hkey(0, 0)); const from = new DOMPoint(g.x, g.y - S * 0.3).matrixTransform(m); const tr = chip.getBoundingClientRect();
    for (let j = 0; j < Math.min(5, lc.apples); j++) {
      const el = document.createElement('div'); el.className = 'flytok apple'; el.innerHTML = `<svg viewBox="0 0 24 24" width="26" height="26"><use href="#i-apple"/></svg>`; document.body.appendChild(el);
      const sx = from.x - 13 + (j - 1) * 12, sy = from.y - 13, tx = tr.left + tr.width / 2 - 13, ty = tr.top + tr.height / 2 - 13;
      el.animate([{ transform: `translate(${sx}px,${sy}px) scale(.3)`, opacity: 0 }, { transform: `translate(${sx}px,${sy - 30}px) scale(1.25)`, opacity: 1, offset: .25 }, { transform: `translate(${(sx + tx) / 2}px,${Math.min(sy, ty) - 90}px) scale(1.1)`, opacity: 1, offset: .65 }, { transform: `translate(${tx}px,${ty}px) scale(.7)`, opacity: .9 }], { duration: 1500, delay: j * 160, easing: 'ease-in-out', fill: 'both' }).onfinish = () => el.remove();
    }
  }
  lc.src.forEach(src => {
    const pts = src.cells.filter(k => G.cells[k]).map(cellPx); if (!pts.length) return;
    const cx = pts.reduce((a, q) => a + q.x, 0) / pts.length, cy = pts.reduce((a, q) => a + q.y, 0) / pts.length;
    const from = new DOMPoint(cx, cy).matrixTransform(m);
    if (from.x < mapR.left || from.x > mapR.right || from.y < mapR.top || from.y > mapR.bottom) return; // off screen
    RES.forEach(r => {
      const n = Math.min(3, src.c[r] || 0);
      for (let j = 0; j < n; j++) {
        const tgt = boxes[RES.indexOf(r)] || chip; if (!tgt) return;
        const tr = tgt.getBoundingClientRect(); const tx = tr.left + tr.width * 0.3, ty = tr.top + tr.height / 2;
        const el = document.createElement('div'); el.className = 'flytok';
        el.innerHTML = `<svg viewBox="-15 -15 30 30" width="24" height="24">${TOKEN_ART[r]}</svg>`;
        document.body.appendChild(el);
        const sx = from.x + (j - 1) * 10 - 12, sy = from.y - 12, mx = (sx + tx) / 2, my = Math.min(sy, ty) - 80;
        const anim = el.animate([
          { transform: `translate(${sx}px,${sy}px) scale(.4)`, opacity: 0 },
          { transform: `translate(${sx}px,${sy - 26}px) scale(1.15)`, opacity: 1, offset: 0.22 },
          { transform: `translate(${mx}px,${my}px) scale(1)`, opacity: 1, offset: 0.62 },
          { transform: `translate(${tx - 12}px,${ty - 12}px) scale(.6)`, opacity: 0.9 },
        ], { duration: 1100, delay: i * 70, easing: 'ease-in-out', fill: 'both' });
        anim.onfinish = () => { el.remove(); tgt.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 260 }); };
        i++;
      }
    });
  });
}
function hoverStamp() { return G ? [G.year, G.season, G.turnIdx, G.phase, G.logN || 0].join('|') : ''; }
function hoverOpt(id) { ui.hoverOpt = id ? buildOptions(cur()).find(o => o.id === id) : null; ui.hoverAt = hoverStamp(); renderMap(); }
function hoverCells(cells) { ui.hoverOpt = cells ? { cells } : null; ui.hoverAt = hoverStamp(); renderMap(); }

function onMapClick(evt) {
  const pr = G && G.pending[0];
  if (pr && pr.t === 'unitReturn' && !G.gameOver) { // send a blinking piece back to the board
    if (P(pr.pid).bot) return;
    const el = evt.target.closest('[data-unit]'); const u = el && G.units.find(x => x.id === +el.dataset.unit);
    if (u && retPick(u)) resolveReturn(u.id); else toast(`Click one of ${P(pr.pid).name}'s blinking ${BOARD[pr.utype].name.toLowerCase()}s.`);
    return;
  }
  if (G.gameOver || G.pending.length || G.handoff || cur().bot) return;
  if (typeof netMayAct === 'function' && !netMayAct()) return; // online: another player's turn
  const p = cur(); const t = G.turn;
  const uEl = evt.target.closest('[data-unit]');
  if (uEl && G.phase === 'conquer') {
    const u = G.units.find(x => x.id === +uEl.dataset.unit);
    if (u && u.owner === p.id && !t.moved.includes(u.id) && !t.deploy) { selectUnit(u.id); return; }
  }
  const cEl = evt.target.closest('[data-cell]'); if (!cEl) return;
  const k = cEl.dataset.cell;
  if (G.phase === 'explore' && t.draw) { act(() => placeDraw(k)); return; }
  if (G.phase === 'conquer') {
    if (t.deploy) { const type = t.deploy; act(() => { const e = deploy(type, k); if (!e) t.deploy = null; return e; }); return; }
    if (t.sel) {
      const err = moveUnit(t.sel, k);
      if (err) { const mine = G.units.find(u => u.owner === p.id && u.cell === k && !t.moved.includes(u.id)); if (mine) { t.sel = mine.id; render(); return; } toast(err); }
      else t.sel = null;
      render(); return;
    }
    const mine = G.units.find(u => u.owner === p.id && u.cell === k && !t.moved.includes(u.id));
    if (mine) selectUnit(mine.id);
  }
}

// pan & zoom
function setupMapControls() {
  const svg = $('#map'); let drag = null;
  svg.addEventListener('wheel', e => {
    e.preventDefault();
    const rect = svg.getBoundingClientRect(); const mx = e.clientX - rect.left - rect.width / 2, my = e.clientY - rect.top - rect.height / 2;
    const k2 = Math.min(2.6, Math.max(0.35, view.k * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
    view.x = mx - (mx - view.x) * (k2 / view.k); view.y = my - (my - view.y) * (k2 / view.k); view.k = k2;
    renderMap();
  }, { passive: false });
  svg.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false }; });
  window.addEventListener('pointermove', e => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
      if (drag.moved) { view.x = drag.vx + dx; view.y = drag.vy + dy; renderMap(); }
    }
  });
  window.addEventListener('pointerup', e => {
    if (drag && !drag.moved && e.target.closest && e.target.closest('#map')) onMapClick(e);
    drag = null;
  });
  svg.addEventListener('mousemove', e => {
    if (!G || G.phase !== 'explore' || !G.turn.draw) return;
    const c = e.target.closest('[data-cell]'); const k = c ? c.dataset.cell : null;
    if (k !== ui.hover) { ui.hover = k; renderMap(); }
  });
  // the mouse left the map: drop the ghost of the land being placed
  svg.addEventListener('mouseleave', () => { if (ui.hover) { ui.hover = null; renderMap(); } });
  svg.addEventListener('contextmenu', e => { if (G && G.phase === 'explore' && G.turn.draw) { e.preventDefault(); rotateDraw(1); render(); } });
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') modalOutside(); });
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#modal').classList.contains('open')) { modalOutside(); return; }
    if (!G || $('#modal').classList.contains('open')) return;
    if (G.phase === 'explore' && G.turn.draw) {
      if (e.key === 'r' || e.key === 'e' || e.key === 'R' || e.key === 'E') { rotateDraw(1); render(); }
      if (e.key === 'q' || e.key === 'Q') { rotateDraw(-1); render(); }
    }
    if (e.key === 'Escape' && G.turn) { G.turn.sel = null; G.turn.deploy = null; render(); }
  });
  window.addEventListener('resize', () => G && renderMap());
}
function fitView() {
  const svg = $('#map'); const W = svg.clientWidth || 800, H = svg.clientHeight || 600;
  const w = 2 * (TRACK_D + 30) + 20, h = 2 * (TRACK_RC + 34) + 20 + 2 * 60; // the map with the prestige track around it, and room for the year track above
  view.k = Math.min(W / w, H / h); view.x = 0; view.y = 0;
}
function zoomBy(f) { view.k = Math.min(2.6, Math.max(0.35, view.k * f)); renderMap(); }
function newGameAsk() { openModal(`<h2>Start a new expedition?</h2><p>The current game will be abandoned.</p><div class="mbtns">${btn('Cancel', 'closeModal()')}${btn('New expedition', 'showSetup()', { cls: 'primary' })}</div>`); }

function render() {
  if (!G) return;
  document.body.dataset.season = G.gameOver ? 1 : G.season; // the land's colours follow the season
  trackUpdate(); renderHeader(); renderSide(); renderMap(); weatherUpdate(); collectFly(); wildStart(); seasonMoment(); fameRecord();
  const dock = $('#boardDock'); dock.innerHTML = ui.showBoard && !G.gameOver ? boardHTML(cur()) + '<button class="dockx" onclick="ui.showBoard=false;render()" title="Hide board">✕</button>' : ''; dock.classList.toggle('open', !!(ui.showBoard && !G.gameOver));
  fitBoards();
  saveGame();
  if (typeof sndWatch === 'function') sndWatch();
  if (!$('#modal').classList.contains('open') || G.pending.length || G.handoff) renderPending();
}

window.addEventListener('DOMContentLoaded', () => {
  setupMapControls();
  showSetup();
});
