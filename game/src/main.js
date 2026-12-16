'use strict';
/* Second Glance — Night Market Twins.
   Spot every difference between the twin night-market stalls.
   Mouse or keyboard (arrows/WASD + Enter), H hint, P pause, M mute, R restart. */

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const W = 1280, H = 720;
const PANEL_Y = 128, LEFT_X = 24, RIGHT_X = 696;
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const S = {
  screen: 'title',          // title | play | clear | final | failed
  level: 0, found: new Set(), score: 0, levelScore: 0,
  hearts: 3, hints: 3, mistakes: 0, combo: 0, bestCombo: 0,
  time: 0, paused: false, muted: false,
  reticle: { x: LEFT_X + 280, y: PANEL_Y + 235, on: false },
  mouse: { x: -99, y: -99 },
  hintFx: null, wrongFx: [], popFx: [], msg: '', msgT: 0,
  stars: [0, 0, 0], totalTime: 0,
  best: Number(localStorage.getItem('second-glance-best') || 0),
};

/* ---------- audio: tiny WebAudio synth, no files ---------- */
let AC = null;
function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* silent */ } }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(freq, dur, type, vol, slideTo, delay) {
  if (S.muted) return;
  const ac = audio(); if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol || 0.16, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
const sfx = {
  found() { tone(880, 0.16, 'sine', 0.18); tone(1318, 0.24, 'sine', 0.16, null, 0.08); },
  wrong() { tone(196, 0.28, 'sawtooth', 0.10, 130); },
  hint() { tone(1568, 0.3, 'triangle', 0.14, 2093); },
  click() { tone(660, 0.07, 'triangle', 0.10); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.16, null, i * 0.13)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.36, 'triangle', 0.14, null, i * 0.16)); },
};

/* ---------- flow ---------- */
function startLevel(i, keepScore) {
  S.level = i; S.found = new Set(); S.hearts = 3; S.hints = 3;
  S.mistakes = 0; S.combo = 0; S.time = 0; S.paused = false;
  S.hintFx = null; S.wrongFx = []; S.popFx = [];
  if (!keepScore) { S.score = 0; S.totalTime = 0; S.stars = [0, 0, 0]; }
  S.levelScore = 0; S.screen = 'play';
  say(LEVELS[i].name + ' — find ' + LEVELS[i].diffs.length + ' differences!');
}
function say(m) { S.msg = m; S.msgT = 3.2; }
function remaining() { return LEVELS[S.level].diffs.length - S.found.size; }

function finishLevel() {
  const timeBonus = Math.max(0, 600 - Math.floor(S.time) * 2);
  const heartBonus = S.hearts * 150;
  S.levelScore += timeBonus + heartBonus;
  S.score += timeBonus + heartBonus;
  S.totalTime += S.time;
  S.stars[S.level] = S.mistakes === 0 && S.time < 150 ? 3 : (S.mistakes <= 2 ? 2 : 1);
  S.screen = S.level === 2 ? 'final' : 'clear';
  if (S.screen === 'final' && S.score > S.best) {
    S.best = S.score;
    try { localStorage.setItem('second-glance-best', String(S.best)); } catch (e) { /* private mode */ }
  }
  sfx.win();
}

/* panel-local point -> which difference (if any) it hits */
function hitDiff(px, py) {
  for (const d of LEVELS[S.level].diffs) {
    if (S.found.has(d.id)) continue;
    if (Math.hypot(px - d.x, py - d.y) <= d.r + 6) return d;
    if (d.altX !== undefined && Math.hypot(px - d.altX, py - d.y) <= d.r + 6) return d;
  }
  return null;
}
function guess(gx, gy) {
  if (S.screen !== 'play' || S.paused) return;
  let px = null;
  if (gx >= LEFT_X && gx < LEFT_X + PANEL_W) px = gx - LEFT_X;
  else if (gx >= RIGHT_X && gx < RIGHT_X + PANEL_W) px = gx - RIGHT_X;
  const py = gy - PANEL_Y;
  if (px === null || py < 0 || py > PANEL_H) return;
  const d = hitDiff(px, py);
  if (d) {
    S.found.add(d.id); S.combo++; S.bestCombo = Math.max(S.bestCombo, S.combo);
    const pts = 200 + (S.combo - 1) * 50;
    S.score += pts; S.levelScore += pts;
    S.popFx.push({ x: d.x, y: d.y, t: 0, pts });
    if (S.hintFx && S.hintFx.id === d.id) S.hintFx = null;
    sfx.found();
    say('Found it — ' + d.label + '  +' + pts);
    if (remaining() === 0) finishLevel();
  } else {
    S.mistakes++; S.combo = 0; S.hearts--;
    S.score = Math.max(0, S.score - 50); S.levelScore -= 50;
    S.time += 5;                                   // time penalty
    S.wrongFx.push({ x: px, y: py, side: gx >= RIGHT_X ? 1 : 0, t: 0 });
    sfx.wrong();
    if (S.hearts <= 0) { S.screen = 'failed'; sfx.lose(); }
    else say('Not a difference! −50 pts, +5s, one heart lost.');
  }
}
function useHint() {
  if (S.screen !== 'play' || S.paused || S.hints <= 0) return;
  const left = LEVELS[S.level].diffs.filter(d => !S.found.has(d.id));
  if (!left.length) return;
  const d = left[Math.floor(Math.random() * left.length)];
  S.hints--; S.score = Math.max(0, S.score - 100); S.levelScore -= 100;
  S.hintFx = { id: d.id, x: d.x, y: d.y, t: 0 };
  sfx.hint(); say('Hint (−100): watch the pulsing ring…');
}

