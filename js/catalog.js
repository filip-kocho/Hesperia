// TerraQuest – card pictures (cut from the designer's docx sheets) and the card catalog.
'use strict';

const CARD_ALT = {
  decree: id => `Royal Decree ${id}: ${DECREES[id].goal}`,
  event: id => `${EVENTS[id].name}: ${EVENTS[id].text}`,
  skill: id => `${SKILLS[id].name}: ${SKILLS[id].text}`,
  treasure: id => `${TREASURES[id].name}: ${TREASURES[id].text}`,
};
function cardImg(kind, id, cls = '') {
  const alt = esc(CARD_ALT[kind](id));
  return `<img class="cimg c-${kind} ${cls}" src="cards/${kind}${id}.jpg" alt="${alt}" title="${alt}" loading="lazy">`;
}
function cardThumb(kind, id) {
  return `<img class="cthumb c-${kind}" src="cards/${kind}${id}.jpg" alt="" title="Click to enlarge" onclick="event.stopPropagation();zoomCard('${kind}',${id})">`;
}
function zoomCard(kind, id) {
  openModal(`<div class="czoom">${cardImg(kind, id, 'big')}</div><div class="mbtns">${btn('Close', 'closeModal()', { cls: 'primary' })}</div>`);
}

let catalogTab = 'decree';

function cardOwner(kind, id) {
  if (!G) return null;
  for (const p of G.players) {
    if (kind === 'skill' && p.skills.includes(id)) return p;
    if (kind === 'treasure' && p.treasures.includes(id)) return p;
    if (kind === 'decree') { const d = p.decrees.find(x => x.id === id); if (d && d.pub) return p; }
  }
  return null;
}
function catCard(kind, id) {
  const owner = cardOwner(kind, id);
  const tag = owner ? `<div class="ctag" style="background:${pcol(owner.id)}">${esc(owner.name)}</div>`
    : (kind === 'event' && G && G.event === id ? '<div class="ctag" style="background:#8a5a2b">This year</div>' : '');
  return `<div class="ccard" onclick="showCatalogZoom('${kind}',${id})">${tag}${cardImg(kind, id)}</div>`;
}
// enlarge from the catalog, with a way back to the same tab
function showCatalogZoom(kind, id) {
  openModal(`<div class="czoom">${cardImg(kind, id, 'big')}</div><div class="mbtns">${btn('◀ Back to catalog', 'showCatalog()')}${btn('Close', 'closeModal()', { cls: 'primary' })}</div>`);
}
function landCard(id) {
  const d = TILES[id];
  const names = { start: 'Starting coast', center: 'Volcano Island' };
  return `<div class="ccard landc"><svg viewBox="-56 -50 112 100" width="120" height="107">${tileArt(id, 0, { tr: d.tr })}</svg><div class="lcount">${names[id] || '×' + d.count}</div></div>`;
}

function showCatalog(tab) {
  if (tab) catalogTab = tab;
  const tabs = [
    ['decree', `📜 Royal Decrees (${Object.keys(DECREES).length - DECREES_OUT.length})`],
    ['event', `🌦️ Events (${Object.keys(EVENTS).length})`],
    ['skill', `🎓 Skills (${Object.keys(SKILLS).length})`],
    ['treasure', `💰 Treasures (${Object.keys(TREASURES).length})`],
    ['land', `🗺️ Lands (84)`],
  ];
  const grid = (kind, ids) => `<div class="cgrid">${ids.map(id => catCard(kind, +id)).join('')}</div>`;
  let body = '';
  if (catalogTab === 'decree') body = `<p class="hint">Private missions from the King. Make one public (place a flag) for an instant reward, or keep it secret for more prestige at the end. Click a card to enlarge it.</p>` + grid('decree', Object.keys(DECREES).filter(id => !DECREES_OUT.includes(+id)));
  if (catalogTab === 'event') {
    const grp = (title, kinds) => `<h3 class="cgh">${title}</h3>` + grid('event', Object.keys(EVENTS).filter(id => kinds.includes(EVENTS[id].kind)));
    body = `<p class="hint">One event is drawn at the start of every year and lasts the whole year. Click a card to enlarge it.</p>` + grp('Nature', ['nature', 'nature+']) + grp('Shaman Predictions', ['shaman-', 'shaman+']) + grp('Royal Challenges', ['challenge']);
  }
  if (catalogTab === 'skill') body = `<p class="hint">Won from Royal Challenges. Each skill is a permanent ability for its holder. Click a card to enlarge it.</p>` + grid('skill', Object.keys(SKILLS));
  if (catalogTab === 'treasure') {
    const grp = (title, kind) => `<h3 class="cgh">${title}</h3>` + grid('treasure', Object.keys(TREASURES).filter(id => TREASURES[id].kind === kind));
    body = `<p class="hint">Drawn when an explorer or ship picks up a treasure token. Click a card to enlarge it.</p>` + grp('Gemstones', 'gem') + grp('Relics', 'relic') + grp('Treasure maps', 'map');
  }
  if (catalogTab === 'land') body = `<p class="hint">The 84 lands in the bag (number of copies under each), plus the starting coasts and Volcano Island printed on the map.</p><div class="cgrid">${Object.keys(TILES).map(landCard).join('')}</div>`;
  openModal(`<h2>Card catalog</h2><div class="ctabs">${tabs.map(([k, l]) => `<button class="${k === catalogTab ? 'on' : ''}" onclick="showCatalog('${k}')">${l}</button>`).join('')}</div>${body}<div class="mbtns">${btn('Close', 'closeModal()', { cls: 'primary' })}</div>`, 'wide');
}
