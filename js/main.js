import { startRoom } from './room.js';
import { makeScreen } from './screen.js';
import { makeCartoon } from './cartoon.js';
import * as sound from './sound.js';

const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const calm = matchMedia('(prefers-reduced-motion: reduce)'), sheet = matchMedia('(max-width: 820px)');
let room = null, lampOn = store.get('lamp') !== 'off', still = store.get('motion') ? store.get('motion') === 'off' : calm.matches;

/* ---------- panes ---------- */
// where the room looks while a pane is open, and how close
const look = { about: ['note', 1.5], projects: ['screen0', 1.55], experience: ['head', 1.6], skills: ['shelf', 1.5], research: ['window0', 1.35], certificates: ['certs', 1.75], contact: ['phone', 1.7], terminal: ['screen0', 1.75] };
const panes = Object.fromEntries($$('.pane').map(p => [p.id, p])), projects = $$('.project');
let open = null, back = null;

function aim() {
  if (!room) return; const l = open && look[open];
  l ? room.look(l[0], sheet.matches ? [0, -.31] : [-.25, 0], sheet.matches ? l[1] * .95 : l[1]) : room.look(null);
}
function show(id, { focus = true } = {}) {
  const p = panes[id]; if (!p) return hide();
  if (open === null) back = document.activeElement;
  for (const q of Object.values(panes)) if (q !== p && !q.dataset.moved) q.classList.remove('show');
  p.hidden = false; p.classList.add('show'); top(p); open = id; root.classList.add('busy');
  $$('#dock a').forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  screenPic.name(id === 'projects' ? 'reconcile.py' : id); aim();
  if (focus) (id === 'terminal' && !sheet.matches ? $('#cmd') : p.querySelector('h2')).focus({ preventScroll: true });
}
let z = 10; const top = p => { p.style.zIndex = z = z >= 14 ? 11 : z + 1; };
function hide() {
  for (const p of Object.values(panes)) { p.classList.remove('show'); delete p.dataset.moved; p.style.left = p.style.top = p.style.right = ''; }
  open = null; root.classList.remove('busy'); $$('#dock a').forEach(a => a.removeAttribute('aria-current')); screenPic.name('reconcile.py'); aim(); back?.focus?.({ preventScroll: true }); back = null;
}
function closeOne(p) {
  p.classList.remove('show'); delete p.dataset.moved; p.style.left = p.style.top = p.style.right = '';
  const left = Object.values(panes).filter(q => q.classList.contains('show')).pop(); left ? show(left.id) : go('home');
}
const go = id => { if (location.hash === '#' + id) route(); else location.hash = id; };
function route() {
  const id = location.hash.slice(1), art = projects.find(a => a.id === id);
  if (art) { choose(art.id); show('projects'); } else if (panes[id]) show(id); else hide();
  scrollTo(0, 0);
}
function choose(id) { projects.forEach(a => a.hidden = a.id !== id); $$('.picker button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); const b = panes.projects.querySelector('.body'); b.scrollTop = 0; }
const picker = $('.picker'); picker.hidden = false;
for (const a of projects) { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = a.id; b.textContent = { iam: 'IAM Blast Radius', soc: 'SOC Engine', vendorguard: 'VendorGuard', weapons: 'Weapon Detection', threatfeed: 'Threat Feeds' }[a.id] || a.querySelector('h3').textContent; b.onclick = () => choose(a.id); picker.append(b); }
choose(projects[0].id);
for (const p of Object.values(panes)) {
  const c = p.querySelector('.close'); c.hidden = false; c.onclick = () => closeOne(p); p.addEventListener('pointerdown', () => top(p));
  const bar = p.querySelector('.bar');
  bar.addEventListener('pointerdown', e => {
    if (sheet.matches || e.target.closest('button') || e.button) return; const r = p.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; bar.setPointerCapture(e.pointerId); root.classList.add('drag');
    const move = m => { if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) > 4) p.dataset.moved = 1; p.style.right = 'auto'; p.style.left = Math.min(innerWidth - 120, Math.max(120 - r.width, m.clientX - dx)) + 'px'; p.style.top = Math.min(innerHeight - 120, Math.max(0, m.clientY - dy)) + 'px'; };
    const up = () => { bar.removeEventListener('pointermove', move); root.classList.remove('drag'); };
    bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', up, { once: true }); bar.addEventListener('pointercancel', up, { once: true });
  });
}
addEventListener('hashchange', route);
addEventListener('keydown', e => { if (e.key === 'Escape' && !open && room?.zoomed()) wide(); else if (e.key === 'Escape') root.classList.contains('quiet') ? quiet(false) : open && closeOne(panes[open]); });
let dragged = false;
$('#wall').addEventListener('click', () => { if (dragged) { dragged = false; return; } if (root.classList.contains('quiet')) quiet(false); else if (open) go('home'); });

