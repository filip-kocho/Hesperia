// Hesperia – card faces (the designer's pictures and texts in game-themed frames) and the card catalog.
'use strict';

const CARD_ALT = {
  decree: id => `Royal Decree ${id}: ${DECREES[id].goal}`,
  event: id => `${EVENTS[id].name}: ${EVENTS[id].text}`,
  skill: id => `${SKILLS[id].name}: ${SKILLS[id].text}`,
  treasure: id => `${TREASURES[id].name}: ${TREASURES[id].text}`,
};
// ---------- the card faces: one frame per deck, built around the designer's own pictures and texts ----------
const SKILL_BADGE = {"1": "2Mv", "2": "+1S", "3": "+1W", "4": "+1M", "5": "1F", "6": "2Mv", "7": "-1Rs", "8": "+1MV", "9": "1M\u21922W/F", "10": "-1Rs", "11": "-1Rs", "12": "+3p", "13": "\u2192", "14": "", "15": "2W", "16": "B", "17": "", "18": "5p", "19": "", "20": "+2MV", "21": "+3p", "22": "+1MV", "23": "+1F", "24": "-1F", "25": "+1MV +1p", "26": "+2p", "27": "1Rs\u21921Rs", "28": "\u2192", "29": "+1W", "30": "+1S", "31": "", "32": "+2p", "33": "+1M"};
const SKILL_ICON_MISSING = [7, 25, 32];
// "6W 3S 2M D" -> drawn resource icons (the page swaps these emoji for drawings)
function resText(str) {
  return esc(str).replace(/(\d+)\s*(MV|Mv)\b/g, '$1 MV').replace(/(\d+)W\b/g, '$1🪵').replace(/(\d+)S\b/g, '$1🪨').replace(/(\d+)M\b/g, '$1🔩').replace(/(\d+)F\b/g, '$1🐟')
    .replace(/(^|\s)D\b/g, '$1+ a decree');
}
function sealArt() {
  return `<svg viewBox="-50 -50 100 100" class="tc-seal" aria-hidden="true">
    <path d="M-14,26 L-22,48 L-10,42 L-4,50 L0,28Z M14,26 L22,48 L10,42 L4,50 L0,28Z" fill="#a0262d"/>
    <path d="M0,-36 C14,-38 20,-30 30,-28 C36,-18 32,-8 38,2 C34,12 26,14 24,26 C14,30 8,38 0,36 C-8,38 -14,30 -24,26 C-26,14 -34,12 -38,2 C-32,-8 -36,-18 -30,-28 C-20,-30 -14,-38 0,-36Z" fill="#c0303a" stroke="#6e1218" stroke-width="2"/>
    <circle r="21" fill="none" stroke="#8a1c24" stroke-width="2.2"/>
    <path d="M-13,6 L-15,-9 L-7,-2 L0,-13 L7,-2 L15,-9 L13,6Z" fill="#8a1c24"/><rect x="-13" y="7" width="26" height="5" rx="1" fill="#8a1c24"/>
    <path d="M-16,-26 C-6,-31 6,-31 16,-26" fill="none" stroke="#e87a7f" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/></svg>`;
}
function cardFace(kind, id) {
  let theme, title, sub = '', art = '', text = '', foot = '', extra = '';
  if (kind === 'event') {
    const E = EVENTS[id]; const k = E.kind;
    theme = k.startsWith('nature') ? 'nature' : k.startsWith('shaman') ? 'shaman' : 'royal';
    title = theme === 'shaman' ? 'Shaman Prediction' : theme === 'royal' ? 'Royal Challenge' : E.name;
    if (theme !== 'nature') sub = E.name;
    art = `<img src="cards/art/event${id}.png" alt="">`;
    text = esc(E.text);
    if (theme === 'royal') {
      const [mv, dec, pp, sk] = E.reward;
      text = esc(E.text.replace(/\.$/, '')) + `<div class="tc-win"><b>Winner:</b> ${mv} MV, ${dec} decrees choose one, ${pp} ⭐, ${sk} skill${sk > 1 ? 's' : ''}</div>`;
    }
    foot = { nature: 'Nature', 'nature+': 'Gift of nature', 'shaman-': 'Ill omen', 'shaman+': 'Good omen', challenge: 'Royal challenge' }[k] || 'Event';
  } else if (kind === 'decree') {
    const D = DECREES[id]; theme = 'decree'; title = `Royal Decree`; sub = esc(D.goal);
    art = sealArt();
    const ext = [D.extraPP ? `+${D.extraPP} for each extra ${D.extraStep === 1 ? "one" : D.extraStep}` : '', DECREE_EXTRA_TEXT[id] || ''].filter(Boolean).join('; ');
    text = `<div class="tc-row pub"><b>Public</b> gain ${resText(D.gain)}<br>completed <span class="g">+${D.pubWin}</span> / <span class="r">${D.pubLose}</span> ⭐</div>
      <div class="tc-row sec"><b>In secret</b> end of expedition<br><span class="g">+${D.secWin}</span> / <span class="r">${D.secLose}</span> ⭐${ext ? `<small>(${esc(ext)})</small>` : ''}</div>`;
    foot = 'By order of the King';
  } else if (kind === 'skill') {
    const K = SKILLS[id]; theme = 'skill'; title = K.name;
    art = `<img src="cards/art/skill${id}.png" alt="">`;
    text = esc(K.text);
    const b = SKILL_BADGE[id];
    if (b || !SKILL_ICON_MISSING.includes(id)) extra = `<div class="tc-badge">${SKILL_ICON_MISSING.includes(id) ? '' : `<img src="cards/art/skillicon${id}.png" alt="">`}${b ? `<span>${resText(b).replace(/(\d)p\b/g, '$1 ⭐').replace(/Rs\b/g, ' res.')}</span>` : ''}</div>`;
    foot = 'Expedition skill';
  } else {
    const T = TREASURES[id]; theme = T.kind; title = T.name;
    art = `<img src="cards/art/treasure${id}.png" alt="">`;
    if (T.kind === 'gem') text = `<b>Trade</b> for ${T.value} MV<br>or <b>end of expedition</b><br>${T.value} ⭐`;
    else if (T.kind === 'relic') text = esc(T.text).replace(/(\d+) Prestige/, '<b>$1 ⭐</b>');
    else text = `<b>End of expedition</b><br>5 / 15 / 25 / 35 ⭐<br>for 1 / 2 / 3 / 4 parts of ${esc(T.set)}`;
    foot = { gem: 'Gemstone', relic: 'Relic', map: 'Treasure map' }[T.kind];
  }
  const long = (text.replace(/<[^>]+>/g, '').length + sub.length) > 105 ? ' long' : '';
  return { theme, html: `<div class="tc-frame"><div class="tc-head"><span class="tc-name">${title}</span></div><span class="tc-no">${id}</span>
    <div class="tc-art">${art}</div>${sub ? `<div class="tc-sub">${sub}</div>` : ''}<div class="tc-text${long}"><div class="tc-tx">${text}</div></div>${extra}<div class="tc-foot"><span>${foot}</span></div></div>` };
}
// rare treasures (relics and the most precious gems) shine like foil
function rareCls(kind, id) { return kind === 'treasure' && TREASURES[id] && (TREASURES[id].kind === 'relic' || (TREASURES[id].value || 0) >= 8) ? ' rare' : ''; }
function cardImg(kind, id, cls = '') {
  const rare = rareCls(kind, id);
  const alt = esc(CARD_ALT[kind](id)); const f = cardFace(kind, id);
    return `<div class="tc tc-${f.theme} c-${kind}${rare} ${cls}" role="img" aria-label="${alt}" title="${alt}">${f.html}</div>`;
}
// Card pictures load in the background as soon as the page is ready, so a card shows its art the moment it appears.
const CARD_ART_CACHE = [];
function preloadCardArt() {
  const urls = [...Object.keys(EVENTS).map(i => `cards/art/event${i}.png`), ...Object.keys(SKILLS).map(i => `cards/art/skill${i}.png`),
    ...Object.keys(SKILLS).filter(i => !SKILL_ICON_MISSING.includes(+i)).map(i => `cards/art/skillicon${i}.png`), ...Object.keys(TREASURES).map(i => `cards/art/treasure${i}.png`)];
  urls.forEach(u => { const im = new Image(); im.src = u; CARD_ART_CACHE.push(im); if (im.decode) im.decode().catch(() => {}); });
}
window.addEventListener('load', () => (window.requestIdleCallback || setTimeout)(preloadCardArt));
function cardThumb(kind, id) {
  const f = cardFace(kind, id);
  return `<div class="tc mini tc-${f.theme} c-${kind}${rareCls(kind, id)}" title="Click to enlarge" onclick="event.stopPropagation();zoomCard('${kind}',${id})">${f.html}</div>`;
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
    : (kind === 'event' && G && yearEventIds().includes(id) ? '<div class="ctag" style="background:#8a5a2b">This year</div>' : '');
  return `<div class="ccard" onclick="showCatalogZoom('${kind}',${id})">${tag}${cardImg(kind, id)}</div>`;
}
// enlarge from the catalog, with a way back to the same tab
function showCatalogZoom(kind, id) {
  openModal(`<div class="czoom">${cardImg(kind, id, 'big')}</div><div class="mbtns">${btn('◀ Back to catalog', 'showCatalog()')}${btn('Close', 'closeModal()', { cls: 'primary' })}</div>`);
}
function landCardSea() { return `<div class="ccard landc"><svg viewBox="-56 -50 112 100" width="120" height="107">${tileArt('ocean', 0)}</svg><div class="lcount">Open sea (Sailors) ×${OCEAN_TILES}</div></div>`; }
function landCard(id) {
  const d = TILES[id];
  const names = { start: 'Starting coast', center: 'Garden of Hesperia' };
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
  if (catalogTab === 'decree') body = `<p class="hint">Missions from the King. When you take a decree you decide once: make it public (place a flag) for an instant reward, or keep it secret for more prestige at the end. Your first decree is always secret. Click a card to enlarge it.</p>` + grid('decree', Object.keys(DECREES).filter(id => !DECREES_OUT.includes(+id)));
  if (catalogTab === 'event') {
    const grp = (title, kinds) => `<h3 class="cgh">${title}</h3>` + grid('event', Object.keys(EVENTS).filter(id => kinds.includes(EVENTS[id].kind)));
    body = `<p class="hint">One event is drawn at the start of every year and lasts the whole year. Click a card to enlarge it.</p>` + grp('Nature', ['nature', 'nature+']) + grp('Shaman Predictions', ['shaman-', 'shaman+']) + grp('Royal Challenges', ['challenge']);
  }
  if (catalogTab === 'skill') body = `<p class="hint">Won from Royal Challenges. Each skill is a permanent ability for its holder. Click a card to enlarge it.</p>` + grid('skill', Object.keys(SKILLS));
  if (catalogTab === 'treasure') {
    const grp = (title, kind) => `<h3 class="cgh">${title}</h3>` + grid('treasure', Object.keys(TREASURES).filter(id => TREASURES[id].kind === kind));
    body = `<p class="hint">Drawn when an explorer or ship picks up a treasure token. Click a card to enlarge it.</p>` + grp('Gemstones', 'gem') + grp('Relics', 'relic') + grp('Treasure maps', 'map');
  }
  if (catalogTab === 'land') body = `<p class="hint">The 84 lands in the bag (number of copies under each), plus the starting coasts and the Garden of Hesperia printed on the map. Lands with ocean on all six edges are Volcano Islands.</p><div class="cgrid">${Object.keys(TILES).filter(k => k !== 'ocean').map(landCard).join('')}${landCardSea()}</div>`;
  openModal(`<h2>Card catalog</h2><div class="ctabs">${tabs.map(([k, l]) => `<button class="${k === catalogTab ? 'on' : ''}" onclick="showCatalog('${k}')">${l}</button>`).join('')}</div>${body}<div class="mbtns">${btn('Close', 'closeModal()', { cls: 'primary' })}</div>`, 'wide');
}
