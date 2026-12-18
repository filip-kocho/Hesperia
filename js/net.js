// Hesperia – online play with friends.
// The host's browser keeps the game; friends join with a 6-letter room code. Browsers talk to each other
// directly (WebRTC through the free PeerJS service, loaded only when someone plays online).
// Whoever's turn it is plays on their own device and the new state goes to everyone; the host also runs the bots.
'use strict';

const NET = { on: false, host: false, started: false, peer: null, conns: [], conn: null, code: null, mySeats: new Set(),
  lobby: null, lastSent: null, applying: false, prevMine: false, name: '' };
const PEER_LIB = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
const peerId = code => 'hesperia-game-' + code.toLowerCase();

function netLoadLib() {
  return new Promise((res, rej) => {
    if (window.Peer) { res(); return; }
    const s = document.createElement('script'); s.src = PEER_LIB; s.onload = () => res();
    s.onerror = () => rej(new Error('Could not load the online connection – check your internet connection.'));
    document.head.appendChild(s);
  });
}
function netNewCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return Array.from({ length: 6 }, () => A[Math.floor(Math.random() * A.length)]).join(''); }
// who has to act now: the player a pop-up choice belongs to, else the player whose turn it is
function netActor() { const it = G.pending[0]; return it && it.pid !== undefined ? it.pid : cur().id; }
function netMayAct() { return !NET.on || !G || !NET.started || NET.mySeats.has(netActor()); }
function netMySeat() { for (const pid of NET.mySeats) if (G && G.players[pid] && !G.players[pid].bot) return pid; return null; }
function netSend(conn, msg) { try { if (conn && conn.open) conn.send(msg); } catch (e) { /* the friend has gone */ } }
function netBroadcast(msg) { NET.conns.forEach(c => netSend(c, msg)); }
function netLeave() {
  try { if (NET.peer) NET.peer.destroy(); } catch (e) { /* ignore */ }
  Object.assign(NET, { on: false, host: false, started: false, peer: null, conns: [], conn: null, code: null, mySeats: new Set(), lobby: null, lastSent: null });
}

