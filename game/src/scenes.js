'use strict';
/* Second Glance — Night Market Twins: procedural twin scenes.
   Each panel is 560x470. drawScene(ctx, ox, oy, levelIndex, side)
   side 0 = left original, side 1 = right twin. Every difference in
   LEVELS[i].diffs is a real branch in the drawing code below:
   colour swaps, vanished/appearing objects, changed numbers and
   words, moved props and changed counts. Coordinates are panel-local. */

const PANEL_W = 560, PANEL_H = 470;

const LEVELS = [
  {
    name: 'Lantern Noodle Stall', sub: 'Level 1 · the noodle twins',
    sky: ['#141b45', '#3a2a63', '#7a3b5e'], awning: ['#d94f3d', '#f6e3c5'],
    sign: 'NOODLES', signAlt: 'NOODLES', accent: '#ffb347',
    diffs: [
      { id: 'lantern', x: 280, y: 62,  r: 34, label: 'the middle lantern changed colour' },
      { id: 'price',   x: 52,  y: 252, r: 36, label: 'the menu price changed' },
      { id: 'steamer', x: 140, y: 268, r: 40, label: 'an extra steamer basket appeared' },
      { id: 'cat',     x: 448, y: 408, r: 42, label: 'the cat lost its red bow' },
      { id: 'moon',    x: 492, y: 58,  r: 34, label: 'the moon changed shape' },
      { id: 'chili',   x: 92,  y: 222, r: 34, label: 'the chili string turned green' },
      { id: 'stool',   x: 330, y: 428, r: 36, label: 'a stool changed colour' },
    ],
  },
  {
    name: 'Flower & Tea Corner', sub: 'Level 2 · blossoms and teapots',
    sky: ['#101d3d', '#274067', '#5e4a7a'], awning: ['#2e8b74', '#f3ead2'],
    sign: 'TEA · 花', signAlt: 'TEA · 茶', accent: '#ffd166',
    diffs: [
      { id: 'signword', x: 280, y: 108, r: 42, label: 'the sign word changed' },
      { id: 'parasol',  x: 448, y: 168, r: 44, label: 'the parasol changed colour' },
      { id: 'teapot',   x: 300, y: 292, r: 36, label: 'the teapot changed colour' },
      { id: 'flowers',  x: 104, y: 282, r: 44, label: 'a bucket of flowers changed colour' },
      { id: 'lantern2', x: 42,  y: 54,  r: 32, label: 'a lantern changed colour' },
      { id: 'cups',     x: 420, y: 306, r: 42, label: 'a teacup vanished' },
      { id: 'cat2',     x: 84,  y: 424, r: 40, altX: 462, label: 'the cat moved to the other side' },
      { id: 'price2',   x: 508, y: 252, r: 34, label: 'the price tag changed' },
      { id: 'bird',     x: 188, y: 84,  r: 30, label: 'a bird appeared on the wire' },
    ],
  },
  {
    name: 'Riverside Snack Boat', sub: 'Level 3 · dinner on the water',
    sky: ['#0d1836', '#1f3460', '#4a3a6e'], awning: ['#315fa8', '#f0e6cf'],
    sign: 'RIVER BITES', signAlt: 'RIVER BITES', accent: '#7fe0d4',
    diffs: [
      { id: 'sail',     x: 468, y: 185, r: 48, label: 'the sail stripe changed colour' },
      { id: 'fishsign', x: 305, y: 108, r: 48, label: 'the fish on the sign flipped' },
      { id: 'lamp3',    x: 121, y: 63,  r: 32, label: 'a boat lantern changed colour' },
      { id: 'crates',   x: 118, y: 290, r: 44, label: 'a crate of oranges appeared' },
      { id: 'flag',     x: 474, y: 95,  r: 34, label: 'the flag changed colour' },
      { id: 'duck',     x: 120, y: 446, r: 36, label: 'a duck appeared on the water' },
      { id: 'bowl3',    x: 330, y: 300, r: 34, label: 'the big bowl changed colour' },
      { id: 'stars3',   x: 70,  y: 52,  r: 30, label: 'a bright star appeared' },
      { id: 'rope',     x: 500, y: 356, r: 34, label: 'the coiled rope vanished' },
      { id: 'hat',      x: 228, y: 220, r: 34, label: "the cook's hat changed colour" },
      { id: 'price3',   x: 52,  y: 252, r: 34, label: 'the menu number changed' },
    ],
  },
];

