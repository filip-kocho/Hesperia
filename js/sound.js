// ---------- Sound of Hesperia: music, seasonal ambience and effects ----------
// Recorded sounds: Kenney audio packs and OpenGameArt (all CC0, see sounds/CREDITS.txt).
// Seasonal ambience (birds, crickets, wind) is synthesised here with the Web Audio API.
// Nothing sounds until the first click or key press: browsers allow audio only after the player acts.

const SND_KEY = 'hesperia-sound';
const snd = {
  cfg: Object.assign({ on: true, music: 0.35, fx: 0.8, amb: 0.5 }, (() => { try { return JSON.parse(localStorage.getItem(SND_KEY)) || {}; } catch (e) { return {}; } })()),
  ctx: null, buf: {}, loading: {}, last: {}, season: -1, logTop: null, logG: null, timer: null,
};
const SND_DIR = 'sounds/';
// each effect: a list of files (one is picked at random) and its loudness
const SFX = {
  click:   { f: ['ui/click1.ogg', 'ui/click2.ogg'], g: 0.35 },
  open:    { f: ['ui/paper1.ogg', 'ui/paper2.ogg'], g: 0.45 },
  card:    { f: ['ui/card1.ogg', 'ui/card2.ogg'], g: 0.6 },
  error:   { f: ['ui/error.ogg'], g: 0.4 },
  step:    { f: ['fx/step1.ogg', 'fx/step2.ogg', 'fx/step3.ogg', 'fx/step4.ogg'], g: 0.45 },
  snow:    { f: ['fx/snow1.ogg', 'fx/snow2.ogg', 'fx/snow3.ogg', 'fx/snow4.ogg'], g: 0.5 },
  creak:   { f: ['fx/creak1.ogg', 'fx/creak2.ogg'], g: 0.5 },
  splash:  { f: ['fx/waves.mp3'], g: 1.4 },
  hammer:  { f: ['fx/hammer1.ogg', 'fx/hammer2.ogg', 'fx/hammer3.ogg'], g: 0.55 },
  thud:    { f: ['fx/thud.ogg'], g: 0.6 },
  plank:   { f: ['fx/plank1.ogg', 'fx/plank2.ogg', 'fx/plank3.ogg'], g: 0.55 },
  sword:   { f: ['fx/sword1.ogg', 'fx/sword2.ogg'], g: 0.6 },
  clang:   { f: ['fx/clang.ogg'], g: 0.5 },
  coins:   { f: ['fx/coins1.ogg', 'fx/coins2.ogg'], g: 0.55 },
  collect: { f: ['fx/collect.ogg'], g: 0.5 },
  chest:   { f: ['fx/chest.ogg'], g: 0.6, then: ['coins', 0.3] },
  book:    { f: ['fx/book.ogg'], g: 0.55 },
  boom:    { f: ['fx/boom.ogg'], g: 0.8, r: 0.55 },
  bell:    { f: ['fx/bell.ogg'], g: 0.5 },
  fanfare: { f: ['jingles/fanfare.ogg'], g: 0.6 },
  decree:  { f: ['jingles/decree.ogg'], g: 0.6 },
  skill:   { f: ['jingles/skill.ogg'], g: 0.55 },
  sad:     { f: ['jingles/sad.ogg'], g: 0.5 },
  victory: { f: ['jingles/victory.ogg'], g: 0.7 },
  season0: { f: ['jingles/spring.ogg'], g: 0.55 },
  season1: { f: ['jingles/summer.ogg'], g: 0.55 },
  season2: { f: ['jingles/autumn.ogg'], g: 0.55 },
  season3: { f: ['jingles/winter.ogg'], g: 0.55 },
};
// how each season sounds: music brightness, the sea, wind, birds and crickets
const SEASON_SOUND = [
  { name: 'Spring', tone: 9000, sea: 0.35, wind: 0.10, gust: 0.3, whistle: 0, birds: 1, crickets: 0 },
  { name: 'Summer', tone: 14000, sea: 0.55, wind: 0.04, gust: 0.2, whistle: 0, birds: 0.25, crickets: 1 },
  { name: 'Autumn', tone: 4500, sea: 0.45, wind: 0.30, gust: 1, whistle: 0.15, birds: 0, crickets: 0 },
  { name: 'Winter', tone: 2200, sea: 0.30, wind: 0.42, gust: 0.8, whistle: 0.5, birds: 0, crickets: 0 },
];