// ---------- hosting ----------
async function netHost(names, kinds) {
  try { await netLoadLib(); } catch (e) { toast(e.message); return; }
  netLeave();
  Object.assign(NET, { on: true, host: true, code: netNewCode(), lobby: { names: names.slice(), kinds: kinds.slice(), joined: {} } });
  NET.peer = new Peer(peerId(NET.code));
  NET.peer.on('open', () => lobbyRender());
  NET.peer.on('error', e => {
    if (e.type === 'unavailable-id') { NET.peer.destroy(); netHost(names, kinds); return; } // that code is taken: draw another
    NET.lobby && (NET.lobby.err = e.type === 'network' || e.type === 'server-error' ? 'Cannot reach the online service – check your internet connection.' : `Online error: ${e.type}`);
    lobbyRender();
  });
  netHostListen();
  lobbyRender();
}
function netHostListen() {
  NET.peer.on('connection', conn => {
    conn.on('data', d => netHostData(conn, d));
    conn.on('close', () => netDrop(conn));
  });
}
// the host continues a saved online game: the same room opens again, so friends can rejoin with the same code
async function netReopen(tries = 0) {
  if (!G || !G.online || !G.online.code || G.gameOver) return;
  try { await netLoadLib(); } catch (e) { toast(e.message + ' The game goes on here, without the room.'); return; }
  if (tries === 0) netLeave();
  const kinds = G.players.map((p, i) => G.online.seats[i] ? 'online' : p.bot ? 'bot' : 'local');
  Object.assign(NET, { on: true, host: true, started: true, code: G.online.code, lobby: { names: G.players.map(p => p.name), kinds, joined: {} },
    mySeats: new Set(kinds.map((k, i) => k === 'online' ? -1 : i).filter(i => i >= 0)) });
  NET.peer = new Peer(peerId(G.online.code));
  NET.peer.on('open', () => { toast(`Room ${NET.code} is open again – your friends can rejoin.`); render(); });
  NET.peer.on('error', e => {
    if (e.type === 'unavailable-id') { // the online service still holds the old room for a moment: try again, then take a new code
      NET.peer.destroy();
      if (tries < 4) { setTimeout(() => netReopen(tries + 1), 3000); return; }
      G.online.code = netNewCode(); saveGame(); toast(`The old room code was taken – the new code is ${G.online.code}. Send it to your friends.`); netReopen(0); return;
    }
    toast(e.type === 'network' || e.type === 'server-error' ? 'Cannot reach the online service – the room is closed for now.' : `Online error: ${e.type}`);
  });
  netHostListen();
}
function lobbyRender() {
  const L = NET.lobby; if (!L || NET.started) return;
  const online = L.kinds.map((k, i) => k === 'online' ? i : -1).filter(i => i >= 0);
  const ready = online.every(i => L.joined[i]);
  const ready0 = NET.peer && NET.peer.open;
  openModal(`<div class="lobby"><h2>🌐 Online expedition</h2>
    ${L.err ? `<p class="lob-err">${esc(L.err)}</p>` : ready0 ? `<p>Send your friends this room code. They open Hesperia, choose <b>Join an online game</b> and type it in.</p><div class="lob-code" title="Room code">${NET.code}</div>` : '<p>Opening the room…</p>'}
    <ul class="lob-seats">${L.names.map((n, i) => `<li><span class="sw" style="background:${PLAYER_COLORS[i].hex}"></span>${L.kinds[i] === 'online'
      ? (L.joined[i] ? `<b>${esc(L.joined[i].name)}</b> <small>joined</small>` : '<i>waiting for a friend…</i>')
      : `${esc(n)} <small>${L.kinds[i] === 'bot' ? '🤖 bot (runs here)' : '🙂 plays on this device'}</small>`}</li>`).join('')}</ul>
    <div class="mbtns">${btn('Cancel', 'netLeave();showSetup()')}${btn('Start expedition ▶', 'netHostStart()', { cls: 'primary', disabled: !ready || !ready0 })}</div></div>`);
}
function netHostData(conn, d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'hello') {
    const name = String(d.name || '').trim().slice(0, 16) || 'Friend';
    const L = NET.lobby;
    let seat = -1;
    if (NET.started) { // someone coming back after losing the connection: the same name takes the same seat
      seat = G.players.findIndex((p, i) => L.kinds[i] === 'online' && p.name === name);
    } else {
      seat = L.kinds.findIndex((k, i) => k === 'online' && L.joined[i] && L.joined[i].name === name);
      if (seat < 0) seat = L.kinds.findIndex((k, i) => k === 'online' && !L.joined[i]);
    }
    if (seat < 0) { netSend(conn, { t: 'full' }); setTimeout(() => conn.close(), 300); return; }
    const old = NET.conns.find(c => c.seat === seat); if (old && old !== conn) { NET.conns = NET.conns.filter(c => c !== old); try { old.close(); } catch (e) { /* ignore */ } }
    conn.seat = seat; if (!NET.conns.includes(conn)) NET.conns.push(conn);
    if (!NET.started) L.joined[seat] = { name };
    netSend(conn, { t: 'welcome', seat, color: PLAYER_COLORS[seat].name });
    if (NET.started) { netSend(conn, { t: 'state', g: JSON.stringify(G) }); toast(`${name} is back online.`); }
    else { lobbyRender(); netBroadcast({ t: 'lobby', seats: L.names.map((n, i) => L.kinds[i] === 'online' ? (L.joined[i] ? L.joined[i].name : null) : n) }); }
    return;
  }
  if (d.t === 'state' && NET.started && typeof d.g === 'string') {
    if (conn.seat === undefined || netActor() !== conn.seat) return; // only the player who has to act may change the game
    let g; try { g = JSON.parse(d.g); } catch (e) { return; }
    G = g; closeModal(); render(); // the host's redraw passes it on to everyone
  }
}
function netDrop(conn) {
  NET.conns = NET.conns.filter(c => c !== conn);
  if (conn.seat === undefined) return;
  if (!NET.started) { delete NET.lobby.joined[conn.seat]; lobbyRender(); return; }
  toast(`${G.players[conn.seat].name} lost the connection – they can rejoin with code ${NET.code} and the same name.`);
}
function netHostStart() {
  const L = NET.lobby;
  const names = L.names.map((n, i) => L.kinds[i] === 'online' ? L.joined[i].name : n);
  closeModal(); newGame(names, typeof setupMode === 'function' ? setupMode() : null);
  let nb = 0; G.players.forEach((p, i) => { p.bot = L.kinds[i] === 'bot'; if (p.bot) p.style = 'apples'; });
  G.online = { code: NET.code, seats: L.kinds.map(k => k === 'online') };
  NET.mySeats = new Set(L.kinds.map((k, i) => k === 'online' ? -1 : i).filter(i => i >= 0));
  NET.started = true; G.handoff = false;
  view.x = 0; view.y = 0; fitView(); render();
}