/* ---------- buttons ---------- */
const buttons = [];
function button(id, x, y, w, h, label, fill) {
  buttons.push({ id, x, y, w, h });
  rr(ctx, x, y, w, h, 12); ctx.fillStyle = fill || 'rgba(255,183,71,.16)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,150,.75)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffe9bd'; ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}
function pressButton(id) {
  sfx.click();
  if (id === 'hint') useHint();
  else if (id === 'pause') { if (S.screen === 'play') S.paused = !S.paused; }
  else if (id === 'mute') S.muted = !S.muted;
  else if (id === 'restart') startLevel(S.level, S.level > 0);
  else if (id === 'next') startLevel(Math.min(2, S.level + 1), true);
  else if (id === 'again') startLevel(0, false);
  else if (id === 'retry') startLevel(S.level, S.level > 0);
  else if (id === 'title') S.screen = 'title';
  else if (id.startsWith('level')) startLevel(Number(id.slice(5)), false);
}

/* ---------- drawing ---------- */
function fmtTime(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return m + ':' + String(ss).padStart(2, '0');
}
function backdrop(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#131a42'); g.addColorStop(0.6, '#241a4a'); g.addColorStop(1, '#170f33');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const R = rng(7);
  for (let i = 0; i < 130; i++) {
    ctx.globalAlpha = 0.25 + R() * 0.7;
    circ(ctx, R() * W, R() * 130, R() * 1.6 + 0.4, '#fff7d6');
  }
  ctx.globalAlpha = 1;
  /* string of lanterns over the header */
  ctx.strokeStyle = 'rgba(10,8,30,.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-10, 6); ctx.quadraticCurveTo(640, 66, 1290, 2); ctx.stroke();
  const cols = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#ef476f'];
  for (let i = 0; i < 13; i++) {
    const x = 40 + i * 100, y = 16 + Math.sin(i / 12 * Math.PI) * 26;
    lantern(ctx, x, y, 13, cols[i % 5], 'rgba(255,190,90,.45)');
  }
  void t;
}
function header() {
  const L = LEVELS[S.level];
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9bd'; ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('Second Glance', 26, 62);
  ctx.fillStyle = '#cdbcf0'; ctx.font = '17px Georgia, serif';
  ctx.fillText(L.sub + ' · ' + L.name, 26, 92);
  /* the big counter — the heart of the game */
  const found = S.found.size, total = L.diffs.length;
  rr(ctx, 408, 40, 464, 72, 16);
  ctx.fillStyle = 'rgba(20,14,48,.78)'; ctx.fill();
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('FOUND ' + found + ' / ' + total, 640, 68);
  ctx.fillStyle = remaining() === 0 ? '#7fe0a8' : '#ffd166';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('REMAINING ' + remaining(), 640, 98);
  /* score / time / hearts / hints */
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe9bd'; ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText('Score ' + S.score, 1254, 58);
  ctx.fillStyle = '#cdbcf0'; ctx.font = '19px Georgia, serif';
  ctx.fillText('Time ' + fmtTime(S.time) + (S.combo > 1 ? '   Combo ×' + S.combo : ''), 1254, 86);
  ctx.font = '24px Georgia, serif'; ctx.textAlign = 'right';
  let hearts = '';
  for (let i = 0; i < 3; i++) hearts += i < S.hearts ? '♥' : '♡';
  ctx.fillStyle = '#ff6b81'; ctx.fillText(hearts, 1130, 112);
  ctx.fillStyle = '#ffd166'; ctx.font = '19px Georgia, serif';
  ctx.fillText('Hints ' + '✦'.repeat(S.hints) + '·'.repeat(3 - S.hints), 1254, 112);
}
function footer() {
  buttons.length = 0;
  button('hint', 24, 622, 170, 52, '✦ Hint (H)');
  button('pause', 210, 622, 170, 52, S.paused ? '▶ Resume (P)' : '❚❚ Pause (P)');
  button('mute', 396, 622, 170, 52, S.muted ? '♪ Sound on (M)' : '♪ Mute (M)');
  button('restart', 582, 622, 190, 52, '↺ Restart (R)');
  button('title', 788, 622, 150, 52, 'Levels');
  ctx.textAlign = 'left'; ctx.fillStyle = '#b9a8e0'; ctx.font = '17px Georgia, serif';
  ctx.fillText('Click either twin where they differ. Arrows/WASD aim, Enter confirms.', 24, 700);
  /* progress pips */
  const L = LEVELS[S.level];
  L.diffs.forEach((d, i) => {
    circ(ctx, 980 + i * 26, 648, 9, S.found.has(d.id) ? '#7fe0a8' : 'rgba(255,255,255,.22)');
    if (S.found.has(d.id)) {
      ctx.strokeStyle = '#12351f'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(975 + i * 26, 648); ctx.lineTo(979 + i * 26, 652); ctx.lineTo(986 + i * 26, 643);
      ctx.stroke();
    }
  });
  if (S.msgT > 0) {
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9bd';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(S.msg, 640, 612);
  }
}
function markers(t) {
  for (const d of LEVELS[S.level].diffs) {
    if (!S.found.has(d.id)) continue;
    for (const ox of [LEFT_X, RIGHT_X]) {
      const x = ox + d.x, y = PANEL_Y + d.y;
      ctx.beginPath(); ctx.arc(x, y, d.r * 0.82, 0, 7);
      ctx.strokeStyle = '#2ee66b'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, d.r * 0.82, 0, 7);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.8; ctx.stroke();
      circ(ctx, x + d.r * 0.62, y - d.r * 0.62, 15, '#2ee66b');
      ctx.strokeStyle = '#0b2e16'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + d.r * 0.62 - 7, y - d.r * 0.62);
      ctx.lineTo(x + d.r * 0.62 - 2, y - d.r * 0.62 + 6);
      ctx.lineTo(x + d.r * 0.62 + 8, y - d.r * 0.62 - 7);
      ctx.stroke();
    }
  }
  if (S.hintFx) {
    const p = (t * 1.6) % 1;
    for (const ox of [LEFT_X, RIGHT_X]) {
      ctx.beginPath();
      ctx.arc(ox + S.hintFx.x, PANEL_Y + S.hintFx.y, 18 + p * 42, 0, 7);
      ctx.strokeStyle = 'rgba(255,209,102,' + (1 - p) + ')'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(ox + S.hintFx.x, PANEL_Y + S.hintFx.y, 10, 0, 7);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
    }
  }
  for (const f of S.wrongFx) {
    const x = (f.side ? RIGHT_X : LEFT_X) + f.x, y = PANEL_Y + f.y;
    ctx.strokeStyle = 'rgba(255,70,70,' + Math.max(0, 1 - f.t) + ')';
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 16); ctx.lineTo(x + 16, y + 16);
    ctx.moveTo(x + 16, y - 16); ctx.lineTo(x - 16, y + 16); ctx.stroke();
  }
  for (const f of S.popFx) {
    ctx.globalAlpha = Math.max(0, 1 - f.t);
    ctx.fillStyle = '#a7f3c0'; ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('+' + f.pts, LEFT_X + f.x, PANEL_Y + f.y - 34 - f.t * 42);
    ctx.globalAlpha = 1;
  }
  /* keyboard reticle / mouse magnifier */
  if (S.screen === 'play' && !S.paused) {
    const p = S.reticle.on ? S.reticle : S.mouse;
    if (p.x > 0) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 30, 0, 7);
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y, 30, 0, 7);
      ctx.strokeStyle = 'rgba(255,179,71,.65)'; ctx.lineWidth = 7; ctx.stroke();
      circ(ctx, p.x, p.y, 3, '#fff');
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x - 42, p.y); ctx.lineTo(p.x - 34, p.y);
      ctx.moveTo(p.x + 34, p.y); ctx.lineTo(p.x + 42, p.y);
      ctx.moveTo(p.x, p.y - 42); ctx.lineTo(p.x, p.y - 34);
      ctx.moveTo(p.x, p.y + 34); ctx.lineTo(p.x, p.y + 42); ctx.stroke();
    }
  }
}
function overlayPanel(title, lines) {
  ctx.fillStyle = 'rgba(8,6,28,.72)'; ctx.fillRect(0, 0, W, H);
  rr(ctx, 340, 150, 600, 420, 22);
  const g = ctx.createLinearGradient(0, 150, 0, 570);
  g.addColorStop(0, '#2b1f57'); g.addColorStop(1, '#1a123e');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 44px Georgia, serif'; ctx.fillText(title, 640, 222);
  ctx.font = '23px Georgia, serif'; ctx.fillStyle = '#e6dcff';
  lines.forEach((ln, i) => ctx.fillText(ln, 640, 282 + i * 38));
}
function starsRow(n, cx, y, size) {
  for (let i = 0; i < 3; i++) {
    ctx.font = size + 'px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = i < n ? '#ffd166' : 'rgba(255,255,255,.25)';
    ctx.fillText('★', cx + (i - 1) * (size + 14), y);
  }
}
function drawTitle(t) {
  backdrop(t);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9bd'; ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('Second Glance', 640, 128);
  ctx.fillStyle = '#ffd166'; ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('— Night Market Twins —', 640, 172);
  ctx.fillStyle = '#e6dcff'; ctx.font = '22px Georgia, serif';
  ctx.fillText('Two stalls that look identical… almost. Click every spot where the twins differ.', 640, 216);
  ctx.fillText('Wrong clicks cost a heart, 50 points and 5 seconds. Hints cost 100. Combos pay extra!', 640, 248);
  /* mini twin preview */
  ctx.save();
  ctx.beginPath(); rr(ctx, 90, 282, 500, 210, 14); ctx.clip();
  ctx.translate(90 - 30, 282 - 128); ctx.scale(0.92, 0.92);
  drawScene(ctx, 30, 128, 0, 0, t);
  ctx.restore();
  ctx.save();
  ctx.beginPath(); rr(ctx, 690, 282, 500, 210, 14); ctx.clip();
  ctx.translate(690 - 30, 282 - 128); ctx.scale(0.92, 0.92);
  drawScene(ctx, 30, 128, 0, 1, t);
  ctx.restore();
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('≠', 640, 392);
  buttons.length = 0;
  LEVELS.forEach((L, i) => {
    button('level' + i, 190 + i * 320, 524, 280, 86,
      (i + 1) + '. ' + L.name, 'rgba(255,183,71,.18)');
    ctx.fillStyle = '#cdbcf0'; ctx.font = '18px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(L.diffs.length + ' differences', 330 + i * 320, 586);
    if (S.stars[i]) starsRow(S.stars[i], 330 + i * 320, 548, 20);
  });
  ctx.fillStyle = '#b9a8e0'; ctx.font = '18px Georgia, serif';
  ctx.fillText('Keys 1–3 choose a level · Arrows/WASD aim · Enter confirms · H hint · P pause · M mute · R restart' +
    (S.best ? '   ·   Best score ' + S.best : ''), 640, 660);
}
function draw(t) {
  if (S.screen === 'title') { drawTitle(t); return; }
  backdrop(t);
  drawScene(ctx, LEFT_X, PANEL_Y, S.level, 0, t);
  drawScene(ctx, RIGHT_X, PANEL_Y, S.level, 1, t);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('≠', 640, PANEL_Y + 240);
  markers(t);
  header();
  footer();
  if (S.paused && S.screen === 'play') {
    overlayPanel('Paused', ['The lanterns wait for you.', '', 'Press P or Resume to keep looking.']);
    buttons.length = 0;
    button('pause', 540, 452, 200, 56, '▶ Resume');
  } else if (S.screen === 'clear' || S.screen === 'final') {
    const fin = S.screen === 'final';
    overlayPanel(fin ? 'Night Market Master!' : LEVELS[S.level].name + ' — Clear!', [
      'Level score  ' + S.levelScore + '      Time  ' + fmtTime(S.time),
      'Mistakes  ' + S.mistakes + '      Hearts left  ' + S.hearts,
      fin ? 'Total score  ' + S.score + '   ·   Best  ' + S.best
          : 'Total score so far  ' + S.score,
      fin ? 'Every twin told apart. The market applauds!' : 'The next stall is trickier…',
    ]);
    starsRow(S.stars[S.level], 640, 262 - 34, 44);
    buttons.length = 0;
    if (fin) {
      button('again', 430, 470, 200, 56, '↺ Play again');
      button('title', 660, 470, 200, 56, 'Levels');
    } else {
      button('next', 430, 470, 200, 56, 'Next stall →');
      button('title', 660, 470, 200, 56, 'Levels');
    }
  } else if (S.screen === 'failed') {
    overlayPanel('Out of Hearts', [
      'The twins fooled you this time.',
      'You found ' + S.found.size + ' of ' + LEVELS[S.level].diffs.length +
        ' differences · Score ' + S.score,
      '', 'Take a second glance and try again!',
    ]);
    buttons.length = 0;
    button('retry', 430, 470, 200, 56, '↺ Try again');
    button('title', 660, 470, 200, 56, 'Levels');
  }
}

