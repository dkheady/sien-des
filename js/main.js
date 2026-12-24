import { animate, inView, stagger } from "motion";
import Lenis from "lenis";
import { projects, CREDIT_LABEL, WHATSAPP, WHATSAPP_TEXT } from "./projects.js";
import { sfx } from "./sfx.js";
import { isPhone as isMobile, loopSrc } from "./media.js";
import { initJourney } from "./journey.js";
import { initFaqArt } from "./faq.js";
import { initFooterShader } from "./footer-shader.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reduced) document.documentElement.classList.add("reduced");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => 1 - Math.pow(1 - t, 3);

/* ---------- WhatsApp links ---------- */
const waUrl = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(WHATSAPP_TEXT)}`;
document.querySelectorAll(".wa-link").forEach((a) => {
  a.href = waUrl;
  a.target = "_blank";
  a.rel = "noopener";
});

/* ---------- Smooth scroll ---------- */
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  document.querySelectorAll('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length < 2 && id !== "#") return;
      const el = id === "#top" || id === "#" ? 0 : document.querySelector(id);
      if (el === null) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: 0, duration: 1.4 });
    })
  );
}

/* ---------- Sound ---------- */
const soundBtn = document.getElementById("soundToggle");
soundBtn.setAttribute("aria-pressed", String(sfx.on));
soundBtn.addEventListener("click", () => {
  const on = sfx.toggle();
  soundBtn.setAttribute("aria-pressed", String(on));
});
function bindSfx(root = document) {
  root.querySelectorAll("[data-sfx]").forEach((el) => {
    if (el.__sfx) return;
    el.__sfx = true;
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") sfx.hover(); });
    el.addEventListener("click", () => sfx.click());
  });
}

/* ---------- Hero intro ---------- */
const words = document.querySelectorAll(".hero-title .word, .hero-title .pill");
if (!reduced) {
  words.forEach((w) => { w.style.opacity = 0; w.style.transform = "translateY(0.35em)"; });
  animate(words, { opacity: [0, 1], transform: ["translateY(0.35em)", "translateY(0em)"] },
    { delay: stagger(0.07, { startDelay: 0.15 }), duration: 0.9, ease: [0.2, 0.7, 0.2, 1] });
}
requestAnimationFrame(() => document.body.classList.add("loaded"));

/* ---------- Generic reveals ---------- */
if (!reduced) {
  inView(".reveal", (el) => {
    animate(el, { opacity: [0, 1], transform: ["translateY(24px)", "translateY(0px)"] },
      { duration: 0.9, ease: [0.2, 0.7, 0.2, 1] });
  }, { margin: "0px 0px -10% 0px" });
}

/* ---------- Scrub text ---------- */
const scrub = document.getElementById("scrub");
scrub.innerHTML = scrub.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
const scrubWords = [...scrub.querySelectorAll(".w")];

/* ---------- Work grid ---------- */
const featuredEl = document.getElementById("featured");
const archiveEl = document.getElementById("archive");
const filtersEl = document.getElementById("filters");

function poster(p) {
  return p.youtube && !p.preview ? `https://i.ytimg.com/vi/${p.youtube}/maxresdefault.jpg` : `media/poster/${p.slug}.jpg`;
}
function cardHTML(p) {
  const loop = p.youtube && !p.preview ? "" : `<video muted loop playsinline preload="none" data-src="${loopSrc(p.slug)}"></video>`;
  return `
    <article class="card ${p.vertical ? "v" : "h"}" data-slug="${p.slug}" data-credit="${p.credit}${p.also ? " " + p.also : ""}" data-sfx tabindex="0" role="button" aria-label="Play ${p.title}">
      <div class="media">
        <img src="${poster(p)}" alt="" loading="lazy" />
        ${loop}
        <div class="tags"><span class="tag ${p.credit}">${CREDIT_LABEL[p.credit]}</span></div>
        ${p.also ? `<div class="tags also"><span class="tag ${p.also}">${CREDIT_LABEL[p.also]}</span></div>` : ""}
        <span class="play">▶</span>
      </div>
      <div class="info"><h4>${p.title}</h4><p>${p.type}</p></div>
    </article>`;
}
const featured = projects.filter((p) => p.featured).sort((a, b) => a.featured - b.featured);
const rest = projects.filter((p) => !p.featured);
featuredEl.innerHTML = featured.map(cardHTML).join("");
archiveEl.innerHTML = rest.map(cardHTML).join("");

