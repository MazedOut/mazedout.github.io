// What is on the monitor: code typing itself, a log ticking by, and the name of the open pane.
const CODE = `# whose log do we believe?
def weigh(event, now):
    age = now - event.time
    fresh = exp(-age / HALF_LIFE)
    return fresh * TRUST[event.source]

def reconcile(events, at):
    state = {}
    for e in sorted(events, key=when):
        if e.time > at: break
        best = state.get(e.host)
        if best is None or beats(e, best):
            state[e.host] = e
    return seal(state)   # sha-256

# replay tonight, minute by minute
for minute in timeline(tonight):
    show(reconcile(logs, minute))
`;
const KEY = /^(def|return|for|in|if|or|is|None|break|not|and)$/, W = 1024, H = 476;
export function makeScreen() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  let typed = 260, title = 'reconcile.py', bars = Array.from({ length: 26 }, (_, i) => .3 + .5 * Math.abs(Math.sin(i * 1.7)));
  function draw(t) {
    g.fillStyle = '#171a3c'; g.fillRect(0, 0, W, H); g.fillStyle = '#10122c'; g.fillRect(0, 0, W, 34);
    ['#ec8d6a', '#ffc37a', '#8fc7a4'].forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.arc(22 + i * 22, 17, 6, 0, 7); g.fill(); });
    g.font = '700 17px Maru, sans-serif'; g.fillStyle = '#e8dfd2'; g.fillText(title, 100, 23);
    g.save(); g.beginPath(); g.rect(0, 40, 640, H); g.clip(); g.font = '19px Dot, monospace';
    const lines = CODE.slice(0, typed).split('\n'), from = Math.max(0, lines.length - 17);
    lines.slice(from).forEach((l, i) => {
      const y = 66 + i * 25; g.fillStyle = '#565b8f'; g.fillText(String(from + i + 1).padStart(2, ' '), 14, y); let x = 52;
      for (const w of l.split(/(#.*$|\b)/)) { g.fillStyle = w.startsWith('#') ? '#8a8fc4' : KEY.test(w) ? '#ff9e7d' : /^[A-Z_]{3,}$/.test(w) ? '#ffd08a' : /^\d/.test(w) ? '#ffd08a' : '#cfe0ff'; g.fillText(w, x, y); x += g.measureText(w).width; }
      if (i === lines.length - 1 - from && (t * 1.6 % 1) < .6) { g.fillStyle = '#ffc37a'; g.fillRect(x + 2, y - 16, 10, 20); }
    }); g.restore();
    g.fillStyle = '#1f2350'; g.fillRect(652, 46, 356, 190); g.fillRect(652, 248, 356, 214);
    g.font = '17px Dot, monospace'; g.fillStyle = '#a9b3ea'; g.fillText('events tonight', 668, 72);
    bars.forEach((b, i) => { g.fillStyle = i === 19 ? '#ff9e7d' : '#7fa8ff'; const h = b * 128; g.fillRect(668 + i * 12.7, 222 - h, 8, h); });
    const src = ['edr ', 'ids ', 'siem', 'sys '];
    for (let i = 0; i < 7; i++) { const n = Math.floor(t * .8) + i, s = src[(n * 7 + (n >> 2)) % 4]; g.fillStyle = n % 9 === 0 ? '#ffc37a' : '#9fc4b0'; g.fillText(`${s} host-${(n * 13) % 40 + 10}  ${n % 9 === 0 ? 'conflict' : 'agrees'}`, 668, 280 + i * 27); }
  }
  return {
    canvas: c, name(t) { title = t; },
    tick(t) { typed += Math.random() < .85 ? 1 + Math.floor(Math.random() * 2) : 0; if (typed > CODE.length + 60) typed = 40; if (Math.random() < .2) { bars.push(.25 + Math.random() * .7); bars.shift(); } draw(t); }, draw
  };
}
