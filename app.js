// ── Данные: взрывы на заводе «Прва искра», Барич, 12.12.2026 ─────────────
// Источник: en.wikipedia.org/wiki/2026_Barič_explosions (на 22.12.2026)
// Режим: true — всё поле на одном экране (цветы мельче), false — крупные цветы и прокрутка
const FIT = !window.SCROLL;   // scroll.html sets window.SCROLL = true

const DATA = { deaths: 20, hospitalized: 240, injured: 1772 };

// Один цветок = один человек. Размер R — в пикселях при ширине окна 1400.
const KINDS = [
  { label: 'погибших',              n: DATA.deaths,                       R: 105, swatch: '#f4f3ea',
    species: ['chrys', 'lily', 'daisy', 'rose'], hue: () => 'white' },
  { label: 'госпитализированы',     n: DATA.hospitalized,                 R: 58,  swatch: '#d1182c',
    species: ['poppy', 'poppy', 'dahlia', 'rose'], hue: () => 'red' },
  { label: 'пострадавших (прочие)', n: DATA.injured - DATA.hospitalized,  R: 34,
    swatch: 'conic-gradient(#f6c21c,#f07a1a,#e0489a,#8a55d8,#3f6fe0,#f6c21c)',
    species: ['daisy', 'aster', 'cosmos', 'butter', 'corn', 'dahlia'], hue: () => 'wild' },
];

// ── Виды цветов ──────────────────────────────────────────────────────────
// n лепестков в ряду, nl рядов, w полуширина/длина, p/q/e — профиль лепестка,
// notch — выемка на кончике, ruf — волнистость края, inner — длина внутреннего ряда,
// cr — радиус сердцевины, st — число тычинок
const I = (r, a, b) => a + Math.floor(r() * (b - a + 1));
// fan — широкий веерный лепесток (доля сектора 2π/n), counts — число лепестков по рядам,
// floret — зубчатые воронки василька, dark — внутренние ряды темнее (роза)
const SPECIES = {
  daisy:  r => ({ n: I(r,16,24), nl: 2, w: .095, p: .9,  q: 3,   e: .5, notch: 0,   ruf: .02, inner: .86, cr: .23, st: 0,  hues: [[30,46]] }),
  aster:  r => ({ n: I(r,24,34), nl: 3, w: .055, p: .8,  q: 3,   e: .6, notch: 0,   ruf: .02, inner: .68, cr: .17, st: 0,  hues: [[262,292]] }),
  cosmos: r => ({ n: 8,          nl: 1, w: .30,  p: 1.2, q: 5,   e: .5, notch: .08, ruf: .03, inner: 1,   cr: .15, st: 0,  hues: [[308,338]] }),
  butter: r => ({ n: 5,          nl: I(r,1,2), fan: 1.2, w: .5, notch: .07, ruf: .012, inner: .72, cr: .17, st: 28, hues: [[46,56]], gloss: true }),
  corn:   r => ({ n: I(r,9,12),  nl: 2, floret: true, w: .06, p: .8, q: 2.5, e: .9, notch: 0, ruf: .02, inner: .5, cr: .12, st: 14, hues: [[212,236]], innerHue: 42, center: [275,40,22] }),
  dahlia: r => ({ n: I(r,14,18), nl: 5, w: .2,   p: .85, q: 3,   e: .6, notch: 0,   ruf: .01, inner: .28, cr: .06, st: 0,  hues: [[318,338],[268,288]], crease: true }),
  chrys:  r => ({ n: I(r,20,28), nl: 6, w: .08,  p: .7,  q: 2.5, e: .7, notch: 0,   ruf: .03, inner: .25, cr: .06, st: 0,  hues: [[40,60]], crease: true }),
  lily:   r => ({ n: 3,          nl: 2, w: .22,  p: .7,  q: 2,   e: 1,  notch: 0,   ruf: .03, inner: .93, cr: .07, st: 6,  hues: [[40,60]], longSt: true, speckle: true, crease: true, center: [85,50,42] }),
  poppy:  r => ({ n: I(r,2,3),   nl: 2, fan: .7, w: .5, notch: .03, ruf: .045, inner: .88, cr: .16, st: 60, hues: [[352,368]], center: [100,22,16], blotch: true }),
  rose:   r => ({ n: 5, counts: [5,5,4,4,3,3], nl: 6, fan: 1.3, w: .5, notch: .02, ruf: .025, inner: .2, cr: .035, st: 0, hues: [[345,360]], dark: true }),
};