function sndSave() { try { localStorage.setItem(SND_KEY, JSON.stringify(snd.cfg)); } catch (e) {} }

// the audio graph is built on the first click or key press
function sndUnlock() {
  if (snd.ctx) { if (snd.ctx.state === 'suspended' && !document.hidden) snd.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const c = snd.ctx = new AC();
  snd.master = c.createGain(); snd.master.connect(c.destination);
  snd.fxG = c.createGain(); snd.fxG.connect(snd.master);
  snd.ambG = c.createGain(); snd.ambG.connect(snd.master);
  snd.musG = c.createGain(); snd.musG.connect(snd.master);
  // the music runs through a soft filter that darkens it in autumn and winter
  snd.tone = c.createBiquadFilter(); snd.tone.type = 'lowpass'; snd.tone.Q.value = 0.4; snd.tone.frequency.value = 9000; snd.tone.connect(snd.musG);
  const a = snd.audio = new Audio(SND_DIR + 'music/bards_tale.mp3'); a.loop = true; a.preload = 'auto';
  try { c.createMediaElementSource(a).connect(snd.tone); } catch (e) { a.volume = snd.cfg.music; }
  // looped noise feeds the wind
  const nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = nb.getChannelData(0);
  let b = 0; for (let i = 0; i < d.length; i++) { b = 0.985 * b + 0.15 * (Math.random() * 2 - 1); d[i] = b; } // soft (brown-ish) noise
  const noise = c.createBufferSource(); noise.buffer = nb; noise.loop = true;
  snd.windF = c.createBiquadFilter(); snd.windF.type = 'bandpass'; snd.windF.frequency.value = 500; snd.windF.Q.value = 0.8;
  snd.windG = c.createGain(); snd.windG.gain.value = 0;
  noise.connect(snd.windF); snd.windF.connect(snd.windG); snd.windG.connect(snd.ambG);
  // a whistling high wind for the cold seasons
  const wn = c.createBufferSource(); wn.buffer = nb; wn.loop = true; wn.playbackRate.value = 1.7;
  snd.whF = c.createBiquadFilter(); snd.whF.type = 'bandpass'; snd.whF.frequency.value = 900; snd.whF.Q.value = 12;
  snd.whG = c.createGain(); snd.whG.gain.value = 0;
  wn.connect(snd.whF); snd.whF.connect(snd.whG); snd.whG.connect(snd.ambG);
  noise.start(); wn.start();
  sndApply();
  Object.values(SFX).forEach(s => s.f.forEach(sndLoad));
  snd.timer = setInterval(sndAmbience, 250);
  document.addEventListener('visibilitychange', () => { if (!snd.ctx) return; if (document.hidden) { snd.ctx.suspend(); snd.audio.pause(); } else { snd.ctx.resume(); sndMusic(); } });
}
['pointerdown', 'keydown'].forEach(e => window.addEventListener(e, sndUnlock, { capture: true }));

function sndLoad(f) {
  if (snd.buf[f] || snd.loading[f] || !snd.ctx) return;
  snd.loading[f] = fetch(SND_DIR + f).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(a => new Promise((ok, no) => snd.ctx.decodeAudioData(a, ok, no))).then(b => { snd.buf[f] = b; }).catch(() => { snd.buf[f] = null; });
}

// volumes and the mute switch
function sndApply() {
  if (!snd.ctx) return;
  const t = snd.ctx.currentTime, on = snd.cfg.on ? 1 : 0;
  snd.fxG.gain.setTargetAtTime(snd.cfg.fx * on, t, 0.05);
  snd.ambG.gain.setTargetAtTime(snd.cfg.amb * on, t, 0.3);
  snd.musG.gain.setTargetAtTime(snd.cfg.music * on, t, 0.3);
  sndMusic();
}
function sndMusic() {
  const a = snd.audio; if (!a) return;
  const want = snd.cfg.on && snd.cfg.music > 0 && !document.hidden;
  a.muted = !want; // a second guard: even if something starts it, a muted track stays silent
  if (want) { const p = a.play(); if (p && p.catch) p.catch(() => {}); }
  else a.pause();
}
// another copy of the game (a second tab or window) changed the sound settings: follow them
window.addEventListener('storage', e => {
  if (e.key !== SND_KEY) return;
  try { Object.assign(snd.cfg, JSON.parse(e.newValue) || {}); } catch (err) { return; }
  sndApply(); sndButton();
  const pn = document.getElementById('sndpanel'); if (pn) pn.remove();
});

// play an effect; opt: delay (s), rate, gain, pan
function sndPlay(id, opt) {
  opt = opt || {};
  const S = SFX[id]; if (!S || !snd.ctx || !snd.cfg.on || snd.cfg.fx <= 0 || snd.ctx.state !== 'running') return;
  const now = snd.ctx.currentTime, at = now + (opt.delay || 0);
  // the same sound never stacks more than once in 50 ms (many redraws, many pieces at once)
  if (!opt.delay && snd.last[id] && now - snd.last[id] < 0.05) return; snd.last[id] = now;
  const f = S.f[Math.floor(Math.random() * S.f.length)], b = snd.buf[f];
  if (!b) { sndLoad(f); return; }
  const src = snd.ctx.createBufferSource(); src.buffer = b;
  src.playbackRate.value = (opt.rate || 1) * (S.r || 1) * (0.94 + Math.random() * 0.12);
  if (S.then) sndPlay(S.then[0], { delay: (opt.delay || 0) + S.then[1] });
  const g = snd.ctx.createGain(); g.gain.value = S.g * (opt.gain == null ? 1 : opt.gain);
  let out = g;
  if (opt.pan && snd.ctx.createStereoPanner) { const p = snd.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, opt.pan)); g.connect(p); out = p; }
  out.connect(opt.bus || snd.fxG);
  src.connect(g);
  if (opt.dur) { src.start(at, opt.off || 0, opt.dur); g.gain.setValueAtTime(g.gain.value, at + opt.dur * 0.6); g.gain.linearRampToValueAtTime(0, at + opt.dur); }
  else src.start(at, opt.off || 0);
}

