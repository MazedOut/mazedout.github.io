// The film on the tablet: Pixel, a round plum-coloured cat, is after Click, a computer mouse that grew legs.
// They race across a desk until Click plugs itself in and turns into the cursor. About 14 seconds, drawn from scratch.
const W = 512, H = 336, INK = '#1d1838', DESK = 250;
const FUR = '#8a63c7', FURD = '#6d4aa8', MILK = '#ffe9cf', SHELL = '#fff7ea', MINT = '#4fe0c0', CORAL = '#ff7f66';
const ell = (g, x, y, a, b, f, r = 0, line = 3) => { g.beginPath(); g.ellipse(x, y, Math.max(.1, a), Math.max(.1, b), r, 0, 7); if (f) { g.fillStyle = f; g.fill(); } if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } };
const box = (g, x, y, w, h, r, f, line = 3) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } };
const curve = (g, p, w, c) => { g.lineCap = g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); p.length > 6 ? g.bezierCurveTo(...p.slice(2)) : p.length > 4 ? g.quadraticCurveTo(...p.slice(2)) : g.lineTo(p[2], p[3]); g.stroke(); };
const thick = (g, p, w, c) => { curve(g, p, w + 6, INK); curve(g, p, w, c); };
const sat = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ez = k => k * k * (3 - 2 * k);

