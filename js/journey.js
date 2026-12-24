// The services section: one continuous scroll.
// camera pulls apart > dive through the lens > clips land in the timeline > clips become shapes > shapes become a phone
import { loadFrames, streamFrames } from "./frames.js";
import { loopSrc, clipSrc, fetchClips } from "./media.js";
import { initNLE, CLIP_SLUGS } from "./services-nle.js";

export const SERVICES = [
  { name: "Video Production", desc: "From the idea to the final export. I plan the shoot, run it and deliver the finished film.", tags: ["Concept & script", "Shoot planning", "Final delivery"] },
  { name: "Videography", desc: "On-the-day coverage that catches the real moments, not just the posed ones.", tags: ["Events & weddings", "iPhone or camera", "Fast turnaround"] },
  { name: "Video Editing", desc: "Cut, colour, sound and captions, ready to post in 16:9 or 9:16.", tags: ["Colour grading", "Sound design", "CN / EN captions"] },
  { name: "Motion Graphics", desc: "Animated titles, kinetic text and graphics that make the edit move.", tags: ["Kinetic typography", "Animated titles", "Lower thirds"] },
  { name: "Brand Storytelling", desc: "Finding the story behind a brand or a person, and telling it so people care.", tags: ["Interviews", "Personal IP stories", "Narrative structure"] },
];

// where each scene sits in the scroll (0..1)
const T = { cam: [0, 0.29], dive: [0.285, 0.345], fly: [0.3, 0.485], land: [0.485, 0.55], nle: [0.55, 0.715], burst: [0.715, 0.81], gather: [0.865, 0.915], phone: [0.89, 1] };
const ACTIVE = [0.31, 0.5, 0.765, 0.885, 2]; // service i is active until ACTIVE[i]
const JUMP = [0.15, 0.4, 0.57, 0.83, 0.95]; // where the side list scrolls to

// final camera frame: lens centre and glass radius in frame pixels
const SETS = {
  wide: { n: 84, w: 1600, h: 900, fw: 0.88, fh: 0.82, lens: [800, 468, 163] },
  tall: { n: 72, w: 810, h: 1440, fw: 0.94, fh: 0.92, lens: [405, 738, 129] },
  phone: { n: 143, w: 810, h: 1440, fw: 0.94, fh: 0.92, lens: [405, 738, 129], px: 608 }, // the tall one with twice the frames, each 608px wide and cropped
};
// clips that fly past you, then the timeline clips that stay and land
// only footage shot by sien.des flies past in the videography scene: [project, second the clip starts at, vertical crop]
const PASSING = [["hangar-day", 1, 1], ["carte-eco-horizon", 1, 0], ["wedding", 1, 0], ["carte-setia-fontaines", 1, 1], ["nexliving-marriott", 1, 0], ["hangar-day", 2, 1], ["hong-kong", 2, 0], ["carte-setia-fontaines", 2, 1], ["shenzhen", 1, 0], ["carte-eco-horizon", 2, 0]];
const START = [0, 1.6, 4.2];
const REELS = [
  { slug: "podcast", cap: "The part of the podcast worth clipping.", tag: "Podcast clip" },
  { slug: "hillside-residence", cap: "Walk in, look around, want to stay.", tag: "Property tour" },
  { slug: "football-7", cap: "Football talk, cut for the feed.", tag: "Football talk short" },
];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const span = ([a, b], p) => clamp((p - a) / (b - a));

const ICON = {
  heart: `<path d="M12 20.5S3.5 15.4 3.5 9.3A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 8.500 2.700c0 6.100-8.500 11.200-8.500 11.200Z"/>`,
  talk: `<path d="M4 12a8 8 0 1 1 3.600 6.700L4 20l1-3.400A8 8 0 0 1 4 12Z"/>`,
  send: `<path d="M21 4 3 10.500l7 3 3 7L21 4ZM10 13.500 21 4"/>`,
  save: `<path d="M6 4h12v16l-6-4.600L6 20V4Z"/>`,
  home: `<path d="M4 11 12 4l8 7v9h-5.500v-6h-5v6H4v-9Z"/>`,
  find: `<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>`,
  plus: `<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>`,
  play: `<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m10.500 9 4.500 3-4.500 3V9Z"/>`,
};
const icon = (n, c = "") => `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round">${ICON[n]}</svg>`;

