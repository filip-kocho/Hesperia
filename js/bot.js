// Hesperia – computer players ("bots").
// A bot looks one step ahead with the real rules: for every action it could take it copies the game, plays the action
// on the copy and judges the result with botEval – an estimate of the prestige it will have at the end of the
// expedition (points already scored, expected decrees, future income, apples, treasures within reach, pentagon rows
// near completion, the year's Royal Challenge, threats to its buildings). It plays the best action while that is
// clearly better than doing nothing, one action at a time, so people can watch.
'use strict';

const BOT = { timer: null, steps: 0, turnKey: null, opp: null };
const anyHuman = () => G.players.some(p => !p.bot);
const humanCount = () => G.players.filter(p => !p.bot).length;

// ---------- time and value ----------
// turns (= seasons) each player still has; the bag gives one land per turn
function botTurnsLeft() {
  return Math.max(0, Math.ceil(G.bag.length / live().length));
}
const botK = R => 0.2 + 1.05 * Math.min(1, R / 9); // prestige one MV of resources is worth: high early, low at the end
const botTime = R => Math.min(1, R / 5);           // how much time there is left to finish something
const mvOf = c => RES.reduce((a, r) => a + (c[r] || 0) * MV_QUARTERS[r], 0) / 4;

// how far a player is toward a decree, 0..1
function botProgress(D, m) {
  if (D.need) { const parts = Object.entries(D.need); return parts.reduce((a, [k, v]) => a + Math.min(1, Math.max(0, m[k]) / v), 0) / parts.length; }
  return Math.min(1, Math.max(0, m[D.metric]) / D.thr);
}
// expected points of a secret decree
function botDecreeEV(p, id, m, R) {
  const D = DECREES[id];
  const r = decreeResult(p, { id, pub: false }, m);
  if (r.done) return r.pts;
  const f = botProgress(D, m); const P = R <= 0 ? 0 : f * f * botTime(R);
  return P * (D.secWin + (hasSkill(p, 26) ? 2 : 0)) + (1 - P) * D.secLose;
}
// cheap score of an opponent, to notice when an action hurts them (conquest) or helps them
const botOppScore = o => o.pp + buildingPP(o) + o.conquest * CONQUEST_PP + applePP(o.apples);
function botOppMetrics() { if (!BOT.opp) BOT.opp = {}; return id => (BOT.opp[id] = BOT.opp[id] || metrics(G.players[id])); }

// resources one unit would gather on a land
function botGatherMV(p, u, k) {
  const r = tdef(G.cells[k]).res;
  if (u.type === 'ship') return (r.f + (hasSkill(p, 23) ? 1 : 0)) / 4;
  return mvOf({ w: r.w + (hasSkill(p, 3) ? 1 : 0), s: r.s + (hasSkill(p, 2) ? 1 : 0), m: r.m + (hasSkill(p, 4) ? 1 : 0), f: hasSkill(p, 5) ? r.f : 0 });
}

// share of the lands still in the bag that could not be placed next to any of the player's pieces
function botFitRisk(p) {
  const anchors = [...exploreAnchors(p)]; if (!anchors.length) return 1;
  const count = {}; G.bag.forEach(d => { count[d] = (count[d] || 0) + 1; });
  let bad = 0;
  Object.keys(count).forEach(def => { if (!anchors.some(k => { for (let rot = 0; rot < 6; rot++) if (fits(def, rot, k)) return true; return false; })) bad += count[def]; });
  return bad / G.bag.length;
}
// the most valuable building a piece standing on land k could raise there (centre spot, harbor, sawmill, quarry)
function botSpotValue(p, k, kv) {
  const cell = G.cells[k]; const def = tdef(cell); let best = 0;
  const consider = type => {
    const n = countOf(p, type); if (n >= BOARD[type].max) return;
    const cost = effectiveCost(p, BOARD[type].cost[n], 'build');
    let v = (BOARD[type].pp[n] || 0) - 0.5 * kv * mvOf(cost); if (!canPay(p, cost, 'build')) v *= 0.4;
    if (v > best) best = v;
  };
  const sp = SPOT[def.spot]; if (sp && sp.type !== 'volcano' && !buildingAtCenter(k)) consider(sp.type);
  if (def.hb > 0 && harborsAt(k).length < def.hb) consider('harbor');
  for (let i = 0; i < 6; i++) {
    const nk = nbKey(k, i); if (!G.cells[nk]) continue; const e = edgeOf(cell, i);
    if ((e === 'F' || e === 'M') && !buildingAtKey('edge', edgeKey(k, nk))) consider(e === 'F' ? 'sawmill' : 'quarry');
  }
  return 0.6 * best;
}

