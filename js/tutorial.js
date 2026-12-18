// Hesperia – interactive tutorial: a real two-player game (you against an automatic Rival) with a coach
// that explains each part of the screen and waits for you to try every phase yourself.
'use strict';

const TUT = { active: false, coach: false, step: 0, busy: false, min: false };
const tutMe = () => G && !G.gameOver && cur().id === 0;
const tutPh = () => PHASES.indexOf(G.phase);
// a step is passed when you are past `phase` in your turn, or your turn is already over
const tutPast = phase => () => !tutMe() || tutPh() > PHASES.indexOf(phase);
const tutAt = phase => () => !tutMe() || tutPh() >= PHASES.indexOf(phase);

const TUT_STEPS = [
  { title: 'Welcome to Hesperia', html: `<p>I will guide you through your first expedition. You lead the <b class="tred">red</b> expedition; the <b class="tblue">blue</b> Rival plays by itself.</p>
      <p>You learn by playing: when a step shows 👉, do it on the board and I will continue. You can minimise me or leave the tutorial at any time.</p>` },
  { title: 'A year begins', target: '#modal .mbox, #eventbox', html: `<p>Every year starts with an <b>Event</b> card. It stays in force for the whole year – you can always see it in the top bar.</p>`,
    todo: 'Read the event, then press OK.', when: () => !G.pending.length && !$('#modal').classList.contains('open') },
  { title: 'The known world', target: '#maparea', html: `<p>In the centre smokes the <b>Garden of Hesperia</b> – where the golden apples 🍏 grow. Around it lie the six start lands.</p>
      <p>Yours carries your <b>base camp</b> and your first <b>explorer</b> – the red wooden pieces. Everything else still lies under the <b>mist</b> of the Unknown World; you will uncover it land by land.</p>
      <p class="small">Drag to move the map; use the mouse wheel or the ＋ − buttons to zoom.</p>` },
  { title: 'Prestige', target: '#players', html: `<p>The goal is <b>prestige ⭐</b>. The top bar shows every expedition's prestige, golden apples and conquering tokens. The number in brackets, like (~180), is the prestige they would have if the expedition ended now.</p>
      <p>The same score is kept by the <b>wooden discs on the golden track</b> around the map. When someone scores, a coloured trail and a +N show how far they moved.</p>` },
  { title: 'Your supplies', target: '.resbar', html: `<p>Your resources: fish 🐟, wood 🪵, stone 🪨 and metal 🔩.</p>
      <p>The small number is your <b>storage limit</b>: 5 of each for every camp you own. Anything above it is lost – so new camps let you store more.</p>` },
  { title: 'Five phases', target: '.phases', html: `<p>Every turn has five phases, always in this order:</p><p><b>I Collect · II Explore · III Conquer · IV Build · V Feed</b></p>
      <p>The panel under them always shows what you can do right now.</p>` },
  { title: 'I. Collect', target: '.phasebox button.primary', html: `<p>Your base camp gives 1🐟 + 1🪵, and each explorer gathers the land resources of the land it stands on. The list shows exactly what you will get – watch it fly into your supplies.</p>`,
    todo: 'Press Collect.', when: () => !tutMe() || G.turn.collected },
  { title: 'Collected!', target: '.phasebox button.primary', html: `<p>If you owned a <b>market</b>, you could now exchange resources here (4🐟 = 4🪵 = 2🪨 = 1🔩).</p>`,
    todo: 'Press Next: II. Explore.', when: tutAt('explore') },
  { title: 'II. Explore', target: '.phasebox button.primary', html: `<p>Now you discover the world: draw a random land from the bag and attach it to the map.</p>`,
    todo: 'Press Draw a land.', when: () => tutPast('explore')() || !!G.turn.draw || G.turn.explored },
  { title: 'Place your land', target: '#maparea, .drawn', html: `<p>A land must touch a land where <b>your explorer or ship</b> stands, and <b>every touching edge must match</b>: ocean to ocean, forest to forest, mountain to mountain.</p>
      <p>Spaces where it fits glow <b>green</b> through the mist. Turn it with ⟲ ⟳ (or the R / E keys, or right-click).</p>
      <p class="small">If it fits nowhere it becomes a <b>Distant Discovery</b> on your board – then press Keep. You may also keep a land that fits, to place it on a later turn.</p>`,
    todo: 'Click a green space on the map.', when: () => tutPast('explore')() || G.turn.explored },
  { title: 'Discovered!', target: '.phasebox button.primary', html: `<p>Treasure chests on new lands get <b>★ tokens</b>. Move a unit onto one to draw a Treasure card.</p>`,
    todo: 'Press Next: III. Conquer.', when: tutAt('conquer') },
  { title: 'III. Conquer – move', target: '.units, #maparea', html: `<p>Each unit may move once. Every Explorer on the map uncovers a 👣 on your board and every Ship a ☸️ – each is +1 move for all of them, so 3 Explorers out may each walk up to 3 lands. <b>Ships</b> sail through connected water.</p>`,
    todo: 'Click your explorer, then a yellow space.', when: () => tutPast('conquer')() || G.turn.moved.length > 0 },
  { title: 'More units, and conflicts', target: '.phasebox', html: `<p>Here you can also <b>invoke</b> new units: explorers appear at your camps, ships at your harbors. The buttons show their cost.</p>
      <p>Where your unit shares a land with an enemy piece you may <b>conquer</b> it – each explorer or ship once per turn. Enemy explorers and ships <b>guard</b> the buildings on their land, so conquer them first.</p>
      <p>It costs the most expensive space of that row + 1🔩. The piece goes back to its owner (they lose its prestige), you put your own piece of that kind in its place and take a conquering token ⚔. No piece of your own to place? You take the owner's lost prestige and 2 tokens instead. No one loses their last camp, and everyone always keeps a base camp.</p>`,
    todo: 'When ready, press Next: IV. Build.', when: tutAt('build') },
  { title: 'IV. Build', target: '.phasebox', html: `<p>You may build on every land where your explorer or ship stands. Hover an option to see its spot on the map; each shows its cost and the prestige ⭐ it brings.</p>
      <p><b>Camps</b> raise storage, <b>harbors</b> launch ships, <b>sawmills, quarries, forges</b> produce, <b>markets</b> gather three lands and trade, and <b>wonders</b> give great prestige. <b>Bridges</b> (wooden, stone or metal) are neutral and wear out as explorers cross them.</p>`,
    todo: 'Build something if you can afford it, then press Next: V. Feed.', when: tutAt('feed') },
  { title: 'V. Feed', target: '.phasebox', html: `<p>Explorers eat fish 🐟 – the 1st eats 1, the 2nd 2, the 3rd 3… Ships need wood 🪵 for repairs. A unit you cannot feed returns to your board.</p>`,
    todo: 'Press End turn.', when: () => !tutMe() },
  { title: "The Rival's turn", wait: true, html: `<p>The Rival is playing its turn…</p>`, when: () => tutMe() && !TUT.busy && !G.pending.length },
  { title: 'The Chronicle', target: 'details.log', enter: () => { ui.showLog = true; }, html: `<p>Your turn again! The <b>Chronicle</b> lists everything that happened – open it to see what the Rival did.</p>` },
  { title: 'Your player board', target: '#boardDock', pos: 'top', enter: () => { ui.showBoard = true; }, html: `<p>Every piece starts on your board and moves to the map when you build or invoke it. Each spot shows its <b>benefit</b> (green), <b>cost</b> (grey), <b>food</b> (red) and <b>prestige</b>: a <b>yellow</b> number scores at once, a <b>purple</b> one only at the end of the expedition.</p>
      <p>Beneath each camp house is its <b>storehouse</b>; it opens when that camp is built. A camp's prestige counts while the explorer with the same number is on the map. The purple <b>pentagon</b> beside each row lights up while the whole row is on the map – it scores at the end.</p>
      <p>Lands that fit nowhere wait in the hex spaces of <b>Distant Discoveries</b>, each under the top marker of your <b>spyglass stack</b> (−1 first).</p>` },
  { title: 'Your cards', target: 'details.cards', html: `<p>You hold a secret <b>Royal Decree</b> – a goal that scores at the end. Your first decree is always secret.</p>
      <p>Decrees you win later must be decided at once: <b>public</b> 🚩 (reward now, but every player can see it and complete it – if someone else does, you lose points; you have 3 flags, and each comes back once its decree is completed) or <b>secret</b> (more points, bigger penalty). A decree in your hand never changes side.</p>
      <p><b>Skills</b> are bought with conquering tokens (2, then 3, 4 …) or won in Royal Challenges, and <b>Treasures</b> from ★ tokens. Click any card picture to enlarge it.</p>` },
  { title: 'Golden apples', target: '#maparea', html: `<p>The great prize: a tree in the <b>Garden of Hesperia</b> grows one golden apple 🍏 every season, ${APPLES_TOTAL} in all. Each of your explorers or ships there picks one waiting apple in your Collect phase.</p>
      <p>Each apple is worth <b>3 ⭐</b> at the end – 4 apples are 12 ⭐, 6 apples 18 ⭐. Explore toward the centre!</p>
      <p>Apples nobody picks stay on the tree – the top bar shows how many are waiting.</p>` },
  { title: 'Seasons and years', target: '#yearbox', html: `<p>Four seasons make a year, and in each season every player takes one turn. After winter the expedition furthest behind goes first, and a new event begins.</p>` },
  { title: 'The end of the expedition', target: '#bagbox', html: `<p>This shows how many lands are left in the bag. The bag holds exactly the lands this map has room for – here ${bagSize(2)}, so about ${seasonsFor(2)} seasons. When the bag runs empty – or the last of the ${APPLES_TOTAL} golden apples has been picked – the season is finished and the expedition ends.</p>
      <p>Then pentagon bonuses, decrees, treasures, conquering tokens, golden apples and distant discoveries are added – the most prestige wins, and a chart shows where everyone's prestige came from.</p>` },
  { title: 'You are ready!', final: true, html: `<p>You know the essentials. Keep playing this game against the Rival, or read the full rule book any time from the top bar.</p>` },
];

