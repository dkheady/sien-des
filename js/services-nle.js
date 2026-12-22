// The editing-app scene inside the services scroll. Scrolling moves the playhead:
// V1 holds clips from different projects, V2 holds the stages of an edit.

import { clipSrc } from "./media.js";

const CLIPS = ["wedding", "shenzhen", "kopitan", "hong-kong", "nexliving-marriott", "shuttergoat", "tang-xiao-long", "football-talk"];
const STEPS = [
  { name: "Video Editing", desc: "Your footage or mine. I find the best moments and cut them into something people watch to the end.", tags: ["Selects", "Pacing", "Story"] },
  { name: "Colour", desc: "Every shot graded to match, whether it came from an iPhone or a cinema camera.", tags: ["Grading", "Shot matching"] },
  { name: "Sound", desc: "Music, sound effects and clean voices, mixed so it lands on phone speakers too.", tags: ["Music", "SFX", "Voice clean-up"] },
  { name: "Captions", desc: "Chinese, English or both, styled to fit your brand.", tags: ["CN / EN", "Kinetic text"] },
];
export const CLIP_SLUGS = CLIPS;

const FPS = 25, STEP_SEC = 5, TOTAL = STEPS.length * STEP_SEC, CLIP_SEC = TOTAL / CLIPS.length;
const pad = (n) => String(n).padStart(2, "0");
const tc = (sec) => `01:${pad(Math.floor(sec / 60))}:${pad(Math.floor(sec) % 60)}:${pad(Math.floor((sec % 1) * FPS))}`;
const pct = (sec) => (sec / TOTAL) * 100;

function wave(seed, bars = 160, h = 28) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let d = "";
  for (let i = 0; i < bars; i++) {
    const env = 0.35 + 0.65 * Math.abs(Math.sin(i / 9 + seed));
    const a = Math.max(1, r() * env * h * 0.48);
    d += `M${i * 2 + 1} ${h / 2 - a}V${h / 2 + a}`;
  }
  return `<svg class="wave" viewBox="0 0 ${bars * 2} ${h}" preserveAspectRatio="none"><path d="${d}"/></svg>`;
}