// ---------- joining ----------
function netJoinAsk() {
  openModal(`<div class="lobby"><h2>🔗 Join an online game</h2><p>Type the room code your friend sent you, and your name.</p>
    <label>Room code <input id="jcode" maxlength="6" autocomplete="off" style="text-transform:uppercase" placeholder="ABC234"></label>
    <label>Your name <input id="jname" maxlength="16" placeholder="Your name"></label>
    <div class="mbtns">${btn('Back', 'showSetup()')}${btn('Join ▶', "netJoin($('#jcode').value, $('#jname').value)", { cls: 'primary' })}</div></div>`);
  setTimeout(() => { const c = $('#jcode'); if (c) c.focus(); }, 50);
}
async function netJoin(code, name) {
  code = String(code || '').trim().toUpperCase(); name = String(name || '').trim().slice(0, 16);
  if (code.length !== 6) { toast('The room code has 6 letters.'); return; }
  if (!name) { toast('Type your name first.'); return; }
  try { await netLoadLib(); } catch (e) { toast(e.message); return; }
  netLeave();
  Object.assign(NET, { on: true, host: false, code, name });
  openModal(`<div class="lobby"><h2>🔗 Joining ${esc(code)}…</h2><p>Connecting to the host.</p><div class="mbtns">${btn('Cancel', 'netLeave();showSetup()')}</div></div>`);
  NET.peer = new Peer();
  NET.peer.on('error', e => {
    toast(e.type === 'peer-unavailable' ? `Room ${code} is not open – check the code. If the host closed the game, ask them to open Hesperia and choose Continue saved game, then try again.` : `Online error: ${e.type}`);
    netLeave(); netJoinAsk();
  });
  NET.peer.on('open', () => {
    const conn = NET.peer.connect(peerId(code), { reliable: true }); NET.conn = conn;
    conn.on('open', () => netSend(conn, { t: 'hello', name }));
    conn.on('data', d => netGuestData(d));
    conn.on('close', () => { if (NET.on) { toast('The connection to the host was lost.'); netLeave(); showSetup(); } });
  });
}
function netGuestData(d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'full') { toast('That game has no free seat for you.'); netLeave(); showSetup(); return; }
  if (d.t === 'welcome') { netRemember(NET.code, NET.name); NET.mySeats = new Set([d.seat]); NET.seatColor = d.color; if (!NET.started) netGuestWait(); return; }
  if (d.t === 'lobby') { NET.lobbySeats = d.seats; if (!NET.started) netGuestWait(); return; }
  if (d.t === 'state' && typeof d.g === 'string') {
    let g; try { g = JSON.parse(d.g); } catch (e) { return; }
    const first = !NET.started; const wasMine = G && NET.started && netMayAct();
    const oldEvent = G && JSON.stringify(yearEventIds());
    G = g; NET.started = true; NET.applying = true; if (G.gameOver) netForget();
    if (first) { closeModal(); view.x = 0; view.y = 0; fitView(); }
    render(); NET.applying = false;
    if (!wasMine && netMayAct() && !G.gameOver) { toast(`Your turn, ${cur().name}!`); if (typeof sndPlay === 'function') sndPlay('open'); }
    else if (!first && JSON.stringify(yearEventIds()) !== oldEvent && yearEventIds().length) toast(`A new year: ${yearEvents().map(e => e.name).join(', ')} – click an event to read it.`);
  }
}
function netGuestWait() {
  const seats = NET.lobbySeats || [];
  openModal(`<div class="lobby"><h2>🌐 You joined ${esc(NET.code)}</h2><p>You play <b>${esc(NET.seatColor || '')}</b>. Waiting for the host to start the expedition…</p>
    ${seats.length ? `<ul class="lob-seats">${seats.map((n, i) => `<li><span class="sw" style="background:${PLAYER_COLORS[i].hex}"></span>${n ? esc(n) : '<i>waiting for a friend…</i>'}</li>`).join('')}</ul>` : ''}
    <div class="mbtns">${btn('Leave', 'netForget();netLeave();showSetup()')}</div></div>`);
}
// a friend's device remembers the room and the name, so closing the game by accident is no problem
const REJOIN_KEY = 'hesperia-rejoin';
function netRemember(code, name) { try { localStorage.setItem(REJOIN_KEY, JSON.stringify({ code, name, t: Date.now() })); } catch (e) { /* storage unavailable */ } }
function netForget() { try { localStorage.removeItem(REJOIN_KEY); } catch (e) { /* storage unavailable */ } }
function netRemembered() { try { const r = JSON.parse(localStorage.getItem(REJOIN_KEY)); return r && r.code && r.name && Date.now() - r.t < 7 * 864e5 ? r : null; } catch (e) { return null; } }
function netCopyCode() {
  const c = NET.code; if (!c) return;
  const ok = () => toast(`Room code ${c} copied – paste it to your friends.`);
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(c).then(ok, () => toast(`Room code: ${c}`)); else toast(`Room code: ${c}`);
}

