// Hesperia – rules engine (state + actions). UI lives in ui.js.
'use strict';

let G = null; // the whole game state (JSON-serialisable)

// ---------- small helpers ----------
const rnd = n => Math.floor(Math.random() * n);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const hkey = (q, r) => q + ',' + r;
function hparse(k) { const [q, r] = k.split(',').map(Number); return { q, r }; }
function nbKey(k, i) { const { q, r } = hparse(k); return hkey(q + DIRS[i][0], r + DIRS[i][1]); }
// seat-sized map: radius 4 for 2–3 expeditions, radius 5 for 4–6 (older saves have no radius: 5)
function mapR() { return (typeof G !== 'undefined' && G && G.radius) || RADIUS; }
function radiusFor(n, mode) { return mapRadius(n, mode); }
function inMap(k) { const { q, r } = hparse(k); return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= mapR(); }
function allMapKeys() { const out = []; const R = mapR(); for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) { const k = hkey(q, r); if (inMap(k)) out.push(k); } return out; }
const edgeKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
const vertexCells = (k, i) => [k, nbKey(k, i), nbKey(k, (i + 1) % 6)];
const vertexKey = (k, i) => vertexCells(k, i).slice().sort().join('|');
const costStr = c => { const parts = RES.filter(r => c[r]).map(r => c[r] + RES_ICON[r]); return parts.length ? parts.join(' ') : 'free'; };
const resSum = c => RES.reduce((a, r) => a + (c[r] || 0), 0);

function log(msg, cls) { G.logN = (G.logN || 0) + 1; G.log.unshift({ t: `Y${G.year} ${SEASONS[G.season]}`, msg, cls: cls || '' }); if (G.log.length > 300) G.log.length = 300; }
// the tale of the expedition: a short story of its great moments, kept apart from the chronicle (which keeps only its last lines)
function tale(t, pid) { (G.tale = G.tale || []).push({ y: G.year, s: G.season, t, pid }); }
function P(id) { return G.players[id]; }
function live() { return G.players.filter(p => !p.out); } // players still in the game (not knocked out)
function cur() { return G.players[G.order[G.turnIdx]]; }
function hasSkill(p, id) { return p.skills.includes(id); }
// each year has three events, one of each kind: nature, shaman and a Royal Challenge
const EV_GROUPS = ['nature', 'shaman', 'challenge'];
function evGroup(id) { return EVENTS[id].kind.replace(/[+-]/g, ''); }
function yearEventIds() { return G.events || (G.event ? [G.event] : []); }
function yearEvents() { return yearEventIds().map(id => EVENTS[id]); }
function yearChallenge() { return yearEvents().find(e => e.kind === 'challenge') || null; }
function evFx(p, key) {
  for (const e of yearEvents()) {
    if (!e.fx || e.fx[key] === undefined) continue;
    if (e.kind === 'shaman-' && p && hasSkill(p, 31)) continue; // Occultists
    return e.fx[key];
  }
  return null;
}

// ---------- tiles ----------
function cellAt(k) { return G.cells[k] || null; }
function tdef(cell) { return TILES[cell.def]; }
function edgeOf(cell, i) { return tdef(cell).edges[((i - cell.rot) % 6 + 6) % 6]; }
function edgesOfDefRot(def, rot) { const out = []; for (let i = 0; i < 6; i++) out.push(TILES[def].edges[((i - rot) % 6 + 6) % 6]); return out; }
function marketAt(cell, v) { return tdef(cell).mk.includes(((v - cell.rot) % 6 + 6) % 6); }
// Water inside one land: runs of consecutive ocean edges. A land edge splits the water into separate bays.
function waterRunsE(e) {
  if (e.every(x => x === 'O')) return [[0, 1, 2, 3, 4, 5]];
  const start = e.findIndex(x => x !== 'O'); if (start < 0) return [];
  const runs = []; let r = null;
  for (let j = 1; j <= 6; j++) { const i = (start + j) % 6; if (e[i] === 'O') { if (!r) runs.push(r = []); r.push(i); } else r = null; }
  return runs;
}
function cellRuns(cell) { return waterRunsE(edgesOfDefRot(cell.def, cell.rot)); }
function runIndexAt(cell, edge) { return cellRuns(cell).findIndex(r => r.includes(edge)); }
// Harbor spots of a land: on the coast at a corner between two ocean edges (else facing an ocean edge).
// th = angle (deg) in the rotated tile, edge = an ocean edge of that water.
function harborSpots(defId, rot = 0) {
  const def = TILES[defId]; const e = def.edges; if (!def.hb) return [];
  const pref = [5, 0, 4, 1, 3, 2];
  const cand = pref.filter(v => e[v] === 'O' && e[(v + 1) % 6] === 'O').map(v => ({ th: -60 + 60 * v, edge: v }));
  pref.filter(i => e[i] === 'O').forEach(i => cand.push({ th: -90 + 60 * i, edge: i }));
  if (!cand.length) return [];
  const ad = (a, b) => { const d = Math.abs(((a - b) % 360 + 360) % 360); return Math.min(d, 360 - d); };
  const out = [cand[0]];
  while (out.length < def.hb && out.length < cand.length) {
    let best = null, bd = -1;
    cand.forEach(c => { if (out.includes(c)) return; const d = Math.min(...out.map(o => ad(o.th, c.th))); if (d > bd) { bd = d; best = c; } });
    out.push(best);
  }
  return out.map(s => ({ th: s.th + 60 * rot, edge: (s.edge + rot) % 6 }));
}
function harborRun(b) {
  const cell = G.cells[b.loc.cell]; const sp = harborSpots(cell.def, cell.rot);
  const j = b.loc.spot !== undefined ? b.loc.spot : harborsAt(b.loc.cell).indexOf(b);
  const s = sp[j] || sp[0]; return s ? Math.max(0, runIndexAt(cell, s.edge)) : 0;
}
function shipRun(u) { const n = cellRuns(G.cells[u.cell]).length; return u.run !== undefined && u.run < n ? u.run : 0; }
// Water inside one land: runs of consecutive ocean edges. A land edge splits the water into separate bays.
function waterRunsE(e) {
  if (e.every(x => x === 'O')) return [[0, 1, 2, 3, 4, 5]];
  const start = e.findIndex(x => x !== 'O'); if (start < 0) return [];
  const runs = []; let r = null;
  for (let j = 1; j <= 6; j++) { const i = (start + j) % 6; if (e[i] === 'O') { if (!r) runs.push(r = []); r.push(i); } else r = null; }
  return runs;
}
function cellRuns(cell) { return waterRunsE(edgesOfDefRot(cell.def, cell.rot)); }
function runIndexAt(cell, edge) { return cellRuns(cell).findIndex(r => r.includes(edge)); }
// Harbor spots of a land: on the coast at a corner between two ocean edges (else facing an ocean edge).
// th = angle (deg) in the rotated tile, edge = an ocean edge of that water.
function harborSpots(defId, rot = 0) {
  const def = TILES[defId]; const e = def.edges; if (!def.hb) return [];
  const pref = [5, 0, 4, 1, 3, 2];
  const cand = pref.filter(v => e[v] === 'O' && e[(v + 1) % 6] === 'O').map(v => ({ th: -60 + 60 * v, edge: v }));
  pref.filter(i => e[i] === 'O').forEach(i => cand.push({ th: -90 + 60 * i, edge: i }));
  if (!cand.length) return [];
  const ad = (a, b) => { const d = Math.abs(((a - b) % 360 + 360) % 360); return Math.min(d, 360 - d); };
  const out = [cand[0]];
  while (out.length < def.hb && out.length < cand.length) {
    let best = null, bd = -1;
    cand.forEach(c => { if (out.includes(c)) return; const d = Math.min(...out.map(o => ad(o.th, c.th))); if (d > bd) { bd = d; best = c; } });
    out.push(best);
  }
  return out.map(s => ({ th: s.th + 60 * rot, edge: (s.edge + rot) % 6 }));
}
function harborRun(b) {
  const cell = G.cells[b.loc.cell]; const sp = harborSpots(cell.def, cell.rot);
  const j = b.loc.spot !== undefined ? b.loc.spot : harborsAt(b.loc.cell).indexOf(b);
  const s = sp[j] || sp[0]; return s ? Math.max(0, runIndexAt(cell, s.edge)) : 0;
}
function shipRun(u) { const n = cellRuns(G.cells[u.cell]).length; return u.run !== undefined && u.run < n ? u.run : 0; }
function isIsland(cell) { return tdef(cell).edges.every(e => e === 'O'); }
function hasOcean(cell) { return tdef(cell).edges.includes('O') || isIsland(cell); }

// ---------- new game ----------
function newGame(names, mode) {
  const n = names.length;
  mode = { map: mode && mode.map === 'explorers' ? 'explorers' : 'settlers', sea: mode && mode.sea === 'sailors' ? 'sailors' : 'landlubbers' };
  G = {
    version: 1, year: 1, season: 0, turnIdx: 0, phase: 'collect', gameOver: false, nextId: 1,
    players: [], order: [], cells: {}, bag: [], units: [], buildings: [], links: [], log: [], pending: [],
    decks: {}, event: null, eventHistory: [], turn: null, endReason: null, handoff: true, radius: radiusFor(n, mode), mode,
    gardenApples: APPLES_START, applesGrown: APPLES_START, oceanLeft: mode.sea === 'sailors' ? OCEAN_TILES : 0,
  };
  // bag
  // sort the lands into piles by centre spot, shuffle each pile, count off the mix for this many expeditions;
  // the others stay in the box unseen
  const piles = {}; BAG_PILES.forEach(s => { piles[s] = []; });
  for (const id in TILES) { if (id === 'start' || !BAG_PILES.includes(TILES[id].spot)) continue; for (let i = 0; i < TILES[id].count; i++) piles[TILES[id].spot].push(id); }
  const mix = bagMix(n, mode);
  BAG_PILES.forEach(s => { G.bag.push(...shuffle(piles[s]).slice(0, mix[s])); });
  shuffle(G.bag);
  // decks
  G.decks.decree = shuffle(Object.keys(DECREES).map(Number).filter(id => !DECREES_OUT.includes(id)));
  G.decks.event = shuffle(Object.keys(EVENTS).map(Number));
  G.decks.skill = shuffle(Object.keys(SKILLS).map(Number));
  G.decks.treasure = shuffle(Object.keys(TREASURES).map(Number));
  // fixed tiles
  G.cells[hkey(0, 0)] = { def: 'center', rot: 0, tokens: 0 };
  for (let c = 0; c < 6; c++) {
    const k = hkey(DIRS[c][0] * G.radius, DIRS[c][1] * G.radius);
    G.cells[k] = { def: 'start', rot: c, tokens: 0 };
  }
  names.forEach((name, i) => {
    const p = {
      id: i, name: name || EXPLORER_NAMES[i], color: i, sun: i + 1,
      res: { f: 4, w: 4, s: 2, m: 1 }, pp: 0, apples: 0, conquest: 0,
      decrees: [], skills: [], treasures: [], distant: [], markers: MARKERS.slice(),
      startCell: null, freeBuild: 0, crest: i % CRESTS.length,
    };
    G.players.push(p);
    G.order.push(i);
    p.decrees.push({ id: G.decks.decree.pop(), pub: false });
  });
  log(`A new expedition begins! ${n} explorer groups set out from the King's court.`, 'big');
  // each expedition chooses its start corner, the last in turn order first
  G.seating = true;
  G.order.slice().reverse().forEach(pid => G.pending.push({ t: 'seat', pid }));
  startTurn(); G.handoff = false;
}

