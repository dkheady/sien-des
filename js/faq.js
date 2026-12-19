// Little animations that appear beside each FAQ answer while it is open.
import { createDoodle } from "./doodle.js";
import { loadFrames } from "./frames.js";

const TURN = 72; // frames in one full turn of the phone
const REST = 4; // the angle it settles on, screen towards you
const easeOut = (t) => 1 - Math.pow(1 - t, 4);

function createPhone(canvas, { reduced }) {
  const g = canvas.getContext("2d");
  let frames = null, raf = 0, shown = 0, phase = "out", from = 0, t0 = 0, drawnKey = "";
  const load = () => (frames ||= loadFrames("media/phone/phone", TURN, () => { drawnKey = ""; if (!raf) draw(); }));
  let turn = 2.4, k = 0; // turns left to spin, 0..1 presence
  function draw() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; drawnKey = ""; }
    const want = (((Math.round(REST + turn * TURN) % TURN) + TURN) % TURN), i = frames ? frames.nearest(want) : -1, key = i + ":" + k.toFixed(3);
    if (i < 0 || key === drawnKey) return;
    drawnKey = key;
    const im = frames.get(i), s = Math.min(w / im.width, h / im.height) * 1.1 * (0.35 + 0.65 * k);
    g.clearRect(0, 0, w, h);
    g.globalAlpha = Math.min(1, k * 2.2);
    g.imageSmoothingQuality = "high";
    g.drawImage(im, (w - im.width * s) / 2, (h - im.height * s) / 2 + (1 - k) * h * 0.25, im.width * s, im.height * s);
  }
  function loop(now) {
    const t = Math.min(1, (now - t0) / (phase === "in" ? 1700 : 520));
    if (phase === "in") { k = Math.max(from, easeOut(Math.min(1, t * 1.7))); turn = 2.4 * (1 - easeOut(t)); }
    else { k = from * (1 - t * t); turn = -1.5 * t * t; }
    draw();
    raf = t < 1 ? requestAnimationFrame(loop) : 0;
    if (t >= 1 && phase === "in") canvas.classList.add("idle");
  }
  const run = (p) => { phase = p; from = k; t0 = performance.now(); canvas.classList.remove("idle"); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
  return {
    load,
    async play() {
      load();
      if (reduced) { k = 1; turn = 0; return draw(); }
      k = 0; turn = 2.4; g.clearRect(0, 0, canvas.width, canvas.height);
      const me = ++shown;
      if (frames.nearest(0) < 0) await Promise.race([frames.ready, new Promise((r) => setTimeout(r, 1500))]);
      if (me === shown) run("in");
    },
    stop() { shown++; if (reduced) return; run("out"); },
    debug(a, b) { load(); turn = a; k = b; drawnKey = ""; draw(); },
  };
}

// one entry per question, in page order
const SCENES = ["phone", "plane", "edit", "drive", "talk", "shrug"];
const LABEL = { phone: "A silver titanium phone filming a video", plane: "Doodle of a video file folding into a paper plane and flying into a computer", edit: "Doodle of sien.des editing at a computer", drive: "Doodle of sien.des driving across a bridge", talk: "Doodle of sien.des explaining something very quickly at a whiteboard", shrug: "Doodle of sien.des shrugging" };

export function initFaqArt(list, { reduced = false } = {}) {
  try { document.fonts.load("33px Anton"); } catch (e) {}
  const arts = [...list.querySelectorAll("details")].map((d, i) => {
    const kind = SCENES[i];
    if (!kind) return null;
    const c = document.createElement("canvas");
    c.className = "faq-art " + kind;
    c.setAttribute("role", "img"); c.setAttribute("aria-label", LABEL[kind]);
    d.querySelector(":scope > div").append(c);
    const art = kind === "phone" ? createPhone(c, { reduced }) : createDoodle(c, kind, { reduced });
    let open = false, seen = false;
    const set = (o) => { if (o === open) return; open = o; o ? art.play() : art.stop(); };
    if (kind !== "phone") new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (d.open) seen ? art.play() : art.stop(); }).observe(c);
    if (reduced) d.addEventListener("toggle", () => set(d.open));
    return { open: () => set(true), close: () => set(false), art };
  });
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { arts[0]?.art.load(); o.disconnect(); } }, { rootMargin: "800px 0px" }).observe(list);
  return arts;
}