export function initJourney(section, { reduced = false, onChange } = {}) {
  const stage = section.querySelector(".svc-sticky");
  stage.innerHTML = `
    <div class="j-bg"></div>
    <canvas class="j-cam" aria-hidden="true"></canvas>
    <div class="nle j-nle" aria-hidden="true"></div>
    <div class="j-clips" aria-hidden="true"></div>
    <canvas class="j-shapes" aria-hidden="true"></canvas>
    <div class="j-phone" aria-hidden="true">
      <div class="ph-screen">
        <div class="ph-top"><b>sien.des</b>${icon("heart")}${icon("send")}</div>
        <div class="ph-feed">${REELS.map((r) => `
          <div class="ph-reel">
            <video muted loop playsinline preload="none" poster="media/poster/${r.slug}.jpg" data-src="${loopSrc(r.slug)}"></video>
            <div class="ph-meta"><p><i>s.</i><b>sien.des</b><em>Follow</em></p><p>${r.cap}</p><p class="ph-tag">♪ ${r.tag}</p></div>
          </div>`).join("")}</div>
        <div class="ph-side"><span class="ph-like">${icon("heart")}</span>${icon("talk")}${icon("send")}${icon("save")}</div>
        <div class="ph-comments"></div><!-- real comments can go here, one <p> each -->
        <div class="ph-hearts"></div>
        <div class="ph-nav">${["home", "find", "plus", "play"].map((n) => icon(n, n === "play" ? "on" : "")).join("")}<i>s.</i></div>
      </div>
      <span class="phone-frame"></span>
    </div>
    <p class="mono label-dark j-label">(What I can help with)</p>
    <div class="j-text">${SERVICES.map((s, i) => `
      <article data-i="${i}"><span class="mono">0${i + 1} / 0${SERVICES.length}</span><h3>${s.name}</h3><div><p>${s.desc}</p><ul>${s.tags.map((t) => `<li>${t}</li>`).join("")}</ul></div></article>`).join("")}</div>
    <nav class="j-steps" aria-label="Services">${SERVICES.map((s, i) => `<button data-sfx data-i="${i}" aria-label="${s.name}"><span>${s.name}</span><i></i></button>`).join("")}</nav>`;

  const $ = (s) => stage.querySelector(s), $$ = (s) => [...stage.querySelectorAll(s)];
  const camEl = $(".j-cam"), g = camEl.getContext("2d"), clipsEl = $(".j-clips"), nleEl = $(".j-nle"), shapesEl = $(".j-shapes"), phoneEl = $(".j-phone"), feed = $(".ph-feed");
  const texts = $$(".j-text article"), steps = $$(".j-steps button"), hearts = $(".ph-hearts"), comments = $$(".ph-comments p"), like = $(".ph-like");
  const nle = initNLE(nleEl);
  const show = (el, o) => { el.style.opacity = o; el.style.visibility = o > 0.004 ? "visible" : "hidden"; };

  /* ---------- flying clips ---------- */
  const planes = [...PASSING.map(([s, k, v]) => [s, -1, k, !!v]), ...CLIP_SLUGS.map((s, i) => [s, i, 0, false])].map(([slug, slot, k, v], i) => {
    const el = document.createElement("div");
    el.className = "j-clip";
    el.innerHTML = `<img src="media/${k ? `still/${slug}-${k}` : `poster/${slug}`}.jpg" alt="" loading="lazy" decoding="async">`;
    clipsEl.append(el);
    return { el, slug, slot, v, i, start: START[k], video: null };
  });

  /* ---------- layout ---------- */
  let W = 1, H = 1, small = false, set = null, frames = null, drawn = -1, box = { x: 0, y: 0, s: 1 }, slots = [], bars = [], phoneRect = { x: 0, y: 0, w: 1, h: 1 }, near = false, wantFrames = false, framesFor = "";
  function within(el) { // position inside the stage, ignoring transforms
    let x = 0, y = 0, e = el;
    while (e && e !== stage) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight; small = W < 900;
    const dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
    camEl.width = Math.round(W * dpr); camEl.height = Math.round(H * dpr);
    const name = W / H < 0.9 ? (small ? "phone" : "tall") : "wide";
    if (wantFrames && framesFor !== name) { framesFor = name; frames?.drop(); frames = name === "phone" ? streamFrames("media/camera/phone", SETS.phone.n, kick) : loadFrames(`media/camera/${name}`, SETS[name].n, () => { drawn = -1; kick(); }); }
    set = SETS[name];
    const s = Math.min(W / (set.w * set.fw), H / (set.h * set.fh)), spare = H - set.h * s;
    box = { s, x: (W - set.w * s) / 2, y: spare > 0 ? spare : spare / 2 };
    drawn = -1;
    nle.setProgress(0);
    const seen = within(nle.view);
    slots = nle.vids.map((v) => within(v));
    bars = nle.lanes.map((v) => within(v)).filter((r) => r.x < seen.x + seen.w - 10).map((r) => ({ ...r, w: Math.min(r.w, seen.x + seen.w - r.x) }));
    phoneRect = within(phoneEl);
    shapes?.resize(W, H);
    kick();
  }

  /* ---------- 3D shapes, loaded when the section gets close ---------- */
  let shapes = null;
  function preload() { // camera pictures, then the clips that come after it
    if (wantFrames) return;
    wantFrames = true; layout();
    if (!reduced) frames.ready.then(() => fetchClips(CLIP_SLUGS));
  }
  function prepare() {
    if (near) return;
    near = true; preload(); nle.prime();
    import("./shapes.js").then((m) => { shapes = m.createShapes(shapesEl, { small: W < 900 }); shapes.resize(W, H); kick(); }).catch(() => {});
  }
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { prepare(); o.disconnect(); } }, { rootMargin: "200% 0px" }).observe(section);

  function drawCamera(q) {
    if (!frames) return;
    const want = Math.round(lerp(0.07, 1, q) * (set.n - 1));
    frames.focus?.(want);
    const i = frames.nearest(want);
    if (i < 0 || i === drawn) return;
    drawn = i;
    const k = camEl.width / W;
    g.clearRect(0, 0, camEl.width, camEl.height);
    g.imageSmoothingQuality = "high";
    const f = frames.get(i);
    if (set.px) { // cropped picture: put it back where it sits in the full frame
      const u = (set.w / set.px) * box.s * k;
      g.drawImage(f.im, box.x * k + f.x * u, box.y * k + f.y * u, f.im.width * u, f.im.height * u);
    } else g.drawImage(f, box.x * k, box.y * k, set.w * box.s * k, set.h * box.s * k);
  }

  /* ---------- one frame ---------- */
  let active = -1, reel = -1, heartAt = 0;
  function render(p, t) {
    // 1. camera, then dive into the glass
    const dive = span(T.dive, p), zoom = Math.exp(dive * dive * Math.log(16));
    const lx = box.x + set.lens[0] * box.s, ly = box.y + set.lens[1] * box.s, lr = set.lens[2] * box.s;
    drawCamera(span(T.cam, p));
    show(camEl, dive < 1 ? 1 - ss(0.75, 1, dive) : 0);
    const cx = lerp(lx, W / 2, dive), cy = lerp(ly, H / 2, dive);
    camEl.style.transformOrigin = `${lx}px ${ly}px`;
    camEl.style.transform = `translate(${cx - lx}px, ${cy - ly}px) scale(${zoom})`;

    // 2. clips, first seen through the lens
    const flying = p > T.dive[0] && p < T.land[1] + 0.01;
    show(clipsEl, flying ? ss(0.02, 0.3, dive) : 0);
    if (flying) {
      clipsEl.style.clipPath = dive < 1 ? `circle(${lr * zoom * 0.99}px at ${cx}px ${cy}px)` : "none";
      const f = span(T.fly, p), land = span(T.land, p), unit = Math.min(W, H * 1.5) * (small ? 0.62 : 0.34);
      for (const c of planes) {
        const n = c.i, staying = c.slot >= 0;
        const ang = n * 2.399 + 0.6, depth = staying ? 5.3 + c.slot * 0.3 : 0.95 + n * 0.43;
        const z = depth - f * 4.75; // distance in front of the viewer
        const w = c.v ? unit * 0.56 : unit, h = c.v ? unit : unit * 0.625;
        const persp = 1 / Math.max(0.06, z);
        const rad = staying ? 0.5 + (c.slot % 3) * 0.16 : 0.7 + (n % 3) * 0.12;
        let x = W / 2 + Math.cos(ang) * W * (small ? 0.5 : 0.36) * rad * persp * 1.35, y = H / 2 + Math.sin(ang) * H * 0.42 * rad * persp * 1.35;
        let sx = persp, sy = persp, rot = Math.sin(n * 1.7) * 5 * (1 - f * 0.5), o = z < 0.14 ? 0 : ss(0.1, 0.4, z) * (1 - ss(staying ? 3.2 : 3.4, staying ? 4.4 : 5.2, z));
        if (staying) o *= ss(0.66, 0.84, f); // the edited clips only join once the shoot has gone by
        if (staying && land > 0) {
          const r = slots[c.slot], k = ss(c.slot * 0.045, 0.62 + c.slot * 0.045, land);
          x = lerp(x, r.x + r.w / 2, k); y = lerp(y, r.y + r.h / 2, k) - Math.sin(k * Math.PI) * H * 0.05;
          sx = lerp(sx, r.w / w, k); sy = lerp(sy, r.h / h, k); rot *= 1 - k;
          o = Math.max(o, k) * (1 - ss(0.88, 1, land)) * (r.x > W ? 1 - k : 1);
        }
        const on = o > 0.01;
        c.el.style.visibility = on ? "visible" : "hidden";
        if (on) {
          c.el.style.width = w + "px"; c.el.style.height = h + "px";
          c.el.style.opacity = o; c.el.style.zIndex = Math.round(1000 - z * 100);
          c.el.style.transform = `translate(${x - w / 2}px, ${y - h / 2}px) rotate(${rot}deg) scale(${sx}, ${sy})`;
        }
        playIf(c, on && z < (small ? 1.8 : 2.6) && land < 0.3);
      }
    } else planes.forEach((c) => playIf(c, false));

    // 3. timeline
    const burst = span(T.burst, p), inNle = ss(0.35, 0.8, span(T.land, p)) * (1 - ss(0.12, 0.42, burst));
    show(nleEl, inNle);
    nleEl.style.transform = `scale(${1 + ss(0.1, 0.5, burst) * 0.04})`;
    nle.vids.forEach((v, i) => (v.style.opacity = p < T.land[1] ? ss(0.8, 1, span(T.land, p)) : 1));
    if (inNle > 0) nle.setProgress(span(T.nle, p));
    nle.setLive(inNle > 0.3);

    // 4. shapes
    const gather = span(T.gather, p), shapesOn = p > T.burst[0];
    show(shapesEl, shapesOn ? 1 : 0);
    if (shapesOn && shapes) shapes.draw(reduced ? 0 : t, { burst, gather, from: burstFrom(), phone: phoneRect, focus: small ? { x: W / 2, y: H * 0.5 } : { x: W * 0.6, y: H * 0.46 } });

    // 5. phone
    const ph = ss(0, 0.45, span(T.phone, p)), run = clamp((p - 0.925) / 0.07);
    show(phoneEl, ph);
    phoneEl.style.transform = `translateY(${(1 - ph) * 60}px) scale(${lerp(0.82, 1, ph)}) rotate(${(1 - ph) * -5}deg)`;
    const r = run < 0.36 ? 0 : run < 0.72 ? 1 : 2, seg = [0, 0.36, 0.72];
    const pos = ss(0.3, 0.42, run) + ss(0.66, 0.78, run);
    feed.style.transform = `translateY(${-pos * 100}%)`;
    setReel(ph > 0.4 ? r : -1);
    comments.forEach((c, i) => c.classList.toggle("in", ph > 0.9 && run > 0.05 + i * 0.24));
    like.classList.toggle("on", run > seg[r] + 0.08);
    if (ph > 0.9 && !reduced && t - heartAt > 0.42) { heartAt = t; popHeart(); }

    // text
    const now = ACTIVE.findIndex((x) => p < x);
    if (now !== active) {
      active = now;
      texts.forEach((a, i) => a.classList.toggle("on", i === now));
      steps.forEach((b, i) => b.setAttribute("aria-current", String(i === now)));
      stage.dataset.scene = now;
      onChange?.(now);
    }
  }
  let fromCache = null, fromKey = "";
  function burstFrom() { // the timeline has scrolled by the time it breaks, so read where its clips ended up
    const key = `${W}x${H}`;
    if (fromKey !== key) {
      nle.setProgress(1);
      const a = stage.getBoundingClientRect(), v = nle.view.getBoundingClientRect();
      const list = nle.lanes.map((e) => [e.getBoundingClientRect(), ["title", "vid", "aud", "sfx"].findIndex((k) => e.classList.contains(k))]).map(([r, lane]) => { const x0 = Math.max(r.left, v.left), x1 = Math.min(r.right, v.right); return { x: x0 - a.left, y: r.top - a.top, w: x1 - x0, h: r.height, lane }; }).filter((r) => r.w > 12);
      list.sort((m, n) => (m.x * 7 + m.y * 13) % 97 - (n.x * 7 + n.y * 13) % 97);
      fromCache = list.length ? list : bars; fromKey = key;
    }
    return fromCache;
  }
  function playIf(c, on) {
    if (on && !c.video && !reduced) {
      c.video = document.createElement("video");
      Object.assign(c.video, { muted: true, loop: true, playsInline: true, src: clipSrc(c.slug) });
      c.video.onloadedmetadata = () => { c.video.currentTime = Math.min(c.start, c.video.duration - 0.2); };
      c.video.onplaying = () => c.video.classList.add("on");
      c.el.append(c.video);
    }
    if (!c.video || c.on === on) return;
    c.on = on;
    on ? c.video.play().catch(() => {}) : c.video.pause();
  }
  function setReel(i) {
    if (i === reel) return;
    reel = i;
    feed.querySelectorAll("video").forEach((v, k) => {
      if (k === i) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
    });
  }
  function popHeart() {
    const h = document.createElement("span");
    h.textContent = "♥";
    h.style.cssText = `--x:${Math.round(Math.random() * 46 - 30)}px;--r:${Math.round(Math.random() * 50 - 25)}deg;--s:${0.7 + Math.random() * 0.7}`;
    h.onanimationend = () => h.remove();
    hearts.append(h);
  }

  /* ---------- loop: eases towards the scroll position, rests when nothing moves ---------- */
  let target = 0, p = 0, raf = 0, prev = 0, visible = false;
  function kick() { if (!raf && visible) { prev = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0;
    const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
    p += (target - p) * (reduced ? 1 : 1 - Math.exp(-dt * 11));
    if (Math.abs(target - p) < 0.00004) p = target;
    render(p, now / 1000);
    if (visible && (p !== target || p > T.burst[0])) raf = requestAnimationFrame(loop);
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) kick(); else { cancelAnimationFrame(raf); raf = 0; nle.setLive(false); setReel(-1); planes.forEach((c) => playIf(c, false)); }
  }).observe(stage);
  new ResizeObserver(layout).observe(stage);
  document.fonts?.ready.then(layout);
  layout(); render(0, 0);

  return {
    setProgress(v) { target = v; kick(); },
    steps, jump: JUMP, preload,
    debug(v, t = 2) { target = p = v; prepare(); render(v, t); return { active, loaded: frames ? [...Array(frames.count).keys()].filter((i) => frames.get(i)).length : 0, shapes: !!shapes }; },
  };
}