// ---------- choosing the start corners ----------
const cornerKey = c => hkey(DIRS[c][0] * G.radius, DIRS[c][1] * G.radius);
function cornerOwner(c) { const k = cornerKey(c); const p = G.players.find(q => q.startCell === k); return p ? p.id : null; }
function freeCorners() { return [0, 1, 2, 3, 4, 5].filter(c => cornerOwner(c) === null); }
function takeCorner(pid, c) {
  const it = G.pending[0];
  if (!it || it.t !== 'seat' || it.pid !== pid) return 'It is not your turn to choose a corner.';
  if (cornerOwner(c) !== null) return 'Another expedition has already settled that corner.';
  const p = P(pid); const k = cornerKey(c);
  p.startCell = k;
  addBuilding(p, 'camp', { kind: 'center', cell: k }, true);
  addUnit(p, 'explorer', k);
  G.pending.shift();
  log(`⛺ ${p.name} lands on the ${CORNER_NAME[c]} coast.`);
  if (!G.pending.some(x => x.t === 'seat')) { delete G.seating; startYear(); G.handoff = true; }
}
// the tutorial and quick tests: the usual seats
function autoSeats() { while (G.pending.length && G.pending[0].t === 'seat') { const pid = G.pending[0].pid; takeCorner(pid, (SEATS[G.players.length] || [0, 1, 2, 3, 4, 5])[pid]); } }

// ---------- pieces ----------
function addUnit(p, type, cell, run) { const u = { id: G.nextId++, owner: p.id, type, cell }; if (type === 'ship') u.run = run || 0; G.units.push(u); return u; }
function addBuilding(p, type, loc, base) { const b = { id: G.nextId++, owner: p.id, type, loc, base: !!base, y: G.year || 1 }; G.buildings.push(b); return b; }
function unitsOf(p, type) { return G.units.filter(u => u.owner === p.id && (!type || u.type === type)); }
function buildingsOf(p, type) { return G.buildings.filter(b => b.owner === p.id && (!type || b.type === type)); }
function countOf(p, type) { return (type === 'explorer' || type === 'ship') ? unitsOf(p, type).length : buildingsOf(p, type).length; }
function capacity(p) { return CAPACITY_PER_CAMP * Math.max(1, countOf(p, 'camp')); }
function locCells(loc) {
  if (loc.kind === 'center' || loc.kind === 'harbor') return [loc.cell];
  if (loc.kind === 'edge') return loc.key.split('|');
  if (loc.kind === 'vertex') return loc.key.split('|');
  return [];
}
function buildingAtCenter(k) { return G.buildings.find(b => b.loc.kind === 'center' && b.loc.cell === k); }
function harborsAt(k) { return G.buildings.filter(b => b.loc.kind === 'harbor' && b.loc.cell === k); }
function buildingAtKey(kind, key) { return G.buildings.find(b => b.loc.kind === kind && b.loc.key === key); }
function linkAt(key) { return G.links.find(l => l.key === key); }
function bridgeCost(p, mat) { return effectiveCost(p, mat === 'wood' && hasSkill(p, 15) ? ENGINEERS_WOOD_COST : BRIDGES[mat].cost, 'link'); }
function bridgeDur(l) { return l.dur !== undefined ? l.dur : (BRIDGES[l.mat] || BRIDGES.wood).dur; }

function presenceCells(p, unitsOnly) {
  const s = new Set();
  unitsOf(p).forEach(u => s.add(u.cell));
  if (!unitsOnly) buildingsOf(p).forEach(b => locCells(b.loc).forEach(c => { if (G.cells[c]) s.add(c); }));
  return s;
}
// A land is controlled by a player when only that player has pieces (Explorers, Ships, buildings) on it.
function controlledCells(p) {
  const owners = {}; const mark = (k, o) => { (owners[k] = owners[k] || new Set()).add(o); };
  G.units.forEach(u => mark(u.cell, u.owner));
  G.buildings.forEach(b => locCells(b.loc).forEach(c => { if (G.cells[c]) mark(c, b.owner); }));
  return new Set(Object.keys(owners).filter(k => owners[k].size === 1 && owners[k].has(p.id)));
}
function enemiesAt(p, k) {
  const out = [];
  G.units.forEach(u => { if (u.owner !== p.id && u.cell === k) out.push({ kind: 'unit', obj: u }); });
  G.buildings.forEach(b => { if (b.owner !== p.id && locCells(b.loc).includes(k)) out.push({ kind: 'building', obj: b }); });
  return out;
}

// ---------- resources ----------
function gain(p, c, mult = 1) { RES.forEach(r => { if (c[r]) p.res[r] = Math.max(0, p.res[r] + c[r] * mult); }); }
function capRes(p) {
  const cap = capacity(p); const lost = {};
  RES.forEach(r => { if (p.res[r] > cap) { lost[r] = p.res[r] - cap; p.res[r] = cap; } });
  return lost;
}
function reduceCost(cost, n) {
  const c = { ...cost };
  for (let i = 0; i < n; i++) { const r = ['m', 's', 'w', 'f'].find(x => c[x] > 0); if (!r) break; c[r]--; }
  return c;
}
function effectiveCost(p, base, kind) {
  let c = { ...base };
  if (kind === 'build') {
    if (hasSkill(p, 11)) c = reduceCost(c, 1);
    if (evFx(p, 'buildDiscount')) c = reduceCost(c, evFx(p, 'buildDiscount'));
  } else if (kind === 'destroy') {
    if (hasSkill(p, 10)) c = reduceCost(c, 1);
  } else if (kind === 'distant') {
    if (hasSkill(p, 7)) c = reduceCost(c, 1);
  } else if (kind === 'link') {
    if (hasSkill(p, 11)) c = reduceCost(c, 1);
  }
  return c;
}
// returns a payment plan {pay:{...}} or null. Inventors may swap one missing unit for any other resource.
function payPlan(p, cost, kind) {
  const pay = { ...cost }; let short = 0, shortRes = null;
  RES.forEach(r => { const need = pay[r] || 0; if (p.res[r] < need) { short += need - p.res[r]; shortRes = r; } });
  if (short === 0) return { pay };
  if (short === 1 && (kind === 'build' || kind === 'link') && hasSkill(p, 27)) {
    const sub = RES.find(r => r !== shortRes && p.res[r] - (pay[r] || 0) >= 1);
    if (sub) { pay[shortRes]--; pay[sub] = (pay[sub] || 0) + 1; return { pay, swapped: `${RES_ICON[shortRes]}→${RES_ICON[sub]}` }; }
  }
  return null;
}
function canPay(p, cost, kind) { return !!payPlan(p, cost, kind); }
// why a cost cannot be paid: what is missing of each resource
function needsText(p, cost) {
  const short = RES.filter(r => (cost[r] || 0) > p.res[r]).map(r => `${cost[r] - p.res[r]}${RES_ICON[r]}`);
  return `Needs ${costStr(cost)}${short.length ? ` – you are short of ${short.join(' ')}` : ''}.`;
}
function doPay(p, cost, kind) { const plan = payPlan(p, cost, kind); if (!plan) return false; gain(p, plan.pay, -1); return true; }

// ---------- year / season / turn ----------
function startYear() {
  G.events = EV_GROUPS.map(grp => {
    const of = ids => ids.filter(id => evGroup(id) === grp);
    if (!of(G.decks.event).length) G.decks.event.unshift(...shuffle(of(Object.keys(EVENTS).map(Number)).filter(id => !G.eventHistory.includes(id))));
    if (!of(G.decks.event).length) G.decks.event.unshift(...shuffle(of(Object.keys(EVENTS).map(Number))));
    const i = G.decks.event.map(evGroup).lastIndexOf(grp);
    return G.decks.event.splice(i, 1)[0];
  });
  delete G.event; G.applesYear = 0;
  // where everyone stands as the year begins: the Year in Review shows what each expedition gained since
  (G.yearSnap = G.yearSnap || {})[G.year] = G.players.map(q => ({ pp: q.pp + buildingPP(q), apples: q.apples || 0, conq: q.conquest || 0 }));
  if (G.year > 1) G.pending.push({ t: 'info', title: `Year ${G.year - 1} in review`, review: G.year - 1, html: '' });
  (G.tale = G.tale || []).push({ y: G.year, s: 0, year: G.events.slice() });
  G.events.forEach(id => { G.eventHistory.push(id); const e = EVENTS[id]; log(`📜 Year ${G.year} event: <b>${e.name}</b> — ${e.text}`, 'big'); });
  G.pending.push({ t: 'info', title: `Year ${G.year} – the year's events`, html: `<div class="evrow">${G.events.map(id => eventCardHTML(id)).join('')}</div>`, events: G.events.slice() });
  G.events.forEach(id => applyYearEvent(EVENTS[id]));
}

function applyYearEvent(e) {
  const fx = e.fx || {};
  live().forEach(p => {
    const protectedP = e.kind === 'nature' && hasSkill(p, 14);
    if (protectedP && (fx.half || fx.quake || fx.plague)) { log(`🛡️ ${p.name}'s Guardians protect the expedition from ${e.name}.`); return; }
    if (fx.half) { const lost = Math.ceil(p.res[fx.half] / 2); p.res[fx.half] -= lost; if (lost) log(`${p.name} loses ${lost}${RES_ICON[fx.half]}.`); }
    if (fx.gain) { gain(p, fx.gain); capRes(p); }
    if (fx.freeBuild) p.freeBuild = (p.freeBuild || 0) + fx.freeBuild;
    if (fx.plague) { const n = unitsOf(p).length; G.units = G.units.filter(u => u.owner !== p.id); if (n) log(`☠️ ${p.name}'s ${n} explorers/ships return home.`); }
    if (fx.inspire) {
      let made = 0;
      while (countOf(p, 'explorer') < Math.min(BOARD.explorer.max, countOf(p, 'camp'))) { const camp = buildingsOf(p, 'camp')[0]; addUnit(p, 'explorer', camp.loc.cell); made++; }
      while (countOf(p, 'ship') < Math.min(BOARD.ship.max, countOf(p, 'harbor'))) { const h = buildingsOf(p, 'harbor')[0]; addUnit(p, 'ship', h.loc.cell, harborRun(h)); made++; }
      if (made) log(`✨ ${p.name} recruits and launches ${made} explorers/ships for free.`);
    }
  });
  if (fx.quake) {
    const ring = DIRS.map((d, i) => nbKey(hkey(0, 0), i));
    const before = G.buildings.length;
    G.buildings = G.buildings.filter(b => {
      if (b.base) return true;
      const hit = locCells(b.loc).some(c => ring.includes(c) || c === hkey(0, 0));
      if (!hit) return true;
      return hasSkill(P(b.owner), 14);
    });
    const lost = before - G.buildings.length;
    if (lost) log(`🌋 The earthquake destroys ${lost} buildings around the centre.`);
    trimAllUnits();
  }
}

function startTurn() {
  const p = cur();
  G.phase = 'collect';
  G.turn = { pid: p.id, collected: false, collectReport: null, explored: false, draw: null, rot: 0, source: null, moved: [], attacked: [], tradesLeft: 0, builds: 0, invokes: 0, sel: null, deploy: null };
  G.handoff = true;
}