function desk(g, x) { // a giant desk sliding by: notes on the wall, books, pencils, and a keyboard to run on
  const loop = (p, span, k) => ((p - x * k) % span + span) % span - 220;
  g.fillStyle = '#2f8f97'; g.fillRect(0, 0, W, H); g.fillStyle = '#3aa3a6'; for (let i = 0; i < 9; i++) ell(g, loop(i * 100, 900, .35), 60 + (i % 3) * 52, 30, 30, '#37999f', 0, 0);
  for (const [p, y, c, r] of [[80, 40, '#ffd66b', -.06], [300, 66, '#ff9f8a', .07], [620, 34, '#b9f0c8', .03], [860, 60, '#ffd66b', -.04]]) { g.save(); g.translate(loop(p, 1000, .55), y); g.rotate(r); box(g, 0, 0, 62, 60, 4, c); for (let i = 0; i < 3; i++) curve(g, [12, 18 + i * 13, 48 - i * 9, 18 + i * 13], 3, INK); g.restore(); }
  let q = loop(180, 1300, .8); box(g, q, DESK - 30, 156, 30, 5, CORAL); box(g, q + 12, DESK - 56, 130, 26, 5, '#ffd66b'); box(g, q + 4, DESK - 86, 144, 30, 5, '#6c7be0');
  q = loop(760, 1300, .8); for (const [d, h, c] of [[16, 84, CORAL], [38, 104, '#ffd66b'], [58, 76, '#b9f0c8']]) { box(g, q + d, DESK - 60 - h * .6, 12, h, 3, c); } box(g, q, DESK - 66, 84, 66, 8, '#f3efff');
  g.fillStyle = '#e8925a'; g.fillRect(0, DESK, W, H); g.fillStyle = INK; g.fillRect(0, DESK - 2, W, 4); g.fillStyle = '#d67f49'; g.fillRect(0, DESK + 62, W, 40);
  for (let i = 0; i < 12; i++) { const k = ((i * 58 - x * 1.15) % 696 + 696) % 696 - 70; box(g, k, DESK + 26, 50, 30, 7, i % 4 === 1 ? MINT : '#fff7ea'); }
}
function click(g, x, y, t, { run = 1, s = 1, plug = 0 } = {}) { // a computer mouse on two quick legs, with its cable for a tail
  const a = Math.sin(t * 34) * run; g.save(); g.translate(x, y - (run ? Math.abs(Math.sin(t * 17)) * 9 : 0)); g.scale(s, s);
  if (!plug) { thick(g, [-30, -24, -56, -22, -58, -52 + a * 5, -84, -46 + a * 8], 4, '#5a5488'); g.save(); g.translate(-92, -46 + a * 8); g.rotate(.2); box(g, -14, -8, 18, 16, 3, '#5a5488'); box(g, -25, -5, 11, 10, 1, '#dfe6f5', 2.5); g.restore(); }
  thick(g, [-12, -8, -14 - a * 13, 4], 6, CORAL); thick(g, [12, -8, 14 + a * 13, 4], 6, CORAL);
  g.beginPath(); g.moveTo(-36, -10); g.bezierCurveTo(-38, -46, 2, -58, 24, -42); g.bezierCurveTo(38, -32, 42, -18, 38, -10); g.closePath(); g.fillStyle = SHELL; g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke();
  curve(g, [-6, -50, 4, -34, 39, -26], 2.5, INK); g.save(); g.translate(8, -49); g.rotate(.12); box(g, -7, -5, 14, 9, 4, MINT, 2.5); g.restore();
  ell(g, 14, -25, 5.5, 7, INK, 0, 0); ell(g, 29, -23, 4.5, 6.5, INK, 0, 0); ell(g, 16, -28, 1.8, 2.2, '#fff', 0, 0); ell(g, 30.5, -26, 1.6, 2, '#fff', 0, 0); curve(g, [18, -15, 23, -11, 28, -15], 2.5, INK); g.restore();
}
function pixel(g, x, y, t, { run = 1, sit = 0, gaze = [6, 2], paw = 0, squash = 0 } = {}) { // round, short-legged, far too fluffy
  const a = Math.sin(t * 24) * run; g.save(); g.translate(x, y - (run ? Math.abs(Math.cos(t * 12)) * 13 : 0)); g.scale(1 + squash * .16, 1 - squash * .2);
  const wag = Math.sin(t * (run ? 12 : 4)) * 10; curve(g, [-54, -44, -92, -40, -96, -84 + wag], 32, INK); curve(g, [-54, -44, -92, -40, -96, -84 + wag], 25, FURD); ell(g, -96, -88 + wag, 13, 13, MILK, 0, 0);
  for (const [lx, d] of [[-34, -1], [26, -1], [-22, 1], [38, 1]]) thick(g, [lx, -20, lx + a * d * 20, -3], 15, d < 0 ? FURD : FUR);
  ell(g, 0, -52, 64, 46, FUR, sit ? -.12 : a * .04, 3.5); ell(g, 12, -36, 40, 25, MILK, 0, 0); for (const s of [-34, -18, -2]) curve(g, [s, -94 + Math.abs(s + 18) * .25, s + 3, -84, s - 2, -76], 5, FURD);
  g.translate(44, -86 + a * 2); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 34, -8); g.quadraticCurveTo(s * 40, -42, s * 30, -46); g.quadraticCurveTo(s * 14, -40, s * 6, -28); g.closePath(); g.fillStyle = FUR; g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke(); ell(g, s * 25, -30, 5, 7, CORAL, s * .3, 0); }
  ell(g, 0, 0, 42, 33, FUR, 0, 3.5); ell(g, 6, 14, 22, 14, MILK, 0, 0); for (const e of [-14, 20]) { ell(g, e, -5, 12, 13, MINT, 0, 3); ell(g, e + gaze[0] * .7, -5 + gaze[1] * .8, 5, 8, INK, 0, 0); ell(g, e + gaze[0] * .7 + 2, -9 + gaze[1] * .8, 2, 2.4, '#fff', 0, 0); }
  ell(g, 8, 8, 4.5, 3.2, CORAL, 0, 2); curve(g, [-1, 14, 4, 20, 8, 13], 2.5, INK); curve(g, [8, 13, 12, 20, 18, 14], 2.5, INK); box(g, -22, 28, 44, 9, 4, CORAL, 3); ell(g, 2, 39, 6, 6, '#ffd66b', 0, 2.5); if (paw) thick(g, [-2, 52, 40, 52, 58 + 16 * paw, 20 - 52 * paw], 15, FUR); g.restore();
}
const arrow = (g, x, y, s, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.beginPath(); g.moveTo(0, 0); for (const p of [[0, 34], [8, 27], [14, 40], [21, 37], [15, 24], [26, 23]]) g.lineTo(...p); g.closePath(); g.fillStyle = SHELL; g.fill(); g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.restore(); };
const spark = (g, x, y, r, k) => { for (let i = 0; i < 9; i++) { const a = i * .698 + .2; curve(g, [x + Math.cos(a) * r * (.35 + k * .5), y + Math.sin(a) * r * (.35 + k * .5), x + Math.cos(a) * r * (.6 + k * .6), y + Math.sin(a) * r * (.6 + k * .6)], 6 * (1 - k), i % 2 ? '#ffd66b' : '#fff'); } };
function monitor(g, x, lit) { box(g, x + 74, DESK - 26, 44, 34, 4, '#5a5488'); box(g, x + 40, DESK - 2, 112, 14, 6, '#5a5488'); box(g, x, 28, 194, 202, 14, '#3b3566', 4); box(g, x + 12, 40, 170, 166, 6, lit ? '#152a5c' : '#211d40', 3); if (lit) { for (let i = 0; i < 4; i++) box(g, x + 26 + (i % 2) * 74, 58 + (i >> 1) * 68, 56, 46, 6, ['#ff9f8a', '#ffd66b', '#b9f0c8', '#8fa4ff'][i], 0); } ell(g, x + 97, 218, 5, 5, lit ? MINT : '#6a649a', 0, 0); }