/* deterministic pseudo-random from a seed, so both twins share stars etc. */
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); }
function ell(c, x, y, rx, ry, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = fill; c.fill();
}
function lantern(c, x, y, r, body, glow) {
  const g = c.createRadialGradient(x, y, 2, x, y, r * 2.6);
  g.addColorStop(0, glow); g.addColorStop(1, 'rgba(255,180,80,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.6, 0, 7); c.fill();
  ell(c, x, y, r, r * 0.82, body);
  c.strokeStyle = 'rgba(90,20,10,.45)'; c.lineWidth = 1.4;
  for (const k of [-0.55, 0, 0.55]) {
    c.beginPath(); c.ellipse(x, y, Math.abs(r * k) + 2, r * 0.82, 0, 0, 7); c.stroke();
  }
  c.fillStyle = '#8a5a1e'; c.fillRect(x - r * 0.32, y - r * 0.98, r * 0.64, 5);
  c.fillRect(x - r * 0.32, y + r * 0.82, r * 0.64, 5);
  c.strokeStyle = '#e8b34b'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x, y + r * 0.9); c.lineTo(x, y + r * 1.45); c.stroke();
  circ(c, x, y + r * 1.5, 3, '#e8b34b');
}
function person(c, x, y, s, skin, shirt, hair) {
  ell(c, x, y + 58 * s, 30 * s, 34 * s, shirt);              // torso
  circ(c, x, y, 19 * s, skin);                                // head
  c.beginPath(); c.arc(x, y - 3 * s, 19 * s, Math.PI, 0);     // hair cap
  c.fillStyle = hair; c.fill();
  circ(c, x - 6 * s, y + 2 * s, 2 * s, '#222'); circ(c, x + 6 * s, y + 2 * s, 2 * s, '#222');
  c.strokeStyle = '#8a4b2a'; c.lineWidth = 2 * s;
  c.beginPath(); c.arc(x, y + 6 * s, 7 * s, 0.25, Math.PI - 0.25); c.stroke();
  ell(c, x - 13 * s, y + 8 * s, 5 * s, 3 * s, 'rgba(255,120,120,.55)');
  ell(c, x + 13 * s, y + 8 * s, 5 * s, 3 * s, 'rgba(255,120,120,.55)');
}
function cat(c, x, y, bow) {
  ell(c, x, y, 30, 19, '#3b3f58'); ell(c, x - 24, y - 16, 15, 13, '#454a68');
  for (const dx of [-34, -15]) {                              // ears
    c.beginPath(); c.moveTo(x + dx, y - 24); c.lineTo(x + dx + 5, y - 38);
    c.lineTo(x + dx + 11, y - 25); c.closePath(); c.fillStyle = '#454a68'; c.fill();
  }
  circ(c, x - 29, y - 17, 2.4, '#ffd166'); circ(c, x - 19, y - 17, 2.4, '#ffd166');
  c.strokeStyle = '#3b3f58'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + 28, y - 4);
  c.quadraticCurveTo(x + 48, y - 22, x + 40, y - 42); c.stroke();
  if (bow) {                                                  // red bow
    ell(c, x - 36, y - 32, 8, 5, '#e63946'); ell(c, x - 22, y - 32, 8, 5, '#e63946');
    circ(c, x - 29, y - 32, 4, '#c1121f');
  }
}
function steam(c, x, y, t) {
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 3; c.lineCap = 'round';
  for (const dx of [-14, 0, 14]) {
    c.beginPath(); c.moveTo(x + dx, y);
    c.bezierCurveTo(x + dx - 8, y - 16, x + dx + 8, y - 28, x + dx + Math.sin(t + dx) * 4, y - 44);
    c.stroke();
  }
}