const PHASES = ['collect', 'explore', 'conquer', 'build', 'feed'];
const PHASE_LABEL = { collect: 'I. Collect', explore: 'II. Explore', conquer: 'III. Conquer', build: 'IV. Build', feed: 'V. Feed' };

function nextPhase() {
  const t = G.turn;
  if (G.phase === 'collect' && !t.collected) doCollect();
  if (G.phase === 'explore' && t.draw) return 'Place the drawn land first.';
  if (G.phase === 'explore' && !t.explored && G.bag.length) return 'Exploring is mandatory: draw a land (or explore a distant one) first.';
  const i = PHASES.indexOf(G.phase);
  if (G.phase === 'feed') { endTurn(); return null; }
  G.phase = PHASES[i + 1];
  t.sel = null; t.deploy = null;
  if (G.phase === 'feed') doFeed();
  return null;
}

function endTurn() {
  checkPublicDecrees(cur());
  G.turnIdx++;
  if (G.turnIdx >= G.order.length) { endSeason(); G.turnIdx = 0; if (G.gameOver) return; }
  startTurn();
}

function endSeason() {
  const s = G.season;
  log(`⏳ End of ${SEASONS[s]}, year ${G.year}.`, 'big');
  // relics
  live().forEach(p => p.treasures.forEach(tid => {
    const t = TREASURES[tid];
    if (t.kind === 'relic' && t.seasons.includes(s)) { p.pp += t.pp; log(`🏺 ${p.name}'s ${t.name} gives +${t.pp} prestige.`); }
  }));
  // challenges
  const e = yearChallenge();
  if (e && e.when.includes(s)) resolveChallenge(e);
  // end of year
  if (s === 3) {
    const scoreNow = p => p.pp + buildingPP(p);
    const prev = G.order.slice();
    G.order.sort((a, b) => (scoreNow(P(a)) - scoreNow(P(b))) || (prev.indexOf(a) - prev.indexOf(b)));
    G.order.forEach((pid, i) => { P(pid).sun = i + 1; });
    log(`👑 The merciful King sets the new expedition order: ${G.order.map(id => P(id).name).join(' → ')}.`);
  }
  // advance sandglass
  G.season = (s + 1) % 4;
  if (G.season === 0) G.year++;
  // end check
  if (G.bag.length === 0) {
    G.endReason = 'The Unknown World is fully explored – the tile bag is empty.';
    finishGame();
    return;
  }
  // ...or when all the golden apples of the tree have been picked
  if (G.gardenApples === 0 && (G.applesGrown || 0) >= APPLES_TOTAL) {
    G.endReason = `All ${APPLES_TOTAL} golden apples of Hesperia have been gathered.`;
    finishGame();
    return;
  }
  gardenGrow();
  if (G.season === 0) startYear();
}

function resolveChallenge(e) {
  const ps = live(); const vals = ps.map(p => metrics(p)[e.metric]);
  const target = e.best === 'min' ? Math.min(...vals) : Math.max(...vals);
  // everyone sees the result in a window: who won (or why nobody did) and every expedition's count
  const show = (head, winner) => G.pending.push({ t: 'info', winner: winner ? winner.id : null, title: `👑 Royal Challenge – ${e.name}`, html: `<p><b>${head}</b></p><table class="rtab"><tr><th>Expedition</th><th>${e.name.replace(/^(Most|Fewest) /, '')}</th></tr>${ps.map((p, i) => `<tr${p === winner ? ' style="font-weight:800;background:#fff1b8"' : ''}><td>${p === winner ? '👑 ' : ''}${esc(p.name)}</td><td>${vals[i]}</td></tr>`).join('')}</table><p class="hint">${e.text}</p>` });
  const season = SEASONS[G.season];
  if (e.best === 'max' && target <= 0) { log(`👑 Royal Challenge "${e.name}": nobody qualifies.`); show(`End of ${season}: nobody qualifies, so nobody wins.`); return; }
  const winners = ps.filter((p, i) => vals[i] === target);
  if (e.best === 'min' && target === 0 && winners.length === ps.length) { log(`👑 Royal Challenge "${e.name}": everyone has none, so nobody wins.`); show(`End of ${season}: everyone has none, so nobody wins.`); return; }
  // only one player can win a Royal Challenge: a tie for the lead means nobody wins
  if (winners.length > 1) { const tied = `${winners.slice(0, -1).map(p => p.name).join(', ')} and ${winners[winners.length - 1].name}`; log(`👑 Royal Challenge "${e.name}": ${tied} are tied, so nobody wins.`); show(`End of ${season}: ${esc(tied)} are tied, so nobody wins.`); return; }
  const [mv, dec, pp] = e.reward; // Royal Challenges no longer give skills (user, 2026-12-18): skills are only bought with conquering tokens
  winners.forEach(p => {
    let mvN = mv, ppN = pp;
    if (hasSkill(p, 25)) { mvN++; ppN++; }
    p.pp += ppN;
    tale(`${p.name} wins the King's challenge "${e.name}".`, p.id);
    log(`👑 ${p.name} wins the Royal Challenge "${e.name}" (+${ppN} prestige, ${mvN} MV).`, 'good');
    show(`End of ${season}: ${esc(p.name)} wins! +${ppN} prestige, ${mvN} MV, and ${dec} decree${dec === 1 ? '' : 's'} to choose from.`, p);
    queueMV(p, mvN, `Royal Challenge: ${e.name}`);
    const opts = drawN('decree', dec);
    if (opts.length) G.pending.push({ t: 'decreePick', pid: p.id, options: opts, why: `Royal Challenge: choose 1 of ${opts.length} decrees` });
  });
}

function drawN(deck, n) { const out = []; for (let i = 0; i < n && G.decks[deck].length; i++) out.push(G.decks[deck].pop()); return out; }
function gainSkill(p) {
  const id = G.decks.skill.pop(); if (!id) return;
  p.skills.push(id); log(`🎓 ${p.name} gains the skill <b>${SKILLS[id].name}</b>.`, 'good');
  G.pending.push({ t: 'info', pid: p.id, title: `New skill: ${SKILLS[id].name}`, html: cardImg('skill', id, 'big') });
}
// skills are bought with conquering tokens: the 1st costs 2, the 2nd 3, the 3rd 4 …
function skillCost(p) { return 2 + (p.boughtSkills || 0); }
function buySkill() {
  const p = cur(); if (G.gameOver || G.pending.length) return 'Finish what is open first.';
  const cost = skillCost(p);
  if (p.conquest < cost) return `A skill costs ${cost} conquering tokens – you have ${p.conquest}.`;
  const opts = drawN('skill', 2); if (!opts.length) return 'No skills are left.';
  p.conquest -= cost; p.boughtSkills = (p.boughtSkills || 0) + 1;
  log(`🎓 ${p.name} spends ${cost} conquering tokens on a skill.`);
  G.pending.push({ t: 'skillPick', pid: p.id, options: opts, why: `Spent ${cost} conquering tokens – choose 1 of ${opts.length} skills` });
  return null;
}
function takeSkill(p, id, others) {
  (others || []).forEach(o => G.decks.skill.unshift(o));
  p.skills.push(id); log(`🎓 ${p.name} gains the skill <b>${SKILLS[id].name}</b>.`, 'good');
}
function queueMV(p, n, why) { if (n > 0) G.pending.push({ t: 'mv', pid: p.id, n, why }); }

// ---------- I. Collect ----------
function collectPreview(p) {
  const tot = { f: 0, w: 0, s: 0, m: 0 }; const lines = []; let apples = 0; const src = []; let at = [];
  const add = (c, label) => { RES.forEach(r => { tot[r] += c[r] || 0; }); const s = costStr(c); if (s !== 'free') { lines.push(`${label}: ${s}`); src.push({ cells: at, c }); } };
  buildingsOf(p).forEach(b => {
    at = locCells(b.loc);
    if (b.type === 'camp') {
      if (b.base) add({ f: 1, w: 1 }, '⛺ Base camp');
      else add(tdef(cellAt(b.loc.cell)).res, '⛺ Camp');
    } else if (b.type === 'harbor') add({ f: 2 }, '⚓ Harbor');
    else if (b.type === 'sawmill') add({ w: 1 + (hasSkill(p, 29) ? 1 : 0) }, '🪚 Sawmill');
    else if (b.type === 'quarry') add({ s: 1 + (hasSkill(p, 30) ? 1 : 0) }, '⛏️ Quarry');
    else if (b.type === 'forge') add({ m: 1 + (hasSkill(p, 33) ? 1 : 0) }, '⚒️ Forge');
    else if (b.type === 'market') { const c = { f: 0, w: 0, s: 0, m: 0 }; locCells(b.loc).forEach(k => { const r = tdef(cellAt(k)).res; RES.forEach(x => { c[x] += r[x] || 0; }); }); add(c, '🏪 Market (3 lands)'); }
    else if (b.type === 'temple') add({ f: 1, w: 1, s: 1, m: 1 }, '🛕 Temple');
  });
  unitsOf(p).forEach(u => {
    at = [u.cell];
    const cell = cellAt(u.cell); const r = tdef(cell).res;
    if (cell.def === 'center') apples++;
    if (u.type === 'explorer') {
      const c = { w: r.w + (hasSkill(p, 3) ? 1 : 0), s: r.s + (hasSkill(p, 2) ? 1 : 0), m: r.m + (hasSkill(p, 4) ? 1 : 0), f: hasSkill(p, 5) ? r.f : 0 };
      add(c, '🚶 Explorer');
    } else {
      add({ f: r.f + (hasSkill(p, 23) ? 1 : 0) }, '⛵ Ship');
    }
  });
  const mod = evFx(p, 'collect');
  if (mod) { RES.forEach(r => { if (mod[r]) { tot[r] = Math.max(0, tot[r] + mod[r]); } }); lines.push(`🔮 Shaman: ${RES.filter(r => mod[r]).map(r => (mod[r] > 0 ? '+' : '') + mod[r] + RES_ICON[r]).join(' ')}`); }
  const pickers = apples; if (G.gardenApples !== undefined) apples = Math.min(apples, G.gardenApples); // one apple per piece, while apples last
  return { tot, lines, apples, pickers, src };
}
// a new golden apple grows on the tree of the Garden every season, until all 15 have grown
function gardenGrow() {
  if (G.gardenApples === undefined || (G.applesGrown || 0) >= APPLES_TOTAL) return;
  G.gardenApples++; G.applesGrown = (G.applesGrown || 0) + 1;
}

function doCollect() {
  const p = cur(); const t = G.turn; if (t.collected) return;
  const pr = collectPreview(p);
  G.lastCollect = { n: (G.logN || 0) + 1, pid: p.id, apples: pr.apples || 0, src: pr.src.map(x => ({ cells: x.cells, c: x.c })) }; // the map shows the resources flying home
  gain(p, pr.tot);
  if (pr.apples && !G.players.some(q => q.apples > 0)) tale(`${p.name} picks the first golden apple of Hesperia.`, p.id);
  if (pr.apples) { p.apples += pr.apples; G.applesYear = (G.applesYear || 0) + pr.apples; if (G.gardenApples !== undefined) G.gardenApples -= pr.apples;
    log(`🍏 ${p.name} puts ${pr.apples} golden apple${pr.apples > 1 ? 's' : ''} from the Garden of Hesperia in the basket (${p.apples} = ${applePP(p.apples)} prestige; ${G.gardenApples !== undefined ? `${G.gardenApples} left on the tree` : ''}).`, 'good'); }
  const lost = capRes(p);
  t.collected = true; t.tradesLeft = countOf(p, 'market');
  t.collectReport = { ...pr, lost };
  log(`${p.name} collects ${costStr(pr.tot)}${resSum(lost) ? ` (storage full, lost ${costStr(lost)})` : ''}.`);
}

