// Tiny synthesized UI sounds (no audio files to host).
// Browsers only allow sound after the first click/tap/key, so the first hover may be silent.
let ctx = null;
let master = null;
let on = true;
try { on = localStorage.getItem("sfx") !== "off"; } catch (e) {}
let lastHover = 0;

function ensure() {
  if (!on) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx.state === "running" ? ctx : null;
}
["pointerdown", "keydown", "touchstart"].forEach((ev) =>
  addEventListener(ev, () => { if (on) ensure(); }, { once: false, passive: true })
);

function blip({ freq = 1800, to = 900, dur = 0.05, gain = 0.25, type = "sine" }) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise({ dur = 0.35, gain = 0.12, from = 400, to = 2400 }) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export const sfx = {
  hover() {
    const now = performance.now();
    if (now - lastHover < 45) return;
    lastHover = now;
    blip({ freq: 2400, to: 1500, dur: 0.035, gain: 0.12 });
  },
  click() { blip({ freq: 900, to: 300, dur: 0.08, gain: 0.3, type: "triangle" }); },
  tick(g = 0.3) { blip({ freq: 3200, to: 2600, dur: 0.02, gain: 0.08 * g + 0.02 }); },
  whoosh() { noise({}); },
  toggle() {
    on = !on;
    try { localStorage.setItem("sfx", on ? "on" : "off"); } catch (e) {}
    if (on) { ensure(); blip({ freq: 700, to: 1400, dur: 0.12, gain: 0.25, type: "triangle" }); }
    return on;
  },
  get on() { return on; },
};
