// Hesperia – the rule book: a chaptered, illustrated reference. Tables are built from the game data (data.js),
// so costs and prestige always match what the game actually does.
'use strict';

function rulesTable(head, rows, cls = '') {
  return `<table class="rtab ${cls}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
const RULE_WHERE = {
  camp: 'centre spot with the green camp sign', harbor: 'a blue harbor dock on the coast', sawmill: 'a forest edge shared by two lands (two brown half-spots)',
  quarry: 'a mountain edge shared by two lands (two dark half-spots)', forge: 'centre spot with the yellow forge sign', market: 'a corner where three yellow market thirds meet',
  lighthouse: 'centre spot with the orange lighthouse sign', temple: 'centre spot with the purple temple sign', monument: 'centre spot with the blue monument sign',
};
function rulesChapters() {
  const c = o => costStr(o) || 'free';
  const buildRows = BUILDING_TYPES.map(t => {
    const B = BOARD[t];
    return [`<b>${B.icon} ${B.name}</b>`, RULE_WHERE[t], B.cost.map((x, i) => `${i + 1}. ${c(x)}`).join('<br>'), (B.pp || []).map((x, i) => `${i + 1}. +${x}`).join('<br>'), B.bonus ? `+${B.bonus}` : '–', B.benefit];
  });
  const unitRows = ['explorer', 'ship'].map(t => { const B = BOARD[t]; return [`<b>${B.icon} ${B.name}</b>`, B.cost.map((x, i) => `${i + 1}. ${c(x)}`).join('<br>'), B.feed.map((x, i) => `${i + 1}. ${x}${t === 'explorer' ? '🐟' : '🪵'}`).join('<br>'), B.benefit]; });
  const apples = [1, 2, 3, 4, 5, 6, 7, 8].map(n => [n, applePP(n)]);
  const markers = [...MARKERS, -10].map(m => [`<b>${m}</b>`, `${m} ⭐ at the end while the land stays on your board`, c(MARKER_COST[String(m)])]);
  return [
    ['story', 'The expedition', `
      <p class="rlead">The King sends 2–6 explorer groups into the Unknown World. Somewhere at its heart a volcano rises from the sea, and on its slopes grow the <b>golden apples of Hesperia</b>.</p>
      <p>Each player leads one expedition. You explore the unknown by laying land tiles, gather fish, wood, stone and metal, raise camps, harbors, workshops and wonders, sail and march across the map, and win the favour of the court.</p>
      <div class="rbox"><b>Goal:</b> have the most <b>prestige ⭐</b> when the expedition ends. The expedition ends at the end of the season in which the bag of lands runs empty <b>or</b> the last of the ${APPLES_TOTAL} golden apples is picked.</div>`],
    ['parts', 'What is in the game', `
      <h4>The map</h4>
      <p>The world grows from seven fixed lands: the <b>Garden of Hesperia</b> in the centre and a <b>start land on each of the six corners</b>. Every other space is filled during play with lands drawn from the bag. The map is always a full hexagon, and its size follows the number of expeditions: <b>radius 3</b> for 2 expeditions (37 spaces, corners 3 steps from the centre), <b>radius 4</b> for 3–4 (61 spaces, 4 steps), <b>radius 5</b> for 5–6 (91 spaces, 5 steps). The bag holds exactly the lands the map has room for, so the Unknown World is complete when the bag runs empty. A golden <b>prestige track</b> frames the map; your wooden disc on it shows your prestige at every moment.</p>
      <h4>Reading a land tile</h4>
      <ul class="rlist">
        <li><b>Edges</b> – each of the six edges is <span class="tag sea">ocean</span>, <span class="tag forest">forest</span> (with a road) or <span class="tag mtn">mountain</span>. Touching edges must always match.</li>
        <li><b>Centre spot</b> – the dashed hexagon in the middle. Its sign tells which building may stand there: camp, forge, lighthouse, temple or monument.</li>
        <li><b>Edge half-spots</b> – brown halves on forest edges (sawmill) and dark halves on mountain edges (quarry). When two lands meet, the two halves form one spot.</li>
        <li><b>Market thirds</b> – yellow corners. Where three of them meet, a market can be built.</li>
        <li><b>Harbor docks</b> – blue docks on the coastline.</li>
        <li><b>Bridge spots</b> – small grey squares facing the water. Two facing spots on neighbouring lands can carry a bridge.</li>
        <li><b>Resources</b> – round tokens for fish 🐟, wood 🪵, stone 🪨 and metal 🔩 are what the land yields: one token is one resource each Collect.</li>
        <li><b>Treasures</b> – each gold ★ token on a land is a treasure, placed when the land is explored.</li>
      </ul>
      <h4>Your player board</h4>
      <p>Every piece starts on your board and goes to the map when you build it, recruit it (explorers) or launch it (ships). The board shows what the next piece costs, how much prestige it brings, its benefit and how much it eats. Beneath each camp house is its <b>storehouse</b>; your distant discoveries and spyglass markers live here too, and the top bar shows your golden apples. Open it with <b>Board</b> or click a player's name.</p>
      <h4>Cards</h4>
      <p><b>Events</b> (three per year: one nature, one shaman, one Royal Challenge), <b>Royal Decrees</b> (secret goals), <b>Skills</b> (bought with conquering tokens) and <b>Treasures</b> (found on ★ tokens). Browse all of them under <b>Cards</b>.</p>`],
    ['setup', 'Setting up', `
      <ul class="rlist">
        <li>Lay the Garden of Hesperia in the centre and a <b>start land on all six corners</b> of the map for your number of expeditions.</li>
        <li>Fill the bag with <b>every land the map has room for</b>, by kind: sort the lands face up into five piles by their centre spot, shuffle each pile face down, and count off:
          <table class="rtab"><tr><th>Expeditions</th><th>Map</th>${BAG_PILES.map(s => `<th>${SPOT[s].icon} ${SPOT[s].name}</th>`).join('')}<th>In the bag</th><th>Seasons</th></tr>${[2, 3, 4, 5, 6].map(n => { const m = bagMix(n); return `<tr><td>${n}</td><td>radius ${MAP_RADIUS[n]}</td>${BAG_PILES.map(s => `<td>${m[s]}</td>`).join('')}<td>${bagSize(n)}</td><td>${seasonsFor(n)}</td></tr>`; }).join('')}</table>
          With the <b>Explorers</b> map, put all 84 lands in the bag instead (radius 5).
          Mix them into the bag and return the rest to the box unseen. Each turn uses one land, so the game lasts about as many seasons as the table shows; in the last season some players may find the bag already empty.</li>
        <li><b>Choose your corners</b> in reverse turn order: the last player chooses first. Put your <b>base camp</b> and one <b>explorer</b> on the start land you chose. The corners nobody chooses stay <b>neutral start lands</b>: anyone may move onto them, explore from them and build there.</li>
        <li>Starting supplies: <b>4🐟 4🪵 2🪨 1🔩</b>.</li>
        <li>One <b>secret Royal Decree</b>, and the five spyglass markers (−1 … −5).</li>
        <li>The players take turns in the order of the chips at the top, left to right; the highlighted chip is the player on turn. The first year's events are revealed.</li>
      </ul>`],
    ['modes', 'Game modes', `
      <p>Before the game, choose one option of each kind on the setup screen. They can be combined freely.</p>
      <h4>Map</h4>
      <ul class="rlist"><li><b>Settlers</b> – the map size follows the number of expeditions (see Setting up): a tight world that is full at the end.</li>
        <li><b>Explorers</b> – always the large map (radius 5) with <b>all 84 lands</b> in the bag, whatever the number of expeditions: more land for everyone and a long voyage to the Garden. With few players the bag lasts long, so these games usually end when the golden apples are all picked.</li></ul>
      <h4>Seafaring</h4>
      <ul class="rlist"><li><b>Landlubbers</b> – a land you cannot place next to your Explorers or Ships becomes a Distant Discovery.</li>
        <li><b>Sailors</b> – after drawing a land from the bag you may place it, keep it as a Distant Discovery, <b>or return it to the box and place an open-sea tile instead</b>. Open sea follows the rules of every land: it has ocean on all six edges, so it may only go where every touching edge is ocean, next to one of your Explorers or Ships. If open sea does not fit there either, the land must be kept as a Distant Discovery. Open sea has no building spot and no treasure, and no bridge may be built to it; a ship there catches 1🐟. The box holds ${OCEAN_TILES} open-sea tiles.</li></ul>`],
    ['res', 'Resources & storage', `
      ${rulesTable(['Resource', 'From', 'Market value'], [
        ['🐟 Fish', 'ocean lands, harbors, ships, base camp', '4 = 1 MV'], ['🪵 Wood', 'forests, sawmills, base camp', '4 = 1 MV'],
        ['🪨 Stone', 'mountains, quarries', '2 = 1 MV'], ['🔩 Metal', 'ore on lands, forges', '1 = 1 MV']])}
      <p><b>MV (Market Value)</b> is how cards pay you: when told to take MV, mix resources freely at these rates.</p>
      <div class="rbox"><b>Storage:</b> you may keep <b>${CAPACITY_PER_CAMP} of each resource for every camp</b> on the map (base camp included: 5, then 10, 15, 20). On your board each camp house has its own storehouse beneath it; a storehouse opens when its camp stands on the map. Anything above the limit is lost at once.</div>`],
    ['round', 'Years, seasons and turns', `
      <ol class="rlist">
        <li><b>A new year</b> begins with an <b>Event</b> card that lasts the whole year: a nature event, a shaman prediction, or a Royal Challenge.</li>
        <li>Each year has four <b>seasons</b> – 🌱 spring, ☀️ summer, 🍂 autumn, ❄️ winter. In every season each player takes <b>one turn</b>, in sun-medallion order.</li>
        <li>After winter the order is set again <b>from lowest to highest prestige</b> – whoever is behind goes first, and the chips at the top move into the new order.</li>
      </ol>
      <p>Every turn has five phases, always in this order:</p>
      <div class="rphases"><span>I. Collect</span><span>II. Explore</span><span>III. Conquer</span><span>IV. Build</span><span>V. Feed</span></div>`],
    ['collect', 'I. Collect', `
      <p>Gather from everything you have on the map:</p>
      ${rulesTable(['Piece', 'Gathers'], [
        ['Base camp', '+1🐟 +1🪵'], ['Other camps', 'all resources pictured on their land'], ['Explorers', 'the land resources (🪵🪨🔩) of the land they stand on'],
        ['Ships', 'the fish of the water they are in'], ['Harbor', '+2🐟'], ['Sawmill / Quarry / Forge', '+1🪵 / +1🪨 / +1🔩'], ['Market', 'all resources pictured on its three lands'], ['Temple', '+1 of each resource'],
        ['Explorer or ship in the Garden of Hesperia', '+1 🍏 golden apple into your basket']])}
      <p><b>Markets</b> (at most 2 per player) gather like a camp on all three lands they touch, and after collecting each of your markets allows one exchange at 4🐟 = 4🪵 = 2🪨 = 1🔩.</p>`],
    ['explore', 'II. Explore', `
      <ol class="rlist">
        <li><b>Draw</b> a land from the bag.</li>
        <li><b>Place</b> it on an empty space next to a land where one of your <b>explorers or ships</b> stands. Rotate it as you like; every edge that touches a land must match it, and edges facing the open sea around the map must be ocean. The game shows the fitting spaces in green.</li>
        <li>Put a ★ token on every treasure spot of the new land.</li>
      </ol>
      <p><b>Does not fit, or want to save it?</b> The land becomes a <b>Distant Discovery</b> – a land that fits nowhere must be kept, and a land that fits may be kept by choice, to play it on a later turn: it goes to your board under your next spyglass marker, which costs prestige at the end. In a later Explore phase, instead of drawing, you may pay the marker's cost to place a stored land and take the marker back.</p>
      ${rulesTable(['Marker', 'Penalty', 'Cost to explore it later'], markers)}`],
    ['conquer', 'III. Conquer', `
      <h4>Moving</h4>
      <ul class="rlist">
        <li>Each unit may move once. Every Explorer on the map uncovers a 👣 on your board and every Ship a ☸️: <b>each uncovered icon is +1 move</b> for all your Explorers (or Ships). With 3 Explorers out, each may walk up to 3 lands; with 2 Ships out, each may sail up to 2 water steps.</li>
        <li><b>Explorers</b> also get 2 extra steps along roads (forest edges and bridges) for each Monument you own.</li>
        <li><b>Ships</b> sail through connected water, plus 2 steps per Lighthouse. A ship leaves its bay only through one of that bay's ocean edges, and cannot pass under a bridge. A ship may use the water of a land only while <b>at least one of its ocean edges is free of bridges</b>: water with a single ocean edge is closed by one bridge, water with four ocean edges stays open until all four carry bridges. Unexplored places are not water: ships never sail through them. <b>Open sea:</b> a ship whose water touches the outer edge of the world may sail out around the map and back in at the next land on that edge with water facing the open sea (1 step).</li>
        <li>Moving onto a ★ token takes it: draw a <b>Treasure</b> card.</li>
      </ul>
      <h4>Recruiting explorers and launching ships</h4>
      <p>Pay the cost of the next explorer or ship on your board. <b>Recruit</b> an explorer onto one of your camps, or <b>launch</b> a ship into the water in front of one of your harbors.</p>
      ${rulesTable(['Unit', 'Cost', 'Feed each turn', 'Does'], unitRows)}
      <h4>Conflicts</h4>
      <p>Where your Explorer or Ship stands on the same land as an enemy piece, you may <b>conquer</b> that piece – an Explorer, a Ship or a building. <b>Each of your Explorers or Ships can conquer only one piece per turn.</b></p>
      <ul class="rlist">
        <li><b>Defenders:</b> a building cannot be conquered while its owner has an Explorer or Ship on a land the building stands on. Conquer those first.</li>
        <li><b>Cost:</b> the most expensive space of that piece's row + 1🔩, the same for everyone (table below).</li>
        <li>The conquered piece returns to the <b>last filled space</b> of its owner's row, so they lose that space's prestige (a Camp or Harbor also loses its points when its Explorer or Ship goes back).</li>
        <li>You put the <b>same piece of your own</b> in its place, from your next free space, gain its prestige normally and take <b>1 conquering token</b>.</li>
        <li>If you cannot – that row is all on the map, you have no Camp for another Explorer or Harbor for another Ship – you gain the prestige the owner lost and <b>2 conquering tokens</b> instead, and the space stays empty.</li>
        <li><b>Base Camp:</b> you always have one. If yours is conquered, your oldest remaining camp becomes your new Base Camp, with its +1🐟 +1🪵.</li>
        <li><b>Death match:</b> every building can be conquered, the last Base Camp too. A player who loses <b>every building</b> is knocked out at once: their explorers and ships leave the map, they take no more turns and cannot win. The conqueror takes <b>all their cards</b>: decrees (public ones stay public), skills and treasures. If only one expedition is left, it wins at once.</li>
        <li>Spend conquering tokens on <b>skills</b> (2, then 3, 4 … tokens), or keep them: each is worth +${CONQUEST_PP} ⭐ at the end. Bridges cannot be conquered.</li>
      </ul>
      ${rulesTable(['Piece', 'Conquering cost'], ['explorer', 'camp', 'ship', 'harbor', 'market', 'sawmill', 'quarry', 'forge', 'lighthouse'].map(t => [t === 'lighthouse' ? '🗼🛕🗿 Any Wonder' : `${BOARD[t].icon} ${BOARD[t].name}`, costStr({ ...conquerBase(t), m: (conquerBase(t).m || 0) + 1 })]), 'small')}`],
    ['build', 'IV. Build', `
      <p>You may build on every land where one of your <b>explorers or ships</b> stands. Pay the cost of the <b>next</b> piece of that type on your board; its prestige counts at once.</p>
      <p><b>Occupied lands:</b> you may not build on a land that holds <b>any piece of another player</b> – an explorer, a ship or any building. A sawmill, quarry or market spot touches two or three lands, so none of them may be occupied. Bridges are not affected. To take over an occupied land, conquer it.</p>
      <p><b>Homes for your units:</b> you may never have more Explorers on the map than Camps, nor more Ships than Harbors. If you lose a Camp or Harbor (conquered, destroyed or dismantled), at once return the extra Explorers or Ships to your board – the most recently placed first.</p>
      ${rulesTable(['Building', 'Where', 'Cost (1st, 2nd…)', 'Prestige', 'Row bonus', 'Benefit'], buildRows, 'small')}
      <ul class="rlist">
        <li><b>Pairs:</b> the prestige of a camp counts only while the explorer of the same number is on the map too; the same for harbors and ships.</li>
        <li><b>Row bonus (pentagon):</b> scored only at the <b>end of the expedition</b>, for every row whose pieces are all on the map then. One Lighthouse, Temple and Monument together earn the big pentagon: <b>+${WONDERS_ALL_BONUS}</b>.</li>
        <li><b>Wonders</b>: each player may build only <b>one</b> Lighthouse, one Temple and one Monument; each costs ${costStr(WONDER_COST)}.</li>
        <li><b>Bridges</b> join two facing bridge spots across water. They belong to nobody: the builder gains their prestige at once, and every explorer may walk over them (a bridge counts as a road). A bridge blocks ships: they never sail under it. A ship blocks a bridge only if that bridge would close the last free ocean edge of the water the ship is in.
          <table class="rtab"><tr><th>Bridge</th><th>Cost</th><th>Prestige</th><th>Lasts</th></tr>${BRIDGE_MATS.slice().reverse().map(m => `<tr><td>${BRIDGES[m].name}</td><td>${costStr(BRIDGES[m].cost)}</td><td>${BRIDGES[m].pp ? `+${BRIDGES[m].pp} ⭐` : '–'}</td><td>${BRIDGES[m].dur} crossing${BRIDGES[m].dur === 1 ? '' : 's'}</td></tr>`).join('')}</table>
          <b>Wear:</b> every time any explorer crosses a bridge, it loses one crossing. When none are left the bridge collapses and is removed (the builder keeps the prestige). Explorers always take the route with the fewest bridge crossings.</li>
        <li>You may also dismantle one of your buildings for a refund.</li>
      </ul>`],
    ['feed', 'V. Feed', `
      <p>Feeding is <b>accumulative</b>: the 1st explorer eats 1🐟, the 2nd 2🐟, the 3rd 3🐟, the 4th 4🐟 (four explorers eat 10🐟). Ships need 1🪵, 2🪵, 3🪵 for repairs.</p>
      <p>If you cannot pay, the unit on the last place returns to your board until you can afford it again.</p>`],
    ['apples', 'Golden apples', `
      <p>A tree in the Garden of Hesperia grows the golden apples: <b>${APPLES_START}</b> hangs on it at the start, and <b>one more grows at the start of every later season</b>, up to <b>${APPLES_TOTAL}</b> in all. Apples nobody picks stay on the tree and wait. In your Collect phase, each of your Explorers and Ships in the Garden picks <b>one waiting apple</b> – as long as there are apples on the tree. Each apple scores <b>${APPLE_PP} prestige</b> at the end, and the expedition with <b>the most apples</b> gains a bonus of <b>+${APPLE_BONUS}</b>. Only one expedition can win it: if several share the lead, <b>nobody</b> gains the bonus.</p>
      ${rulesTable(['Apples', ...apples.map(a => a[0])], [['Prestige', ...apples.map(a => a[1])]], 'center')}`],
    ['cards', 'Cards', `
      <h4>Events</h4>
      <p>Every year starts with <b>three events, one of each kind</b>, drawn from their own piles. All three last the whole year.</p>
      <ul class="rlist"><li><b>Nature</b> – a change in the world that affects everyone this year.</li>
        <li><b>Shaman prediction</b> – a good or ill omen for one kind of building or resource this year.</li>
        <li><b>Royal Challenge</b> – the King rewards whoever leads in something by the end of the year (MV, a decree to choose and prestige). There is only ever <b>one winner</b>: if players are tied for the lead, nobody wins.</li></ul>
      <h4>Royal Decrees</h4>
      <p>Decrees are goals that score at the end. You start with one decree, which is always <b>secret</b>.</p>
      <p>Whenever you take a new decree later (for example as a Royal Challenge reward), you must decide <b>at once</b> how to take it:</p>
      <ul class="rlist"><li><b>Public</b> 🚩 – place one of your flags on it and take its public reward immediately. The card is laid open for <b>all players</b>, marked with your flag. You have 3 flags; a flag comes back to you as soon as its decree is completed, by you or by anyone else.</li>
        <li><b>Secret</b> – no reward now; at the end it scores more if completed, and costs more if failed.</li></ul>
      <div class="rbox">A decree in your hand never changes side: a secret decree cannot be made public later.</div>
      <p><b>Completing public decrees.</b> Every public decree can be completed by <b>any</b> player. At the end of each turn (and once more when the expedition ends) the decrees are checked: the first player who meets the goal completes it and gains its public prestige at once. If that player is not the one whose flag is on the card, the flag owner <b>loses</b> the decree's public penalty. If several players meet it at the same moment, the player whose turn just ended goes first, then the flag owner, then turn order. A public decree nobody completed costs its owner the penalty at the end.</p>
      <p>Some decrees have two parts (for example <i>2+ Harbors and 2+ Ships</i>): both must be true at the same time.</p>
      <h4>Words on the decrees</h4>
      <ul class="rlist"><li><b>Control</b> – you control a land while only your pieces (Explorers, Ships, buildings) are on it. A land shared with another player is controlled by nobody.</li>
        <li><b>Island</b> – a body of land (forest and mountain), formed by one or more tiles, with ocean on every side. A land tile with ocean on all six edges is a <b>Volcano Island</b> on its own. You control an island when you control at least one of its lands.</li>
        <li><b>Lake</b> – a body of water, formed by tiles, with land (forest or mountain) on every side.</li>
        <li><b>Mountain land</b> – a land with 3 or more mountain edges.</li>
        <li><b>Garden of Hesperia</b> – the island in the centre of the map, where the golden apples grow.</li></ul>
      <h4>Skills</h4><p>Permanent abilities. On your turn you may <b>buy a skill with conquering tokens</b>: draw 2 skill cards and keep 1. The first skill you buy costs <b>2 tokens</b>, the next 3, then 4, 5 … Tokens you spend no longer score at the end.</p>
      <h4>Treasures</h4><p>Your treasures are <b>hidden</b>: the other players only see how many you hold, until the final scoring. (Secret decrees are hidden too; everything else is open to all.)</p>
      <ul class="rlist"><li><b>Gemstones</b> – trade for MV at any time (their full value), or keep them for <b>half their value</b> in prestige at the end (rounded up).</li>
        <li><b>Relics</b> – special powers and prestige.</li>
        <li><b>Treasure maps</b> – collect parts of the same place: 1/2/3/4 parts score ${MAP_SET_PP.slice(1).join('/')} ⭐.</li></ul>`],
    ['end', 'End of the expedition', `
      <p>The expedition ends when the bag of lands runs empty, <b>or</b> when the last of the ${APPLES_TOTAL} golden apples has been picked from the tree of the Garden. Either way the current season is played to its end, so every player gets the same number of turns in it.</p>
      <p> Then add to the prestige track:</p>
      <ul class="rlist">
        <li>Pentagon bonuses for every complete row (and +${WONDERS_ALL_BONUS} for all three Wonders)</li>
        <li>Royal Decrees (secret ones, and your public ones nobody completed)</li>
        <li>Gemstones and relics kept, and treasure map sets</li>
        <li>+${CONQUEST_PP} for each conquering token</li>
        <li>Golden apples: ${APPLE_PP} each, and +${APPLE_BONUS} for the most apples (a tie for the lead: nobody)</li>
        <li>Spyglass markers still covering distant discoveries (negative)</li>
        <li><b>Leftover resources</b>: each type on its own: every 4🐟, 4🪵, 2🪨 or 1🔩 is 1 MV (leftovers of a type are lost); every <b>2 MV</b> is +1 prestige</li>
      </ul>
      <div class="rbox">The expedition with the most prestige wins the King's favour.</div>`],
    ['tips', 'Tips for a first expedition', `
      <ul class="rlist">
        <li>Your second camp doubles your storage – build it early.</li>
        <li>A camp counts only together with its explorer: recruit explorers as you build camps, but remember they must be fed.</li>
        <li>Explore toward the centre: every golden apple is worth ${APPLE_PP}, and the most apples bring +${APPLE_BONUS}.</li>
        <li>Keep at least one explorer or ship near the frontier – you can only place lands next to them.</li>
        <li>When you win a new decree, take it public if you need the reward now; keep it secret only if you are sure you can complete it.</li>
      </ul>
      <p>New to the game? Try the <a href="#" onclick="startTutorial();return false;">interactive tutorial</a>.</p>`],
    ['notes', "Designer's notes", `
      <p class="small">Interpretations used in this digital edition: MV = Market Value (1 MV = 4🐟 = 4🪵 = 2🪨 = 1🔩, mixed freely); you control an island when you control at least one of its lands; the big ⭐${WONDERS_ALL_BONUS} pentagon = one Lighthouse, Temple and Monument. These are easy to tune in <code>js/data.js</code>.</p>`],
  ];
}
// small moving pictures at the top of some chapters
const RULE_ANIM = { collect: ['collect'], conquer: ['ship', 'conquer'], build: ['camp'] };
function showRules(fromSetup) {
  const ch = rulesChapters();
  openModal(`<div class="rulesbook"><nav class="rtoc"><div class="rtoc-h">Rule book</div>${ch.map(([id, t], i) => `<a href="#" onclick="document.getElementById('r-${id}').scrollIntoView({behavior:'smooth'});return false;"><span>${i + 1}</span>${t}</a>`).join('')}
      <button class="primary rtut" onclick="startTutorial()">▶ Play the tutorial</button></nav>
    <div class="rbody"><h2>How to play Hesperia</h2>${ch.map(([id, t, html], i) => `<section id="r-${id}"><h3><span>${i + 1}</span>${t}</h3>${RULE_ANIM[id] && typeof ruleAnim === 'function' ? `<div class="ranims">${RULE_ANIM[id].map(ruleAnim).join('')}</div>` : ''}${html}</section>`).join('')}</div></div>
    <div class="mbtns">${btn(fromSetup ? 'Back' : 'Close', fromSetup ? 'showSetup()' : 'closeModal()', { cls: 'primary' })}</div>`, 'wide rules-modal');
}
