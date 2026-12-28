// Rain and slow chords, made in the browser. Nothing plays until the visitor asks.
let ctx, out, timer;
const freq = n => 440 * 2 ** ((n - 69) / 12);
function noise(sec, brown) { const b = ctx.createBuffer(2, ctx.sampleRate * sec, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .03 * w) / 1.03; d[i] = l * 5; } else d[i] = w; } } const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; return s; }
function tone(f, at, len, vol, type = 'triangle') { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = Math.random() * 10 - 5; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .03); g.gain.exponentialRampToValueAtTime(.0008, at + len); o.connect(g).connect(out.keys); o.start(at); o.stop(at + len + .1); }
const CHORDS = [[50, 57, 60, 64, 65], [43, 53, 57, 59, 64], [48, 55, 59, 62, 64], [45, 55, 60, 61, 64]];
export function play() {
  if (!ctx) {
    ctx = new AudioContext(); const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const chain = (src, type, f, vol) => { const a = ctx.createBiquadFilter(), g = ctx.createGain(); a.type = type; a.frequency.value = f; g.gain.value = vol; src.connect(a).connect(g).connect(master); src.start(); };
    chain(noise(7, true), 'lowpass', 900, .5); chain(noise(5), 'bandpass', 2600, .022); chain(noise(4), 'highpass', 6500, .008);
    const keys = ctx.createBiquadFilter(); keys.type = 'lowpass'; keys.frequency.value = 1150; keys.connect(master); out = { master, keys }; let bar = 0, next = ctx.currentTime + .4;
    timer = setInterval(() => { if (ctx.state !== 'running') return; if (next < ctx.currentTime) next = ctx.currentTime + .1; while (next < ctx.currentTime + 1.2) { const c = CHORDS[bar++ % 4], b = 60 / 70; c.forEach((n, i) => tone(freq(n), next + i * .035, 3.4, i ? .055 : .10)); [2.5, 3].forEach((k, i) => Math.random() < .8 && tone(freq(c[2 + ((bar + i) % 3)] + 12), next + k * b, 1.5, .035, 'sine')); next += b * 4; } }, 300);
  }
  ctx.resume(); out.master.gain.cancelScheduledValues(0); out.master.gain.setTargetAtTime(.55, ctx.currentTime, .6);
}
export function stop() { if (ctx) { out.master.gain.setTargetAtTime(0, ctx.currentTime, .2); setTimeout(() => out.master.gain.value < .02 && ctx.suspend(), 1200); } }
export function purr() { if (!ctx || ctx.state !== 'running') return; const n = noise(2, true), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), a = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 170; l.frequency.value = 24; a.gain.value = .5; g.gain.value = .5; l.connect(a).connect(g.gain); n.connect(f).connect(g).connect(out.master); n.start(); l.start(); n.stop(ctx.currentTime + 2.6); l.stop(ctx.currentTime + 2.6); }