/* ---------- loop ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (S.screen === 'play' && !S.paused && !shot) S.time += dt;
  if (S.msgT > 0) S.msgT -= dt;
  S.wrongFx = S.wrongFx.filter(f => (f.t += dt * 1.4) < 1);
  S.popFx = S.popFx.filter(f => (f.t += dt * 0.9) < 1);
  if (S.hintFx) { S.hintFx.t += dt; if (S.hintFx.t > 4) S.hintFx = null; }
  draw(t);
  requestAnimationFrame(frame);
}

/* ---------- input ---------- */
function toGame(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
cv.addEventListener('mousemove', e => { S.mouse = toGame(e); S.reticle.on = false; });
cv.addEventListener('click', e => {
  audio();
  const p = toGame(e);
  for (const b of buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      pressButton(b.id); return;
    }
  }
  guess(p.x, p.y);
});
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  audio();
  if (S.screen === 'title' && ['1', '2', '3'].includes(k)) { startLevel(Number(k) - 1, false); return; }
  if (k === 'm') { S.muted = !S.muted; return; }
  if (k === 'p' && S.screen === 'play') { S.paused = !S.paused; return; }
  if (k === 'r' && S.screen !== 'title') { startLevel(S.level, S.level > 0); return; }
  if ((S.screen === 'clear' || S.screen === 'final' || S.screen === 'failed') &&
      (k === 'enter' || k === ' ')) {
    pressButton(S.screen === 'clear' ? 'next' : S.screen === 'final' ? 'again' : 'retry');
    return;
  }
  if (S.screen !== 'play' || S.paused) return;
  if (k === 'h') { useHint(); return; }
  const step = e.shiftKey ? 42 : 16;
  const mv = { arrowleft: [-step, 0], a: [-step, 0], arrowright: [step, 0], d: [step, 0],
               arrowup: [0, -step], w: [0, -step], arrowdown: [0, step], s: [0, step] }[k];
  if (mv) {
    S.reticle.on = true;
    S.reticle.x = Math.max(10, Math.min(W - 10, S.reticle.x + mv[0]));
    S.reticle.y = Math.max(10, Math.min(H - 10, S.reticle.y + mv[1]));
  } else if (k === 'enter' || k === ' ') {
    S.reticle.on = true;
    guess(S.reticle.x, S.reticle.y);
  }
});