function marketTrade(give, recv) {
  const p = cur(); const t = G.turn;
  if (t.tradesLeft <= 0 || give === recv) return 'No market exchange available.';
  if (p.res[give] < MARKET_RATE[give]) return `You need ${MARKET_RATE[give]}${RES_ICON[give]}.`;
  p.res[give] -= MARKET_RATE[give];
  let got = MARKET_RATE[recv] + (hasSkill(p, 8) ? 1 : 0);
  p.res[recv] += got; t.tradesLeft--;
  capRes(p);
  log(`🏪 ${p.name} trades ${MARKET_RATE[give]}${RES_ICON[give]} for ${got}${RES_ICON[recv]}.`);
  return null;
}

// ---------- II. Explore ----------
function exploreAnchors(p) {
  const s = new Set();
  unitsOf(p).forEach(u => { for (let i = 0; i < 6; i++) { const k = nbKey(u.cell, i); if (inMap(k) && !G.cells[k]) s.add(k); } });
  return s;
}
function fits(def, rot, k) {
  if (!inMap(k) || G.cells[k]) return false;
  const edges = edgesOfDefRot(def, rot); let touching = 0;
  for (let i = 0; i < 6; i++) {
    const nk = nbKey(k, i);
    if (!inMap(nk)) { if (edges[i] !== 'O') return false; continue; } // the sea around the Unknown World
    const nc = G.cells[nk]; if (!nc) continue;
    touching++;
    if (edgeOf(nc, (i + 3) % 6) !== edges[i]) return false;
  }
  return touching > 0;
}
function placements(p, def) {
  const out = []; const anchors = exploreAnchors(p);
  anchors.forEach(k => { for (let rot = 0; rot < 6; rot++) if (fits(def, rot, k)) out.push({ k, rot }); });
  return out;
}
function drawTile() {
  const p = cur(); const t = G.turn;
  if (t.explored || t.draw) return 'Already explored this turn.';
  if (!G.bag.length) return 'The bag is empty.';
  if (hasSkill(p, 28) && G.bag.length >= 2) {
    const opts = [G.bag.pop(), G.bag.pop()];
    G.pending.push({ t: 'tilePick', pid: p.id, options: opts, why: 'Historians: choose one land, the other returns to the bag' });
    return null;
  }
  setDraw(G.bag.pop(), 'bag');
  return null;
}
function setDraw(def, source, distantIdx) {
  const p = cur(); const t = G.turn;
  t.draw = def; t.source = source; t.distantIdx = distantIdx; t.rot = 0;
  const pl = placements(p, def);
  if (pl.length) t.rot = pl[0].rot;
  t.noFit = !pl.length;
}
function storeDistant() {
  const p = cur(); const t = G.turn;
  if (!t.draw) return 'No land drawn.';
  if (t.source === 'distant') return 'A land taken back from your Distant Discoveries must be placed.';
  if (t.source === 'sea') return 'The open sea you chose must be placed.';
  const marker = p.markers.length ? p.markers.shift() : -10;
  p.distant.push({ def: t.draw, marker });
  log(`🔭 ${p.name} ${t.noFit ? 'cannot place the land and keeps' : 'chooses to keep'} it as a Distant Discovery (${marker} prestige marker).`, 'warn');
  t.lastExplore = { def: t.draw, result: 'distant', marker };
  t.draw = null; t.noFit = false; t.explored = true;
  return null;
}
// Sailors: the land just drawn goes back to the box and an open-sea tile is placed instead – only where open sea fits
function canSea(p) {
  const t = G.turn;
  return !!(G.mode && G.mode.sea === 'sailors' && t && t.draw && t.source === 'bag' && G.oceanLeft > 0 && placements(p, 'ocean').length);
}
function seaDraw() {
  const p = cur(); const t = G.turn;
  if (!G.mode || G.mode.sea !== 'sailors') return 'Open sea is only used with the Sailors rules.';
  if (!t.draw || t.source !== 'bag') return 'Only a land just drawn from the bag can be turned into open sea.';
  if (!(G.oceanLeft > 0)) return 'No open-sea tiles are left.';
  const pl = placements(p, 'ocean'); if (!pl.length) return 'Open sea does not fit next to your Explorers or Ships.';
  (G.boxed = G.boxed || []).push(t.draw); G.oceanLeft--;
  log(`🌊 ${p.name} returns the land to the box and charts open sea instead.`);
  t.draw = 'ocean'; t.source = 'sea'; t.rot = pl[0].rot; t.noFit = false;
  return null;
}
function rotateDraw(dir) { const t = G.turn; if (t.draw) t.rot = (t.rot + dir + 6) % 6; }
function placeDraw(k) {
  const p = cur(); const t = G.turn;
  if (!t.draw) return 'No tile drawn.';
  if (!exploreAnchors(p).has(k)) return 'You may only explore next to your Explorers or Ships.';
  if (!fits(t.draw, t.rot, k)) return 'Edges do not match the neighbouring lands. Rotate the tile.';
  const def = TILES[t.draw];
  G.cells[k] = { def: t.draw, rot: t.rot, tokens: def.tr };
  log(`🗺️ ${p.name} explores a new land${def.tr ? ` with ${def.tr} treasure${def.tr > 1 ? 's' : ''}` : ''}.`);
  if (t.source === 'distant') {
    const d = p.distant.splice(t.distantIdx, 1)[0];
    if (d.marker !== -10) { p.markers.push(d.marker); p.markers.sort((a, b) => b - a); }
  }
  t.lastExplore = { def: t.draw, result: 'placed', k, rot: t.rot };
  t.draw = null; t.explored = true;
  return null;
}
function startDistant(idx) {
  const p = cur(); const t = G.turn;
  if (t.explored || t.draw) return 'Already explored this turn.';
  const d = p.distant[idx]; if (!d) return 'No such discovery.';
  if (!placements(p, d.def).length) return 'That land cannot be placed next to your Explorers or Ships yet.';
  const cost = effectiveCost(p, MARKER_COST[String(d.marker)], 'distant');
  if (!doPay(p, cost, 'distant')) return `Distant exploration costs ${costStr(cost)}.`;
  log(`🔭 ${p.name} pays ${costStr(cost)} for a distant exploration.`);
  setDraw(d.def, 'distant', idx);
  return null;
}
function cancelDistant() { const t = G.turn; if (t.source === 'distant' && t.draw) { /* refund not possible once paid; keep */ } }

