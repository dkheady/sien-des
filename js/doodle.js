// Hand-drawn doodle of the person behind sien.des, drawn live on a canvas.
// Lines are redrawn 12 times a second with a slight wobble, like a flipbook.
// createDoodle(canvas, "edit" | "shrug" | "drive" | "talk" | "plane") -> { play(), stop(), drawAt(seconds) }

const W = 480, H = 360;
const INK = "#141310", PAPER = "#fbf6ea", ACC = "#ff5a1f";
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

class Pen {
  constructor(ctx) { this.c = ctx; this.seed = 0; this.n = 0; this.wob = 1.1; }
  begin(seed) { this.seed = seed * 1000; this.n = 0; }
  j(p) { const k = this.seed + this.n++; return [p[0] + (hash(k) - 0.5) * 2 * this.wob, p[1] + (hash(k + 0.37) - 0.5) * 2 * this.wob]; }
  paint({ fill, stroke = INK, w = 3.2 }) {
    const c = this.c;
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.lineJoin = c.lineCap = "round"; c.stroke(); }
  }
  // smooth curve through points
  curve(pts, o = {}) {
    const p = pts.map((q) => this.j(q)), c = this.c, n = p.length;
    c.beginPath();
    if (o.closed) {
      const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const s = m(p[n - 1], p[0]); c.moveTo(...s);
      for (let i = 0; i < n; i++) c.quadraticCurveTo(...p[i], ...m(p[i], p[(i + 1) % n]));
      c.closePath();
    } else {
      c.moveTo(...p[0]);
      for (let i = 1; i < n - 1; i++) {
        const e = i === n - 2 ? p[n - 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
        c.quadraticCurveTo(...p[i], ...e);
      }
      if (n === 2) c.lineTo(...p[1]);
    }
    this.paint(o);
  }
  poly(pts, o = {}) {
    const c = this.c; c.beginPath();
    pts.forEach((q, i) => { const p = this.j(q); i ? c.lineTo(...p) : c.moveTo(...p); });
    if (o.closed) c.closePath();
    this.paint(o);
  }
  oval(x, y, rx, ry, o = {}) {
    const pts = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; pts.push([x + Math.cos(a) * rx * 1.08, y + Math.sin(a) * ry * 1.08]); }
    this.curve(pts, { ...o, closed: true });
  }
}

/* ---------- character ---------- */
function elbow(s, h, l1, l2, side) {
  let dx = h[0] - s[0], dy = h[1] - s[1];
  const d = Math.min(l1 + l2 - 0.5, Math.hypot(dx, dy)) || 1;
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const b = Math.atan2(dy, dx) + a * side;
  return [s[0] + Math.cos(b) * l1, s[1] + Math.sin(b) * l1];
}

function arm(p, s, h, side, { hand = "fist", l1 = 62, l2 = 62, dir = 0 } = {}) {
  const e = elbow(s, h, l1, l2, side);
  const line = [s, [lerp(s[0], e[0], 0.75), lerp(s[1], e[1], 0.75)], e, [lerp(e[0], h[0], 0.4), lerp(e[1], h[1], 0.4)], h];
  const keep = p.n;
  p.curve(line, { stroke: PAPER, w: 38 });
  p.n = keep;
  p.curve(line, { w: 33 });
  // cuff + hand
  const a = Math.atan2(h[1] - e[1], h[0] - e[0]);
  const c = p.c; c.save(); c.translate(h[0], h[1]); c.rotate(a + dir);
  if (hand === "open") {
    p.curve([[6, -12], [20, -14], [28, -4], [26, 10], [12, 14], [5, 8]], { closed: true, fill: PAPER, w: 2.8 });
    [[-12, 40, -24], [-5, 47, -9], [3, 46, 5], [9, 38, 17]].forEach(([y0, x1, y1]) => {
      const k = p.n; p.curve([[20, y0], [(20 + x1) / 2, (y0 + y1) / 2 - 1], [x1, y1]], { w: 12.5 }); p.n = k;
      p.curve([[18, y0], [(20 + x1) / 2, (y0 + y1) / 2 - 1], [x1, y1]], { w: 7.4, stroke: PAPER });
    });
    const k = p.n; p.curve([[12, -10], [16, -22], [12, -31]], { w: 12.5 }); p.n = k; p.curve([[12, -9], [16, -22], [12, -31]], { w: 7.4, stroke: PAPER });
  } else {
    p.curve([[4, -13], [20, -14], [30, -5], [29, 8], [16, 13], [4, 11]], { closed: true, fill: PAPER, w: 2.8 });
    p.curve([[20, -5], [28, -3]], { w: 2 }); p.curve([[20, 3], [28, 4]], { w: 2 });
  }
  p.poly([[1, -17], [1, 17]], { w: 8 });
  p.poly([[-3, -14], [-3, 14]], { w: 1.6, stroke: PAPER });
  c.restore();
}