// ---------- hooks ----------
(function () {
  // every redraw: pass a changed game on (host: to everyone; a friend: to the host, if it was their move)
  const _render = window.render;
  window.render = function () {
    if (NET.on && NET.started && NET.host && G && G.handoff) G.handoff = false; // each player has their own screen
    _render();
    if (!NET.on || !NET.started || !G || ui.replay) return;
    const s = JSON.stringify(G);
    const mineBefore = NET.prevMine; NET.prevMine = netMayAct();
    if (s === NET.lastSent) return;
    NET.lastSent = s;
    if (NET.applying) return;
    if (NET.host) netBroadcast({ t: 'state', g: s });
    else if (mineBefore) netSend(NET.conn, { t: 'state', g: s });
  };
  // bots play on the host only; a friend's screen just shows their moves
  const _before = window.botBefore, _after = window.botAfter;
  window.botBefore = function () { if (NET.on && NET.started && !NET.host) return; _before(); };
  window.botAfter = function () { if (NET.on && NET.started && !NET.host) return; _after(); };
  // the room code stays in the top bar for everyone in an online game
  const _header = window.renderHeader;
  window.renderHeader = function () {
    _header();
    let box = document.getElementById('roombox');
    if (!box) { box = document.createElement('div'); box.id = 'roombox'; const bag = document.getElementById('bagbox'); bag.after(box); }
    const on = NET.on && NET.started && NET.code;
    const friends = NET.host ? NET.conns.filter(c => c.open).length : null;
    box.innerHTML = on ? `<button class="chip roomchip" onclick="netCopyCode()" title="Room code of this online game – click to copy it${NET.host ? ` (${friends} friend${friends === 1 ? '' : 's'} connected)` : ''}">🌐 Room <b>${NET.code}</b> 📋</button>` : '';
  };
  // the title screen: a friend can rejoin with one click; the host's saved online game says it reopens its room
  const _setup = window.showSetup;
  window.showSetup = function () {
    _setup();
    const bar = document.querySelector('.setup .mbtns'); if (!bar) return;
    const r = netRemembered();
    if (r && !(NET.on && NET.started)) bar.insertAdjacentHTML('afterbegin', btn(`🔗 Rejoin room ${esc(r.code)} as ${esc(r.name)}`, `netJoin('${r.code}', ${esc(JSON.stringify(r.name)).replace(/'/g, '&#39;')})`, { cls: 'primary', title: 'Go back into the online game you were playing' }));
    try { const s = JSON.parse(localStorage.getItem('terraquest-save') || 'null'); const b = [...bar.querySelectorAll('button')].find(x => /Continue saved game/.test(x.textContent));
      if (s && s.online && s.online.code && !s.gameOver && b) b.textContent = `Continue saved game (reopens room ${s.online.code})`; } catch (e) { /* no save */ }
  };
  const _cont = window.continueSaved;
  window.continueSaved = function () { _cont(); if (G && G.online && G.online.code && !G.gameOver) netReopen(); };
  // only the host keeps the game in this browser
  const _save = window.saveGame;
  window.saveGame = function () { if (NET.on && !NET.host) return; _save(); };
  // while someone else plays, show who we are waiting for
  const _phase = window.phaseHTML;
  window.phaseHTML = function (p, t) {
    if (NET.on && NET.started && !G.gameOver && !p.bot && !netMayAct()) {
      const who = G.players[netActor()];
      return `<div class="botthink"><span class="botgear">🌐</span><div>Waiting for <b>${esc(who.name)}</b> to play…<br><small>Their moves appear here as they make them.</small></div></div>`;
    }
    return _phase(p, t);
  };
})();