/* ---------- a closer look: wheel or pinch to zoom, drag to move ---------- */
addEventListener('wheel', e => {
  if (!room || open || e.target.closest?.('.pane, #dock, header')) return; e.preventDefault();
  const z = room.zoomBy(Math.exp(-Math.max(-160, Math.min(160, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? .009 : .0015)), e.clientX, e.clientY); root.classList.toggle('near', z > 1.05);
}, { passive: false });
const fingers = new Map(); let gap = 0;
$('#wall').addEventListener('pointerdown', e => { dragged = false; if (open) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; try { $('#wall').setPointerCapture(e.pointerId); } catch {} });
$('#wall').addEventListener('pointermove', e => {
  const p = fingers.get(e.pointerId); if (!p || !room) return; const d = [e.clientX - p[0], e.clientY - p[1]];
  if (fingers.size === 2) { p[0] = e.clientX; p[1] = e.clientY; const [a, b] = [...fingers.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) { const z = room.zoomBy(g / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); root.classList.toggle('near', z > 1.05); } gap = g; dragged = true; return; }
  if (!dragged && Math.hypot(...d) < 6) return; if (room.drag(...d)) { dragged = true; p[0] = e.clientX; p[1] = e.clientY; }
});
for (const n of ['pointerup', 'pointercancel']) $('#wall').addEventListener(n, e => { fingers.delete(e.pointerId); gap = 0; });
const wide = () => { room?.unzoom(); root.classList.remove('near'); };

/* ---------- switches ---------- */
$('.tools').hidden = false;
function lamp(on) { lampOn = on; store.set('lamp', on ? 'on' : 'off'); $('#lamp').setAttribute('aria-pressed', on); root.classList.toggle('dark', !on); room?.lamp(on); }
$('#lamp').onclick = () => lamp(!lampOn);
let playing = false;
$('#sound').onclick = () => { playing = !playing; $('#sound').setAttribute('aria-pressed', playing); try { playing ? sound.play() : sound.stop(); } catch { playing = false; $('#sound').setAttribute('aria-pressed', false); } };
document.addEventListener('visibilitychange', () => { if (playing) document.hidden ? sound.stop() : sound.play(); });
function motion(on) { still = !on; $('#motion').setAttribute('aria-pressed', on); root.classList.toggle('calm', still); room?.setStill(still); }
$('#motion').onclick = () => { motion(still); store.set('motion', still ? 'off' : 'on'); };
calm.addEventListener('change', () => motion(!calm.matches));
function quiet(on) { root.classList.toggle('quiet', on); if (on) say('Scroll or pinch to zoom. Click to come back.', innerWidth / 2, innerHeight - 60, 3400); }
$('#hush').onclick = e => { e.stopPropagation(); if (open) go('home'); quiet(true); };
const clock = () => { $('#clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }; clock(); setInterval(clock, 10000);
let hush; function say(t, x, y, ms = 1900) { const s = $('#says'); s.textContent = t; const w = s.offsetWidth; s.style.transform = `translate(${Math.min(innerWidth - w - 10, Math.max(10, x - w / 2))}px,${y}px)`; s.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => s.classList.remove('on'), ms); }

/* ---------- things in the room you can press ---------- */
const purrs = ['Oh, it’s you', 'Purrr', 'The tail approves', 'Five more minutes', 'Purrrrr']; let pets = 0, dream;
const pet = () => {
  const el = spots.cat?.el, words = purrs[pets++ % purrs.length]; room?.pet(); if (playing) sound.purr();
  if (!el || el.hidden || open || root.classList.contains('quiet')) return say(words, innerWidth / 2, 84);
  el.firstChild.textContent = words; el.classList.add('talk'); $('#heard').textContent = words; clearTimeout(dream); dream = setTimeout(() => { el.classList.remove('talk'); setTimeout(() => { if (!el.classList.contains('talk')) el.firstChild.textContent = 'Pet the cat'; }, 220); }, 2400);
};
const spots = {};
for (const [key, label, act] of [['screen0', 'Projects', () => go('projects')], ['note', 'About', () => go('about')], ['shelf', 'Skills', () => go('skills')], ['headset', 'Experience', () => go('experience')], ['certs', 'Certificates', () => go('certificates')], ['window0', 'Research', () => go('research')], ['phone', 'Contact', () => go('contact')], ['robot', 'Terminal', () => go('terminal')], ['lamp', 'Lamp', () => lamp(!lampOn)], ['cat', 'Pet the cat', pet]]) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'spot'; b.innerHTML = '<span></span>'; b.firstChild.textContent = label; b.onclick = act; b.hidden = true; $('#spots').append(b); spots[key] = { el: b };
}
function placeSpots(where, st) {
  if (open || root.classList.contains('quiet')) return;
  for (const k in spots) { const p = st.scene[k], e = spots[k].el; if (!p) { e.hidden = true; continue; } const [x, y] = where(p); e.hidden = x < 14 || x > st.w - 14 || y < 60; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
}

/* ---------- terminal ---------- */
const lines = $('#lines'), print = t => { lines.textContent += t + '\n'; const b = lines.parentElement; b.scrollTop = b.scrollHeight; };
print('Type help to see what works here.');
const cmds = {
  help: () => 'open <pane>, ls, whoami, lamp, cat, coffee, hero, signal, github, clear, exit',
  ls: () => Object.keys(panes).filter(k => k !== 'terminal').join('  '),
  whoami: () => 'You, a visitor. Yash is the one with the headphones.',
  lamp: () => (lamp(!lampOn), lampOn ? 'Lamp on.' : 'Lamp off. Moonlight it is.'),
  cat: () => (pet(), 'The cat opened one eye. Then the other.'),
  coffee: () => (room?.act('mu'), 'One sip, coming up.'), hero: () => (room?.hero(Math.random() < .5 ? 'swing' : 'peek'), 'Look out of the window. Patch is on patrol.'), signal: () => (room?.signal(), 'Paw print in the sky. The city wants the cat.'),
  github: () => 'https://github.com/MazedOut', sudo: () => 'Nice try. This has been logged.', clear: () => { lines.textContent = ''; return ''; }, exit: () => { setTimeout(() => closeOne(panes.terminal), 50); return ''; }
};
$('#prompt').addEventListener('submit', e => {
  e.preventDefault(); const raw = $('#cmd').value.trim(); $('#cmd').value = ''; if (!raw) return; print('$ ' + raw); const [c, a] = raw.toLowerCase().split(/\s+/);
  if (c === 'open') { panes[a] ? setTimeout(() => go(a), 60) : print('No pane called that. Try ls.'); return; }
  const r = Object.hasOwn(cmds, c) ? cmds[c]() : `${c}: not found. Try help.`; if (r) print(r);
});

/* ---------- start ---------- */
const screenPic = makeScreen(), cartoon = makeCartoon(); route(); motion(!still); lamp(lampOn);
(async () => {
  const scenes = await (await fetch('img/scenes.json')).json();
  await Promise.race([document.fonts.load('19px Dot'), new Promise(r => setTimeout(r, 1500))]);
  screenPic.draw(0); cartoon.draw(1.2); room = await startRoom($('#room'), scenes, { desk: screenPic.canvas, tablet: cartoon.canvas, still });
  room.onDraw(placeSpots); room.lamp(lampOn); room.state.lamp = lampOn ? 1 : 0; aim(); root.classList.add('live');
  let t = 0; setInterval(() => { if (!still && !document.hidden) { t += .14; screenPic.tick(t); room.redrawDesk(screenPic.canvas); } }, 140);
  let film = 1.2; setInterval(() => { if (!still && !document.hidden) { film += .083; cartoon.draw(film); room.redrawTablet(cartoon.canvas); } }, 83);
  sheet.addEventListener('change', aim); window.room = room;
})().catch(e => console.warn('The room stays a still picture:', e.message));