// ---------- III. Conquer ----------
// Every explorer (ship) on the map uncovers a 👣 (☸️) on the player board, and each uncovered icon is +1 move
// for every one of your explorers (ships): with 3 explorers out, each may walk up to 3 lands.
function moveBudget(p, u) {
  if (u.type === 'explorer') return { base: Math.max(1, countOf(p, 'explorer')) + (hasSkill(p, 6) ? 1 : 0), road: 2 * countOf(p, 'monument') };
  return { base: Math.max(1, countOf(p, 'ship')) + (hasSkill(p, 1) ? 1 : 0) + 2 * countOf(p, 'lighthouse'), road: 0 };
}
// Ships sail from water to water: only out through an ocean edge of the bay they are in,
// arriving in the bay of the next land that touches that edge. Returns Map cell -> bay index.
// does this water of a land touch an edge where a bridge stands?
function runHasBridge(k, run) {
  const r = cellRuns(G.cells[k])[run] || [];
  return r.some(i => { const nk = nbKey(k, i); return G.cells[nk] && linkAt(edgeKey(k, nk)); });
}
// Ships may use the water of a land only while at least one of its ocean edges is free of bridges (user, 2026-12-18):
// a bay with a single ocean edge is closed by one bridge; a bay with four ocean edges stays open until all four carry bridges.
function runClosed(k, run) {
  const r = cellRuns(G.cells[k])[run] || [];
  return r.length > 0 && r.every(i => { const nk = nbKey(k, i); return G.cells[nk] && linkAt(edgeKey(k, nk)); });
}
function shipReach(u) {
  const p = P(u.owner); const b = moveBudget(p, u);
  const out = new Map(); const r0 = shipRun(u); const best = { [u.cell + '#' + r0]: b.base };
  out.paths = new Map(); // land -> route [{ k, run } or { sea: outside place }] that first reached it
  const q = [{ k: u.cell, run: r0, n: b.base, path: [{ k: u.cell, run: r0 }] }];
  while (q.length) {
    const s = q.shift(); if (s.n <= 0) continue;
    (cellRuns(G.cells[s.k])[s.run] || []).forEach(i => {
      const nk = nbKey(s.k, i); const nc = G.cells[nk];
      const step = (mk, nrun, sea) => {
        if (runClosed(mk, nrun)) return; // water whose every ocean edge carries a bridge is closed to ships
        const key = mk + '#' + nrun; const n = s.n - 1;
        if (best[key] !== undefined && best[key] >= n) return;
        best[key] = n;
        const path = s.path.concat(sea ? [{ sea }] : [], [{ k: mk, run: nrun }]);
        if (!out.has(mk) && !(mk === u.cell && nrun === r0)) { out.set(mk, nrun); out.paths.set(mk, path); }
        q.push({ k: mk, run: nrun, n, path });
      };
      if (!nc) {
        if (inMap(nk)) return; // an unexplored place inside the world: no sailing through it
        // open sea outside the edge of the world: sail out and come back in at any land with an ocean edge facing that water
        for (let j = 0; j < 6; j++) {
          const mk = nbKey(nk, j); const mc = G.cells[mk]; if (!mc) continue;
          const nrun = runIndexAt(mc, (j + 3) % 6); if (nrun < 0) continue;
          if (mk === s.k && nrun === s.run) continue;
          step(mk, nrun, nk);
        }
        return;
      }
      if (linkAt(edgeKey(s.k, nk))) return; // a bridge blocks the passage for ships
      const nrun = runIndexAt(nc, (i + 3) % 6); if (nrun < 0) return;
      step(nk, nrun);
    });
  }
  return out;
}
// Explorer routes: every land the explorer can reach, by the route that crosses the fewest bridges
// (each crossing wears a bridge down). Each step spends one move, so states are explored level by level.
function explorerRoutes(u) {
  const p = P(u.owner); const b = moveBudget(p, u);
  const states = new Map(); const start = { k: u.cell, b: b.base, r: b.road, c: 0, prev: null, via: null };
  states.set(`${u.cell}|${b.base}|${b.road}`, start);
  let level = [start]; const best = new Map();
  while (level.length) {
    const next = [];
    level.forEach(s => {
      const cell = G.cells[s.k];
      for (let i = 0; i < 6; i++) {
        const nk = nbKey(s.k, i); if (!G.cells[nk]) continue;
        const e = edgeOf(cell, i); const ek = edgeKey(s.k, nk); const link = linkAt(ek);
        let road = false, via = null;
        if (e !== 'O') road = e === 'F';
        else if (link && link.kind === 'bridge') { road = true; via = ek; }
        else continue;
        let nb = s.b, nr = s.r;
        if (road && nr > 0) nr--; else if (nb > 0) nb--; else continue;
        const key = `${nk}|${nb}|${nr}`; const c = s.c + (via ? 1 : 0);
        const old = states.get(key);
        if (old && old.c <= c) continue;
        const ns = { k: nk, b: nb, r: nr, c, prev: s, via };
        if (!old) next.push(ns); else Object.assign(old, ns);
        states.set(key, old || ns);
        const bc = best.get(nk); if (!bc || bc.c > c) best.set(nk, old || ns);
      }
    });
    level = next;
  }
  best.delete(u.cell);
  return best;
}
function routeBridges(s) { const out = []; for (; s; s = s.prev) if (s.via) out.push(s.via); return out; }
function reachable(u) {
  if (u.type === 'ship') return new Set(shipReach(u).keys());
  return new Set(explorerRoutes(u).keys());
}
// one crossing of a bridge by any explorer: it wears down and collapses when its durability is spent
function crossBridge(ek, p) {
  const l = linkAt(ek); if (!l) return;
  l.dur = bridgeDur(l) - 1;
  const nm = (BRIDGES[l.mat] || BRIDGES.wood).name.toLowerCase();
  if (l.dur <= 0) { G.links = G.links.filter(x => x !== l); log(`🌉 ${p.name} crosses the ${nm} bridge – it is worn out and collapses.`, 'bad'); }
  else log(`🌉 ${p.name} crosses the ${nm} bridge (${l.dur} crossing${l.dur === 1 ? '' : 's'} left).`);
}
function moveUnit(uid, k) {
  const p = cur(); const t = G.turn;
  const u = G.units.find(x => x.id === uid);
  if (!u || u.owner !== p.id) return 'Not your unit.';
  if (t.moved.includes(uid)) return 'This unit already moved this turn.';
  if (u.type === 'ship') {
    const m = shipReach(u); if (!m.has(k)) return 'Out of reach – ships only sail through connected water.';
    u.run = m.get(k); delete u.hb; G.lastMove = { id: u.id, path: m.paths.get(k) };
  } else {
    const route = explorerRoutes(u).get(k); if (!route) return 'Out of reach.';
    const path = []; for (let s = route; s; s = s.prev) path.unshift({ k: s.k }); G.lastMove = { id: u.id, path };
    G.trails = G.trails || {}; for (let i = 1; i < path.length; i++) { const key = [path[i - 1].k, path[i].k].sort().join('>'); G.trails[key] = (G.trails[key] || 0) + 1; } // worn paths on the map
    routeBridges(route).reverse().forEach(ek => crossBridge(ek, p));
  }
  u.cell = k; t.moved.push(uid);
  const cell = G.cells[k];
  log(`${u.type === 'ship' ? '⛵' : '🚶'} ${p.name} moves ${u.type === 'ship' ? 'a ship' : 'an explorer'}${cell.def === 'center' ? ' to the Garden of Hesperia 🍏' : ''}.`);
  if (cell.tokens > 0) {
    const n = cell.tokens; cell.tokens = 0;
    log(`💰 ${p.name} finds ${n} treasure${n > 1 ? 's' : ''}!`, 'good');
    G.lastTreasure = { n: (G.logN || 0), cell: k };
    for (let i = 0; i < n; i++) gainTreasure(p);
  }
  return null;
}
function gainTreasure(p, noScholar) {
  if (!G.decks.treasure.length) { log('The treasure deck is empty.'); return; }
  if (hasSkill(p, 13) && G.decks.treasure.length >= 2) {
    G.pending.push({ t: 'treasurePick', pid: p.id, options: drawN('treasure', 2), why: 'Treasure Hunters: choose 1 of 2 treasures', noScholar });
    return;
  }
  receiveTreasure(p, G.decks.treasure.pop(), noScholar);
}
function receiveTreasure(p, tid, noScholar) {
  const t = TREASURES[tid];
  p.treasures.push(tid);
  log(`${t.icon} ${p.name} discovers <b>${t.name}</b>.`, 'good');
  tale(`${p.name} unearths a treasure.`, p.id); // which one stays hidden from the other players
  G.pending.push({ t: 'info', pid: p.id, title: `Treasure found: ${t.name}`, html: cardImg('treasure', tid, 'big') });
  if (t.kind === 'relic' && hasSkill(p, 18)) { p.pp += 5; log(`⚗️ Alchemists: +5 prestige.`); }
  if (hasSkill(p, 22)) queueMV(p, 1, 'Archaeologists: treasure discovered');
  if (t.kind === 'map' && hasSkill(p, 17) && !noScholar) { log('📚 Scholars discover another treasure.'); gainTreasure(p, true); }
}
function deployCost(p, type) {
  const n = countOf(p, type); return BOARD[type].cost[n];
}
function canDeploy(p, type) {
  const t = G.turn; const n = countOf(p, type);
  if (n >= BOARD[type].max) return `All ${BOARD[type].name}s are out.`;
  const homes = type === 'explorer' ? countOf(p, 'camp') : countOf(p, 'harbor');
  if (n >= homes) return type === 'explorer' ? 'Build another Camp to recruit more Explorers.' : 'Build a Harbor to launch a Ship.';
  const lim = evFx(p, 'invokeLimit'); if (lim && t.invokes >= lim) return 'Depression: only 1 explorer or ship per turn this year.';
  if (!canPay(p, deployCost(p, type), 'deploy')) return needsText(p, deployCost(p, type));
  return null;
}
function deployHomes(p, type) {
  if (type === 'explorer') return buildingsOf(p, 'camp').map(b => b.loc.cell);
  return [...new Set(buildingsOf(p, 'harbor').filter(b => !runClosed(b.loc.cell, harborRun(b))).map(b => b.loc.cell))]; // not into water closed by bridges
}
function deploy(type, k) {
  const p = cur(); const t = G.turn;
  const err = canDeploy(p, type); if (err) return err;
  if (!deployHomes(p, type).includes(k)) return 'Choose one of your ' + (type === 'explorer' ? 'camps.' : 'harbors.');
  doPay(p, deployCost(p, type), 'deploy');
  const before = buildingPP(p);
  const h = type === 'ship' ? buildingsOf(p, 'harbor').find(b => b.loc.cell === k) : null;
  const u = addUnit(p, type, k, h ? harborRun(h) : 0); t.moved.push(u.id); t.invokes++;
  if (h) { const cell = G.cells[k], sp = harborSpots(cell.def, cell.rot), j = h.loc.spot !== undefined ? h.loc.spot : harborsAt(k).indexOf(h); const s = sp[j] || sp[0]; if (s) u.hb = s.th; } // a new ship floats in front of its harbor
  const gainPP = buildingPP(p) - before;
  log(`${type === 'ship' ? '⛵' : '🚶'} ${p.name} ${type === 'ship' ? 'launches' : 'recruits'} a new ${BOARD[type].name}${gainPP ? ` (+${gainPP} prestige)` : ''}.`);
  return null;
}
// Conflict: the most expensive space of that piece's row + 1 Metal (fixed, the same for everyone).
function conquerBase(type) { const c = BOARD[type].cost; return { ...c[c.length - 1] }; }
function conquerCost(p, target) {
  const base = conquerBase(target.obj.type);
  if (hasSkill(p, 9)) { // Strategists: 2 Wood or 2 Fish instead of the extra Metal
    const withW = effectiveCost(p, { ...base, w: (base.w || 0) + 2 }, 'destroy');
    const withF = effectiveCost(p, { ...base, f: (base.f || 0) + 2 }, 'destroy');
    return canPay(p, withW, 'destroy') || !canPay(p, withF, 'destroy') ? withW : withF;
  }
  return effectiveCost(p, { ...base, m: (base.m || 0) + 1 }, 'destroy');
}
function conflicts(p) {
  const out = [];
  presenceCells(p, true).forEach(k => enemiesAt(p, k).forEach(e => out.push({ cell: k, ...e })));
  // dedupe buildings seen from 2 cells
  const seen = new Set();
  return out.filter(x => { const id = x.obj.id; if (seen.has(id)) return false; seen.add(id); return true; });
}
// Defenders: a building is guarded while its owner has an Explorer or Ship on a land it stands on.
function guardsOf(c) {
  if (c.kind === 'unit') return [];
  const cells = locCells(c.obj.loc);
  return G.units.filter(u => u.owner === c.obj.owner && cells.includes(u.cell));
}
// Each explorer or ship may conquer one enemy piece (explorer, ship or building) per turn, standing where that piece is.
function attackersFor(p, c) {
  const cells = c.kind === 'unit' ? [c.obj.cell] : locCells(c.obj.loc);
  const used = G.turn.attacked || [];
  return unitsOf(p).filter(u => cells.includes(u.cell) && !used.includes(u.id));
}
// Why the conqueror cannot put their own piece in its place (null = they can).
function replaceBlock(p, victim, type) {
  const B = BOARD[type];
  if (countOf(p, type) >= B.max) return `no ${B.name} left on the board`;
  if (type === 'explorer' && countOf(p, 'explorer') >= countOf(p, 'camp')) return 'no spare Camp for another Explorer';
  if (type === 'ship' && countOf(p, 'ship') >= countOf(p, 'harbor')) return 'no spare Harbor for another Ship';
  return null;
}
// The piece returns to its owner's board (they lose the prestige of their last filled space).
// The conqueror puts the same piece of their own there (normal prestige) and takes 1 conquering token;
// if they cannot, they gain the prestige the owner lost and 2 tokens. Losing every building knocks a player out
// (see knockOut). dry = only work it out.
function resolveConquest(p, c, dry) {
  const victim = P(c.obj.owner); const type = c.obj.type;
  const saved = { units: G.units, buildings: G.buildings, nextId: G.nextId };
  const why = replaceBlock(p, victim, type);
  const vBefore = buildingPP(victim), aBefore = buildingPP(p);
  if (c.kind === 'unit') G.units = G.units.filter(u => u.id !== c.obj.id);
  else G.buildings = G.buildings.filter(b => b.id !== c.obj.id);
  const lost = vBefore - buildingPP(victim);
  let placed = null;
  if (!why) placed = c.kind === 'unit' ? addUnit(p, type, c.obj.cell, c.obj.run) : addBuilding(p, type, { ...c.obj.loc });
  const gainPP = why ? lost : buildingPP(p) - aBefore;
  const out = { victim, type, why, lost, gainPP, tokens: why ? 2 : 1, placed };
  if (dry) { G.units = saved.units; G.buildings = saved.buildings; G.nextId = saved.nextId; }
  return out;
}
function attack(targetId) {
  const p = cur(); const t = G.turn;
  const c = conflicts(p).find(x => x.obj.id === targetId);
  if (!c) return 'No such conflict.';
  if (guardsOf(c).length) return `Guarded: first conquer ${P(c.obj.owner).name}'s Explorers and Ships on that land.`;
  const by = attackersFor(p, c)[0];
  if (!by) return 'Each Explorer or Ship can conquer only one piece per turn – none of yours there is free.';
  const cost = conquerCost(p, c);
  if (!doPay(p, cost, 'destroy')) return `Conquering costs ${costStr(cost)}.`;
  (t.attacked = t.attacked || []).push(by.id);
  const wasBase = c.kind === 'building' && c.obj.base;
  const r = resolveConquest(p, c, false);
  const name = BOARD[r.type].name;
  const baseStr = wasBase && !G.buildings.includes(c.obj) ? moveBase(r.victim) : '';
  if (r.placed && c.kind === 'unit') { t.moved.push(r.placed.id); t.attacked.push(r.placed.id); }
  if (r.why) p.pp += r.lost;
  p.conquest += r.tokens;
  const lostRes = c.kind === 'building' && r.type === 'camp' ? capRes(r.victim) : {};
  const lostStr = Object.keys(lostRes).length ? ` ${r.victim.name}'s storehouse shrinks: −${costStr(lostRes)}.` : '';
  const vStr = r.lost ? ` ${r.victim.name} loses ${r.lost} prestige.` : '';
  if (r.why) log(`⚔️ ${p.name} conquers ${r.victim.name}'s ${name} (paid ${costStr(cost)}).${vStr} No ${name} to put in its place (${r.why}): ${p.name} ${r.gainPP ? `gains ${r.gainPP} prestige and` : "takes"} 2 conquering tokens.${lostStr}`, 'warn');
  else log(`⚔️ ${p.name} conquers ${r.victim.name}'s ${name} (paid ${costStr(cost)}) and puts their own ${name} there${r.gainPP ? ` (+${r.gainPP} prestige)` : ''}, taking a conquering token.${vStr}${lostStr}`, 'warn');
  tale(`${p.name} conquers ${r.victim.name}'s ${name}.`, p.id);
  if (baseStr) log(baseStr);
  trimUnits(r.victim);
  if (!buildingsOf(r.victim).length) knockOut(r.victim, p);
  return null;
}
// Death match: a player who loses every building (the last Base Camp included) is out of the game at once.
function knockOut(v, by) {
  v.out = true; v.outYear = G.year;
  G.units = G.units.filter(u => u.owner !== v.id);
  G.pending = G.pending.filter(it => it.pid !== v.id);
  // the conqueror takes all of the loser's cards: Royal Decrees (public ones stay public), skills and treasures
  const got = [];
  if (v.decrees.length) { by.decrees.push(...v.decrees); got.push(`${v.decrees.length} decree${v.decrees.length > 1 ? 's' : ''}`); }
  const newSkills = v.skills.filter(id => !by.skills.includes(id));
  if (newSkills.length) { by.skills.push(...newSkills); got.push(newSkills.map(id => SKILLS[id].name).join(', ')); }
  if (v.treasures.length) { by.treasures.push(...v.treasures); got.push(`${v.treasures.length} treasure${v.treasures.length > 1 ? 's' : ''}`); }
  v.decrees = []; v.skills = []; v.treasures = [];
  const i = G.order.indexOf(v.id);
  if (i >= 0) { G.order.splice(i, 1); if (i < G.turnIdx) G.turnIdx--; }
  tale(`${by.name} takes ${v.name}'s last building – ${v.name}'s expedition is lost.`, by.id);
  log(`💀 ${by.name} has conquered ${v.name}'s last building: ${v.name}'s expedition is lost and leaves the game.`, 'big');
  if (got.length) log(`🃏 ${by.name} takes all of ${v.name}'s cards: ${got.join('; ')}.`, 'good');
  if (live().length <= 1) { G.endReason = `${by.name} is the last expedition standing.`; finishGame(); }
}
// A player may never have more Explorers on the map than Camps, nor more Ships than Harbors.
// When a camp or harbor is lost, the extra units return to the board (the most recently placed first).
// More explorers than camps (or ships than harbors): the owner chooses which of them return to the board
// (user, 2026-12-18). When all of that kind must go, there is nothing to choose.
const UNIT_HOME = { explorer: 'camp', ship: 'harbor' };
const unitExtra = (p, u) => countOf(p, u) - countOf(p, UNIT_HOME[u]);
function trimUnits(p) {
  ['explorer', 'ship'].forEach(u => {
    const extra = unitExtra(p, u); if (extra <= 0) return;
    if (extra >= countOf(p, u)) {
      G.units = G.units.filter(x => !(x.owner === p.id && x.type === u));
      log(`↩️ ${p.name} has no ${BOARD[UNIT_HOME[u]].name.toLowerCase()} left: all ${BOARD[u].name.toLowerCase()}s return to the board.`, 'warn');
      return;
    }
    if (G.pending.some(it => it.t === 'unitReturn' && it.pid === p.id && it.utype === u)) return;
    G.pending.push({ t: 'unitReturn', pid: p.id, utype: u });
    log(`↩️ ${p.name} has more ${BOARD[u].name.toLowerCase()}s than ${BOARD[UNIT_HOME[u]].name.toLowerCase()}s: ${extra} must return to the board.`, 'warn');
  });
}
function returnUnit(pid, uid) {
  const it = G.pending[0];
  if (!it || it.t !== 'unitReturn' || it.pid !== pid) return 'Nothing to return now.';
  const u = G.units.find(x => x.id === uid && x.owner === pid && x.type === it.utype); if (!u) return 'Choose one of your own pieces.';
  const p = P(pid);
  G.units = G.units.filter(x => x.id !== uid);
  if (G.turn && G.turn.sel === uid) G.turn.sel = null;
  log(`↩️ ${p.name} returns ${u.type === 'ship' ? 'a ship' : 'an explorer'} to the board.`);
  if (unitExtra(p, it.utype) <= 0) G.pending.shift();
  return null;
}
function trimAllUnits() { G.players.forEach(trimUnits); }
// A player always has a Base Camp: when it is conquered, their oldest remaining camp becomes the new one
// (its +1🐟 +1🪵 income, and the place Medics send hungry explorers).
function moveBase(p) {
  const camps = buildingsOf(p, 'camp'); if (!camps.length || camps.some(b => b.base)) return '';
  const nb = camps.reduce((a, b) => (b.id < a.id ? b : a)); nb.base = true; p.startCell = nb.loc.cell;
  return `⛺ ${p.name}'s Base Camp moves to their oldest remaining camp.`;
}