function startTutorial() {
  closeModal();
  Object.assign(TUT, { active: true, coach: true, step: 0, busy: false, min: false });
  ui.showBoard = false;
  newGame(['Red', 'Rival']); autoSeats(); G.tutorial = true; G.handoff = false;
  view.x = 0; view.y = 0; fitView(); render();
}
function tutStop() { TUT.active = false; TUT.coach = false; drawCoach(); }
function tutNext() {
  const s = TUT_STEPS[TUT.step]; if (!s) return;
  TUT.step++; const n = TUT_STEPS[TUT.step];
  if (n && n.enter) n.enter();
  render();
}
function tutClose() { TUT.coach = false; drawCoach(); document.querySelectorAll('.tut-hl').forEach(e => e.classList.remove('tut-hl')); }

// ----- the Rival: plays its whole turn on its own -----
function tutRivalPending() {
  const it = G.pending[0]; const p = G.players[it.pid];
  if (it.t === 'mv') { gain(p, { w: 2 * it.n, f: 2 * it.n }); capRes(p); G.pending.shift(); }
  else if (it.t === 'decreePick') { G.pending.shift(); takeDecree(p, it.options[0], flagsLeft(p) > 1); capRes(p); }
  else if (it.t === 'decreeSide') { G.pending.shift(); takeDecree(p, it.id, false); }
  else if (it.t === 'skillPick') { G.pending.shift(); takeSkill(p, it.options[0], it.options.slice(1)); }
  else if (it.t === 'treasurePick') { G.pending.shift(); receiveTreasure(p, it.options[0], it.noScholar); }
  else if (it.t === 'unitReturn') returnUnit(p.id, unitsOf(p, it.utype)[0].id);
  else if (it.t === 'tilePick') { G.pending.shift(); setDraw(it.options[0], 'bag'); G.bag.push(it.options[1]); }
  else G.pending.shift();
}
function tutRivalTurn() {
  const pid = cur().id;
  for (let guard = 0; guard < 12 && !G.gameOver && cur().id === pid; guard++) {
    while (G.pending.length && G.pending[0].pid === pid) tutRivalPending();
    const p = cur(); const t = G.turn;
    try {
      if (G.phase === 'collect') doCollect();
      else if (G.phase === 'explore') {
        // place a stored distant land first when it fits and can be paid for, otherwise draw
        if (!t.explored && !t.draw) {
          const di = p.distant.findIndex(d => placements(p, d.def).length && canPay(p, effectiveCost(p, MARKER_COST[String(d.marker)], 'distant'), 'distant'));
          if (di >= 0) startDistant(di); else if (G.bag.length) drawTile();
        }
        while (G.pending.length && G.pending[0].pid === pid) tutRivalPending();
        if (t.draw) { if (t.noFit) storeDistant(); else { const pl = placements(p, t.draw); const c = pl[rnd(pl.length)]; t.rot = c.rot; placeDraw(c.k); } }
        if (!G.bag.length) t.explored = true;
      } else if (G.phase === 'conquer') {
        // head for apples and treasure, otherwise for the frontier (the most unexplored neighbours)
        const open = k => [0, 1, 2, 3, 4, 5].filter(i => { const n = nbKey(k, i); return inMap(n) && !G.cells[n]; }).length;
        for (const u of unitsOf(p)) {
          const r = [...reachable(u)]; if (!r.length) continue;
          const score = k => (k === hkey(0, 0) ? 50 : 0) + (G.cells[k] && G.cells[k].tokens > 0 ? 30 : 0) + open(k) * 4 + Math.random()
            - (G.units.some(o => o.owner === p.id && o.id !== u.id && o.cell === k) ? 10 : 0);
          const best = r.reduce((a, k) => score(k) > score(a) ? k : a, u.cell);
          if (best !== u.cell) moveUnit(u.id, best);
        }
        // conquer: defenders first, then what they guarded
        for (let pass = 0; pass < 2; pass++) for (const c of conflicts(p).sort((a, b) => (a.kind === 'unit' ? 0 : 1) - (b.kind === 'unit' ? 0 : 1))) {
          if (guardsOf(c).length || !attackersFor(p, c).length || !canPay(p, conquerCost(p, c), 'destroy')) continue;
          if (Math.random() < 0.8) conquerAct(c.obj.id);
        }
        for (const type of ['explorer', 'ship']) if (!canDeploy(p, type)) { const h = deployHomes(p, type); if (h.length) deploy(type, h.reduce((a, k) => open(k) > open(a) ? k : a, h[0])); }
      } else if (G.phase === 'build') {
        for (let k = 0; k < 2; k++) {
          const os = buildOptions(p).filter(o => o.type !== 'bridge' && !buildCheck(p, o).err); if (!os.length) break;
          const o = os.find(x => x.type === 'camp') || os.find(x => x.type === 'harbor') || os[0]; build(o.id);
        }
      }
    } catch (e) { console.warn('Rival move skipped:', e); }
    nextPhase(); trackUpdate();
  }
}