const filterDefs = [["all", "All"], ["both", "Shot & edited"], ["iphone", "Shot on iPhone"], ["edit", "Edited"], ["motion", "Motion graphics"], ["uni", "Uni project"]];
filtersEl.innerHTML = filterDefs.map(([k, l], i) => {
  const n = k === "all" ? rest.length : rest.filter((p) => p.credit === k || p.also === k).length;
  return n ? `<button class="filter" role="tab" data-f="${k}" aria-selected="${i === 0}" data-sfx>${l}<sup>${n}</sup></button>` : "";
}).join("");
filtersEl.addEventListener("click", (e) => {
  const b = e.target.closest(".filter");
  if (!b) return;
  filtersEl.querySelectorAll(".filter").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
  const f = b.dataset.f;
  const shown = [];
  archiveEl.querySelectorAll(".card").forEach((c) => {
    const on = f === "all" || c.dataset.credit.split(" ").includes(f);
    c.classList.toggle("hide", !on);
    if (on) shown.push(c);
  });
  if (!reduced) animate(shown, { opacity: [0, 1], transform: ["translateY(16px)", "translateY(0)"] }, { delay: stagger(0.04), duration: 0.5 });
});

// hover / in-view preview loops. On phones they wait until scrolling settles, two at most.
const inSight = new Map(); // card -> { play, stop }
let settleTimer = 0;
function settle() {
  if (lb.open) return;
  const off = (c) => { const r = c.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - innerHeight / 2); };
  [...inSight.keys()].sort((a, b) => off(a) - off(b)).forEach((c, i) => {
    const on = c.classList.contains("playing");
    if (i < 2) { if (!on) inSight.get(c).play(); } else inSight.get(c).stop();
  });
}
const settleSoon = () => { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 250); };
if (isMobile) addEventListener("scroll", settleSoon, { passive: true });
document.querySelectorAll(".card").forEach((card) => {
  const v = card.querySelector("video");
  if (!v) return;
  const play = () => {
    if (!v.src) v.src = v.dataset.src;
    v.play().then(() => card.classList.add("playing")).catch(() => {});
  };
  const stop = () => { v.pause(); card.classList.remove("playing"); };
  if (isMobile) {
    inView(card, () => { inSight.set(card, { play, stop }); settleSoon(); return () => { inSight.delete(card); stop(); }; }, { amount: 0.6 });
  } else {
    card.addEventListener("mouseenter", play);
    card.addEventListener("mouseleave", stop);
  }
});
// showreels only play while they are on screen
const reelView = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) =>
  isIntersecting && !lb.open ? v.play().catch(() => {}) : v.pause()));
const reels = document.querySelectorAll("video[autoplay]");
reels.forEach((v) => reelView.observe(v));
// a showreel without a source yet (phones) loads as you scroll towards it
const reelLoad = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
  if (!isIntersecting) return;
  reelLoad.unobserve(v);
  v.src = v.dataset.src;
}), { rootMargin: "100% 0px" });
const watchReels = () => reels.forEach((v) => { if (!v.getAttribute("src")) reelLoad.observe(v); });
scrollY > 0 ? watchReels() : addEventListener("scroll", watchReels, { once: true, passive: true });

if (!reduced) {
  document.querySelectorAll(".card").forEach((c) => (c.style.opacity = 0));
  inView(".card", (el) => {
    animate(el, { opacity: [0, 1], transform: ["translateY(40px)", "translateY(0px)"] }, { duration: 0.9, ease: [0.2, 0.7, 0.2, 1] });
  }, { margin: "0px 0px -8% 0px" });
}