export function initNLE(root, { onChange } = {}) {
  if (!root) return null;
  let ruler = "";
  for (let s = 0; s <= TOTAL; s++) {
    const major = s % STEP_SEC === 0;
    ruler += `<span class="tick ${major ? "major" : ""}" style="left:${pct(s)}%">${major ? `<i>${tc(s)}</i>` : ""}</span>`;
  }
  const v2 = STEPS.map((st, i) => `<div class="clip title" style="left:${pct(i * STEP_SEC)}%;width:${pct(STEP_SEC)}%"><span>T</span>${st.name}</div>`).join("");
  const v1 = CLIPS.map((c, i) => `<div class="clip vid" style="left:${pct(i * CLIP_SEC)}%;width:${pct(CLIP_SEC)}%;--img:url('media/poster/${c}.jpg')"><span>${c}.mp4</span></div>`).join("");
  const a1 = `<div class="clip aud" style="left:0;width:100%"><span>sien_theme_final_v3.wav</span>${wave(11, 480)}</div>`;
  const a2 = CLIPS.map((_, i) => `<div class="clip sfx" style="left:${pct(i * CLIP_SEC + 0.1)}%;width:${pct(1)}%">${wave(i + 3, 24, 20)}</div>`).join("");
  const pool = CLIPS.map((c) => `<div class="pool-item"><img src="media/poster/${c}.jpg" alt="" loading="lazy"><span>${c}.mp4</span></div>`).join("");

  root.innerHTML = `
    <div class="nle-bar">
      <span class="dots"><i></i><i></i><i></i></span>
      <span class="nle-title">sien.des — Final_v9.proj</span>
      <span class="nle-tabs mono"><b>Media</b><b>Cut</b><b class="on">Edit</b><b>Colour</b><b>Audio</b><b>Deliver</b></span>
    </div>
    <div class="nle-main">
      <aside class="nle-pool">
        <p class="pane-h mono">Media Pool <em>${CLIPS.length} clips</em></p>
        <div class="pool-grid">${pool}</div>
      </aside>
      <div class="nle-viewer">
        <div class="viewer-top mono"><span>Timeline 1</span><span data-tc>${tc(0)}</span></div>
        <div class="screen">
          ${CLIPS.map(() => `<img alt="" decoding="async">`).join("")}
          <video muted loop playsinline preload="none"></video>
          <div class="title-card"><span class="mono tc-num">03 / 05</span><h3></h3></div>
          <p class="cap-demo"><b>剪到你想看完</b>Cut so you watch to the end</p>
          <div class="safe"></div><div class="flash"></div>
        </div>
        <div class="transport mono"><span>⏮</span><span>◀</span><span class="play">▶</span><span>▶▶</span><span>⏭</span><span class="tc-big" data-tc>${tc(0)}</span></div>
      </div>
      <aside class="nle-insp">
        <p class="pane-h mono">Inspector</p>
        <div class="insp-body"></div>
      </aside>
    </div>
    <div class="nle-tl">
      <div class="tl-heads mono">
        <div class="h-ruler">${tc(0).slice(0, 8)}</div>
        <div class="h"><b>V2</b>Titles</div><div class="h"><b>V1</b>Footage</div><div class="h"><b>A1</b>Music</div><div class="h"><b>A2</b>SFX</div>
      </div>
      <div class="tl-view">
        <div class="tl-track">
          <div class="ruler mono">${ruler}</div>
          <div class="lane v2">${v2}</div><div class="lane v1">${v1}</div><div class="lane a1">${a1}</div><div class="lane a2">${a2}</div>
        </div>
        <div class="playhead"><i></i></div>
      </div>
    </div>`;

  const q = (s) => root.querySelector(s), qa = (s) => [...root.querySelectorAll(s)];
  const track = q(".tl-track"), playhead = q(".playhead"), video = q("video"), screen = q(".screen"), view = q(".tl-view"), flash = q(".flash"), card = q(".title-card");
  const tcs = qa("[data-tc]"), titles = qa(".clip.title"), vids = qa(".clip.vid"), poolItems = qa(".pool-item");
  let step = -1, clip = -1, live = false, timer = 0;
  // A still of every clip sits behind the video, so the viewer always shows footage while a clip loads.
  const stills = qa(".screen img");
  const prime = () => stills.forEach((im, i) => { if (!im.src) { im.src = `media/poster/${CLIPS[i]}.jpg`; im.decode?.().catch(() => {}); } });
  video.addEventListener("playing", () => video.classList.add("on"));
  function playClip(wait) {
    clearTimeout(timer);
    video.classList.remove("on"); video.pause();
    timer = setTimeout(() => { if (live) { video.src = clipSrc(CLIPS[clip]); video.play().catch(() => {}); } }, wait);
  }

  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  function setStep(i) {
    if (i === step) return;
    step = i;
    const st = STEPS[i];
    titles.forEach((t, k) => t.classList.toggle("sel", k === i));
    q("h3").textContent = st.name;
    screen.dataset.step = i;
    q(".insp-body").innerHTML = `
      <div class="field"><label class="mono">Clip</label><p class="clipname">${st.name}</p></div>
      <div class="field"><label class="mono">Description</label><p>${st.desc}</p></div>
      <div class="field"><label class="mono">Includes</label><ul>${st.tags.map((x) => `<li>${x}</li>`).join("")}</ul></div>
      <div class="field sliders"><label class="mono">Adjust</label>
        ${[["Cut", 0], ["Saturation", 1], ["Volume", 2], ["Captions", 3]].map(([n, k]) => `<div class="sl"><span>${n}</span><i style="--v:${k < i ? 0.8 : k === i ? 0.62 : 0.12}"></i></div>`).join("")}
      </div>`;
    restart(card, "in");
    if (live) onChange?.(i);
  }
  function setClip(i) {
    if (i === clip) return;
    clip = i;
    vids.forEach((t, k) => t.classList.toggle("sel", k === i));
    poolItems.forEach((t, k) => t.classList.toggle("sel", k === i));
    stills.forEach((im, k) => im.classList.toggle("on", k === i));
    if (live) playClip(120); // skip clips that are only being scrolled past
    restart(flash, "go");
  }
  function setProgress(p) {
    const sec = Math.min(TOTAL - 0.001, Math.max(0, p * TOTAL));
    setStep(Math.floor(sec / STEP_SEC));
    setClip(Math.floor(sec / CLIP_SEC));
    screen.style.setProperty("--grade", Math.min(1, Math.max(0, (sec - STEP_SEC) / (STEP_SEC * 0.6))));
    tcs.forEach((e) => (e.textContent = tc(sec)));
    // keep the playhead around 40% of the view while the track slides under it
    const vw = view.clientWidth, tw = track.offsetWidth, x = (sec / TOTAL) * tw;
    const shift = Math.min(Math.max(0, x - vw * 0.4), Math.max(0, tw - vw));
    track.style.transform = `translateX(${-shift}px)`;
    playhead.style.transform = `translateX(${x - shift}px)`;
  }
  function setLive(on) { // only decode video while this scene is showing
    if (on === live) return;
    live = on;
    if (on) { prime(); playClip(0); } else { clearTimeout(timer); video.pause(); }
  }
  setProgress(0);
  return { root, prime, setProgress, setLive, vids, titles, lanes: qa(".clip"), view };
}