// ----- after every picture of the game: keep the tutorial game flowing and the coach current -----
function tutAfterRender() {
  if (!TUT.active || !G) { drawCoach(); return; }
  if (G.handoff) { G.handoff = false; if (!G.pending.length) closeModal(); setTimeout(render, 0); return; }
  const it = G.pending[0];
  if (it && it.pid !== undefined && it.pid !== 0) { setTimeout(() => { tutRivalPending(); render(); }, 300); return; }
  if (!G.pending.length && !G.gameOver && cur().id !== 0 && !TUT.busy) {
    TUT.busy = true; toast(`${cur().name} is taking its turn…`);
    setTimeout(() => { tutRivalTurn(); TUT.busy = false; render(); }, 1100);
  }
  // steps whose task is already done move on by themselves
  let s = TUT_STEPS[TUT.step], moved = false;
  while (TUT.coach && s && s.when && s.when()) { TUT.step++; s = TUT_STEPS[TUT.step]; if (s && s.enter) { s.enter(); moved = true; } }
  if (moved) { setTimeout(render, 0); return; }
  drawCoach();
}

function drawCoach() {
  let el = document.getElementById('coach');
  document.querySelectorAll('.tut-hl').forEach(e => e.classList.remove('tut-hl'));
  if (!TUT.coach) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'coach'; document.body.appendChild(el); }
  const s = TUT_STEPS[TUT.step]; if (!s) { tutClose(); return; }
  const n = TUT_STEPS.length;
  el.className = TUT.min ? 'min' : (s.pos || '');
  if (TUT.min) { el.innerHTML = `<button class="coach-pill" onclick="TUT.min=false;drawCoach()">🎓 Tutorial · step ${TUT.step + 1}/${n}</button>`; return; }
  const waiting = s.when && !s.wait;
  el.innerHTML = `<div class="coach-h"><span>🎓 Tutorial · step ${TUT.step + 1} of ${n}</span><button title="Minimise" onclick="TUT.min=true;drawCoach()">–</button><button title="Leave the tutorial" onclick="tutClose()">✕</button></div>
    <div class="coach-bar"><i style="width:${Math.round(100 * (TUT.step + 1) / n)}%"></i></div>
    <h3>${s.title}</h3><div class="coach-b">${s.html}</div>
    ${s.todo ? `<div class="coach-do">👉 ${s.todo}</div>` : ''}
    <div class="coach-f">${s.final ? `${btn('Rule book', 'showRules()')}${btn('New game', 'tutStop();showSetup()')}${btn('Keep playing ▶', 'tutClose()', { cls: 'primary' })}`
      : waiting ? `<button class="linkish" onclick="tutNext()">Skip this step</button>` : s.wait ? '<span class="small">Please wait…</span>' : btn('Next ▶', 'tutNext()', { cls: 'primary' })}</div>`;
  if (s.target) document.querySelectorAll(s.target).forEach(e => e.classList.add('tut-hl'));
}

// hook into the game: refresh the coach after every render, keep the tutorial out of the saved game,
// and end it when a normal game starts
(function () {
  const _render = render, _save = saveGame, _startNew = startNew, _cont = continueSaved;
  window.render = function () { _render(); tutAfterRender(); };
  window.saveGame = function () { if (!TUT.active) _save(); };
  window.startNew = function () { tutStop(); _startNew(); };
  window.continueSaved = function () { tutStop(); _cont(); };
})();