function torso(p, x, y) {
  const c = p.c; c.save(); c.translate(x, y);
  p.curve([[-26, -10], [-62, 12], [-80, 44], [-84, 110], [-82, 190], [0, 200], [82, 190], [84, 110], [80, 44], [62, 12], [26, -10], [0, -14]], { closed: true, fill: INK });
  // varsity lettering, arched
  c.fillStyle = PAPER; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "400 33px Anton, Impact, sans-serif";
  "SIEN".split("").forEach((ch, i) => {
    const k = i - 1.5; const q = p.j([k * 23, 66 + k * k * 1.7]);
    c.save(); c.translate(...q); c.rotate(k * 0.07); c.fillText(ch, 0, 0); c.restore();
  });
  c.restore();
}

function hood(p, x, y) {
  const c = p.c; c.save(); c.translate(x, y);
  p.curve([[-24, -26], [-46, -8], [-44, 12], [-18, 24], [0, 36], [18, 24], [44, 12], [46, -8], [24, -26], [0, -18]], { closed: true, fill: INK });
  p.curve([[-40, 8], [-18, 20], [0, 33], [18, 20], [40, 8]], { stroke: PAPER, w: 2.2 });
  // neck opening
  p.curve([[-19, -30], [-20, -4], [0, 15], [20, -4], [19, -30]], { closed: true, fill: PAPER, w: 2.8 });
  // drawstrings
  p.curve([[-10, 27], [-13, 40], [-11, 52]], { stroke: PAPER, w: 2.6 });
  p.curve([[10, 27], [14, 38], [13, 47]], { stroke: PAPER, w: 2.6 });
  c.restore();
}