// ---------- the seasons: a jingle when one begins, then its own ambience ----------
function sndSeason(s, quiet) {
  if (s === snd.season) return;
  snd.season = s;
  if (!quiet) sndPlay('season' + s);
  if (!snd.ctx) return;
  const S = SEASON_SOUND[s], t = snd.ctx.currentTime;
  snd.tone.frequency.setTargetAtTime(S.tone, t, 2);
  snd.windG.gain.setTargetAtTime(S.wind, t, 1.5);
  snd.whG.gain.setTargetAtTime(S.whistle * 0.05, t, 2);
}
function sndAmbience() {
  // the music must never run while sound is off or the music volume is zero
  if (snd.audio && !snd.audio.paused && !(snd.cfg.on && snd.cfg.music > 0)) sndMusic();
  const c = snd.ctx; if (!c || c.state !== 'running') return;
  const s = typeof G !== 'undefined' && G ? (G.gameOver ? 1 : G.season) : 0;
  if (snd.season < 0) sndSeason(s, true);
  const S = SEASON_SOUND[snd.season], t = c.currentTime, r = Math.random; const L = sndLandMix();
  // wind rises and falls in gusts
  if (r() < 0.06) {
    const lvl = S.wind * (1 - S.gust * 0.5 + r() * S.gust) * (0.6 + 1.4 * L.M);
    snd.windG.gain.setTargetAtTime(lvl, t, 0.8 + r() * 1.5);
    snd.windF.frequency.setTargetAtTime(280 + r() * 520 + S.gust * 200, t, 1.5);
    if (S.whistle) snd.whF.frequency.setTargetAtTime(650 + r() * 700, t, 1.2);
  }
  // surf rolls in on the shore every few seconds
  if (S.sea && r() < 0.05 && snd.buf['fx/waves.mp3']) sndPlay('splash', { bus: snd.ambG, gain: S.sea * (0.6 + r() * 0.5) * (0.4 + 1.6 * L.O), rate: 0.85 + r() * 0.2, pan: r() * 1.4 - 0.7 });
  if (S.birds && r() < 0.045 * S.birds * (0.3 + 2 * L.F)) sndBird(t + r() * 0.2);
  if (S.crickets && r() < 0.06) sndCrickets(t);
}
// a small songbird: a few quick whistled sweeps
function sndBird(t) {
  const c = snd.ctx, r = Math.random, pan = c.createStereoPanner ? c.createStereoPanner() : null;
  const out = c.createGain(); out.gain.value = 0.05 + r() * 0.04; (pan ? (out.connect(pan), pan.connect(snd.ambG), pan.pan.value = r() * 1.6 - 0.8) : out.connect(snd.ambG));
  const base = 2600 + r() * 1600, notes = 2 + Math.floor(r() * 5), kind = Math.floor(r() * 3);
  for (let i = 0; i < notes; i++) {
    const o = c.createOscillator(), g = c.createGain(); o.type = 'sine';
    const s0 = t + i * (0.09 + (kind === 2 ? 0.07 : 0)), d = 0.06 + r() * 0.05;
    const f0 = base * (kind === 1 ? 1 + i * 0.06 : 1), f1 = f0 * (kind === 0 ? 1.35 : 0.75);
    o.frequency.setValueAtTime(f0, s0); o.frequency.exponentialRampToValueAtTime(f1, s0 + d);
    g.gain.setValueAtTime(0, s0); g.gain.linearRampToValueAtTime(1, s0 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, s0 + d);
    o.connect(g); g.connect(out); o.start(s0); o.stop(s0 + d + 0.02);
  }
}
// crickets on a warm evening: short trills of a high tone
function sndCrickets(t) {
  const c = snd.ctx, r = Math.random, o = c.createOscillator(), g = c.createGain(), out = c.createGain();
  o.type = 'sine'; o.frequency.value = 4200 + r() * 700; out.gain.value = 0.012 + r() * 0.01;
  g.gain.value = 0; o.connect(g); g.connect(out);
  if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = r() * 1.6 - 0.8; out.connect(p); p.connect(snd.ambG); } else out.connect(snd.ambG);
  const chirps = 3 + Math.floor(r() * 5);
  for (let k = 0; k < chirps; k++) for (let i = 0; i < 3; i++) {
    const s0 = t + k * 0.42 + i * 0.045; g.gain.setValueAtTime(0, s0); g.gain.linearRampToValueAtTime(1, s0 + 0.008); g.gain.linearRampToValueAtTime(0, s0 + 0.03);
  }
  o.start(t); o.stop(t + chirps * 0.42 + 0.1);
}