// ---------- IV. Build ----------
function buildOptions(p) {
  const opts = []; const seen = new Set();
  const pres = presenceCells(p, true);
  // a land that holds any piece of another player (building, explorer or ship) is closed to you (bridges are neutral and not affected)
  const rival = new Set(); G.buildings.forEach(b => { if (b.owner !== p.id) locCells(b.loc).forEach(c => rival.add(c)); }); G.units.forEach(u => { if (u.owner !== p.id) rival.add(u.cell); });
  const push = o => { if (o.type !== 'bridge' && o.cells.some(c => rival.has(c))) return; if (!seen.has(o.id)) { seen.add(o.id); opts.push(o); } };
  pres.forEach(k => {
    const cell = G.cells[k]; const def = tdef(cell);
    // centre spot
    const sp = SPOT[def.spot];
    if (sp && sp.type !== 'volcano' && !buildingAtCenter(k)) push({ id: 'c:' + k, type: sp.type, loc: { kind: 'center', cell: k }, cells: [k] });
    // harbor spots
    if (def.hb > 0 && harborsAt(k).length < def.hb) {
      const used = harborsAt(k).map((b, j) => b.loc.spot !== undefined ? b.loc.spot : j);
      const spot = [...Array(def.hb).keys()].find(j => !used.includes(j));
      push({ id: 'h:' + k, type: 'harbor', loc: { kind: 'harbor', cell: k, spot }, cells: [k] });
    }
    for (let i = 0; i < 6; i++) {
      const nk = nbKey(k, i); const nc = G.cells[nk]; if (!nc) continue;
      const e = edgeOf(cell, i); const ek = edgeKey(k, nk);
      if (e === 'F' && !buildingAtKey('edge', ek)) push({ id: 'e:' + ek, type: 'sawmill', loc: { kind: 'edge', key: ek }, cells: [k, nk] });
      if (e === 'M' && !buildingAtKey('edge', ek)) push({ id: 'e:' + ek, type: 'quarry', loc: { kind: 'edge', key: ek }, cells: [k, nk] });
      // bridge: between the two facing bridge spots across a shared ocean edge
      // ...never to or from open sea: there is no land to stand on (Sailors)
      if (e === 'O' && !def.sea && !TILES[nc.def].sea && !linkAt(ek) && !shipsAtEdge(k, i)) push({ id: 'b:' + ek, type: 'bridge', key: ek, cells: [k, nk], edge: { k, i } });
      // market corner
      const vc = vertexCells(k, i);
      if (vc.every(c => G.cells[c])) {
        const okM = marketAt(cell, i) && marketAt(G.cells[vc[1]], (i + 2) % 6) && marketAt(G.cells[vc[2]], (i + 4) % 6);
        const vk = vertexKey(k, i);
        if (okM && !buildingAtKey('vertex', vk)) push({ id: 'v:' + vk, type: 'market', loc: { kind: 'vertex', key: vk }, cells: vc, v: { k, i } });
      }
    }
  });
  return opts;
}
// A ship in the water on either side of an ocean edge is in the way of a bridge across it.
// a ship blocks a bridge only if that bridge would close the last free ocean edge of the water the ship is in
function shipsAtEdge(k, i) {
  const nk = nbKey(k, i);
  const closes = (ck, run, edge) => (cellRuns(G.cells[ck])[run] || []).every(j => j === edge || (G.cells[nbKey(ck, j)] && linkAt(edgeKey(ck, nbKey(ck, j)))));
  return G.units.some(u => u.type === 'ship' && ((u.cell === k && (cellRuns(G.cells[k])[shipRun(u)] || []).includes(i) && closes(k, shipRun(u), i))
    || (u.cell === nk && G.cells[nk] && (cellRuns(G.cells[nk])[shipRun(u)] || []).includes((i + 3) % 6) && closes(nk, shipRun(u), (i + 3) % 6))));
}
function buildCheck(p, o, useFree) {
  const t = G.turn;
  const lim = evFx(p, 'buildLimit'); if (lim && t.builds >= lim) return { err: 'Tremble Earth: only 1 building per turn this year.' };
  if (o.type === 'bridge') return { err: null };
  const n = countOf(p, o.type);
  if (n >= BOARD[o.type].max) return { err: `All your ${BOARD[o.type].name}s are built.` };
  const cost = useFree ? {} : effectiveCost(p, BOARD[o.type].cost[n], 'build');
  if (!canPay(p, cost, 'build')) return { err: needsText(p, cost), cost };
  return { err: null, cost };
}
function build(optId, opt2) {
  const p = cur(); const t = G.turn;
  const o = buildOptions(p).find(x => x.id === optId); if (!o) return 'That spot is not available.';
  if (o.type === 'bridge') { // neutral; Shaman predictions do not apply to bridges
    const mat = BRIDGES[opt2] ? opt2 : 'wood'; const B = BRIDGES[mat];
    const cost = bridgeCost(p, mat);
    if (!doPay(p, cost, 'link')) return `Needs ${costStr(cost)}.`;
    G.links.push({ id: G.nextId++, key: o.key, kind: o.type, mat, dur: B.dur, by: p.id });
    p.pp += B.pp;
    log(`🌉 ${p.name} builds a neutral ${B.name.toLowerCase()} bridge (${B.pp ? `+${B.pp} prestige, ` : ''}${B.dur} crossing${B.dur === 1 ? '' : 's'}).`);
    return null;
  }
  const useFree = opt2 === 'free' && p.freeBuild > 0;
  const chk = buildCheck(p, o, useFree); if (chk.err) return chk.err;
  doPay(p, chk.cost, 'build');
  if (useFree) p.freeBuild--;
  const before = buildingPP(p);
  addBuilding(p, o.type, o.loc);
  t.builds++;
  const gainPP = buildingPP(p) - before;
  if (['lighthouse', 'temple', 'monument'].includes(o.type)) tale(`${p.name} raises the ${BOARD[o.type].name}, a wonder of the Unknown World.`, p.id);
  else if (o.type === 'market' && countOf(p, 'market') === 1) tale(`${p.name} opens a market.`, p.id);
  else if (o.type === 'camp' && countOf(p, 'camp') === 3) tale(`${p.name}'s expedition grows to three camps.`, p.id);
  log(`🏗️ ${p.name} builds a ${BOARD[o.type].name}${useFree ? ' (Royal Help – free)' : ''}${gainPP ? ` (+${gainPP} prestige)` : ''}.`);
  return null;
}
// What a building would bring, worked out by placing it for a moment and taking it away again:
// prestige now, extra income each Collect, a completed row (end bonus) and a larger storehouse.
function buildPreview(p, o) {
  if (o.type === 'bridge') return null;
  const inc0 = collectPreview(p).tot, pp0 = buildingPP(p), cap0 = capacity(p);
  const rowN = type => PAIRED[type] ? Math.min(countOf(p, type), countOf(p, PAIRED[type])) : countOf(p, type);
  const full0 = rowN(o.type) >= BOARD[o.type].max;
  const id = G.nextId; const b = addBuilding(p, o.type, o.loc);
  const inc1 = collectPreview(p).tot, pp1 = buildingPP(p), cap1 = capacity(p);
  const full1 = rowN(o.type) >= BOARD[o.type].max;
  G.buildings = G.buildings.filter(x => x !== b); G.nextId = id;
  const inc = {}; RES.forEach(r => { if (inc1[r] !== inc0[r]) inc[r] = inc1[r] - inc0[r]; });
  return { pp: pp1 - pp0, inc, row: !full0 && full1 ? BOARD[o.type].bonus : 0, cap: cap1 - cap0, type: o.type, pairNeeded: PAIRED[o.type] && pp1 === pp0 ? (BOARD[o.type].pp || [])[countOf(p, o.type)] || 0 : 0 };
}
function previewText(pv) {
  if (!pv) return '';
  const parts = [];
  if (pv.pp) parts.push(`+${pv.pp}⭐ now`);
  else if (pv.pairNeeded) parts.push(`+${pv.pairNeeded}⭐ once its ${BOARD[PAIRED[pv.type]].name} is on the map`);
  const inc = RES.filter(r => pv.inc[r]).map(r => `${pv.inc[r] > 0 ? '+' : ''}${pv.inc[r]}${RES_ICON[r]}`).join(' ');
  if (inc) parts.push(`${inc} each Collect`);
  if (pv.cap) parts.push(`storehouse +${pv.cap}`);
  if (pv.row) parts.push(`completes the row: +${pv.row}⭐ at the end`);
  return parts.join(' · ');
}
function demolishOptions(p) {
  const pres = presenceCells(p, true);
  return buildingsOf(p).filter(b => !b.base && locCells(b.loc).some(c => pres.has(c)));
}
function demolish(bid) {
  const p = cur();
  const b = demolishOptions(p).find(x => x.id === bid); if (!b) return 'Cannot demolish that.';
  const n = countOf(p, b.type);
  const refund = BOARD[b.type].cost[n - 1];
  G.buildings = G.buildings.filter(x => x.id !== bid);
  gain(p, refund); capRes(p);
  log(`🔨 ${p.name} dismantles a ${BOARD[b.type].name} and recovers ${costStr(refund)}.`);
  trimUnits(p);
  return null;
}