function drawScene(c, ox, oy, li, side, t) {
  const L = LEVELS[li], alt = side === 1;
  c.save(); c.translate(ox, oy);
  c.beginPath(); rr(c, 0, 0, PANEL_W, PANEL_H, 14); c.clip();

  /* sky, stars, moon */
  const sky = c.createLinearGradient(0, 0, 0, PANEL_H);
  sky.addColorStop(0, L.sky[0]); sky.addColorStop(0.55, L.sky[1]); sky.addColorStop(1, L.sky[2]);
  c.fillStyle = sky; c.fillRect(0, 0, PANEL_W, PANEL_H);
  const R = rng(1234 + li * 77);
  for (let i = 0; i < 90; i++) {
    const x = R() * PANEL_W, y = R() * 210, r = R() * 1.7 + 0.4;
    c.globalAlpha = 0.35 + R() * 0.65; circ(c, x, y, r, '#fff7d6');
  }
  c.globalAlpha = 1;
  if (li === 2 && alt) {                                      // diff: bright star
    c.strokeStyle = '#fff3b0'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(70, 34); c.lineTo(70, 70); c.moveTo(52, 52); c.lineTo(88, 52);
    c.moveTo(58, 40); c.lineTo(82, 64); c.moveTo(82, 40); c.lineTo(58, 64); c.stroke();
    circ(c, 70, 52, 6, '#fff8d0');
  }
  /* moon: level 1 crescent -> full on the twin */
  const moonFull = li === 0 && alt;
  const mg = c.createRadialGradient(492, 58, 4, 492, 58, 66);
  mg.addColorStop(0, 'rgba(255,240,190,.85)'); mg.addColorStop(1, 'rgba(255,240,190,0)');
  c.fillStyle = mg; c.beginPath(); c.arc(492, 58, 66, 0, 7); c.fill();
  circ(c, 492, 58, 25, '#f7e7b4');
  if (!moonFull) circ(c, 506, 50, 22, L.sky[0]);
  else { circ(c, 483, 50, 5, '#e3cf96'); circ(c, 500, 68, 4, '#e3cf96'); }

  /* distant rooftops */
  c.fillStyle = 'rgba(16,18,44,.85)';
  const roofs = [[0, 150, 90], [70, 128, 80], [420, 138, 90], [495, 158, 80]];
  for (const [x, y, w] of roofs) {
    c.fillRect(x, y, w, 260);
    c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + w / 2, y - 30); c.lineTo(x + w + 8, y);
    c.closePath(); c.fill();
  }
  c.fillStyle = 'rgba(255,205,110,.9)';
  const R2 = rng(55 + li);
  for (let i = 0; i < 26; i++) c.fillRect(R2() * PANEL_W, 150 + R2() * 120, 7, 9);

  /* lantern string across the top */
  c.strokeStyle = 'rgba(20,16,40,.9)'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(-6, 34); c.quadraticCurveTo(280, 92, 566, 30); c.stroke();
  const lampCols = ['#e63946', '#f4a261', '#e9c46a', '#e63946', '#2a9d8f', '#f4a261', '#e63946'];
  for (let i = 0; i < 7; i++) {
    const x = 42 + i * 79, y = 52 + Math.sin(i / 6 * Math.PI) * 22;
    let col = lampCols[i];
    if (li === 0 && i === 3 && alt) col = '#2ec4b6';          // diff: middle lantern
    if (li === 1 && i === 0 && alt) col = '#9b5de5';          // diff: first lantern
    if (li === 2 && i === 1 && alt) col = '#ef476f';          // diff: boat lantern
    c.strokeStyle = 'rgba(20,16,40,.9)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y - 26); c.lineTo(x, y - 15); c.stroke();
    lantern(c, x, y, 17, col, 'rgba(255,190,90,.5)');
  }
  if (li === 1 && alt) {                                      // diff: bird on wire
    ell(c, 188, 84, 13, 9, '#22304f'); circ(c, 199, 76, 7, '#2c3e63');
    c.beginPath(); c.moveTo(205, 76); c.lineTo(214, 79); c.lineTo(205, 82);
    c.closePath(); c.fillStyle = '#f4a261'; c.fill();
    circ(c, 201, 74, 1.8, '#fff');
    c.strokeStyle = '#22304f'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(178, 88); c.lineTo(164, 98); c.stroke();
  }
  /* stall posts + awning */
  c.fillStyle = '#5a3d24'; c.fillRect(66, 168, 12, 232); c.fillRect(482, 168, 12, 232);
  for (let i = 0; i < 12; i++) {
    c.fillStyle = L.awning[i % 2];
    c.beginPath();
    const x0 = 44 + i * 40;
    c.moveTo(x0, 186); c.lineTo(x0 + 22, 122); c.lineTo(x0 + 62, 122); c.lineTo(x0 + 40, 186);
    c.closePath(); c.fill();
    circ(c, x0 + 20, 186, 20, L.awning[i % 2]);               // scalloped edge
  }
  c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(44, 176, 480, 12);

  if (li === 2) {                                             // mast, sail, flag
    c.strokeStyle = '#5a3d24'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(452, 330); c.lineTo(452, 84); c.stroke();
    c.beginPath(); c.moveTo(458, 96); c.lineTo(458, 238); c.lineTo(524, 238);
    c.closePath(); c.fillStyle = '#f3ead2'; c.fill();
    c.beginPath(); c.moveTo(458, 150); c.lineTo(492, 238); c.lineTo(458, 238);
    c.closePath(); c.fillStyle = alt ? '#2ec4b6' : '#e63946'; c.fill(); // diff: sail stripe
    c.beginPath(); c.moveTo(452, 84); c.lineTo(492, 94); c.lineTo(452, 106);
    c.closePath(); c.fillStyle = alt ? '#ffd166' : '#e63946'; c.fill(); // diff: flag
  }


  /* hanging sign */
  c.strokeStyle = '#3a2a18'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(232, 122); c.lineTo(232, 92); c.moveTo(328, 122); c.lineTo(328, 92); c.stroke();
  rr(c, 196, 88, 168, 42, 9); c.fillStyle = '#7a2e1d'; c.fill();
  rr(c, 201, 93, 158, 32, 7); c.fillStyle = '#a63d24'; c.fill();
  c.fillStyle = '#ffe8b0'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = 'bold 25px Georgia, "Times New Roman", serif';
  const signText = (li === 1 && alt) ? L.signAlt : L.sign;    // diff: sign word
  c.fillText(signText, 280, 110);
  if (li === 2) {                                             // fish glyph flips
    c.save(); c.translate(336, 109); if (alt) c.scale(-1, 1);
    ell(c, 0, 0, 13, 7, '#7fe0d4');
    c.beginPath(); c.moveTo(11, 0); c.lineTo(20, -7); c.lineTo(20, 7);
    c.closePath(); c.fillStyle = '#7fe0d4'; c.fill();
    circ(c, -7, -2, 2, '#123'); c.restore();
  }

  /* parasol (level 2) */
  if (li === 1) {
    c.strokeStyle = '#5a3d24'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(448, 330); c.lineTo(448, 150); c.stroke();
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? '#f3ead2' : (alt ? '#9b5de5' : '#e76f8a'); // diff: parasol
      c.beginPath(); c.moveTo(448, 128);
      c.arc(448, 150, 76, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6);
      c.closePath(); c.fill();
    }
    circ(c, 448, 124, 6, '#e8b34b');
  }

  /* back wall glow + shelves of jars */
  const wg = c.createLinearGradient(0, 190, 0, 330);
  wg.addColorStop(0, 'rgba(255,190,110,.34)'); wg.addColorStop(1, 'rgba(120,50,40,.30)');
  c.fillStyle = wg; c.fillRect(78, 190, 404, 142);
  c.fillStyle = '#6b4426'; c.fillRect(88, 216, 384, 7);
  const jarCols = ['#e76f51', '#e9c46a', '#2a9d8f', '#f4a261', '#9b5de5', '#ef476f', '#ffd166', '#06d6a0'];
  for (let i = 0; i < 8; i++) {
    const x = 112 + i * 48;
    rr(c, x - 13, 188, 26, 28, 6); c.fillStyle = jarCols[i]; c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - 9, 192, 6, 18);
    c.fillStyle = '#5a3d24'; c.fillRect(x - 14, 183, 28, 7);
  }

  /* hanging chili / garlic strings */
  for (const sx of [92, 468]) {
    const green = li === 0 && sx === 92 && alt;               // diff: chili colour
    c.strokeStyle = '#3f6212'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(sx, 190); c.lineTo(sx, 258); c.stroke();
    for (let i = 0; i < 6; i++) {
      const y = 202 + i * 11, dx = (i % 2 ? 8 : -8);
      ell(c, sx + dx, y, 6, 10, sx === 92 ? (green ? '#57cc57' : '#d62828') : '#f1e3c8');
    }
  }

  /* people */
  person(c, 228, 238, 1.05, '#f2c29b', li === 1 ? '#2e8b74' : '#315fa8', '#2b2118');
  if (li === 2) {                                             // cook's hat
    ell(c, 228, 214, 24, 13, alt ? '#e63946' : '#ffffff');    // diff: hat colour
    c.fillStyle = alt ? '#c1121f' : '#e8e2d4'; c.fillRect(206, 220, 44, 9);
  } else {
    ell(c, 228, 216, 25, 8, '#e8b34b');                       // straw hat brim
    ell(c, 228, 210, 15, 9, '#f4c95d');
  }
  person(c, 392, 252, 0.95, '#c98a5e', '#7a3b8f', '#17120e');
  ell(c, 392, 230, 24, 7, '#ef476f');                         // customer's cap

  /* counter */
  rr(c, 58, 322, 444, 76, 8); c.fillStyle = '#7c4a26'; c.fill();
  c.fillStyle = '#96602f'; c.fillRect(58, 322, 444, 16);
  for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(88 + i * 48, 342, 4, 50); }
  c.fillStyle = L.accent; c.font = 'bold 19px Georgia, serif'; c.textAlign = 'center';
  c.fillText(li === 0 ? '· HAND-PULLED · SINCE 1988 ·' : li === 1 ? '· FRESH BLOOMS · HOT TEA ·' : '· SKEWERS · SOUP · SWEETS ·', 280, 368);

  /* level props on the counter */
  if (li === 0) {
    const baskets = alt ? 4 : 3;                              // diff: extra steamer
    for (let i = 0; i < baskets; i++) {
      const y = 312 - i * 17;
      ell(c, 140, y, 46, 12, '#d9a45b'); ell(c, 140, y - 4, 46, 11, '#eec27f');
      c.strokeStyle = 'rgba(120,70,20,.5)'; c.lineWidth = 1.5;
      c.beginPath(); c.ellipse(140, y - 4, 34, 7, 0, 0, 7); c.stroke();
    }
    steam(c, 140, 312 - baskets * 17, t);
    /* noodle bowls */
    for (const bx of [262, 322]) {
      c.beginPath(); c.arc(bx, 306, 27, 0, Math.PI); c.fillStyle = '#f6f0e0'; c.fill();
      ell(c, bx, 306, 27, 7, '#e9b44c');
      c.strokeStyle = '#fff3c4'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(bx - 14, 304); c.quadraticCurveTo(bx, 292, bx + 15, 304); c.stroke();
      circ(c, bx + 9, 302, 5, '#57cc57'); circ(c, bx - 10, 303, 4, '#d62828');
      steam(c, bx, 296, t + bx);
    }
    /* sauce bottles */
    for (let i = 0; i < 3; i++) {
      rr(c, 418 + i * 24, 288, 15, 34, 4);
      c.fillStyle = ['#d62828', '#f4a261', '#2a9d8f'][i]; c.fill();
      c.fillStyle = '#333'; c.fillRect(422 + i * 24, 280, 7, 9);
    }
  } else if (li === 1) {
    /* flower buckets */
    const bucketCols = alt ? ['#9b5de5', '#ef476f', '#ffd166'] : ['#ef476f', '#ffd166', '#ff8fab'];
    [96, 140, 184].forEach((bx, bi) => {                      // diff: bucket 1 colour
      c.beginPath(); c.moveTo(bx - 20, 322); c.lineTo(bx - 15, 282);
      c.lineTo(bx + 15, 282); c.lineTo(bx + 20, 322); c.closePath();
      c.fillStyle = '#8a8fa8'; c.fill();
      const R3 = rng(9 + bi);
      for (let i = 0; i < 9; i++) {
        const fx = bx - 16 + R3() * 32, fy = 258 + R3() * 26;
        circ(c, fx, fy, 8, bucketCols[bi]);
        circ(c, fx, fy, 3.4, '#fff3b0');
      }
      ell(c, bx, 284, 18, 6, '#2e7d4f');
    });
    /* teapot + cups */
    ell(c, 300, 298, 30, 21, alt ? '#2ec4b6' : '#e63946');    // diff: teapot
    circ(c, 300, 276, 7, '#8a5a1e');
    c.strokeStyle = alt ? '#2ec4b6' : '#e63946'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(326, 292); c.quadraticCurveTo(348, 284, 346, 268); c.stroke();
    c.beginPath(); c.arc(272, 296, 13, Math.PI * 0.6, Math.PI * 1.5); c.stroke();
    steam(c, 346, 262, t);
    const cups = alt ? 2 : 3;                                 // diff: a cup vanished
    for (let i = 0; i < cups; i++) {
      const cx = 386 + i * 34;
      c.beginPath(); c.arc(cx, 308, 13, 0, Math.PI); c.fillStyle = '#f6f0e0'; c.fill();
      ell(c, cx, 308, 13, 3.5, '#b5651d');
    }
  } else {
    /* crates of oranges */
    const crate = (x, y) => {
      rr(c, x - 34, y - 22, 68, 42, 4); c.fillStyle = '#96602f'; c.fill();
      c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2; c.strokeRect(x - 34, y - 22, 68, 42);
      for (let i = 0; i < 5; i++) circ(c, x - 22 + i * 11, y - 26, 8, '#f4842c');
      for (let i = 0; i < 4; i++) circ(c, x - 16 + i * 11, y - 38, 8, '#ffa14d');
    };
    crate(118, 330);
    if (alt) crate(118, 282);                                 // diff: extra crate
    /* big soup bowl + skewers */
    c.beginPath(); c.arc(330, 302, 34, 0, Math.PI);
    c.fillStyle = alt ? '#2ec4b6' : '#e63946'; c.fill();      // diff: bowl colour
    ell(c, 330, 302, 34, 8, '#f2c14e');
    circ(c, 318, 300, 5, '#57cc57'); circ(c, 340, 301, 5, '#d62828');
    steam(c, 330, 292, t);
    for (let i = 0; i < 4; i++) {
      const sx = 408 + i * 20;
      c.strokeStyle = '#d9b380'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(sx, 322); c.lineTo(sx + 6, 268); c.stroke();
      circ(c, sx + 4, 282, 8, '#b5651d'); circ(c, sx + 5, 296, 8, '#e76f51');
      circ(c, sx + 3, 270, 7, '#57cc57');
    }
  }

  /* menu board (left) / price tag (right, level 2) */
  const menu = (x, price) => {
    rr(c, x - 34, 208, 68, 96, 7); c.fillStyle = '#22304f'; c.fill();
    rr(c, x - 29, 213, 58, 86, 5); c.fillStyle = '#f6ead2'; c.fill();
    c.fillStyle = '#7a2e1d'; c.font = 'bold 15px Georgia, serif'; c.textAlign = 'center';
    c.fillText('MENU', x, 230);
    c.strokeStyle = '#c9b48a'; c.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.moveTo(x - 20, 244 + i * 13); c.lineTo(x + 20, 244 + i * 13); c.stroke();
    }
    c.fillStyle = '#c1121f'; c.font = 'bold 27px Georgia, serif';
    c.fillText(price, x, 292);
  };
  if (li === 0) menu(52, alt ? '68' : '88');                  // diff: price
  if (li === 2) menu(52, alt ? '35' : '25');                  // diff: menu number
  if (li === 1) menu(508, alt ? '48' : '38');                 // diff: price tag

  /* ground / water, stools, cat, duck, rope */
  if (li === 2) {
    const wg2 = c.createLinearGradient(0, 398, 0, 470);
    wg2.addColorStop(0, '#1d3a66'); wg2.addColorStop(1, '#0e2148');
    c.fillStyle = wg2; c.fillRect(0, 398, PANEL_W, 72);
    c.beginPath(); c.moveTo(40, 398); c.lineTo(520, 398); c.lineTo(478, 448);
    c.lineTo(92, 448); c.closePath(); c.fillStyle = '#6b4426'; c.fill();
    c.fillStyle = '#8a5a30'; c.fillRect(40, 392, 480, 10);
    const R4 = rng(31);
    c.strokeStyle = 'rgba(160,220,255,.5)'; c.lineWidth = 2.5; c.lineCap = 'round';
    for (let i = 0; i < 22; i++) {
      const x = R4() * 540, y = 428 + R4() * 38, w = 14 + R4() * 30;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.stroke();
    }
    for (let i = 0; i < 7; i++) ell(c, 42 + i * 79, 446, 12, 4, 'rgba(255,180,90,.35)');
    if (!alt) {                                               // diff: rope vanishes
      c.strokeStyle = '#d9b380'; c.lineWidth = 6;
      c.beginPath(); c.ellipse(500, 356, 22, 12, 0, 0, 7); c.stroke();
      c.beginPath(); c.ellipse(500, 350, 15, 8, 0, 0, 7); c.stroke();
    }
    if (alt) {                                                // diff: duck appears
      ell(c, 118, 452, 27, 13, '#f6f0e0'); circ(c, 141, 438, 11, '#f6f0e0');
      ell(c, 154, 440, 9, 4.5, '#f4842c'); circ(c, 144, 435, 2, '#123');
      ell(c, 112, 449, 15, 7, '#e3dcc8');
      c.beginPath(); c.moveTo(93, 448); c.lineTo(80, 438); c.lineTo(96, 440);
      c.closePath(); c.fillStyle = '#f6f0e0'; c.fill();
    }
    cat(c, 462, 372, true);
  } else {
    const gg = c.createLinearGradient(0, 398, 0, 470);
    gg.addColorStop(0, '#2c2340'); gg.addColorStop(1, '#191230');
    c.fillStyle = gg; c.fillRect(0, 398, PANEL_W, 72);
    for (let i = 0; i < 7; i++) ell(c, 42 + i * 79, 420 + (i % 3) * 13, 16, 5, 'rgba(255,180,90,.30)');
    c.strokeStyle = 'rgba(255,220,160,.18)'; c.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      c.beginPath(); c.moveTo(0, 412 + i * 14); c.lineTo(PANEL_W, 406 + i * 14); c.stroke();
    }
    /* stools */
    [170, 250, 330].forEach((sx, i) => {
      const col = (li === 0 && i === 2 && alt) ? '#2ec4b6' : '#e63946'; // diff: stool
      ell(c, sx, 416, 27, 10, col);
      c.strokeStyle = '#5a3d24'; c.lineWidth = 5;
      c.beginPath();
      c.moveTo(sx - 16, 422); c.lineTo(sx - 20, 448);
      c.moveTo(sx + 16, 422); c.lineTo(sx + 20, 448); c.stroke();
    });
    /* potted plant */
    c.beginPath(); c.moveTo(508, 448); c.lineTo(500, 412); c.lineTo(536, 412);
    c.lineTo(528, 448); c.closePath(); c.fillStyle = '#b5651d'; c.fill();
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.42;
      ell(c, 518 + Math.cos(a) * 22, 404 + Math.sin(a) * 22, 16, 7, i % 2 ? '#2e7d4f' : '#3fae6a');
    }
    if (li === 0) cat(c, 462, 424, !alt);                     // diff: cat's bow
    else cat(c, alt ? 84 : 462, 424, true);                   // diff: cat moved
  }
  c.restore();
  /* panel frame */
  rr(c, ox, oy, PANEL_W, PANEL_H, 14);
  c.strokeStyle = 'rgba(255,215,150,.85)'; c.lineWidth = 3; c.stroke();
}
