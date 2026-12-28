// Two surprises outside the window. Patch, a hooded courier with a long scarf, swings past on a glowing
// network cable; and now and then somebody lights a paw print on the clouds to call the cat.
// Everything here is drawn by hand on small canvases; the room's shader puts it behind the rain.
const TEAL = '#25b3a4', SHADE = '#178076', PLUM = '#7a69c9', CREAM = '#fff1d6', AMBER = '#ffa53d', RUST = '#dd7420', NAVY = '#0c0f26';
const S = 256;
const tile = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };

function limb(g, pts, w, colors) { // joints from the body outwards; one colour for each part
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = NAVY; g.lineWidth = w + 6; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke();
  for (let i = 0; i < colors.length; i++) { g.strokeStyle = colors[i]; g.lineWidth = w - i * 1.5; g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke(); }
}
const mixp = (a, b, k) => a.map((p, i) => p.map((v, j) => v + (b[i][j] - v) * k));
// poses, drawn upright and facing right: arm that holds the thread, free arm, near leg, far leg
const POSES = {
  tuck: { up: [[8, -34], [22, -62], [26, -92]], free: [[-10, -32], [-34, -14], [-46, 10]], near: [[4, 14], [34, 24], [18, 58]], far: [[-4, 14], [22, 38], [-4, 66]], tip: .1 },
  kick: { up: [[8, -34], [16, -64], [20, -94]], free: [[-10, -32], [-36, -36], [-58, -20]], near: [[4, 14], [36, 12], [66, 26]], far: [[-4, 14], [14, 46], [40, 66]], tip: -.1 },
  leap: { up: [[10, -34], [36, -56], [62, -72]], free: [[-10, -32], [-36, -50], [-60, -40]], near: [[4, 14], [32, 30], [20, 64]], far: [[-4, 14], [-26, 38], [-52, 44]], tip: .3 },
  hang: { up: [[9, -34], [22, -60], [8, -90]], free: [[-10, -32], [-32, -18], [-20, 4]], near: [[4, 14], [28, 30], [8, 56]], far: [[-4, 14], [-8, 42], [-14, 70]], tip: 0 },
  wave: { up: [[9, -34], [22, -60], [8, -90]], free: [[-10, -32], [-42, -46], [-56, -84]], near: [[4, 14], [28, 30], [8, 56]], far: [[-4, 14], [-8, 42], [-14, 70]], tip: 0 }
};
function scarf(g, wind, time) { // two loose ends that stream out behind; wind 0 hangs, 1 flies
  for (const [len, lag, w, c] of [[74, 1.1, 11, RUST], [92, 0, 13, AMBER]]) {
    const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12, a = 1.75 + wind * 1.25 + Math.sin(time * 11 - u * 5 + lag) * .30 * u; pts.push([-8 + Math.cos(a) * len * u, -42 + Math.sin(a) * len * u + 6 * Math.sin(u * 3.1)]); }
    for (const [q, col] of [[w + 6, NAVY], [w, c]]) { g.lineCap = 'butt'; g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = q; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }
  }
}
function drawHero(g, a, b, k, turn, wind, time, front) {
  const P = {}; for (const n of ['up', 'free', 'near', 'far']) P[n] = mixp(POSES[a][n], POSES[b][n], k);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S); g.translate(S / 2, S / 2); g.rotate(turn); g.scale(.98, .98); g.translate(0, 8);
  scarf(g, wind, time); limb(g, P.far, 21, [PLUM, PLUM]); shoe(g, P.far); limb(g, P.free, 18, [SHADE, TEAL]); glove(g, P.free);
  // a loose hoodie with a pocket, and two crossed plasters for a badge
  const body = () => { g.beginPath(); g.moveTo(-20, -40); g.quadraticCurveTo(0, -50, 20, -40); g.quadraticCurveTo(26, -6, 21, 20); g.quadraticCurveTo(0, 28, -21, 20); g.quadraticCurveTo(-26, -6, -20, -40); };
  body(); g.strokeStyle = NAVY; g.lineWidth = 6; g.stroke(); g.fillStyle = TEAL; g.fill(); g.save(); body(); g.clip(); g.fillStyle = SHADE; g.fillRect(-30, 13, 60, 20); g.beginPath(); g.ellipse(-24, -10, 13, 44, 0, 0, 7); g.fill();
  g.translate(5, -14); for (const r of [.78, -.78]) { g.save(); g.rotate(r); g.fillStyle = NAVY; g.beginPath(); g.roundRect(-13, -5.5, 26, 11, 5.5); g.fill(); g.fillStyle = CREAM; g.beginPath(); g.roundRect(-11.5, -4, 23, 8, 4); g.fill(); g.restore(); } g.restore();
  limb(g, P.near, 22, [PLUM, PLUM]); shoe(g, P.near); limb(g, P.up, 18, [TEAL, TEAL]); glove(g, P.up);
  // hood with a dark face and one wide visor
  g.save(); g.translate(3, -60); const hood = () => { g.beginPath(); g.moveTo(-20, 16); g.bezierCurveTo(-27, -8, -20, -26, -9, -31); g.bezierCurveTo(8, -34, 24, -16, 22, 6); g.quadraticCurveTo(20, 18, 8, 21); g.quadraticCurveTo(-10, 24, -20, 16); };
  hood(); g.strokeStyle = NAVY; g.lineWidth = 6; g.stroke(); g.fillStyle = TEAL; g.fill(); const fx = front ? 1 : 7; g.fillStyle = '#141433'; g.beginPath(); g.ellipse(fx, 0, 14.5, 16, 0, 0, 7); g.fill();
  g.shadowColor = '#ffd27a'; g.shadowBlur = 9; g.fillStyle = '#ffe3a0'; g.beginPath(); g.roundRect(fx - 11, -6, 23, 9, 4.5); g.fill(); g.restore();
  // the scarf's wrap around the neck
  g.fillStyle = NAVY; g.beginPath(); g.roundRect(-20, -47, 42, 16, 8); g.fill(); g.fillStyle = AMBER; g.beginPath(); g.roundRect(-17, -44, 36, 10, 5); g.fill();
}
function tip(g, p, r, c, long) { const [x, y] = p[2], a = Math.atan2(y - p[1][1], x - p[1][0]); g.save(); g.translate(x, y); g.rotate(long ? a - 1.2 : a); g.fillStyle = NAVY; g.beginPath(); g.ellipse(long ? 5 : 0, 0, r + 3 + (long ? 6 : 0), r + 3, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(long ? 5 : 0, 0, r + (long ? 6 : 0), r, 0, 0, 7); g.fill(); g.restore(); }
const shoe = (g, p) => tip(g, p, 9, CREAM, true), glove = (g, p) => tip(g, p, 9, CREAM, false);

function drawSign(g) { // white where the lamp shines, black where the shape blocks it: a cat's paw
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); const l = g.createRadialGradient(128, 128, 60, 128, 128, 122); l.addColorStop(0, '#fff'); l.addColorStop(.86, '#fff'); l.addColorStop(1, '#000'); g.fillStyle = l; g.beginPath(); g.ellipse(128, 128, 122, 122, 0, 0, 7); g.fill();
  g.fillStyle = '#000'; for (const [x, y, a, b, r] of [[72, 118, 16, 23, -.45], [106, 80, 17, 25, -.12], [150, 80, 17, 25, .12], [184, 118, 16, 23, .45]]) { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(128, 116); g.bezierCurveTo(154, 116, 166, 142, 178, 160); g.bezierCurveTo(192, 184, 164, 200, 146, 189); g.quadraticCurveTo(128, 180, 110, 189); g.bezierCurveTo(92, 200, 64, 184, 78, 160); g.bezierCurveTo(90, 142, 102, 116, 128, 116); g.fill();
}

const ease = k => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function makeCity() {
  const hero = tile(), sign = tile(), g = hero.getContext('2d'); drawSign(sign.getContext('2d'));
  // window units: x 0..1 from left to right, y 0..1 from bottom to top.  a = window width / height
  const st = { hero, sign, clock: 0, show: null, t: 0, at: [0, 0], size: 0, alpha: 0, line: 0, hand: [0, 0], anchor: [0, 0], behind: 0, signal: 0, sigT: -1, next: 9, turn: 0 };
  function swing(k, wide) { // two swings with a leap between them
    const span = wide ? .92 : .66, A = [span * .30, 1.42], B = [span * .84, 1.44], a = 1.85; let pose;
    const pend = (o, r, th) => [o[0] + r * Math.sin(th) / a, o[1] - r * Math.cos(th)];
    if (k < .43) { const q = k / .43, th = -.98 + 1.78 * ease(q); st.at = pend(A, .80, th); st.turn = th * .9; st.anchor = A; st.line = 1; pose = ['tuck', 'kick', ease(q)]; }
    else if (k < .58) { const q = (k - .43) / .15, p0 = pend(A, .80, .80), p1 = pend(B, .84, -.72); st.at = [p0[0] + (p1[0] - p0[0]) * q, p0[1] + (p1[1] - p0[1]) * q + .05 * Math.sin(Math.PI * q)]; st.turn = .72 - 1.37 * q; st.line = 0; pose = ['kick', 'leap', Math.sin(Math.PI * q)]; }
    else { const q = (k - .58) / .42, th = -.72 + 2.0 * ease(q); st.at = pend(B, .84, th); st.turn = th * .9; st.anchor = B; st.line = Math.min(1, q * 9); pose = ['tuck', 'kick', ease(clamp(q * 1.3))]; }
    st.size = .27; st.behind = .66; st.alpha = clamp(k * 14) * clamp((1 - k) * 14); drawHero(g, ...pose, st.turn, .8 + .2 * Math.sin(k * 9), st.clock, false);
    const c = Math.cos(st.turn), s = Math.sin(st.turn), P = mixp(POSES[pose[0]].up, POSES[pose[1]].up, pose[2])[2], hx = P[0] * .98 / S * st.size, hy = (P[1] + 8) * .98 / S * st.size; st.hand = [st.at[0] + (hx * c - hy * s) / a, st.at[1] - (hx * s + hy * c)];
  }
  function peek(k) { // slides down the cable close to the glass, waves, and is pulled up again
    const d = ease(clamp(k / .2)) * (1 - ease(clamp((k - .84) / .16))), x = .30, sway = .010 * Math.sin(k * 26); st.at = [x + sway, 1.28 - .66 * d]; st.size = .54; st.behind = 0; st.alpha = 1; st.turn = sway * 5;
    const w = clamp((k - .30) / .06) * (1 - clamp((k - .74) / .06)); drawHero(g, 'hang', 'wave', w * (.86 + .14 * Math.sin(k * 60)), st.turn, .30 + .12 * Math.sin(k * 14), st.clock, true); st.line = 1; st.anchor = [x, 1.5]; st.hand = [st.at[0] + 8 / S * st.size / 1.85, st.at[1] + 80 / S * st.size];
  }
  const shows = { swing: [3.9, swing], peek: [7.5, peek] }; let n = 0;
  function start(name) { st.show = name; st.t = 0; }
  return {
    st, start, signalOn() { st.sigT = 0; },
    step(dt, wide) {
      st.clock += dt;
      if (st.show) { const [len, f] = shows[st.show]; st.t += dt / len; if (st.t >= 1) { st.show = null; st.alpha = 0; } else f(st.t, wide); }
      if (st.sigT >= 0) { st.sigT += dt; const t = st.sigT, on = t < .5 ? (Math.sin(t * 50) > 0 ? .7 : .1) : 1; st.signal = on * clamp((9 - t) / 1.2) * (.93 + .07 * Math.sin(t * 9)); if (t > 9) { st.sigT = -1; st.signal = 0; } }
      st.next -= dt; if (st.next < 0 && !st.show) { const step = n++ % 4; step === 1 || step === 3 ? this.signalOn() : start(step === 2 ? 'peek' : 'swing'); st.next = step === 0 ? 11 : 24 + Math.random() * 16; }
      return !!st.show;
    }
  };
}