// ---------- the judgement: expected final prestige of player pid ----------
function botEval(pid) {
  const p = G.players[pid]; const R = botTurnsLeft(); const k = botK(R); const T = botTime(R);
  const m = metrics(p); const centre = hkey(0, 0);
  let v = computeScore(p).total;
  // secret decrees: expected result instead of "as if the game ended now"
  p.decrees.forEach(d => { if (!d.pub) v += botDecreeEV(p, d.id, m, R) - decreeResult(p, d, m).pts; });
  // open public decrees: anyone may claim them; the owner also escapes the penalty
  G.players.forEach(o => o.decrees.forEach(d => {
    if (!d.pub || d.claimedBy !== undefined) return;
    const D = DECREES[d.id]; const f = botProgress(D, m);
    v += 0.6 * f * f * T * (D.pubWin + (o.id === pid ? -D.pubLose : 0));
  }));
  // resources in the storehouse, income for the rest of the game, feeding
  const cap = capacity(p); const inc = collectPreview(p).tot; const fd = feedNeed(p);
  // hoarding pays less and less: stock beyond half the storehouse is worth half, income into a full storehouse little
  const held = {}, incC = {};
  RES.forEach(r => { const h = Math.min(p.res[r], cap); held[r] = Math.min(h, cap / 2) + 0.5 * Math.max(0, h - cap / 2); incC[r] = Math.min(inc[r], cap) * (p.res[r] >= cap - 1 ? 0.25 : 1); });
  v += k * mvOf(held);
  v += R * 0.65 * k * (mvOf(incC) - mvOf(fd));
  const mine = G.turn && G.turn.pid === pid && PHASES.indexOf(G.phase) < PHASES.indexOf('feed');
  const extra = r => (mine && !G.turn.collected ? inc[r] : 0);
  v -= 3 * Math.max(0, fd.f - p.res.f - extra('f')) + 2 * Math.max(0, fd.w - p.res.w - extra('w')); // a piece would starve
  if (inc.f < fd.f) v -= (fd.f - inc.f) * Math.min(R, 4) * 0.5;
  if (inc.w < fd.w) v -= (fd.w - inc.w) * Math.min(R, 4) * 0.3;
  // golden apples still to come from pieces in the Garden of Hesperia
  const onIsland = G.units.filter(u => u.owner === pid && u.cell === centre).length;
  const hunt = p.style === 'apples';
  if (onIsland && R) {
    const rivals = G.units.filter(u => u.owner !== pid && u.cell === centre).length; // the tree grows one apple a season for everyone
    const grow = G.gardenApples === undefined ? onIsland * R : Math.min(onIsland * R, (G.gardenApples || 0) + Math.min(R, APPLES_TOTAL - (G.applesGrown || 0)) * onIsland / (onIsland + rivals));
    v += (hunt ? 0.8 : 0.55) * applePP(grow);
    v += (hunt ? 12 : 5) * T; // standing on the island must beat merely being able to reach it
  }
  // apple hunters: open the lands around the Garden of Hesperia and keep one or two pieces heading there
  if (hunt && R > 1) {
    const dist = kk => { const { q, r } = hparse(kk); return (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2; };
    Object.keys(G.cells).forEach(kk => { const d = dist(kk); if (d === 1) v += 1.6 * T; else if (d === 2) v += 0.5 * T; });
    // how close each piece could be next turn (a bridge or a road that opens the way counts at once)
    const ds = unitsOf(p).filter(u => u.cell !== centre).map(u => {
      let d = dist(u.cell); reachable(u).forEach(kk => { d = Math.min(d, 0.6 + dist(kk)); }); return d;
    }).sort((x, y) => x - y);
    if (!onIsland && ds.length) v -= (ds.length > 1 ? 2.5 : 1.2) * ds[0] * T + (ds.length > 1 ? 0.8 * ds[1] * T : 0); // economy first while there is only one piece
    // a piece beside the island can lay a bridge to it; one already able to land there is worth more
    unitsOf(p).forEach(u => { if (u.cell === centre) return; if (reachable(u).has(centre)) v += 5 * T; else if (dist(u.cell) === 1) v += 2 * T; });
    // a second explorer or ship makes the run (and holding the island) more likely
    if (unitsOf(p).length < 2) v -= 4 * T;
  }
  // relics score again at the end of their seasons
  p.treasures.forEach(tid => { const t = TREASURES[tid]; if (t.kind === 'relic') v += t.pp * t.seasons.length * R / 4 * 0.9; });
  // rows close to their pentagon bonus, and camps/harbors waiting for their explorer/ship
  BUILDING_TYPES.forEach(type => {
    const B = BOARD[type]; const c = countOf(p, type);
    const n = PAIRED[type] ? Math.min(c, countOf(p, PAIRED[type])) : c;
    if (B.bonus && n > 0 && n < B.max) v += B.bonus * (n / B.max) ** 2 * 0.6 * T;
    if (PAIRED[type]) for (let i = n; i < c; i++) v += 0.6 * (B.pp[i] || 0);
  });
  const wonders = ['lighthouse', 'temple', 'monument'].filter(t => countOf(p, t)).length;
  if (wonders && wonders < 3) v += WONDERS_ALL_BONUS * (wonders / 3) ** 2 * 0.6 * T;
  // where the pieces can go next: treasure, the Garden of Hesperia, richer lands
  unitsOf(p).forEach(u => {
    let best = 0; const here = botGatherMV(p, u, u.cell);
    reachable(u).forEach(kc => {
      const c = G.cells[kc]; let s = 0;
      if (c.tokens > 0) s += 4.5 * c.tokens;
      if (kc === centre && R > 1) s += 3 + Math.min(R, 6);
      s += 0.5 * k * R * 0.3 * (botGatherMV(p, u, kc) - here);
      s += botSpotValue(p, kc, k);
      if (s > best) best = s;
    });
    v += 0.45 * best;
  });
  // lands to explore next to the pieces (exploring is impossible without them)
  if (G.bag.length) {
    const an = exploreAnchors(p).size; v += Math.min(an, 6) * 0.15;
    // a land that fits next to none of the pieces must be kept as a Distant Discovery (−1 … −5, then −10 each)
    const next = p.markers.length ? -p.markers[0] : 10;
    v -= botFitRisk(p) * next * Math.min(R, 3) * 0.7;
  }
  // buildings that could be raised where the pieces stand
  if (R > 0) {
    const byType = {};
    buildOptions(p).forEach(o => {
      if (o.type === 'bridge') return; const n = countOf(p, o.type); if (n >= BOARD[o.type].max) return;
      const val = (BOARD[o.type].pp[n] || 0) - 0.5 * k * mvOf(BOARD[o.type].cost[n] || {});
      byType[o.type] = Math.max(byType[o.type] || 0, val);
    });
    v += 0.3 * T * Object.values(byType).sort((a, b) => b - a).slice(0, 3).reduce((a, x) => a + Math.max(0, x), 0);
    // unguarded buildings that an enemy can reach next turn
    const reach = new Set();
    G.units.forEach(u => { if (u.owner === pid) return; reach.add(u.cell); reachable(u).forEach(x => reach.add(x)); });
    buildingsOf(p).forEach(b => {
      const cells = locCells(b.loc); if (!cells.some(c => reach.has(c))) return;
      if (G.units.some(u => u.owner === pid && cells.includes(u.cell))) return;
      v -= 0.3 * ((BOARD[b.type].pp[Math.max(0, countOf(p, b.type) - 1)] || 2) + (b.type === 'camp' ? 2 : 0));
    });
  }
  // the year's Royal Challenge
  const e = yearChallenge();
  if (e && R > 0 && G.season <= Math.max(...e.when)) {
    const oppM = botOppMetrics(); const mv = m[e.metric];
    const others = G.players.filter(o => o.id !== pid && !o.out).map(o => oppM(o.id)[e.metric]);
    const best = e.best === 'max' ? Math.max(...others) : Math.min(...others);
    const diff = e.best === 'max' ? mv - best : best - mv;
    let P = diff > 0 ? 0.85 : diff === 0 ? 0.25 : Math.max(0, 0.2 + 0.1 * diff); // a tie wins nothing
    if (e.best === 'max' && mv <= 0) P = 0;
    const [rmv, dec, rpp, sk] = e.reward;
    v += P * (rpp + rmv * k + dec * 1.2 + sk * 4);
  }
  return v;
}
// own prospects, minus a share of the strongest rival's
// Bots are aggressive (user, 2026-12-18): golden apples first, then hurting the rivals – every rival's prestige counts
// against them, the leader most, and an expedition knocked out of the game is a prize of its own.
function botScore(pid) {
  let lead = 0, sum = 0, out = 0;
  G.players.forEach(o => { if (o.id === pid) return; if (o.out) { out++; return; } const s = botOppScore(o) + 2 * (unitsOfP(o) + G.buildings.filter(b => b.owner === o.id).length); lead = Math.max(lead, s); sum += s; });
  return botEval(pid) - 0.35 * lead - 0.25 * sum + 30 * out;
}
const unitsOfP = o => G.units.filter(u => u.owner === o.id).length;

// ---------- trying actions on a copy of the game ----------
function botClone() { const lg = G.log; G.log = []; const s = JSON.stringify(G); G.log = lg; return JSON.parse(s); }
// fn plays on the copy; it returns an error text (the action is impossible), a number (its own judgement) or nothing
function botSim(pid, fn) {
  const save = G; G = botClone();
  try { const r = fn(); if (typeof r === 'string' && r) return -Infinity; return typeof r === 'number' ? r : botScore(pid); }
  catch (e) { return -Infinity; }
  finally { G = save; }
}
// the best attack that a piece now standing on cell could make (on the current game, usually a copy)
function botBestFollowAttack(pid, cell) {
  const p = G.players[pid]; let best = botScore(pid);
  conflicts(p).forEach(c => {
    const cells = c.kind === 'unit' ? [c.obj.cell] : locCells(c.obj.loc); if (!cells.includes(cell)) return;
    if (guardsOf(c).length || !attackersFor(p, c).length || !canPay(p, conquerCost(p, c), 'destroy')) return;
    best = Math.max(best, botSim(pid, () => attack(c.obj.id)));
  });
  return best;
}
// the best placement of the drawn land
function botBestPlacement(pid) {
  const p = G.players[pid]; const t = G.turn; let best = null, bv = -Infinity;
  placements(p, t.draw).forEach(c => { const v = botSim(pid, () => { G.turn.rot = c.rot; return placeDraw(c.k); }); if (v > bv) { bv = v; best = c; } });
  return { c: best, v: bv };
}

// ---------- candidate actions ----------
function botConquerOptions(p) {
  const out = []; const t = G.turn;
  unitsOf(p).forEach(u => {
    if (t.moved.includes(u.id)) return;
    reachable(u).forEach(k => out.push({ run: () => moveUnit(u.id, k), sim: () => { const e = moveUnit(u.id, k); return e || botBestFollowAttack(p.id, k); } }));
  });
  conflicts(p).forEach(c => {
    if (guardsOf(c).length || !attackersFor(p, c).length || !canPay(p, conquerCost(p, c), 'destroy')) return;
    out.push({ run: () => attack(c.obj.id), real: () => conquerAct(c.obj.id) });
  });
  ['explorer', 'ship'].forEach(type => { if (!canDeploy(p, type)) deployHomes(p, type).forEach(k => out.push({ run: () => deploy(type, k) })); });
  return out;
}
function botBuildOptions(p, noTrades) {
  const out = [];
  buildOptions(p).forEach(o => {
    if (o.type === 'bridge') { BRIDGE_MATS.forEach(mat => { if (canPay(p, bridgeCost(p, mat), 'link')) out.push({ run: () => build(o.id, mat) }); }); return; }
    if (!buildCheck(p, o).err) out.push({ run: () => build(o.id) });
    if (p.freeBuild > 0 && !buildCheck(p, o, true).err) out.push({ run: () => build(o.id, 'free') });
  });
  // a market exchange is worth it only when it opens a better building
  if (!noTrades && G.turn.tradesLeft > 0) RES.forEach(g => RES.forEach(r => {
    if (g === r || p.res[g] < MARKET_RATE[g]) return;
    out.push({ run: () => marketTrade(g, r), sim: () => { const e = marketTrade(g, r); if (e) return e; return botBestOf(p.id, botBuildOptions(cur(), true)).v; } });
  }));
  return out;
}
function botBestOf(pid, opts) {
  let best = null, bv = botScore(pid);
  const base = bv;
  opts.forEach(o => { const v = botSim(pid, o.sim || o.run); if (v > bv) { bv = v; best = o; } });
  return { o: best, v: bv, gain: bv - base };
}

// ---------- choices the rules ask for ----------
function botWish(p) {
  // what is missing for the most attractive thing to build next, and fish to feed the explorers
  let best = null, bv = -1;
  const look = (cost, pp) => { const short = {}; RES.forEach(r => { short[r] = Math.max(0, (cost[r] || 0) - p.res[r]); }); const v = pp / (1 + mvOf(short)); if (v > bv) { bv = v; best = short; } };
  buildOptions(p).forEach(o => { if (o.type === 'bridge') return; const n = countOf(p, o.type); if (n < BOARD[o.type].max) look(effectiveCost(p, BOARD[o.type].cost[n], 'build'), BOARD[o.type].pp[n] || 0); });
  ['camp', 'harbor', 'sawmill', 'quarry', 'forge'].forEach(type => { const n = countOf(p, type); if (n < BOARD[type].max) look(effectiveCost(p, BOARD[type].cost[n], 'build'), 0.5 * (BOARD[type].pp[n] || 0)); });
  const want = best || { f: 0, w: 0, s: 0, m: 0 };
  const fd = feedNeed(p), inc = collectPreview(p).tot;
  want.f = Math.max(want.f, fd.f - p.res.f - inc.f + 1);
  return want;
}
function botAllocMV(p, n) {
  let q = n * 4; const get = { f: 0, w: 0, s: 0, m: 0 }; const cap = capacity(p);
  const want = botWish(p); const room = r => cap - p.res[r] - get[r];
  for (const r of ['m', 's', 'w', 'f']) while (want[r] > 0 && q >= MV_QUARTERS[r] && room(r) > 0) { get[r]++; want[r]--; q -= MV_QUARTERS[r]; }
  while (q > 0) {
    const r = RES.filter(x => MV_QUARTERS[x] <= q && room(x) > 0).sort((a, b) => (p.res[a] + get[a]) * MV_QUARTERS[a] - (p.res[b] + get[b]) * MV_QUARTERS[b])[0];
    if (!r) break; get[r]++; q -= MV_QUARTERS[r];
  }
  return get;
}
// value of taking decree id, secret or public
function botDecreeValue(p, id, pub) {
  const D = DECREES[id]; const R = botTurnsLeft(); const k = botK(R); const m = metrics(p);
  if (!pub) return botDecreeEV(p, id, m, R);
  let g = 0; D.gain.split(' ').forEach(tok => {
    if (tok === 'D') { g += 2; return; }
    const mm = tok.match(/^(\d+)(MV|W|S|M|F)$/); if (!mm) return;
    g += mm[2] === 'MV' ? +mm[1] * k : k * mvOf({ [mm[2].toLowerCase()]: +mm[1] });
  });
  const f = botProgress(D, m); const Pme = f * f * botTime(R);
  const oppM = botOppMetrics(); let Pother = 0;
  G.players.forEach(o => { if (o.id !== p.id && !o.out) Pother = Math.max(Pother, botProgress(D, oppM(o.id)) ** 2 * botTime(R) * 0.6); });
  return g + Pme * D.pubWin + (1 - Pme) * D.pubLose - 0.3 * Pother * D.pubWin;
}
function botDecreeChoice(p, ids) {
  let best = null;
  ids.forEach(id => [false, true].forEach(pub => {
    if (pub && flagsLeft(p) <= 0) return;
    const v = botDecreeValue(p, id, pub); if (!best || v > best.v) best = { id, pub, v };
  }));
  return best;
}
// resolve one waiting choice that belongs to a bot (or that nobody has to see)
function botResolvePending() {
  const it = G.pending[0]; const p = it.pid !== undefined ? G.players[it.pid] : null;
  if (it.t === 'seat') { takeCorner(p.id, botCorner()); return; }
  if (it.t === 'unitReturn') { // keep the pieces worth most: send back the one whose loss hurts least
    let best = null, bv = -Infinity;
    unitsOf(p, it.utype).forEach(u => { const v = botSim(p.id, () => returnUnit(p.id, u.id)); if (v > bv) { bv = v; best = u; } });
    if (best) returnUnit(p.id, best.id); else G.pending.shift(); return;
  }
  if (it.t === 'mv') { const get = botAllocMV(p, it.n); G.pending.shift(); gain(p, get); capRes(p); log(`${p.name} takes ${costStr(get)} (${it.why}).`); return; }
  if (it.t === 'decreePick') { const b = botDecreeChoice(p, it.options); it.options.filter(o => o !== b.id).forEach(o => G.decks.decree.unshift(o)); G.pending.shift(); takeDecree(p, b.id, b.pub); capRes(p); return; }
  if (it.t === 'decreeSide') { const b = botDecreeChoice(p, [it.id]); G.pending.shift(); takeDecree(p, it.id, b.pub); capRes(p); return; }
  if (it.t === 'skillPick') {
    let bs = it.options[0], bv = -Infinity;
    it.options.forEach(id => { const v = botSim(p.id, () => { G.pending.shift(); takeSkill(G.players[p.id], id); }); if (v > bv) { bv = v; bs = id; } });
    G.pending.shift(); takeSkill(p, bs, it.options.filter(o => o !== bs)); return;
  }
  if (it.t === 'treasurePick') {
    let bt = it.options[0], bv = -Infinity;
    it.options.forEach(tid => { const v = botSim(p.id, () => { G.pending.shift(); receiveTreasure(G.players[p.id], tid, it.noScholar); }); if (v > bv) { bv = v; bt = tid; } });
    it.options.filter(o => o !== bt).forEach(o => G.decks.treasure.unshift(o)); G.pending.shift(); receiveTreasure(p, bt, it.noScholar); return;
  }
  if (it.t === 'tilePick') {
    let bi = 0, bv = -Infinity;
    it.options.forEach((def, i) => { const v = botSim(p.id, () => { G.pending.shift(); setDraw(def, 'bag'); return G.turn.noFit ? -50 : botBestPlacement(p.id).v; }); if (v > bv) { bv = v; bi = i; } });
    const back = it.options[1 - bi]; G.bag.splice(rnd(G.bag.length + 1), 0, back); G.pending.shift(); setDraw(it.options[bi], 'bag'); return;
  }
  G.pending.shift(); // info cards
}
// a bot settles as far as it can from the expeditions already on the map (ties at random)
function botCorner() {
  const taken = [0, 1, 2, 3, 4, 5].filter(c => cornerOwner(c) !== null);
  const gap = c => taken.length ? Math.min(...taken.map(t => Math.min((c - t + 6) % 6, (t - c + 6) % 6))) : 3;
  const free = freeCorners(); const best = Math.max(...free.map(gap));
  const pick = free.filter(c => gap(c) === best); return pick[Math.floor(Math.random() * pick.length)];
}
const botOwnsPending = it => it.pid !== undefined ? !!G.players[it.pid].bot : !anyHuman();

// ---------- one action of the bot whose turn it is ----------
function botStep() {
  const p = cur(); const t = G.turn; if (!p.bot || G.gameOver) return;
  const key = `${G.year}.${G.season}.${G.turnIdx}`;
  if (BOT.turnKey !== key) { BOT.turnKey = key; BOT.steps = 0; botTurnStart(p); }
  BOT.opp = null; // rivals' figures are fresh for every decision
  if (++BOT.steps > 60) { botForceOn(p); return; }
  try {
    if (G.phase === 'collect') { doCollect(); nextPhase(); return; }
    if (G.phase === 'explore') {
      if (t.draw) { if (t.noFit) { if (canSea(p)) seaDraw(); else storeDistant(); return; } else { const b = botBestPlacement(p.id); t.rot = b.c.rot; placeDraw(b.c.k); } return; }
      if (!t.explored && G.bag.length) { botExploreStart(p); return; }
      nextPhase(); return;
    }
    if (G.phase === 'conquer') { const b = botBestOf(p.id, botConquerOptions(p)); if (b.o && b.gain > 0.25) { (b.o.real || b.o.run)(); return; } nextPhase(); return; }
    if (G.phase === 'build') {
      if (botBuySkill(p)) return;
      if (botTradeGem(p)) return;
      const b = botBestOf(p.id, botBuildOptions(p)); if (b.o && b.gain > 0.2) { b.o.run(); return; }
      nextPhase(); return;
    }
    nextPhase(); // feed happens on its own; this ends the turn
  } catch (e) { console.warn('Bot step failed:', e); botForceOn(p); }
}
// exploring is required: a stored distant land is placed whenever one fits and can be paid for (the best of them);
// only otherwise is a land drawn from the bag (user, 2026-12-18: bots must not hoard distant discoveries)
function botExploreStart(p) {
  let bi = -1, bv = -Infinity;
  p.distant.forEach((d, i) => {
    const cost = effectiveCost(p, MARKER_COST[String(d.marker)], 'distant');
    if (!placements(p, d.def).length || !canPay(p, cost, 'distant')) return;
    const v = botSim(p.id, () => { const e = startDistant(i); return e || botBestPlacement(p.id).v; });
    if (v > bv) { bv = v; bi = i; }
  });
  if (bi >= 0) startDistant(bi); else drawTile();
}
function botTurnStart(p) {
  // Spies: swap a secret decree that is unlikely to be met
  if (hasSkill(p, 19) && !p.spySwapped) {
    const m = metrics(p); const R = botTurnsLeft();
    const bad = p.decrees.filter(d => !d.pub).find(d => botDecreeEV(p, d.id, m, R) < 0 && botProgress(DECREES[d.id], m) < 0.4);
    if (bad) spySwap(bad.id);
  }
}
// a skill pays off over the turns left; each token spent is 1 prestige given up at the end
function botBuySkill(p) {
  const R = botTurnsLeft(); const c = skillCost(p);
  if (R < 4 || p.conquest < c || !G.decks.skill.length || c > 2 + R / 2) return false;
  return buySkill() === null;
}
function botTradeGem(p) {
  const R = botTurnsLeft(); if (R < 3) return false; const k = botK(R);
  const tid = p.treasures.find(id => { const T = TREASURES[id]; return T.kind === 'gem' && k * (T.value + (hasSkill(p, 20) ? 2 : 0)) - (T.value + (hasSkill(p, 21) ? 3 : 0)) > 0.8; });
  if (!tid) return false; tradeGem(tid); return true;
}
// something went wrong: finish the turn by the rules' simplest means
function botForceOn(p) {
  const t = G.turn;
  if (t.draw && t.noFit && canSea(p)) seaDraw();
  if (t.draw) { if (t.noFit) storeDistant(); else { const pl = placements(p, t.draw)[0]; if (pl) { t.rot = pl.rot; placeDraw(pl.k); } else storeDistant(); } }
  if (G.phase === 'explore' && !t.explored && G.bag.length) { drawTile(); while (G.pending.length && botOwnsPending(G.pending[0])) botResolvePending(); if (t.draw) return botForceOn(p); }
  nextPhase();
}

// ---------- playing a whole bot turn at once (tests and fast games) ----------
function botPlayTurn() {
  const pid = cur().id; const y = G.year, s = G.season, i = G.turnIdx;
  for (let n = 0; n < 200 && !G.gameOver && cur().id === pid && G.year === y && G.season === s && G.turnIdx === i; n++) {
    while (G.pending.length && botOwnsPending(G.pending[0])) botResolvePending();
    if (G.pending.length) G.pending.shift();
    G.handoff = false; botStep();
  }
}

// ---------- the table: bots play by themselves, a step at a time ----------
function botBefore() {
  if (!G || G.gameOver || G.tutorial) return;
  while (G.pending.length && botOwnsPending(G.pending[0])) botResolvePending();
  if (G.handoff && !G.pending.length && (cur().bot || humanCount() <= 1)) {
    G.handoff = false;
    if (!cur().bot && G.players.some(q => q.bot)) setTimeout(() => toast(`Your turn, ${cur().name}!`), 50);
  }
}
function botAfter() {
  if (!G || G.gameOver || G.tutorial || BOT.timer) return;
  if (G.pending.length || G.handoff || !cur().bot) return;
  const fast = !anyHuman();
  const delay = G.phase === 'collect' || G.phase === 'feed' ? (fast ? 60 : 450) : (fast ? 120 : 750);
  BOT.timer = setTimeout(() => { BOT.timer = null; if (G && !G.gameOver && cur().bot && !G.pending.length) { botStep(); render(); } }, delay);
}
(function () {
  const _render = render;
  window.render = function () { botBefore(); _render(); botAfter(); };
  // while a bot plays, its panel shows what it is doing instead of the controls
  const _phaseHTML = phaseHTML;
  window.phaseHTML = function (p, t) {
    if (!p.bot || G.gameOver) return _phaseHTML(p, t);
    const what = { collect: 'collects its resources', explore: 'explores the Unknown World', conquer: 'moves its explorers and ships', build: 'builds', feed: 'feeds its expedition' }[G.phase];
    return `<div class="botthink"><span class="botgear">⚙️</span><div><b>${esc(p.name)}</b> (${p.style === 'apples' ? 'apple-hunter bot' : 'bot'}) ${what}…<br><small>Watch the map and the chronicle.</small></div></div>`;
  };
})();