const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
let W, H, FH, dpr, flowers = [], frameNo = 0;
let seed = (location.hash.slice(1) | 0) || (Math.random() * 1e9) | 0;
const sprites = new Map();

function rng(s) { // mulberry32
  return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${Math.max(0, Math.min(100, l))}%,${a})`;

// ── Лепестки: контуры в единичных координатах, растут вдоль +x ───────────
let SB = 4;                                                  // размытие тени под лепестком, px

function petalPath(L, sp, r) {                               // узкий/овальный лепесток
  const N = 18, w = sp.w * L, top = [], bot = [];
  let max = 0; const prof = [];
  for (let i = 0; i <= N; i++) {
    const u = 1 - (1 - i / N) ** 2;                          // гуще к кончику
    const h = Math.pow(u, sp.p) * Math.pow(Math.max(0, 1 - Math.pow(u, sp.q)), sp.e);
    prof.push([u, h]); if (h > max) max = h;
  }
  const f1 = 3 + r() * 5, f2 = 3 + r() * 5, ph1 = r() * 6.28, ph2 = r() * 6.28;
  for (const [u, h0] of prof) {
    const h = h0 / max * w;
    const x = L * u - L * sp.notch * Math.max(0, (u - .82) / .18) ** 2;
    top.push([x, -h * (1 + sp.ruf * 4 * Math.sin(u * f1 * 3 + ph1))]);
    bot.push([x,  h * (1 + sp.ruf * 4 * Math.sin(u * f2 * 3 + ph2))]);
  }
  const pts = top.concat(bot.reverse().slice(1));
  const path = new Path2D();
  path.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++)
    path.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  path.closePath();
  return path;
}

function fanPath(L, span, sp, r) {                           // широкий веер с волнистым краем (мак, роза, лютик)
  const N = 28, pts = [], f1 = 5 + r() * 6, f2 = 12 + r() * 10, p1 = r() * 6.28, p2 = r() * 6.28;
  for (let i = 0; i <= N; i++) {
    const v = i / N, th = (v - .5) * span, e = Math.pow(Math.sin(Math.PI * v), .4);
    let rad = L * (.55 + .45 * e) * (1 + sp.ruf * (Math.sin(v * f1 + p1) + .5 * Math.sin(v * f2 + p2)));
    rad *= 1 - sp.notch * 3 * Math.exp(-(((v - .5) / .07) ** 2));
    pts.push([Math.cos(th) * rad, Math.sin(th) * rad]);
  }
  const path = new Path2D();
  path.moveTo(0, 0); path.lineTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < N; i++)
    path.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  path.lineTo(pts[N][0], pts[N][1]); path.closePath();
  return path;
}

function floretPath(L, r) {                                  // воронка василька с зубцами
  const T = I(r, 4, 5), A = .5 + r() * .12, px = L * .42, path = new Path2D();
  path.moveTo(0, 0); path.lineTo(px, -L * .03);
  for (let j = 0; j <= 2 * T; j++) {
    const th = -A + 2 * A * j / (2 * T), rad = j % 2 ? L * .34 : L * (.5 + r() * .08);
    path.lineTo(px + Math.cos(th) * rad, Math.sin(th) * rad);
  }
  path.lineTo(px, L * .03); path.closePath();
  return path;
}

function drawPetal(c, path, L, w, col, r, sp, mode) {
  const fan = mode === 'fan', leaf = mode === 'leaf';
  const g = fan ? c.createRadialGradient(0, 0, 0, 0, 0, L) : c.createLinearGradient(0, 0, L, 0);
  g.addColorStop(0,   hsl(col.h + col.baseShift, col.s, col.l - 20));
  g.addColorStop(.45, hsl(col.h, col.s, col.l));
  g.addColorStop(1,   hsl(col.h + col.tipShift, col.s - 6, col.l + 9));
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = SB;      // каждый лепесток отбрасывает тень на нижние
  c.fillStyle = g; c.fill(path);
  c.shadowColor = 'transparent'; c.shadowBlur = 0;
  c.lineWidth = .01; c.strokeStyle = 'rgba(0,0,0,.3)'; c.stroke(path);
  c.save(); c.clip(path);
  const box = () => c.fillRect(-L * 1.3, -L * 1.3, L * 2.6, L * 2.6);
  // тень у основания
  const sh = fan ? c.createRadialGradient(0, 0, 0, 0, 0, L * .5) : c.createLinearGradient(0, 0, L * .5, 0);
  sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = sh; box();
  // свет с одной стороны, тень с другой
  const hl = c.createLinearGradient(0, -w, 0, w);
  hl.addColorStop(0, 'rgba(255,255,255,.17)'); hl.addColorStop(.5, 'rgba(255,255,255,0)'); hl.addColorStop(1, 'rgba(0,0,0,.16)');
  c.fillStyle = hl; box();
  if (sp.blotch) {                                           // тёмное пятно мака
    const b = c.createRadialGradient(L * .12, 0, 0, L * .12, 0, L * .3);
    b.addColorStop(0, 'rgba(8,0,10,.92)'); b.addColorStop(.6, 'rgba(8,0,10,.5)'); b.addColorStop(1, 'rgba(8,0,10,0)');
    c.fillStyle = b; box();
  }
  if (fan) {
    const span = sp._span;
    for (let j = 0; j < 40; j++) {                           // мятая «шёлковая» фактура: тонкие радиальные штрихи
      const th = (r() - .5) * span * .96, r0 = L * (.06 + r() * .3), r1 = L * (.55 + r() * .45), th2 = th + (r() - .5) * .08;
      c.strokeStyle = j % 2 ? hsl(col.h, col.s, col.l - 26, .1 + r() * .22) : hsl(col.h, col.s - 10, col.l + 24, .08 + r() * .2);
      c.lineWidth = .004 + r() * .012;
      c.beginPath(); c.moveTo(Math.cos(th) * r0, Math.sin(th) * r0); c.lineTo(Math.cos(th2) * r1, Math.sin(th2) * r1); c.stroke();
    }
    for (let j = 0; j < 4; j++) {                            // складки
      const th = (r() - .5) * span * .8, d = .03 + r() * .05;
      c.fillStyle = j % 2 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.1)';
      c.beginPath(); c.moveTo(Math.cos(th) * L * .1, Math.sin(th) * L * .1);
      c.lineTo(Math.cos(th - d) * L * 1.1, Math.sin(th - d) * L * 1.1); c.lineTo(Math.cos(th + d) * L * 1.1, Math.sin(th + d) * L * 1.1); c.fill();
    }
  } else {                                                   // жилки
    c.lineWidth = leaf ? .009 : .006;
    c.strokeStyle = leaf ? hsl(col.h, col.s, col.l + 22, .55) : hsl(col.h, col.s + 10, col.l - 28, .32);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(L * .95, 0);
    const nv = leaf ? 8 : Math.max(3, Math.round(4 + sp.w * 12));
    for (let k = 1; k <= nv; k++) for (const sgn of [-1, 1]) {
      const t = k / nv;
      if (leaf) { const x0 = L * (.08 + .8 * t); c.moveTo(x0, 0); c.quadraticCurveTo(x0 + L * .08, sgn * w * .5, x0 + L * .16, sgn * w * 1.1); }
      else { c.moveTo(L * .06, 0); c.quadraticCurveTo(L * .5, sgn * w * t * 1.05, L * (.98 - .12 * t), sgn * w * t * .8); }
    }
    c.stroke();
    if (sp.crease && !leaf) {                                // светлый желобок по центру
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = w * .28;
      c.beginPath(); c.moveTo(L * .2, 0); c.lineTo(L * .82, 0); c.stroke();
    }
  }
  if (!leaf) {                                               // светлая подвёрнутая кромка
    c.lineWidth = fan ? .05 : .024;
    c.strokeStyle = hsl(col.h + col.tipShift, col.s - 8, col.l + (fan ? 20 : 14), fan ? .55 : .38);
    c.stroke(path);
  }
  if (sp.gloss) {                                            // глянец лютика
    const gl = c.createRadialGradient(L * .62, -L * .12, 0, L * .62, -L * .12, L * .3);
    gl.addColorStop(0, 'rgba(255,255,255,.5)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gl; box();
  }
  if (sp.speckle) {                                          // крапинки лилии
    c.fillStyle = hsl(18, 60, 30, .7);
    for (let i = 0; i < 26; i++) { const u = .12 + r() * .45, y = (r() - .5) * w * 1.1 * u * 2;
      c.beginPath(); c.arc(L * u, y, .006 + r() * .006, 0, 6.3); c.fill(); }
  }
  c.restore();
}

// ── Цветок целиком (единичный радиус = 1) ────────────────────────────────
function drawFlower(c, f) {
  const r = rng(f.seed), sp = SPECIES[f.species](r);
  let col;
  if (f.hue === 'white') col = { h: 55 + r() * 40, s: 14 + r() * 10, l: 88, baseShift: 20, tipShift: 0 };
  else { const hr = sp.hues[I(r, 0, sp.hues.length - 1)];
    col = { h: hr[0] + r() * (hr[1] - hr[0]), s: 72 + r() * 18, l: 50 + r() * 8, baseShift: -12 + r() * 8, tipShift: 6 + r() * 10 }; }
  if (f.hue === 'red') { col.h = 346 + r() * 10; col.s = 86; col.l = 42 + r() * 6; col.baseShift = -6; col.tipShift = 3; }

  // мягкая тень под цветком
  const halo = c.createRadialGradient(0, 0, .5, 0, 0, 1.3);
  halo.addColorStop(0, 'rgba(0,0,0,.6)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = halo; c.beginPath(); c.arc(0, 0, 1.3, 0, 6.3); c.fill();

  // листья
  const nLeaf = I(r, 2, 4), leafSp = { w: .2, p: .8, q: 2, e: .9, notch: 0, ruf: .03 }, la0 = r() * 6.28;
  for (let i = 0; i < nLeaf; i++) {
    const L = 1.12 + r() * .2, lc = { h: 105 + r() * 45, s: 34 + r() * 14, l: 20 + r() * 9, baseShift: 0, tipShift: -8 };
    c.save(); c.rotate(la0 + i * 6.28 / nLeaf + (r() - .5) * .9);
    drawPetal(c, petalPath(L, leafSp, r), L, leafSp.w * L, lc, r, leafSp, 'leaf');
    c.restore();
  }

  // ряды лепестков, от внешнего к внутреннему
  const a0 = r() * 6.28;
  for (let k = 0; k < sp.nl; k++) {
    const t = sp.nl > 1 ? k / (sp.nl - 1) : 0;
    const L = 1 + (sp.inner - 1) * t;
    const n = sp.counts ? sp.counts[k] : Math.max(2, Math.round(sp.n * (1 - .25 * t * (sp.nl > 3))));
    const isFloret = sp.floret && k === 0, mode = sp.fan ? 'fan' : 'petal';
    if (sp.fan) sp._span = 6.283 / n * sp.fan;
    const mk = () => sp.fan ? fanPath(L, sp._span, sp, r) : isFloret ? floretPath(L, r) : petalPath(L, sp, r);
    const shapes = [mk(), mk(), mk()];
    const lc = { ...col, h: col.h + 5 * t,
      l: col.l + (sp.dark ? 5 - 15 * t : f.hue === 'white' ? -5 + 7 * t : -7 + 12 * t) };
    if (sp.floret && k > 0 && f.hue !== 'white') { lc.h += sp.innerHue; lc.l -= 8; }
    const w = sp.fan ? L * .7 : isFloret ? L * .22 : sp.w * L;
    for (let i = 0; i < n; i++) {
      c.save();
      c.rotate(a0 + (sp.counts ? k * 2.4 : k * Math.PI / n * 1.1) + (i + (r() - .5) * .3) * 6.283 / n);
      c.scale(.9 + r() * .14, .9 + r() * .2);
      drawPetal(c, shapes[i % 3], L, w, { ...lc, l: lc.l + (r() - .5) * 7 }, r, sp, mode);
      c.restore();
    }
  }

  // сердцевина
  const cr = sp.cr, cc = f.hue === 'white' && !sp.center ? [70, 70, 52] : (sp.center || [46, 95, 55]);
  const sh = c.createRadialGradient(0, 0, cr * .6, 0, 0, cr * 1.7);
  sh.addColorStop(0, 'rgba(0,0,0,.5)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = sh; c.beginPath(); c.arc(0, 0, cr * 1.7, 0, 6.3); c.fill();

  if (sp.st) {                                               // тычинки
    for (let i = 0; i < sp.st; i++) {
      const a = i * 6.283 / sp.st + (r() - .5) * .3, len = cr * (sp.longSt ? 4.2 + r() * 1.2 : 1.25 + r() * 1.1);
      const x = Math.cos(a) * len, y = Math.sin(a) * len, bend = (r() - .5) * cr;
      c.strokeStyle = sp.longSt ? hsl(90, 45, 62, .95) : sp.blotch ? hsl(280, 20, 20, .9) : hsl(52, 80, 70, .9);
      c.lineWidth = sp.longSt ? .014 : .008;
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(x * .5 - y / len * bend, y * .5 + x / len * bend, x, y); c.stroke();
      c.fillStyle = sp.longSt ? hsl(22, 75, 34) : sp.blotch ? hsl(55 + r() * 20, 25, 14 + r() * 22) : hsl(44, 95, 58);
      c.save(); c.translate(x, y); c.rotate(a + 1.57);
      c.beginPath(); c.ellipse(0, 0, sp.longSt ? .05 : .022, sp.longSt ? .018 : .012, 0, 0, 6.3); c.fill(); c.restore();
    }
    if (sp.longSt) {                                         // пестик лилии
      const a = r() * 6.28, x = Math.cos(a) * cr * 3.4, y = Math.sin(a) * cr * 3.4;
      c.strokeStyle = hsl(95, 50, 55); c.lineWidth = .024; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(x, y); c.stroke();
      c.fillStyle = hsl(80, 45, 38);
      for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(x + Math.cos(j * 2.09) * .02, y + Math.sin(j * 2.09) * .02, .022, 0, 6.3); c.fill(); }
    }
  }
  const cg = c.createRadialGradient(-cr * .25, -cr * .25, 0, 0, 0, cr);
  cg.addColorStop(0, hsl(cc[0], cc[1], cc[2] + 12)); cg.addColorStop(1, hsl(cc[0] - 14, cc[1], cc[2] - 18));
  c.fillStyle = cg; c.beginPath(); c.arc(0, 0, cr, 0, 6.3); c.fill();
  const nd = Math.round(30 + cr * 520);                      // семена по спирали
  for (let i = 1; i < nd; i++) {
    const rr = cr * Math.sqrt(i / nd) * .96, a = i * 2.39996 + a0, dr = cr * (.035 + .05 * (i / nd));
    c.fillStyle = hsl(cc[0] - 10 + (i % 3) * 6, cc[1], cc[2] + (i % 2 ? 14 : -16) + 8 * (i / nd));
    c.beginPath(); c.arc(Math.cos(a) * rr, Math.sin(a) * rr, dr, 0, 6.3); c.fill();
  }
  if (sp.blotch) {                                           // коробочка мака: лучи рыльца
    c.strokeStyle = hsl(70, 35, 55, .85); c.lineWidth = .014; c.lineCap = 'round';
    for (let i = 0; i < 10; i++) { const a = i * 6.283 / 10 + a0; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * cr * .82, Math.sin(a) * cr * .82); c.stroke(); }
  }
}

function sprite(f) {
  let s = sprites.get(f);
  if (!s) {
    const half = Math.ceil(f.R * 1.42 * dpr);
    s = document.createElement('canvas'); s.width = s.height = half * 2;
    const c = s.getContext('2d'); c.translate(half, half); c.scale(f.R * dpr, f.R * dpr);
    SB = Math.max(1, f.R * dpr * .07);
    drawFlower(c, f); sprites.set(f, s);
  }
  s.seen = frameNo; return s;
}

// ── Раскладка: поле шире экрана по высоте, листается ─────────────────────
let rand, kScale, cell, grid;

function place(ki) {                                         // посадить один цветок вида ki
  const kind = KINDS[ki], R = kind.R * kScale * (.85 + rand() * .3);
  for (let a = 0; ; a++) {
    if (a && a % 400 === 0) { if (FIT) return false; FH += 150; }  // не помещается: удлиняем поле (или уменьшаем цветы)
    const x = R * .8 + rand() * (W - R * 1.6), y = R + rand() * (FH - 2 * R);
    const cx = x / cell | 0, cy = y / cell | 0; let hit = false;
    for (let gx = cx - 1; gx <= cx + 1 && !hit; gx++) for (let gy = cy - 1; gy <= cy + 1 && !hit; gy++)
      for (const o of grid.get(gx + ',' + gy) || [])
        if ((o.x - x) ** 2 + (o.y - y) ** 2 < ((o.R + R) * .8) ** 2) { hit = true; break; }
    if (hit) continue;
    const f = { x, y, R, hue: kind.hue(), species: kind.species[rand() * kind.species.length | 0],
                seed: rand() * 1e9 | 0, phase: rand() * 6.28, rot: rand() * 6.28, born: 0,
                kind: ki, ord: flowers.length };
    flowers.push(f);
    const key = cx + ',' + cy; (grid.get(key) || grid.set(key, []).get(key)).push(f);
    return true;
  }
}

function finish() {
  flowers.sort((a, b) => a.R - b.R);                         // крупные поверх
  document.getElementById('spacer').style.height = (FIT ? 0 : FH) + 'px';
  document.documentElement.style.overflow = FIT ? 'hidden' : '';
}

// ── Плавный переход между композициями ───────────────────────────────────
const MORPH = 2.8;                                           // секунд на перелёт цветка на новое место
function pos(f, t) {                                         // текущее положение и размер с учётом перехода
  if (f.tm === undefined) return f;
  const m = (t - f.tm) / MORPH;
  if (m >= 1) return f;
  const e = m <= 0 ? 0 : m * m * (3 - 2 * m);
  return { x: f.x0 + (f.x - f.x0) * e, y: f.y0 + (f.y - f.y0) * e, R: f.R0 + (f.R - f.R0) * e };
}
function morph(old, now) {                                   // новые места достаются тем же цветам, лишние — новым
  KINDS.forEach((_, ki) => {
    const prev = old.filter(f => f.kind === ki).sort((a, b) => a.ord - b.ord);
    let j = 0;
    for (const f of flowers) {
      if (f.kind !== ki) continue;
      const p = prev[j++]; if (!p) continue;
      const cur = pos(p, now);
      Object.assign(f, { seed: p.seed, species: p.species, hue: p.hue, rot: p.rot, phase: p.phase, born: p.born,
                         x0: cur.x, y0: cur.y, R0: cur.R, tm: now + Math.random() * .6 });
      const s = sprites.get(p); if (s) { sprites.delete(p); sprites.set(f, s); }
    }
  });
  for (const p of old) sprites.delete(p);
}

function generate(keep) {
  const old = keep ? flowers : [], now = performance.now() / 1000;
  rand = rng(seed);
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  if (!keep) sprites.clear();
  const area1 = KINDS.reduce((s, q) => s + q.n * Math.PI * q.R ** 2, 0);
  kScale = FIT ? Math.sqrt(.66 * W * H / area1) : Math.max(.55, Math.min(1.2, W / 1400));
  for (;;) {                                                 // в режиме FIT уменьшаем цветы, пока не поместятся все
    flowers = []; grid = new Map();
    FH = FIT ? H : Math.max(H, area1 * kScale ** 2 / (.7 * W));
    cell = KINDS[0].R * kScale * 2.4;
    if (KINDS.every((kind, ki) => { for (let i = 0; i < kind.n; i++) if (!place(ki)) return false; return true; })) break;
    kScale *= .95;
  }
  if (keep) morph(old, now);
  finish();
  history.replaceState(null, '', '#' + seed);
}

// ── Сканирование: число жертв сверяется с Википедией ─────────────────────
// Карточка статьи обновляется редакторами по сообщениям СМИ. Учитывается только рост:
// на каждого нового человека вырастает новый цветок, раскладка остальных не меняется.
const SOURCE = 'https://en.wikipedia.org/w/api.php?action=parse&page=2026_Bari%C4%8D_explosions' +
               '&prop=wikitext&section=0&format=json&formatversion=2&redirects=1&origin=*';
const SCAN_EVERY_MIN = 10;

async function scan() {
  try {
    const w = (await (await fetch(SOURCE, { cache: 'no-store' })).json()).parse.wikitext;
    const num = m => m ? parseInt(m[1].replace(/\D/g, ''), 10) : NaN;
    const found = {
      deaths:       num(w.match(/\|\s*deaths\s*=\s*(\d[\d,.\u00a0 ]*)/i)),
      injured:      num(w.match(/\|\s*injuries\s*=\s*(\d[\d,.\u00a0 ]*)/i)),
      hospitalized: num(w.match(/(\d[\d,.\u00a0 ]*)\+?\s*hospitali[sz]ed/i)),
    };
    for (const k in found)                                   // только рост, без скачков в 10+ раз
      if (found[k] > DATA[k] && found[k] < DATA[k] * 10) DATA[k] = found[k];
    const target = [DATA.deaths, DATA.hospitalized, Math.max(0, DATA.injured - DATA.hospitalized)];
    let added = 0;
    target.forEach((n, ki) => { for (; KINDS[ki].n < n; KINDS[ki].n++) { if (!FIT) place(ki); added++; } });
    if (added) FIT ? generate(true) : finish();
    console.log('[scan]', new Date().toLocaleTimeString(), found, 'new flowers:', added);
  } catch (e) { console.warn('[scan] failed', e); }
}

function frame(now) {
  frameNo++;
  const t = now / 1000, sy = scrollY, start = performance.now();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#070b09'; ctx.fillRect(0, 0, W, H);
  for (const f of flowers) {
    const p = pos(f, t), y = p.y - sy, m = p.R * 1.45;
    if (y < -m || y > H + m) continue;
    // новые цветы дорисовываются порциями, чтобы не было рывков
    if (!sprites.has(f) && performance.now() - start > 9) continue;
    const s = sprite(f);
    if (!f.born) f.born = t + Math.random() * .35;
    let g = (t - f.born) / .9; if (g <= 0) continue; if (g > 1) g = 1;
    const sc = 1 - (1 - g) ** 3, size = p.R * 2.84 * sc;
    ctx.save(); ctx.translate(p.x, y);
    ctx.rotate(f.rot + Math.sin(t * .6 + f.phase) * .05 + (1 - sc) * -.8);
    ctx.globalAlpha = Math.min(1, g * 2);
    ctx.drawImage(s, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
  if (sprites.size > 450) for (const [f, s] of sprites) if (s.seen < frameNo - 90) sprites.delete(f);
  requestAnimationFrame(frame);
}

canvas.addEventListener('click', () => { seed = (Math.random() * 1e9) | 0; generate(true); });
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => generate(true), 200); });
generate();
requestAnimationFrame(frame);
scan(); setInterval(scan, SCAN_EVERY_MIN * 60 * 1000);

// Offline support: installable as a web app
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
