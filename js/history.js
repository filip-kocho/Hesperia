// Hesperia – Undo within your own turn, and a replay of the expedition turn by turn.
// Both work by watching the game state after every redraw, so they catch every action
// (menu buttons, map clicks, choices in pop-ups) and also turns played on other devices online.
'use strict';

const HIST = { stack: [], last: null, key: null, restoring: false, lastMine: false };
const REPLAY_KEY = 'terraquest-replay';
let REPLAY = { gid: null, frames: [] };
try { const r = JSON.parse(localStorage.getItem(REPLAY_KEY) || 'null'); if (r && r.frames) REPLAY = r; } catch (e) { /* ignore */ }

const turnKey = () => `${G.year}.${G.season}.${G.turnIdx}`;
// the state as it matters for Undo: which unit is selected is not a move of its own
function histSnap() {
  const t = G.turn || {}; const keep = [t.sel, t.deploy];
  t.sel = null; t.deploy = null;
  const s = JSON.stringify(G);
  t.sel = keep[0]; t.deploy = keep[1];
  return s;
}
function canUndo() {
  return !!(G && !G.gameOver && !G.tutorial && !ui.replay && HIST.stack.length && !cur().bot && !G.handoff
    && (typeof netMayAct !== 'function' || netMayAct()));
}
function undo() {
  if (!canUndo()) return;
  const s = HIST.stack.pop();
  G = JSON.parse(s); HIST.last = s; HIST.restoring = true;
  closeModal(); render();
  toast('Undone.');
}

// ---------- replay frames: the world at the end of every turn ----------
function frameOf(g, prevLogN) {
  const n = Math.max(0, Math.min((g.logN || 0) - (prevLogN || 0), g.log.length));
  return {
    y: g.year, s: g.season, ti: g.turnIdx, pid: g.order[g.turnIdx], logN: g.logN || 0,
    lines: g.log.slice(0, n).reverse().map(l => l.msg),
    cells: g.cells, units: g.units, buildings: g.buildings, links: g.links, bagN: g.bag.length, event: g.event, events: g.events,
    players: g.players.map(p => ({ pp: p.pp, apples: p.apples, res: p.res, conquest: p.conquest, distant: p.distant, skills: p.skills, treasures: p.treasures })),
  };
}
function replaySave() { try { localStorage.setItem(REPLAY_KEY, JSON.stringify(REPLAY)); } catch (e) { /* too big for storage: keep it in memory */ } }
function replayPush(g) {
  if (!g || g.tutorial) return;
  if (!g.gid) return;
  if (REPLAY.gid !== g.gid) REPLAY = { gid: g.gid, frames: [] };
  const prev = REPLAY.frames[REPLAY.frames.length - 1];
  REPLAY.frames.push(frameOf(g, prev ? prev.logN : 0));
  replaySave();
}