// ---------- V. Feed ----------
function feedNeed(p) {
  const ne = countOf(p, 'explorer'), ns = countOf(p, 'ship');
  // accumulative: the 1st explorer eats 1, the 2nd 2, the 3rd 3, the 4th 4 (4 explorers = 10 fish); ships alike in wood
  const disc = evFx(p, 'feedDiscount') || 0; const surv = hasSkill(p, 24) ? 1 : 0;
  let fish = 0, wood = 0;
  for (let i = 0; i < ne; i++) fish += Math.max(0, BOARD.explorer.feed[i] - surv - disc);
  for (let i = 0; i < ns; i++) wood += Math.max(0, BOARD.ship.feed[i] - disc);
  return { f: fish, w: wood };
}
function doFeed() {
  const p = cur(); const t = G.turn; const report = [];
  const ppBefore = buildingPP(p);
  let medics = false;
  if (p.res.f < feedNeed(p).f && hasSkill(p, 16)) {
    unitsOf(p, 'explorer').forEach(u => { u.cell = p.startCell; });
    report.push(`🩺 Medics: hungry explorers return to the base camp (no fish paid).`);
    medics = true;
  }
  const need = () => { const n = feedNeed(p); if (medics) n.f = 0; return n; };
  // cannot pay in full: the explorer/ship on the last (most expensive) place goes back to the board, then recount
  while (p.res.f < need().f && countOf(p, 'explorer') > 0) {
    const ex = unitsOf(p, 'explorer'); const u = ex[ex.length - 1];
    G.units = G.units.filter(x => x.id !== u.id);
    report.push(`💀 An explorer starves and returns to its place on the player board.`);
  }
  while (p.res.w < need().w && countOf(p, 'ship') > 0) {
    const sh = unitsOf(p, 'ship'); const u = sh[sh.length - 1];
    G.units = G.units.filter(x => x.id !== u.id);
    report.push(`🪵 A ship cannot be repaired and returns to its place on the player board.`);
  }
  const n = need();
  p.res.f -= n.f; p.res.w -= n.w;
  const ne = countOf(p, 'explorer'), ns = countOf(p, 'ship');
  report.unshift(`Paid ${costStr(n)} to feed ${ne} explorer${ne === 1 ? '' : 's'}${ne > 1 ? ` (${Array.from({ length: ne }, (_, i) => i + 1).join('+')}🐟)` : ''} and repair ${ns} ship${ns === 1 ? '' : 's'}.`);
  const lost = ppBefore - buildingPP(p);
  if (lost > 0) report.push(`⭐ −${lost} prestige: a camp or harbor lost its explorer/ship.`);
  t.feedReport = report;
  report.forEach(r => log(`${p.name}: ${r}`, r.startsWith('💀') || r.startsWith('🪵 A') || r.startsWith('⭐') ? 'warn' : ''));
}

// ---------- decrees ----------
// A decree is made public or kept secret only at the moment it is taken (the starting decree is always secret);
// a decree in hand never changes side. Public: at most 3 flags, its public reward is taken at once.
const FLAGS = 3;
// a flag comes back to its owner once the public decree is completed (by anyone)
const flagsLeft = p => FLAGS - p.decrees.filter(d => d.pub && d.claimedBy === undefined).length;
// Spies: once per expedition, a secret decree goes to the bottom of the deck and the top one is taken instead
function spySwap(id) {
  const p = cur(); if (!hasSkill(p, 19) || p.spySwapped) return 'Your Spies have already made their swap.';
  const d = p.decrees.find(x => x.id === id && !x.pub); if (!d) return 'That is not one of your secret decrees.';
  const nid = G.decks.decree.pop(); if (!nid) return 'The decree deck is empty.';
  G.decks.decree.unshift(id); d.id = nid; p.spySwapped = true;
  log(`🕵️ ${p.name}'s Spies swap a secret decree for a new one.`);
}
function takeDecree(p, id, pub) {
  if (pub && flagsLeft(p) <= 0) pub = false;
  p.decrees.push({ id, pub });
  if (!pub) { log(`🔒 ${p.name} keeps a new secret decree.`); return null; }
  const D = DECREES[id];
  log(`🚩 ${p.name} proclaims Royal Decree ${D.id} publicly: "${D.goal}".`);
  D.gain.split(' ').forEach(tok => {
    if (tok === 'D') { const id = G.decks.decree.pop(); if (id) G.pending.push({ t: 'decreeSide', pid: p.id, id, why: `Reward of public decree ${D.id}: a new decree` }); return; }
    const m = tok.match(/^(\d+)(MV|W|S|M|F)$/); if (!m) return;
    const n = +m[1];
    if (m[2] === 'MV') queueMV(p, n, `Public decree ${D.id}`);
    else gain(p, { [m[2].toLowerCase()]: n });
  });
  capRes(p);
  return null;
}
// Public decrees lie open on the table with their owner's flag. Any player may complete one: it is checked at the
// end of every turn (and once more when the expedition ends). The first player to meet the goal claims it and gains
// its public prestige at once; if that is not the flag owner, the owner loses the decree's public penalty.
// Priority when several meet it at the same moment: the player whose turn ends, then the owner, then turn order.
function checkPublicDecrees(first) {
  const cache = new Map(); const mOf = q => { if (!cache.has(q.id)) cache.set(q.id, metrics(q)); return cache.get(q.id); };
  const turnOrder = G.order.map(id => G.players[id]);
  G.players.forEach(owner => owner.decrees.forEach(d => {
    if (!d.pub || d.claimedBy !== undefined) return;
    const D = DECREES[d.id];
    const cand = [first, owner, ...turnOrder].filter((q, i, a) => q && a.indexOf(q) === i);
    const who = cand.find(q => { const r = decreeProgress(D, mOf(q)); return r.val >= r.thr; }); if (!who) return;
    d.claimedBy = who.id;
    const win = D.pubWin + (hasSkill(who, 26) ? 2 : 0);
    who.pp += win; cache.clear();
    tale(`${who.name} fulfils the royal decree "${D.goal}".`, who.id);
    if (who === owner) log(`🚩 ${who.name} completes their public decree #${D.id} "${D.goal}" (+${win} prestige).`, 'good');
    else {
      owner.pp += D.pubLose;
      log(`🚩 ${who.name} completes ${owner.name}'s public decree #${D.id} "${D.goal}" (+${win} prestige); ${owner.name} loses ${-D.pubLose}.`, 'big');
    }
  }));
}