/* ---------- Lightbox ---------- */
const lb = document.getElementById("lightbox");
const lbBody = document.getElementById("lbBody");
const lbMeta = document.getElementById("lbMeta");
function openProject(slug) {
  const p = projects.find((x) => x.slug === slug);
  if (!p) return;
  lbBody.innerHTML = p.youtube
    ? `<iframe src="https://www.youtube-nocookie.com/embed/${p.youtube}?autoplay=1&rel=0" title="${p.title}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`
    : `<video src="media/full/${p.slug}.mp4" poster="${poster(p)}" controls autoplay playsinline></video>`;
  lbMeta.innerHTML = `<h4>${p.title}</h4><p>${p.type} · ${CREDIT_LABEL[p.credit]}${p.also ? " · " + CREDIT_LABEL[p.also] : ""}</p>`;
  lb.showModal();
  document.querySelectorAll(".card.playing video").forEach((v) => v.pause()); // leave the device free for the full video
  reels.forEach((v) => v.pause());
  lenis?.stop();
}
function closeLb() { lb.close(); }
lb.addEventListener("close", () => {
  lbBody.innerHTML = "";
  if (isMobile) document.querySelectorAll(".card.playing video").forEach((v) => v.play().catch(() => {}));
  reels.forEach((v) => { reelView.unobserve(v); reelView.observe(v); }); // resumes the ones on screen
  lenis?.start();
});
document.getElementById("lbClose").addEventListener("click", closeLb);
lb.addEventListener("click", (e) => { if (e.target === lb || e.target === lbBody) closeLb(); });
document.addEventListener("click", (e) => {
  const c = e.target.closest(".card");
  if (c) openProject(c.dataset.slug);
});
document.addEventListener("keydown", (e) => {
  const c = e.target.closest?.(".card");
  if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openProject(c.dataset.slug); }
});

/* ---------- FAQ smooth open ---------- */
const faqArt = initFaqArt(document.getElementById("faqList"), { reduced });
window.__faq = faqArt;
document.querySelectorAll(".faq-list details").forEach((d, i) => {
  let closing = false;
  const s = d.querySelector("summary");
  const body = d.querySelector("div");
  s.addEventListener("click", (e) => {
    if (reduced) return;
    e.preventDefault();
    if (closing) return;
    if (d.open) {
      closing = true;
      faqArt[i]?.close();
      animate(body, { height: [body.offsetHeight + "px", "0px"], opacity: [1, 0] }, { duration: 0.5, ease: [0.6, 0, 0.2, 1] })
        .then(() => { closing = false; d.open = false; body.style.height = ""; body.style.opacity = ""; });
    } else {
      d.open = true;
      faqArt[i]?.open();
      const h = body.offsetHeight;
      animate(body, { height: ["0px", h + "px"], opacity: [0, 1] }, { duration: 0.5, ease: [0.6, 0, 0.2, 1] })
        .then(() => { body.style.height = ""; });
    }
  });
});

/* ---------- Scroll-driven sections ---------- */
const nav = document.querySelector(".nav");
const darkSections = [...document.querySelectorAll(".dark")];
const gap = document.getElementById("gap");
const gapFrame = document.getElementById("gapFrame");
const gapWords = document.querySelector(".gap-words");
const gwL = document.querySelector(".gw-l");
const gwR = document.querySelector(".gw-r");
const gapCaption = document.querySelector(".gap-caption");
const statement = document.querySelector(".statement");
const services = document.getElementById("services");
const grain = document.querySelector(".grain");
let lastY = 0, lastWord = -1, laidOut = false;
const journey = initJourney(services, { reduced, onChange: () => { if (scrollY > 0) sfx.tick(1); } });
journey.steps.forEach((b, i) =>
  b.addEventListener("click", () => {
    const y = scrollY + services.getBoundingClientRect().top + (services.offsetHeight - innerHeight) * journey.jump[i];
    lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y });
  })
);
// phones: start fetching the services pictures at the first scroll, so they are there on arrival
if (isMobile) scrollY > 0 ? journey.preload() : addEventListener("scroll", journey.preload, { once: true, passive: true });
window.__journey = journey;function progress(el) {
  const r = el.getBoundingClientRect();
  return clamp(-r.top / (el.offsetHeight - innerHeight));
}