// ---------- the replay viewer ----------
function replayG(f) {
  const base = ui.replay.real; const g = JSON.parse(JSON.stringify(base));
  Object.assign(g, { year: f.y, season: f.s, turnIdx: f.ti, cells: f.cells, units: f.units, buildings: f.buildings, links: f.links,
    bag: new Array(f.bagN).fill('x'), event: f.event, events: f.events, gameOver: true, final: [], ppMoves: [], track: {}, pending: [], handoff: false,
    phase: 'feed', turn: { moved: [], builds: 0 } });
  f.players.forEach((q, i) => Object.assign(g.players[i], q));
  return g;
}
function startReplay() {
  if (ui.replay) return;
  const frames = (G.gid && REPLAY.gid === G.gid) ? REPLAY.frames.slice() : [];
  if (G.gameOver || !frames.length || frames[frames.length - 1].logN !== G.logN) frames.push(frameOf(G, frames.length ? frames[frames.length - 1].logN : 0));
  if (frames.length < 2) { toast('Nothing to replay yet – play a turn first.'); return; }
  ui.replay = { real: G, frames, i: 0, play: null };
  replayShow(0);
}
function replayShow(i) {
  const R = ui.replay; if (!R) return;
  R.i = Math.max(0, Math.min(R.frames.length - 1, i));
  G = replayG(R.frames[R.i]);
  closeModal(); render();
}
function replayPlay() {
  const R = ui.replay; if (!R) return;
  if (R.play) { clearInterval(R.play); R.play = null; render(); return; }
  if (R.i >= R.frames.length - 1) R.i = -1;
  R.play = setInterval(() => { if (!ui.replay) return; if (R.i >= R.frames.length - 1) { clearInterval(R.play); R.play = null; render(); return; } replayShow(R.i + 1); }, 1400);
  replayShow(R.i + 1);
}
function stopReplay() {
  const R = ui.replay; if (!R) return;
  if (R.play) clearInterval(R.play);
  G = R.real; ui.replay = null; HIST.last = null;
  render();
}
function replayPanel() {
  const R = ui.replay; const f = R.frames[R.i]; const p = G.players[f.pid];
  const first = R.i === 0;
  return `<div class="replay"><h2>▶ Replay</h2>
    <div class="rp-where">Turn <b>${R.i + 1}</b> of ${R.frames.length} · ${SEASON_ICON[f.s]} ${SEASONS[f.s]}, year ${f.y}</div>
    <div class="turnhead" style="--pc:${pcol(p.id)}"><div><span class="dot"></span><b>${first ? 'The expedition sets out' : esc(p.name) + "'s turn"}</b></div></div>
    <input type="range" min="0" max="${R.frames.length - 1}" value="${R.i}" oninput="replayShow(+this.value)" aria-label="Turn">
    <div class="rp-ctl">${btn('⏮', 'replayShow(0)', { title: 'First turn' })}${btn('◀', 'replayShow(ui.replay.i - 1)', { title: 'Previous turn', disabled: first })}${btn(R.play ? '⏸ Pause' : '▶ Play', 'replayPlay()', { cls: 'primary' })}${btn('▶', 'replayShow(ui.replay.i + 1)', { title: 'Next turn', disabled: R.i >= R.frames.length - 1 })}${btn('⏭', 'replayShow(ui.replay.frames.length - 1)', { title: 'Last turn' })}</div>
    <ul class="rp-lines">${(f.lines.length ? f.lines : ['–']).map(l => `<li>${l}</li>`).join('')}</ul>
    ${btn('✕ Close the replay', 'stopReplay()')}</div>`;
}

// ---------- hooks: every redraw ----------
(function () {
  const _render = window.render;
  window.render = function () {
    if (ui.replay) {
      _render();
      $('#side').innerHTML = replayPanel();
      const dock = $('#boardDock'); if (dock) { dock.innerHTML = ''; dock.classList.remove('open'); }
      return;
    }
    _render();
    if (!G) return;
    const key = turnKey(); const snap = histSnap();
    if (HIST.last && snap !== HIST.last) {
      if (HIST.restoring) { /* this redraw shows an undone state */ }
      else if (key === HIST.key && HIST.lastMine) {
        HIST.stack.push(HIST.last); if (HIST.stack.length > 60) HIST.stack.shift();
      }
      if (key !== HIST.key) { HIST.stack = []; replayPush(JSON.parse(HIST.last)); }
    }
    HIST.restoring = false; HIST.last = snap; HIST.key = key;
    HIST.lastMine = !G.gameOver && !G.tutorial && !cur().bot && !G.handoff; // a state a person can step back to
    // the Undo button sits in the turn header
    const head = document.querySelector('#side .turnhead');
    if (head && !G.gameOver) head.insertAdjacentHTML('beforeend', `<button class="undobtn" onclick="undo()" ${canUndo() ? '' : 'disabled'} title="Undo your last action this turn (Ctrl+Z)">↶ Undo</button>`);
    if (G.gameOver) { const fin = document.querySelector('#side .final'); if (fin && !fin.querySelector('.rpbtn')) fin.insertAdjacentHTML('beforeend', btn('▶ Replay the expedition', 'startReplay()', { cls: 'rpbtn' })); }
    const logSum = document.querySelector('#side .log summary'); if (logSum && !G.gameOver && !logSum.querySelector('.rplink')) logSum.insertAdjacentHTML('beforeend', ` <button class="rplink linkish" onclick="event.preventDefault();startReplay()">▶ replay so far</button>`);
  };
  // never save the replay's view of the world as the game
  const _save = window.saveGame;
  window.saveGame = function () { if (!ui.replay) _save(); };
  // a new expedition gets its own id, so its replay starts afresh
  const _newGame = window.newGame;
  window.newGame = function (names, mode) { _newGame(names, mode); G.gid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); HIST.stack = []; HIST.last = null; HIST.key = null; replayPush(G); };
  window.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/input|textarea/i.test(e.target.tagName)) { e.preventDefault(); undo(); }
  });
})();