function head(p, x, y, o) {
  const { tilt = 0, turn = 0, lookX = 0, lookY = 0, blink = 0, mouth = 0, smile = 0.2, brow = 0, phones = false, bob = 0 } = o;
  const c = p.c; c.save(); c.translate(x, y); c.rotate(tilt); c.translate(0, -56 + bob); c.scale(1.12, 1.12);
  const f = turn * 11; // features slide across the face as the head turns
  // ears
  if (!phones) {
    p.curve([[-34 + turn * 5, -4], [-44 + turn * 5, -8], [-45 + turn * 5, 6], [-36 + turn * 5, 14]], { closed: true, fill: PAPER, w: 2.8 });
    p.curve([[34 + turn * 5, -4], [44 + turn * 5, -8], [45 + turn * 5, 6], [36 + turn * 5, 14]], { closed: true, fill: PAPER, w: 2.8 });
  }
  // face: straight cheeks, defined jaw
  p.curve([[-37, -34], [-38, -4], [-35, 18], [-24 + f * 0.3, 37], [-9 + f * 0.6, 47], [9 + f * 0.6, 47], [24 + f * 0.3, 37], [35, 18], [38, -4], [37, -34], [0, -48]], { closed: true, fill: PAPER, w: 3.2 });
  // brows: thick and straight
  const by = -8 - brow * 6;
  p.curve([[-26 + f, by + 1], [-17 + f, by - 3], [-8 + f, by + 1 + brow]], { w: 4.6 });
  p.curve([[8 + f, by + 1 + brow], [17 + f, by - 3], [26 + f, by + 1]], { w: 4.6 });
  // eyes
  for (const s of [-1, 1]) {
    const ex = s * 16 + f, ey = 4;
    if (blink > 0.5) p.curve([[ex - 8, ey], [ex, ey + 4], [ex + 8, ey]], { w: 3 });
    else {
      p.curve([[ex - 9, ey + 1], [ex - 2, ey - 6], [ex + 9, ey - 1]], { w: 3 });
      c.fillStyle = INK; c.beginPath(); c.ellipse(ex + lookX * 4, ey + 1 + lookY * 2.5, 4.3, 5.2, 0, 0, TAU); c.fill();
      c.fillStyle = PAPER; c.beginPath(); c.arc(ex + lookX * 4 + 1.5, ey - 1 + lookY * 2.5, 1.4, 0, TAU); c.fill();
    }
  }
  // nose
  p.curve([[1 + f * 1.35, 4], [4 + f * 1.5, 15], [-3 + f * 1.4, 18]], { w: 2.5 });
  // mouth, full lower lip
  const mx = f * 1.1, my = 30;
  if (mouth > 0.12) {
    p.curve([[mx - 11, my - 2], [mx, my - 5], [mx + 11, my - 2], [mx + 8, my + 4 + mouth * 9], [mx, my + 6 + mouth * 11], [mx - 8, my + 4 + mouth * 9]], { closed: true, fill: INK, w: 2.6 });
    if (mouth > 0.45) { c.fillStyle = ACC; c.beginPath(); c.ellipse(mx, my + 3 + mouth * 8, 5, 3, 0, 0, TAU); c.fill(); }
  } else {
    p.curve([[mx - 10, my - smile * 4], [mx, my + 1 + smile * 4], [mx + 10, my - smile * 5]], { w: 3 });
    p.curve([[mx - 4, my + 7 + smile * 2], [mx + 4, my + 7 + smile * 2]], { w: 2 });
  }
  // hair: thick, messy, fringe swept across the forehead
  p.curve([[-40, 12], [-48, -6], [-45, -16], [-54, -26], [-47, -36], [-52, -50], [-40, -55], [-41, -70], [-27, -68], [-20, -84], [-10, -75], [4, -90], [12, -76], [30, -84], [31, -70], [47, -70], [43, -56], [58, -50], [49, -38], [58, -24], [47, -16], [49, -4], [40, 10], [38, -14], [0, -36], [-38, -14]], { closed: true, fill: INK });
  const fr = f * 0.5;
  p.poly([[-42, -36], [-44, -6], [-38, 4], [-35, -9], [-33 + fr, 2], [-25 + fr, -17], [-25 + fr, -1], [-13 + fr, -20], [-11 + fr, -3], [2 + fr, -22], [6 + fr, -6], [14 + fr, -24], [21 + fr, -11], [26 + fr, -24], [33, -13], [36, -22], [41, 4], [44, -38]], { closed: true, fill: INK, w: 2.4 });
  // strand highlights follow the sweep
  p.curve([[4, -72], [-14, -58], [-25, -36]], { stroke: PAPER, w: 1.8 });
  p.curve([[12, -66], [2, -50], [-7, -32]], { stroke: PAPER, w: 1.8 });
  p.curve([[22, -66], [23, -48], [16, -34]], { stroke: PAPER, w: 1.8 });
  p.curve([[35, -58], [41, -42], [38, -28]], { stroke: PAPER, w: 1.8 });
  if (phones) {
    p.curve([[-46, -6], [-56, -46], [-30, -84], [0, -90], [30, -84], [56, -46], [46, -6]], { w: 9 });
    const k = p.n; p.curve([[-46, -6], [-56, -46], [-30, -84], [0, -90], [30, -84], [56, -46], [46, -6]], { w: 2, stroke: PAPER }); p.n = k;
    for (const s of [-1, 1]) p.curve([[s * 38, -16], [s * 54, -18], [s * 58, 4], [s * 52, 20], [s * 38, 18]], { closed: true, fill: ACC, w: 3.4 });
  }
  c.restore();
}