// ---------- metrics & scoring ----------
// Islands are formed by tiles: a body of land (forest and mountain, joined across shared land edges) with ocean on
// every side. A body that still has a land edge facing unexplored sea is not an island yet.
function landIslands() {
  const parent = {}; const find = x => (parent[x] === x ? x : (parent[x] = find(parent[x]))); const uni = (a, b) => { parent[find(a)] = find(b); };
  const open = {}; const keys = Object.keys(G.cells); keys.forEach(k => { parent[k] = k; });
  keys.forEach(k => {
    for (let i = 0; i < 6; i++) {
      if (edgeOf(G.cells[k], i) === 'O') continue;
      const nk = nbKey(k, i); if (G.cells[nk]) uni(k, nk); else open[k] = true;
    }
  });
  const comps = {};
  keys.forEach(k => { const r = find(k); (comps[r] = comps[r] || { cells: new Set(), open: false }); comps[r].cells.add(k); if (open[k]) comps[r].open = true; });
  return Object.values(comps).filter(c => !c.open);
}
// Lakes are formed by tiles: a body of water with land (forest or mountain) on every side.
function waterLakes() {
  // ocean runs per tile (contiguous ocean edges), joined across shared ocean edges; closed bodies are lakes.
  const parent = {}; const find = x => (parent[x] === x ? x : (parent[x] = find(parent[x]))); const uni = (a, b) => { parent[find(a)] = find(b); };
  const runOf = {}; const open = {};
  Object.keys(G.cells).forEach(k => {
    const cell = G.cells[k]; const e = [0, 1, 2, 3, 4, 5].map(i => edgeOf(cell, i));
    if (!e.includes('O')) return;
    let start = e.findIndex((x, i) => x !== 'O' && e[(i + 1) % 6] === 'O');
    if (e.every(x => x === 'O')) start = -1;
    let run = 0;
    for (let j = 1; j <= 6; j++) {
      const i = ((start + j) % 6 + 6) % 6;
      if (e[i] !== 'O') { run++; continue; }
      const id = k + '#' + (start === -1 ? 0 : run);
      runOf[k + ':' + i] = id; if (!parent[id]) parent[id] = id;
    }
  });
  Object.keys(runOf).forEach(ke => {
    const [k, iS] = ke.split(':'); const i = +iS; const nk = nbKey(k, i);
    const other = runOf[nk + ':' + ((i + 3) % 6)];
    if (other) uni(runOf[ke], other); else open[runOf[ke]] = true;
  });
  const comps = {};
  Object.keys(parent).forEach(id => { const r = find(id); (comps[r] = comps[r] || { cells: new Set(), open: false }); comps[r].cells.add(id.split('#')[0]); if (open[id]) comps[r].open = true; });
  return Object.values(comps).filter(c => !c.open);
}

// Building prestige is live: gained when placed, lost when the piece goes back to the board.
// Pentagon bonuses for complete rows are scored only at the end (computeScore).
// Camps pair with explorers and harbors with ships: a pair's points count only while both are on the map.
const PAIRED = { camp: 'explorer', harbor: 'ship' };
const plural = n => (n.endsWith('y') ? n.slice(0, -1) + 'ies' : n + 's');
// split: points of the placed pieces, and the pentagon bonuses for complete rows
function buildingParts(p) {
  let slots = 0; const pents = [];
  BUILDING_TYPES.forEach(type => {
    const n = PAIRED[type] ? Math.min(countOf(p, type), countOf(p, PAIRED[type])) : countOf(p, type);
    for (let i = 0; i < n; i++) slots += BOARD[type].pp[i] || 0;
    if (n >= BOARD[type].max && BOARD[type].bonus) pents.push([plural(BOARD[type].name) + (PAIRED[type] ? ' + ' + plural(BOARD[PAIRED[type]].name) : ''), BOARD[type].bonus]);
  });
  if (countOf(p, 'lighthouse') && countOf(p, 'temple') && countOf(p, 'monument')) pents.push(['Lighthouse + Temple + Monument', WONDERS_ALL_BONUS]);
  return { slots, pents, pentTotal: pents.reduce((a, x) => a + x[1], 0) };
}
function buildingPP(p) {
  let pp = 0;
  BUILDING_TYPES.forEach(type => {
    const n = PAIRED[type] ? Math.min(countOf(p, type), countOf(p, PAIRED[type])) : countOf(p, type);
    for (let i = 0; i < n; i++) pp += BOARD[type].pp[i] || 0;
  });
  return pp; // pentagon (row) bonuses are not included: they score only at the end of the expedition
}

function metrics(p) {
  const pres = presenceCells(p); const ctrl = controlledCells(p);
  const cells = [...ctrl].map(k => G.cells[k]).filter(Boolean); // controlled lands
  const marketCells = new Set(); buildingsOf(p, 'market').forEach(b => locCells(b.loc).forEach(c => marketCells.add(c)));
  const campOnMarket = buildingsOf(p, 'camp').some(b => marketCells.has(b.loc.cell));
  const sawOnMarket = buildingsOf(p, 'sawmill').some(b => locCells(b.loc).some(c => marketCells.has(c)));
  const quaOnMarket = buildingsOf(p, 'quarry').some(b => locCells(b.loc).some(c => marketCells.has(c)));
  const lakes = waterLakes().filter(l => [...l.cells].some(c => ctrl.has(c))).length;
  const centre = hkey(0, 0);
  const m = {
    harbors: countOf(p, 'harbor'), camps: buildingsOf(p, 'camp').filter(b => !b.base).length,
    sawmills: countOf(p, 'sawmill'), quarries: countOf(p, 'quarry'), forges: countOf(p, 'forge'), markets: countOf(p, 'market'),
    bridges: G.links.filter(l => l.key.split('|').some(c => pres.has(c))).length, // neutral: bridges touching your areas
    explorers: countOf(p, 'explorer'), ships: countOf(p, 'ship'),
    wonders: countOf(p, 'lighthouse') + countOf(p, 'temple') + countOf(p, 'monument'),
    skills: p.skills.length, treasures: p.treasures.length, spyglasses: p.distant.length,
    fishing: cells.filter(c => tdef(c).res.f > 0).length, foresting: cells.filter(c => tdef(c).res.w > 0).length,
    islands: landIslands().filter(l => [...l.cells].some(c => ctrl.has(c))).length, volcano: ctrl.has(centre) ? 1 : 0,
    nearCentre: DIRS.map((_, i) => nbKey(centre, i)).filter(k => pres.has(k)).length,
    mountains: cells.filter(c => tdef(c).edges.filter(e => e === 'M').length >= 3).length,
    lakes, apples: p.apples,
    metal: p.res.m, stone: p.res.s, wood: p.res.w, fish: p.res.f,
    campMarket: campOnMarket ? 1 : 0, sawMarket: sawOnMarket ? 1 : 0, quarryMarket: quaOnMarket ? 1 : 0,
    buildingPP: buildingPP(p), units: countOf(p, 'explorer') + countOf(p, 'ship'),
    buildingsLinks: buildingsOf(p).length + G.links.filter(l => l.key.split('|').some(c => pres.has(c))).length,
    areas: ctrl.size,
  };
  // public decrees this player has completed (their own or others'), for decree 29
  m.publicDone = G.players.reduce((a, o) => a + o.decrees.filter(d => d.pub && d.id !== 29 && d.claimedBy === p.id).length, 0);
  return m;
}
// progress toward a decree: one number against its threshold, or, for decrees with several parts, the parts met
function decreeProgress(D, m) {
  if (D.need) { const parts = Object.entries(D.need); return { val: parts.filter(([k, v]) => m[k] >= v).length, thr: parts.length }; }
  return { val: m[D.metric], thr: D.thr };
}
function decreeResult(p, d, m) {
  const D = DECREES[d.id]; const { val, thr } = decreeProgress(D, m);
  const done = val >= thr;
  let pts;
  if (d.pub) return { done: d.claimedBy !== undefined, pts: d.claimedBy !== undefined ? 0 : D.pubLose, claimedBy: d.claimedBy }; // claims were scored on the track
  else {
    pts = done ? D.secWin : D.secLose;
    if (done && D.extraPP && D.extraStep) pts += Math.floor((val - D.thr) / D.extraStep) * D.extraPP;
    if (done && D.id === 23 && m.volcano) pts += 5;
    if (done && D.id === 34) pts += (m.sawMarket ? 2 : 0) + (m.quarryMarket ? 2 : 0);
    if (done && (D.id === 35 || D.id === 36) && m.campMarket) pts += 3;
  }
  if (done && hasSkill(p, 26)) pts += 2;
  return { done, pts };
}
// leftover resources at the end: each type converts on its own (4 fish, 4 wood, 2 stone or 1 metal = 1 MV; the rest is lost); every 2 MV is 1 prestige
function resMV(p) { return RES.reduce((a, r) => a + Math.floor((p.res[r] || 0) / MARKET_RATE[r]), 0); }
function computeScore(p) {
  const m = metrics(p);
  const rows = [];
  const bp = buildingParts(p);
  rows.push(['Prestige track (events, challenges, relics, bridges, public decrees)', p.pp]);
  rows.push(['Buildings on the map', bp.slots]);
  rows.push([`Pentagon bonuses – end of game${bp.pents.length ? ' – ' + bp.pents.map(x => `${x[0]} ${x[1]}`).join(', ') : ' (no complete row)'}`, bp.pentTotal]);
  let dec = 0; p.decrees.forEach(d => { dec += decreeResult(p, d, m).pts; });
  rows.push(['Royal Decrees (secret, and public ones nobody completed)', dec]);
  let gems = 0, maps = 0;
  p.treasures.forEach(tid => { const t = TREASURES[tid]; if (t.kind === 'gem') gems += t.value + (hasSkill(p, 21) ? 3 : 0); });
  ['Lost Ruins', 'Secret Garden', 'Monolith'].forEach(set => { const c = p.treasures.filter(t => TREASURES[t].set === set).length; maps += MAP_SET_PP[c]; });
  if (hasSkill(p, 12)) maps += 3 * p.treasures.filter(t => TREASURES[t].kind === 'map').length;
  rows.push(['Gemstones', gems]);
  rows.push(['Treasure maps', maps]);
  rows.push([`Conquering tokens – end of game (${p.conquest} × ${CONQUEST_PP})`, p.conquest * CONQUEST_PP]);
  rows.push([`Golden apples – end of game (${p.apples} × ${APPLE_PP})`, applePP(p.apples)]);
  const topApples = Math.max(...G.players.map(q => q.apples || 0));
  const appleLeaders = G.players.filter(q => (q.apples || 0) === topApples).length; // only one can win it: a tie for the lead means nobody does
  rows.push([`Most golden apples – bonus${topApples > 0 && appleLeaders > 1 ? ' (tied lead: nobody wins it)' : ''}`, topApples > 0 && appleLeaders === 1 && p.apples === topApples ? APPLE_BONUS : 0]);
  rows.push(['Distant discoveries', p.distant.reduce((a, d) => a + d.marker + (hasSkill(p, 32) ? 2 : 0), 0)]);
  rows.push([`Resources – end of game (${resMV(p)} MV: 4🐟 = 4🪵 = 2🪨 = 1🔩 = 1 MV; 2 MV = 1 prestige)`, Math.floor(resMV(p) / 2)]);
  const total = rows.reduce((a, r) => a + r[1], 0);
  return { rows, total };
}
function finishGame() {
  checkPublicDecrees(cur());
  G.gameOver = true;
  // knocked-out players rank below everyone still in the game, the last one out first
  const scores = live().map(p => ({ p, s: computeScore(p) })).sort((a, b) => b.s.total - a.s.total)
    .concat(G.players.filter(p => p.out).sort((a, b) => (b.outYear || 0) - (a.outYear || 0)).map(p => ({ p, s: computeScore(p) })));
  G.final = scores.map(x => ({ pid: x.p.id, total: x.s.total, rows: x.s.rows, out: !!x.p.out }));
  tale(`${G.endReason} ${scores[0].p.name} wins the King's favour with ${scores[0].s.total} prestige.`, scores[0].p.id);
  log(`🏆 The expedition ends: ${G.endReason} ${scores[0].p.name} wins with ${scores[0].s.total} prestige!`, 'big');
}

// ---------- persistence ----------
function saveGame() { try { localStorage.setItem('terraquest-save', JSON.stringify(G)); } catch (e) { /* ignore */ } }
function loadGame() { try { const s = localStorage.getItem('terraquest-save'); if (s) { G = JSON.parse(s); return true; } } catch (e) { /* ignore */ } return false; }