// ---------- the game's own moments ----------
// called by the map effects as they begin
function sndFx(kind, data, dur) {
  if (!snd.ctx) return;
  const sec = (dur || 0) / 1000;
  if (kind === 'move') {
    if (data.ship) { sndPlay('creak', { gain: 0.8 }); sndPlay('splash', { gain: 0.35, rate: 1.25, dur: Math.max(0.6, sec), delay: 0.05 }); return; }
    const n = Math.max(2, Math.round(sec / 0.19)); const foot = snd.season === 3 ? 'snow' : 'step'; for (let i = 0; i < n; i++) sndPlay(foot, { delay: i * 0.19, gain: 0.7 + Math.random() * 0.3 });
  } else if (kind === 'build') { [0.15, 0.55, 0.95, 1.3].forEach((d, i) => sndPlay('hammer', { delay: d, gain: 0.7 + i * 0.08 })); sndPlay('thud', { delay: 1.75 }); }
  else if (kind === 'bridge') { for (let i = 0; i < 5; i++) sndPlay('plank', { delay: 0.12 + i * 0.3, rate: 0.95 + i * 0.03 }); sndPlay('hammer', { delay: 1.65 }); }
  else if (kind === 'reveal') sndPlay('card', { rate: 0.8, gain: 0.8 });
  else if (kind === 'clash') { sndPlay('sword'); sndPlay('clang', { delay: 0.25, gain: 0.8 }); sndHorn(0.55); }
  else if (kind === 'land') sndPlay('thud', { gain: 0.5, rate: 1.2 });
}
// what the map shows on screen sets the ambience: forests bring birdsong, the sea its surf, mountains the wind
function sndLandMix() {
  const now = Date.now(); if (snd.mix && now - snd.mixAt < 2000) return snd.mix;
  const n = { O: 0, F: 0, M: 0 }; let tot = 0;
  if (typeof G !== 'undefined' && G && typeof cellPx === 'function') {
    const m = document.getElementById('map'); const W = (m && m.clientWidth) || 800, H = (m && m.clientHeight) || 600;
    Object.keys(G.cells).forEach(k => { const c = cellPx(k); const x = W / 2 + view.x + c.x * view.k, y = H / 2 + view.y + c.y * view.k; if (x < -60 || y < -60 || x > W + 60 || y > H + 60) return; edgesOfDefRot(G.cells[k].def, G.cells[k].rot).forEach(e => { if (n[e] !== undefined) { n[e]++; tot++; } }); });
  }
  snd.mix = tot ? { O: n.O / tot, F: n.F / tot, M: n.M / tot } : { O: 0.6, F: 0.2, M: 0.2 }; snd.mixAt = now; return snd.mix;
}
// short synthesised stings: the herald's drumroll, a horn for a conquest, a chime for golden apples, a winter gust
function sndOk() { return snd.ctx && snd.ctx.state === 'running' && snd.cfg.on && snd.cfg.fx > 0; }
function sndDrum() {
  if (!sndOk()) return; const c = snd.ctx, t = c.currentTime;
  const len = c.sampleRate * 0.06, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 220; f.Q.value = 0.8; const out = c.createGain(); out.gain.value = 0.9; f.connect(out); out.connect(snd.fxG);
  for (let i = 0; i < 18; i++) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; g.gain.value = 0.25 + i / 22; s.connect(g); g.connect(f); s.start(t + i * 0.055); }
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.playbackRate.value = 0.5; g.gain.value = 2; s.connect(g); g.connect(f); s.start(t + 1.0);
}
function sndHorn(delay) {
  if (!sndOk()) return; const c = snd.ctx, t = c.currentTime + (delay || 0);
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1200; const out = c.createGain(); out.gain.value = 0; f.connect(out); out.connect(snd.fxG);
  [[196, 0, 0.32], [262, 0.3, 0.6]].forEach(([hz, at, d]) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.connect(f); o.start(t + at); o.stop(t + at + d); });
  out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.06, t + 0.05); out.gain.setValueAtTime(0.06, t + 0.8); out.gain.linearRampToValueAtTime(0, t + 0.95);
}
function sndChime(n) {
  if (!sndOk()) return; const c = snd.ctx, t = c.currentTime;
  [1318, 1568, 1976, 2637].slice(0, Math.max(2, Math.min(4, n + 1))).forEach((hz, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = hz; g.gain.setValueAtTime(0, t + i * 0.12); g.gain.linearRampToValueAtTime(0.07, t + i * 0.12 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.9); o.connect(g); g.connect(snd.fxG); o.start(t + i * 0.12); o.stop(t + i * 0.12 + 1); });
}
function sndGust() {
  if (!sndOk() || !snd.windG) return; const t = snd.ctx.currentTime;
  snd.windG.gain.setTargetAtTime(0.9, t, 0.3); snd.windG.gain.setTargetAtTime(SEASON_SOUND[Math.max(0, snd.season)].wind, t + 1.6, 0.8);
}
// new chronicle lines tell what just happened in the game
const SND_LOG = [
  [/^🏆/, 'victory'], [/^🚩.*completes/, 'decree'], [/^🚩/, 'open'], [/^👑 .* wins the Royal Challenge/, 'fanfare'], [/^👑/, 'bell'],
  [/^🎓/, 'skill'], [/^💰|^🏺|^⚗️/, 'chest'], [/^🏪/, 'coins'], [/^📜/, 'book'], [/^🌋/, 'boom'], [/^☠️/, 'sad'],
  [/^🔨/, 'plank'], [/^🍏/, 'bell'], [/^✨/, 'skill'], [/^🛡️/, 'clang'], [/ collects /, 'collect'], [/^🔭/, 'card'],
];
function sndWatch() {
  if (!G) return;
  sndSeason(G.gameOver ? 1 : G.season, false);
  if (snd.logG !== G) { snd.logG = G; snd.logTop = G.log[0]; return; }
  const fresh = [];
  for (const e of G.log) { if (e === snd.logTop || fresh.length > 12) break; fresh.push(e); }
  snd.logTop = G.log[0];
  const done = new Set();
  fresh.reverse().forEach((e, i) => {
    const m = SND_LOG.find(([re]) => re.test(e.msg)); if (!m || done.has(m[1])) return;
    done.add(m[1]); sndPlay(m[1], { delay: Math.min(i, 3) * 0.12 });
  });
}
// a soft click for every button
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled && !b.closest('.sndpanel')) sndPlay('click'); }, true);