function onScroll() {
  const y = scrollY;
  const vh = innerHeight;
  // nav
  nav.classList.toggle("scrolled", y > 40);
  nav.classList.toggle("hide", y > lastY && y > 600 && !lb.open);
  lastY = y;
  const navMid = 30;
  nav.classList.toggle("on-dark", darkSections.some((s) => { const r = s.getBoundingClientRect(); return r.top <= navMid && r.bottom >= navMid; }));

  // statement scrub
  const sr = statement.getBoundingClientRect();
  const sp = clamp((vh * 0.85 - sr.top) / (sr.height * 0.9));
  const lit = Math.floor(sp * scrubWords.length);
  if (lit !== lastWord) {
    scrubWords.forEach((w, i) => (w.style.opacity = i < lit ? 1 : 0.18));
    if (lit > lastWord && lit % 4 === 0) sfx.tick(0.25);
    lastWord = lit;
  }

  // services journey
  journey.setProgress(progress(services));
  const sv = services.getBoundingClientRect();
  grain.style.display = isMobile && sv.top <= 0 && sv.bottom >= vh ? "none" : ""; // invisible on black, but costly to blend

  // gap: full-bleed reel zooms out into a framed card, words slide in
  const gr = gap.getBoundingClientRect();
  if (laidOut && (gr.top > vh * 1.5 || gr.bottom < -vh * 0.5)) return;
  laidOut = true;
  const gp = ease(clamp(progress(gap) / 0.75));
  const vw = innerWidth;
  const mobile = vw <= 900;
  // Same space on both sides of the footage, and the whole line centred on the page.
  const space = mobile ? 22 : vw * 0.03;
  let targetW = Math.min(vw * 0.22, 440), targetH = targetW * (9 / 16), dx = 0, dy = 0;
  if (mobile) {
    const top = 70, bottom = vh * 0.07 + gapCaption.offsetHeight + 20; // room for the menu and the caption
    targetH = Math.min(vw * 0.5 * (16 / 9), vh - top - bottom - 2 * (gwL.offsetHeight + space));
    targetW = targetH * (9 / 16);
    dy = (top - bottom) / 2;
  } else dx = (gwL.offsetWidth - gwR.offsetWidth) / 2;
  gapWords.style.gap = (mobile ? targetH : targetW) + 2 * space + "px";
  gapFrame.style.width = lerp(vw, targetW, gp) + "px";
  gapFrame.style.height = lerp(vh, targetH, gp) + "px";
  gapFrame.style.transform = `translate(calc(-50% + ${dx * gp}px), calc(-50% + ${dy * gp}px))`;
  gapFrame.style.borderRadius = lerp(0, 18, gp) + "px";
  const wo = clamp((gp - 0.35) / 0.5);
  if (mobile) {
    gwL.style.transform = `translateY(calc(${dy}px + .015em + ${lerp(-40, 0, wo)}vh))`;
    gwR.style.transform = `translateY(calc(${dy}px + .015em + ${lerp(40, 0, wo)}vh))`;
  } else {
    gwL.style.transform = `translateX(${lerp(-60, 0, wo)}vw)`;
    gwR.style.transform = `translateX(${lerp(60, 0, wo)}vw)`;
  }
  gwL.style.opacity = gwR.style.opacity = wo;
  gapCaption.style.opacity = clamp((gp - 0.85) / 0.15);
}
if (reduced) {
  scrubWords.forEach((w) => (w.style.opacity = 1));
}
(lenis ? (f) => lenis.on("scroll", f) : (f) => addEventListener("scroll", f, { passive: true }))(onScroll);
addEventListener("resize", () => { laidOut = false; onScroll(); });
onScroll();

/* ---------- Footer ---------- */
initFooterShader(document.getElementById("footCanvas"), { reduced });
document.getElementById("year").textContent = new Date().getFullYear();
const clock = document.getElementById("clock");
const tick = () => {
  clock.textContent = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kuala_Lumpur", hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short" }).format(new Date()) + " (GMT+8)";
};
tick(); setInterval(tick, 1000);

/* CTA title */
if (!reduced) {
  inView(".cta-title", (el) => {
    animate(el.children, { opacity: [0, 1], transform: ["translateY(60%)", "translateY(0%)"] }, { delay: stagger(0.12), duration: 1, ease: [0.2, 0.7, 0.2, 1] });
  });
}

bindSfx();