/* ---------- scenes ---------- */
const scenes = {
  // editing at the computer
  edit(p, t) {
    const c = p.c, x = 148, y = 196;
    const loop = t % 7;
    const glance = ss(4.7, 5.0, loop) - ss(6.3, 6.6, loop);   // looks up at you, pleased with the cut
    const nod = Math.sin(t * 6.2) * 2.4 * (1 - glance);
    const tap = Math.abs(Math.sin(t * 13)) * 7 * (1 - glance);
    c.save(); c.beginPath(); c.rect(0, 0, W, 300); c.clip(); torso(p, x, y); c.restore();
    hood(p, x, y);
    head(p, x, y, { phones: true, turn: lerp(0.85, -0.1, glance), lookX: lerp(0.9, 0, glance), lookY: lerp(0.15, 0, glance), tilt: lerp(0.05, -0.05, glance), bob: nod,
      blink: (t % 3.1) > 2.97 ? 1 : 0, smile: lerp(0.15, 1, glance), brow: glance });
    // desk
    p.poly([[8, 292], [472, 290], [472, 312], [8, 314]], { closed: true, fill: "#e7a77f", w: 3.4 });
    p.poly([[36, 314], [30, 352]], { w: 5 }); p.poly([[444, 312], [450, 352]], { w: 5 });
    // monitor
    p.poly([[352, 226], [348, 284]], { w: 12 }); p.curve([[314, 290], [350, 280], [390, 290]], { closed: true, fill: INK });
    p.poly([[262, 84], [466, 72], [466, 236], [262, 228]], { closed: true, fill: INK, w: 6 });
    c.save(); // screen content in a lightly skewed space, 188 x 138
    c.transform(1, -0.055, 0, 1, 270, 93);
    c.beginPath(); c.rect(0, 0, 188, 134); c.clip();
    c.fillStyle = "#26241f"; c.fillRect(0, 0, 188, 140);
    const shot = Math.floor(t / 1.4) % 3;
    c.fillStyle = ["#ffc9a3", "#b9d4e6", "#f3dd92"][shot]; c.fillRect(44, 7, 100, 58);
    if (shot === 0) { p.oval(112, 27, 9, 9, { fill: ACC, stroke: null }); p.poly([[44, 65], [70, 32], [86, 50], [104, 38], [144, 65]], { closed: true, fill: INK, w: 1 }); }
    if (shot === 1) { for (let i = 0; i < 6; i++) { const h = 18 + hash(i + 3) * 30; p.poly([[48 + i * 16, 65], [48 + i * 16, 65 - h], [60 + i * 16, 65 - h], [60 + i * 16, 65]], { closed: true, fill: INK, w: 1 }); } }
    if (shot === 2) { p.oval(84, 36, 8, 9, { fill: INK }); p.oval(106, 37, 8, 9, { fill: ACC }); p.curve([[70, 65], [84, 46], [95, 65]], { closed: true, fill: INK }); p.curve([[92, 65], [106, 47], [120, 65]], { closed: true, fill: ACC }); }
    const sh = (t * 15) % 62;
    [["#8466e8", 78], ["#4b93c9", 94], ["#48a574", 110]].forEach(([col, ry], r) => {
      for (let i = -1; i < 5; i++) { c.fillStyle = col; const w = 34 + hash(i + r * 9 + Math.floor(t * 15 / 62)) * 22; c.fillRect(i * 62 + r * 13 - sh, ry, w, 12); }
    });
    c.fillStyle = ACC; c.fillRect(92, 70, 2.4, 64); c.beginPath(); c.moveTo(87, 70); c.lineTo(99, 70); c.lineTo(93, 78); c.fill();
    c.restore();
    // keyboard, mouse, coffee
    p.poly([[150, 280], [246, 280], [254, 293], [142, 293]], { closed: true, fill: PAPER, w: 3 });
    p.poly([[156, 285], [242, 285]], { w: 1.8 }); p.poly([[152, 289], [246, 289]], { w: 1.8 });
    p.poly([[34, 258], [66, 258], [63, 291], [37, 291]], { closed: true, fill: ACC, w: 3.2 });
    p.curve([[66, 264], [78, 266], [76, 280], [64, 281]], { w: 3.2 });
    for (const s of [0, 1]) { const q = (t * 0.6 + s * 0.5) % 1; c.globalAlpha = Math.sin(q * Math.PI) * 0.8; p.curve([[44 + s * 12, 250 - q * 18], [49 + s * 12, 242 - q * 18], [43 + s * 12, 234 - q * 18], [48 + s * 12, 225 - q * 18]], { w: 2.4 }); c.globalAlpha = 1; }
    // arms
    arm(p, [x + 64, y + 38], [286 + Math.sin(t * 2.3) * 7, 276], 1, { l1: 50, l2: 52 });
    arm(p, [x - 62, y + 38], [166, 276 - tap], 1, { l1: 56, l2: 56 });
    // file name counter
    const v = 7 + Math.floor(t / 7);
    const pop = ss(4.8, 5.05, loop) - ss(6.4, 6.6, loop);
    if (pop > 0.02) {
      c.save(); c.translate(268, 44); c.scale(pop, pop); c.rotate(-0.05);
      p.poly([[-86, -19], [86, -21], [84, 17], [-58, 18], [-76, 32], [-74, 18], [-88, 17]], { closed: true, fill: PAPER, w: 3 });
      c.fillStyle = INK; c.font = "600 17px 'JetBrains Mono', monospace"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(`final_final_v${v}`, 0, -1);
      c.restore();
    }
  },

  // driving out of Penang
  drive(p, t) {
    const c = p.c, road = 292, sp = 150;
    // hills, then the bridge, sliding past at their own speeds
    const hs = (t * 14) % 240;
    for (let i = -1; i < 4; i++) p.curve([[i * 240 - hs, 250], [i * 240 + 60 - hs, 186], [i * 240 + 120 - hs, 206], [i * 240 + 180 - hs, 172], [i * 240 + 250 - hs, 250]], { w: 2.4, fill: "#d9d0bd" });
    const bs = (t * 46) % 220;
    for (let i = -1; i < 4; i++) {
      const x = i * 220 - bs + 60;
      p.poly([[x, 252], [x, 120]], { w: 6 }); p.poly([[x + 12, 252], [x + 12, 120]], { w: 6 });
      for (let k = 1; k < 5; k++) { p.poly([[x, 124 + k * 3], [x - k * 23, 246]], { w: 1.5 }); p.poly([[x + 12, 124 + k * 3], [x + 12 + k * 23, 246]], { w: 1.5 }); }
    }
    p.poly([[-10, 250], [490, 250]], { w: 5 });
    // road sign going by
    const sx = 620 - ((t * sp) % 900);
    p.poly([[sx, 196], [sx, road]], { w: 5 });
    p.poly([[sx - 56, 138], [sx + 56, 138], [sx + 56, 196], [sx - 56, 196]], { closed: true, fill: "#2f855a", w: 3.4 });
    c.fillStyle = PAPER; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "700 17px 'Inter Tight', sans-serif";
    const town = [["IPOH", "150 km"], ["K.L.", "350 km"], ["ANYWHERE", "let's go"]][Math.floor((t * sp) / 900) % 3];
    c.fillText(town[0], sx, 158); c.font = "600 13px 'JetBrains Mono', monospace"; c.fillText(town[1], sx, 178);
    p.poly([[-10, road + 26], [490, road + 26]], { w: 3.4 });
    for (let i = -1; i < 6; i++) { const x = i * 110 - ((t * sp) % 110); p.poly([[x, road + 46], [x + 54, road + 46]], { w: 5 }); }
    // car
    const hop = Math.abs(Math.sin(t * 9)) * 2.2, cx = 226, cy = 232 - hop;
    c.save(); c.translate(cx, cy);
    for (const q of [0, 1, 2]) { const k = (t * 1.6 + q / 3) % 1; c.globalAlpha = 1 - k; p.oval(-176 - k * 46, 44 - k * 14, 5 + k * 11, 4 + k * 9, { w: 2.4 }); c.globalAlpha = 1; }
    p.curve([[-92, -20], [-78, -92], [-58, -104], [40, -104], [62, -92], [104, -22]], { fill: "#cfe3ea", w: 4 });
    // ivan at the wheel, seen through the window
    c.save(); c.beginPath(); c.moveTo(-84, -20); c.lineTo(-70, -97); c.lineTo(52, -97); c.lineTo(94, -20); c.closePath(); c.clip();
    c.save(); c.translate(-2, -28); c.scale(0.5, 0.5); torso(p, 0, 12); hood(p, 0, 12); c.restore();
    const sing = t % 4 < 2.2 ? Math.abs(Math.sin(t * 8)) * 0.8 : 0;
    c.save(); c.translate(-2, -27); c.scale(0.5, 0.5); head(p, 0, 0, { turn: 0.75, lookX: 0.8, tilt: Math.sin(t * 5) * 0.07, bob: Math.sin(t * 10) * 2, mouth: sing, smile: 0.9, brow: 0.4, blink: t % 2.7 > 2.58 ? 1 : 0 }); c.restore();
    c.restore();
    p.curve([[74, -22], [64, -44], [56, -34], [64, -14]], { w: 5 });
    p.poly([[-12, -104], [-12, -100]], { w: 4 });
    p.curve([[-150, 40], [-156, 2], [-140, -18], [-92, -22], [0, -22], [104, -22], [150, -10], [164, 12], [162, 40]], { closed: true, fill: ACC, w: 4 });
    p.poly([[-14, -20], [-16, 36]], { w: 2.6 }); p.poly([[-2, 0], [16, 0]], { w: 4 });
    p.oval(154, 8, 7, 9, { fill: "#fff3c4", w: 3 }); p.poly([[-152, 2], [-144, 2], [-144, 16], [-154, 16]], { closed: true, fill: "#b3261e", w: 2.6 });
    p.poly([[-40, -104], [-70, -118], [30, -118], [10, -104]], { w: 3 }); // roof rack with a tripod bag
    p.curve([[-62, -122], [-58, -134], [24, -134], [30, -122]], { closed: true, fill: INK });
    for (const wx of [-92, 98]) {
      p.oval(wx, 46 + hop, 27, 27, { fill: INK }); p.oval(wx, 46 + hop, 13, 13, { fill: PAPER, w: 2.6 });
      const a = t * 12; p.poly([[wx + Math.cos(a) * 12, 46 + hop + Math.sin(a) * 12], [wx - Math.cos(a) * 12, 46 + hop - Math.sin(a) * 12]], { w: 2.6 });
      p.poly([[wx + Math.cos(a + 1.57) * 12, 46 + hop + Math.sin(a + 1.57) * 12], [wx - Math.cos(a + 1.57) * 12, 46 + hop - Math.sin(a + 1.57) * 12]], { w: 2.6 });
    }
    if (sing) { c.fillStyle = INK; c.font = "700 24px 'Inter Tight', sans-serif"; [0, 1].forEach((q) => { const k = (t * 0.9 + q * 0.5) % 1; c.globalAlpha = Math.sin(k * Math.PI); c.fillText("♪", 70 + q * 18 + k * 30, -110 - k * 34); }); c.globalAlpha = 1; }
    c.restore();
  },

  // explaining something very fast at a whiteboard, captions struggling to keep up
  talk(p, t) {
    const c = p.c, l = t % 8, x = 176, y = 204;
    // board
    p.poly([[244, 34], [462, 28], [464, 236], [246, 240]], { closed: true, fill: PAPER, w: 5 });
    p.poly([[250, 246], [462, 242]], { w: 6 });
    const ink = (k) => ss(k, k + 0.5, l);
    if (ink(0.4) > 0) p.curve([[262, 70], [290, 58], [318, 74], [lerp(262, 344, ink(0.4)), 62]], { w: 3 });
    if (ink(1.0) > 0) { p.oval(300, 124, 30 * ink(1.0), 22 * ink(1.0), { stroke: ACC, w: 3.4 }); c.fillStyle = INK; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "400 20px Anton, sans-serif"; if (ink(1.0) > 0.6) c.fillText("HOOK", 300, 125); }
    if (ink(1.8) > 0) { const e = lerp(336, 378, ink(1.8)); p.poly([[336, 122], [e, 118]], { w: 3 }); if (ink(1.8) > 0.9) p.poly([[e - 9, 110], [e, 118], [e - 8, 127]], { w: 3 }); }
    if (ink(2.4) > 0.3) { c.font = "400 20px Anton, sans-serif"; c.fillStyle = INK; c.fillText("STORY", 416, 118); p.curve([[392, 134], [416, 138], [442, 132]], { stroke: ACC, w: 3 }); }
    if (ink(4.6) > 0) p.curve([[268, 206], [300, 176], [330, 196], [370, 160], [lerp(268, 440, ink(4.6)), 166]], { w: 3.4, stroke: ACC });
    // body language: new gesture every third of a second, with two dives at the board
    const writing = (l > 0.3 && l < 2.8) || (l > 4.4 && l < 5.2);
    const beat = Math.floor(t * 3.2), k = ss(0, 0.55, (t * 3.2) % 1);
    const G = [[[-118, 62], [86, 34]], [[-96, 20], [112, 70]], [[-70, 78], [66, 74]], [[-128, 34], [124, 22]], [[-58, 44], [92, 92]], [[-110, 88], [62, 30]]];
    const a = G[beat % 6], b = G[(beat + 1) % 6];
    const lh = [lerp(a[0][0], b[0][0], k), lerp(a[0][1], b[0][1], k)];
    const rh = writing ? [98 + Math.sin(t * 17) * 9, -2 + Math.cos(t * 13) * 12 - (l > 4 ? -20 : 0)] : [lerp(a[1][0], b[1][0], k), lerp(a[1][1], b[1][1], k)];
    const lean = Math.sin(t * 6.4) * 4, talk = 0.25 + Math.abs(Math.sin(t * 15) * Math.cos(t * 6.1)) * 0.9;
    torso(p, x + lean * 0.5, y);
    arm(p, [x - 62 + lean * 0.5, y + 36], [x + lh[0], y + lh[1]], lh[1] < 50 ? -1 : 1, { hand: "open", l1: 58, l2: 58, dir: 0.15 });
    arm(p, [x + 62 + lean * 0.5, y + 36], [x + rh[0], y + rh[1]], rh[1] < 50 ? 1 : -1, { hand: writing ? "fist" : "open", l1: 58, l2: 58, dir: -0.15 });
    if (writing) { c.save(); c.translate(x + rh[0], y + rh[1]); c.rotate(-0.5); p.poly([[10, -6], [44, -10]], { w: 10 }); p.poly([[14, -6], [38, -9]], { w: 4.5, stroke: ACC }); c.restore(); }
    hood(p, x + lean * 0.7, y);
    const at = writing ? 0.95 : Math.sin(t * 2.4) * 0.35;
    head(p, x + lean, y + 4, { turn: at, lookX: writing ? 0.9 : at, lookY: -0.1, tilt: Math.sin(t * 7.3) * 0.09, bob: Math.abs(Math.sin(t * 9)) * -4, mouth: talk, brow: 0.5 + Math.sin(t * 5) * 0.6, blink: t % 1.9 > 1.8 ? 1 : 0 });
    // speech lines
    for (let i = 0; i < 3; i++) { const q = -0.7 + i * 0.35, r = 66 + ((t * 5) % 1) * 8; if (!writing) p.poly([[x - 52 + lean - Math.cos(q) * 8, y - 44 + Math.sin(q) * 10], [x - 40 + lean - Math.cos(q) * r, y - 44 + Math.sin(q) * r]], { w: 3 }); }
    // captions, CN over EN
    const C = [["先看这里", "okay so look"], ["前三秒最重要", "first three seconds"], ["然后剪!", "then you CUT"], ["再剪!!", "cut AGAIN"], ["加字幕", "add captions"], ["搞定", "done. easy."]];
    const ci = Math.floor(t * 1.15) % C.length, cp = ss(0, 0.16, ((t * 1.15) % 1) / 1.15);
    c.save(); c.translate(240, 312); c.scale(0.7 + cp * 0.3, 0.7 + cp * 0.3); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    c.font = "900 36px 'Inter Tight', 'Microsoft YaHei', 'PingFang SC', sans-serif"; c.strokeStyle = INK; c.lineWidth = 10; c.strokeText(C[ci][0], 0, -8); c.fillStyle = "#ffe14d"; c.fillText(C[ci][0], 0, -8);
    c.font = "700 21px 'Inter Tight', sans-serif"; c.lineWidth = 8; c.strokeText(C[ci][1], 0, 24); c.fillStyle = "#fff"; c.fillText(C[ci][1], 0, 24);
    c.restore();
  },

  // a video file folds itself into a paper plane and flies into the computer
  plane(p, t) {
    const c = p.c, l = t % 6.4;
    // laptop
    const hit = ss(3.75, 3.85, l) - ss(3.85, 4.2, l), got = l > 3.8 ? 1 : 0, sh = hit * 5 * Math.sin(t * 60);
    c.save(); c.translate(sh, hit * 3);
    p.poly([[284, 130], [446, 124], [450, 244], [286, 246]], { closed: true, fill: INK, w: 6 });
    p.poly([[294, 139], [437, 134], [440, 235], [296, 237]], { closed: true, fill: got ? "#fff3c4" : "#26241f", w: 2 });
    p.poly([[286, 248], [450, 246], [476, 278], [262, 280]], { closed: true, fill: PAPER, w: 3.6 });
    p.poly([[300, 258], [438, 256]], { w: 2 }); p.poly([[294, 266], [444, 264]], { w: 2 });
    c.textAlign = "center"; c.textBaseline = "middle";
    if (!got) { for (const s of [-1, 1]) { c.fillStyle = PAPER; c.beginPath(); c.arc(367 + s * 22, 178, 6, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(367 + s * 22 - 2, 178 - ss(1.6, 3, l) * 2, 2.8, 0, TAU); c.fill(); } p.curve([[356, 200], [367, 204], [378, 200]], { stroke: PAPER, w: 3 }); }
    else {
      const bar = ss(4.0, 5.2, l);
      c.fillStyle = INK; c.font = "700 16px 'Inter Tight', sans-serif"; c.fillText(bar < 1 ? "Importing…" : "Got it!", 367, 170);
      p.poly([[314, 190], [420, 188], [420, 204], [314, 206]], { closed: true, w: 3 }); c.fillStyle = ACC; c.fillRect(317, 192, 100 * bar, 10);
      if (bar >= 1) for (const s of [-1, 1]) p.curve([[367 + s * 16 - 6, 222], [367 + s * 16, 216], [367 + s * 16 + 6, 222]], { w: 3 });
    }
    c.restore();
    for (let i = 0; i < 7 && hit > 0.02; i++) { const a = -2.6 + i * 0.36, r = 60 + (1 - hit) * 50; p.poly([[367 + Math.cos(a) * r, 150 + Math.sin(a) * r], [367 + Math.cos(a) * (r + 20), 150 + Math.sin(a) * (r + 20)]], { w: 4, stroke: i % 2 ? ACC : INK }); }
    if (l >= 3.8) return;
    // page, then folds, then flight
    const hop = l < 0.9 ? -Math.abs(Math.sin(l * 7)) * 12 : 0, f1 = ss(0.9, 1.2, l), f2 = ss(1.2, 1.5, l), f3 = ss(1.5, 1.8, l), fly = ss(1.8, 3.8, l);
    const path = (q) => { const loop = ss(0.2, 0.75, q) * TAU; return [lerp(108, 367, q) + Math.sin(loop) * 46, lerp(196, 186, q) - Math.sin(q * Math.PI) * 62 - (1 - Math.cos(loop)) * 34]; };
    if (fly > 0) for (let i = 1; i < 26; i++) { const q = fly - i * 0.03; if (q > 0 && i % 2) p.poly([path(q), path(q + 0.012)], { w: 2.6 }); }
    const [x, y] = path(fly), n = path(Math.min(1, fly + 0.012)), m = path(Math.max(0, fly - 0.012));
    c.save(); c.translate(x, y + hop); c.rotate(fly > 0 ? Math.atan2(n[1] - m[1], n[0] - m[0]) : 0); const z = lerp(1, 0.5, ss(0.82, 1, fly)); c.scale(z, z);
    if (f3 < 1) {
      c.rotate(f3 * 0.2); c.scale(1, 1 - f3 * 0.35);
      const w = lerp(48, 30, f2), top = lerp(-62, -70, f1);
      if (f1 <= 0) p.poly([[-48, -62], [24, -62], [48, -38], [48, 62], [-48, 62]], { closed: true, fill: PAPER, w: 4 });
      else p.poly([[0, top], [w, lerp(-60, -14, f1)], [w, 62], [-w, 62], [-w, lerp(-60, -14, f1)]], { closed: true, fill: PAPER, w: 4 });
      if (f1 <= 0) p.poly([[24, -62], [24, -38], [48, -38]], { w: 3 });
      else { p.poly([[0, top], [0, 62]], { w: 2.4 }); p.poly([[-w, lerp(-60, -14, f1)], [0, lerp(-62, 4, f1)], [w, lerp(-60, -14, f1)]], { w: 2.4 }); }
      if (f1 < 0.5) {
        p.poly([[-13, -18], [-13, 14], [16, -2]], { closed: true, fill: ACC, w: 3 });
        c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = INK; c.font = "600 15px 'JetBrains Mono', monospace"; c.fillText("RAW.MP4", 0, 40);
        for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 10 - 4, -38, 3, 0, TAU); c.fill(); }
      }
    } else {
      p.poly([[56, 0], [-46, -30], [-26, -2]], { closed: true, fill: PAPER, w: 3.6 });
      p.poly([[56, 0], [-26, -2], [-30, 22]], { closed: true, fill: "#d9d0bd", w: 3.6 });
      p.poly([[56, 0], [-26, -2], [-52, 18]], { closed: true, fill: PAPER, w: 3.6 });
      p.poly([[-14, -9], [-14, -1], [0, -5]], { closed: true, fill: ACC, w: 1.6 });
    }
    c.restore();
  },

  // "how much?" shrug: lean, arms out and up, hold, back
  shrug(p, t) {
    const l = t % 3.2, x = 240, y = 190;
    const up = ss(0.35, 0.75, l) - ss(1.75, 2.15, l);
    const lean = ss(0.1, 0.4, l) - ss(0.4, 0.8, l);
    const sway = Math.sin(l * 9) * 0.03 * up;
    const lift = -12 * up;
    torso(p, x, y + lift * 0.5);
    arm(p, [x - 62, y + 36 + lift], [lerp(x - 92, x - 152, up), lerp(y + 142, y + 66, up)], up > 0.5 ? -1 : 1, { hand: up > 0.35 ? "open" : "fist", l1: 60, l2: 64, dir: up * 0.5 });
    arm(p, [x + 62, y + 36 + lift], [lerp(x + 92, x + 152, up), lerp(y + 142, y + 66, up)], up > 0.5 ? 1 : -1, { hand: up > 0.35 ? "open" : "fist", l1: 60, l2: 64, dir: -up * 0.5 });
    hood(p, x, y + lift * 0.8);
    head(p, x, y + 4, { tilt: -0.1 * lean + 0.2 * up + sway, turn: lerp(-0.5 * lean, 0.25, up), lookX: lerp(-0.9 * lean, 0.8, up), lookY: -0.5 * up, brow: up * 1.3, smile: lerp(0.2, -0.7, up), blink: (t % 3.2) > 2.9 && (t % 3.2) < 3.02 ? 1 : 0 });
  },
};

export function createDoodle(canvas, scene, { reduced = false } = {}) {
  const ctx = canvas.getContext("2d");
  const pen = new Pen(ctx);
  const draw = scenes[scene];
  let raf = 0, t0 = 0, last = -1;
  function drawAt(t) {
    const dpr = Math.min(2.5, devicePixelRatio || 1);
    const w = Math.round((canvas.clientWidth || W) * dpr), h = Math.round((w * H) / W);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(w / W, 0, 0, w / W, 0, 0);
    ctx.clearRect(0, 0, W, H);
    pen.begin(Math.floor(t * 8) % 4);
    draw(pen, t);
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const f = Math.floor(((now - t0) / 1000) * 12);
    if (f !== last) { last = f; drawAt(f / 12); }
  };
  return {
    drawAt,
    play() { if (reduced) return drawAt(scene === "shrug" ? 1.2 : 1); if (!raf) { t0 = performance.now(); last = -1; raf = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
  };
}