// ---------- the speaker button and its little panel ----------
function sndIcon() { return !snd.cfg.on ? '🔇' : (snd.cfg.music + snd.cfg.fx + snd.cfg.amb) < 0.4 ? '🔈' : '🔊'; }
function sndButton() { const i = sndIcon(); document.querySelectorAll('.sndbtn').forEach(b => { if (b.textContent !== i) b.textContent = i; }); }
function sndPanel(at) {
  let p = document.getElementById('sndpanel');
  if (p) { p.remove(); return; }
  p = document.createElement('div'); p.id = 'sndpanel'; p.className = 'sndpanel';
  const row = (k, label) => `<label><span>${label}</span><input type="range" min="0" max="1" step="0.05" value="${snd.cfg[k]}" oninput="snd.cfg.${k}=+this.value;sndSave();sndApply();sndButton()"></label>`;
  p.innerHTML = `<label class="sndon"><input type="checkbox" ${snd.cfg.on ? 'checked' : ''} onchange="snd.cfg.on=this.checked;sndSave();sndApply();sndButton()"> Sound on</label>`
    + row('music', '🎵 Music') + row('amb', '🍃 Seasons') + row('fx', '🔨 Effects')
    + `<small>Music: “The Bard's Tale” by RandomMind. Sounds: Kenney, jasinski (CC0).</small>`;
  document.body.appendChild(p);
  const r = (at || document.getElementById('sndbtn')).getBoundingClientRect();
  const h = p.offsetHeight; p.style.top = (r.bottom + 6 + h > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px'; p.style.right = Math.max(8, innerWidth - r.right) + 'px';
  setTimeout(() => document.addEventListener('pointerdown', function off(e) { if (!p.contains(e.target) && !e.target.closest('.sndbtn')) { p.remove(); document.removeEventListener('pointerdown', off, true); } }, true));
}
document.addEventListener('DOMContentLoaded', sndButton);
new MutationObserver(sndButton).observe(document.documentElement, { childList: true, subtree: true });