/* ---------- screenshot presets (?shot=…) ---------- */
function preset(level, foundCount, score, time, hearts, hints, msg) {
  startLevel(level, level > 0);
  S.score = score; S.levelScore = score; S.time = time;
  S.hearts = hearts; S.hints = hints;
  LEVELS[level].diffs.slice(0, foundCount).forEach(d => S.found.add(d.id));
  S.mouse = { x: -99, y: -99 };
  say(msg); S.msgT = 999;
}
if (shot === 'title') S.screen = 'title';
else if (shot === 'level1') preset(0, 3, 650, 74, 3, 2, 'Found it — the chili string turned green  +250');
else if (shot === 'level2') preset(1, 5, 1450, 132, 2, 1, 'Found it — a teacup vanished  +300');
else if (shot === 'level3') preset(2, 7, 2600, 168, 3, 2, 'Found it — a duck appeared on the water  +350');
else if (shot === 'clear') {
  preset(2, 11, 3900, 214, 2, 1, '');
  S.stars = [3, 2, 3]; S.best = Math.max(S.best, 3900);
  S.screen = 'final'; S.msgT = 0;
}

/* test hook (read-only state + geometry for headless checks) */
window.__game = {
  state: () => ({
    screen: S.screen, level: S.level, found: S.found.size,
    total: LEVELS[S.level].diffs.length, remaining: remaining(),
    score: S.score, hearts: S.hearts, hints: S.hints,
    mistakes: S.mistakes, paused: S.paused, muted: S.muted,
    time: Math.round(S.time),
  }),
  diffPoint: (i, side) => {
    const d = LEVELS[S.level].diffs[i];
    return { x: (side ? RIGHT_X : LEFT_X) + d.x, y: PANEL_Y + d.y, id: d.id };
  },
  start: i => startLevel(i, false),
};
cv.focus();
requestAnimationFrame(frame);
