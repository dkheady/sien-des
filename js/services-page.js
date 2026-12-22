// Services page. Edit the lists below to change what it shows.
import { WHATSAPP } from "./projects.js";
import { sfx } from "./sfx.js";
import { isPhone, loopSrc } from "./media.js";

// every film that can be played on this page: [title, details, YouTube id if it is not in media/full]
const FILMS = {
  "carte-setia-fontaines": ["Carte Kitchen, Setia Fontaines", "Home tour · Shot on iPhone & edited"],
  "carte-eco-horizon": ["Carte Kitchen, Eco Horizon", "Home tour · Shot on iPhone & edited"],
  "hong-kong": ["Hong Kong", "Travel reel · Shot on iPhone & edited"],
  shenzhen: ["Shenzhen", "China travel film · Shot on iPhone & edited"],
  "nexliving-marriott": ["Nexliving × Marriott", "Luxury residence film · Shot on iPhone & edited"],
  wedding: ["Wedding", "Wedding film · Shot & edited by me", "VEC22HfHwJc"],
  kopitan: ["Kopitan Classic", "F&B commercial · Edited by me"],
  "pc-clips": ["Tech Motion Graphic", "YouTube motion graphics"],
};
const IPHONE = ["carte-eco-horizon", "nexliving-marriott", "hong-kong", "shenzhen"];

const PICK = [
  ["I have an event, a home or a place to show", "iPhone shoot", "#iphone"],
  ["I'm planning a wedding or a bigger film", "Camera shoot", "#camera"],
  ["I already have the footage", "Editing", "#edit"],
  ["I need text and graphics that move", "Motion graphics", "#motion"],
];

const SERVICES = [
  { id: "camera", name: "Camera shoot", film: "wedding", wa: "a camera shoot", text: "I film it on camera and edit it too, so one person looks after your video from start to finish.", good: "Weddings, brand stories and bigger events", get: "A finished film, graded, with sound and captions" },
  { id: "edit", name: "Editing", film: "kopitan", wa: "video editing", text: "Send me your raw clips and a reference you like. I find the best moments and cut them into something people watch to the end.", good: "Property tours, food promos, podcasts and social clips", get: "Cut, colour, sound and captions in Chinese, English or both" },
  { id: "motion", name: "Motion graphics", film: "pc-clips", wa: "motion graphics", text: "Moving titles, text and graphics, for when words and shapes explain it better than footage.", good: "Ads, YouTube videos and announcements", get: "An animated video, or titles to add to one you have" },
];

const $ = (s) => document.querySelector(s);
const film = (slug, cls = "") => `
  <button class="film ${cls}" data-film="${slug}" data-sfx aria-label="Play ${FILMS[slug][0]}">
    <video muted loop playsinline preload="none" poster="media/poster/${slug}.jpg" data-src="${loopSrc(slug)}"></video>
    <span class="sp-play">▶</span><span class="film-name">${FILMS[slug][0]}</span>
  </button>`;

$("#pick").innerHTML = PICK.map(([need, name, to]) => `<li><a href="${to}" data-sfx><span>${need}</span><b>${name} <i>↓</i></b></a></li>`).join("");
$("#films").innerHTML = IPHONE.map((s) => film(s)).join("");
$("#services").innerHTML = SERVICES.map((s) => `
  <article class="svc" id="${s.id}">
    ${film(s.film)}
    <div>
      <h3>${s.name}</h3>
      <p>${s.text}</p>
      <dl><dt>Good for</dt><dd>${s.good}</dd><dt>You get</dt><dd>${s.get}</dd></dl>
      <a class="btn sp-btn" data-wa="${s.wa}" href="#" data-sfx>Ask about ${s.wa} <span class="arrow">↗</span></a>
    </div>
  </article>`).join("");

document.querySelectorAll("[data-wa]").forEach((a) => {
  a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hi sien.des! I'm interested in ${a.dataset.wa}.`)}`;
  a.target = "_blank"; a.rel = "noopener";
});
document.querySelectorAll("[data-sfx]").forEach((el) => {
  el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") sfx.hover(); });
  el.addEventListener("click", () => sfx.click());
});

// previews only play while they are on screen
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
    if (!isIntersecting) return v.pause();
    if (!v.src) v.src = isPhone ? v.dataset.src.replace("media/loop/", "media/loop-m/") : v.dataset.src;
    v.play().catch(() => {});
  }), { threshold: 0.35 });
  document.querySelectorAll("video[data-src]").forEach((v) => io.observe(v));
}

const lb = $("#lightbox"), body = $("#lbBody");
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-film]");
  if (!b) return;
  const slug = b.dataset.film, [name, info, youtube] = FILMS[slug];
  body.innerHTML = youtube
    ? `<iframe src="https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&rel=0" title="${name}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`
    : `<video src="media/full/${slug}.mp4" poster="media/poster/${slug}.jpg" controls autoplay playsinline></video>`;
  $("#lbMeta").innerHTML = `<h4>${name}</h4><p>${info}</p>`;
  lb.showModal();
});
$("#lbClose").addEventListener("click", () => lb.close());
lb.addEventListener("click", (e) => { if (e.target === lb || e.target === body) lb.close(); });
lb.addEventListener("close", () => { body.innerHTML = ""; });

const nav = $(".nav");
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 40), { passive: true });
$("#year").textContent = new Date().getFullYear();