export function makeCartoon() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), LEN = 14.4, FAR = 5.4 * 420, SCR = 296;
  const cursor = k => [SCR + 84 + Math.sin(k * 2.3) * 56, 108 + Math.sin(k * 3.7 + 1) * 44];
  return {
    canvas: c, draw(time) {
      const t = time % LEN; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
      if (t < 5.4) { // across the desk
        const gain = Math.sin(t * 1.3) * 20; desk(g, t * 420); pixel(g, 158 + gain, DESK + 52, t); click(g, 396 + Math.sin(t * 2.1) * 24, DESK + 50, t);
      } else if (t < 7.6) { // Click jumps for the monitor and plugs itself in
        const k = t - 5.4, j = sat(k / .75), hit = k > .75; desk(g, FAR); monitor(g, SCR, hit); if (!hit) click(g, 372 + 21 * j, DESK + 50 - 82 * Math.sin(j * 1.9), t, { s: 1 - .55 * j });
        else if (k < 1.35) spark(g, SCR + 97, 214, 80, (k - .75) / .6); if (k > 1) arrow(g, ...cursor(0), ez(sat((k - 1) / .4)) * 1.05); const stop = ez(sat(k / 1.1)); pixel(g, 158 + 14 * stop, DESK + 52, t, { run: k < 1 ? 1 : 0, squash: k > 1 ? Math.exp(-(k - 1) * 5) : 0, gaze: [8, k > 1 ? -5 : 2] });
      } else if (t < 12) { // now it is the cursor, and Pixel can't quite believe it
        const k = t - 7.6, [x, y] = cursor(k); desk(g, FAR); monitor(g, SCR, true); arrow(g, x, y, 1.05, Math.sin(k * 5) * .12); const hop = k > 1.4 ? Math.max(0, Math.sin((k - 1.4) * 5)) : 0; pixel(g, 172, DESK + 52 - hop * 16, t, { run: 0, paw: k > 1.4 ? .2 + hop * .8 : 0, gaze: [6 + (x - SCR - 84) * .06, -5 + (y - 108) * .07] });
      } else { // the end card
        const k = t - 12; desk(g, FAR); monitor(g, SCR, true); pixel(g, 172, DESK + 52, t, { run: 0, gaze: [6, -4] }); const w = ez(sat(k / .6)); g.fillStyle = '#ff7f66'; g.fillRect(0, 0, W * w, H); g.fillStyle = '#ffd66b'; g.fillRect(W * w - 14, 0, 14 * (w < 1), H);
        if (k > .6) { g.fillStyle = SHELL; g.textAlign = 'center'; g.font = '900 58px Maru, sans-serif'; g.fillText('Pixel & Click', W / 2, 172); g.font = '700 25px Maru, sans-serif'; g.fillText('to be continued', W / 2, 214); g.textAlign = 'left'; arrow(g, 408, 222, .9, -.1); }
      }
      g.restore();
    }
  };
}
