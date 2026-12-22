// Phones get lighter preview clips (media/loop-m, 480p). Bigger screens use the 720p ones in media/loop.
export const isPhone = matchMedia("(max-width: 900px)").matches;
export const loopSrc = (slug) => `media/${isPhone ? "loop-m" : "loop"}/${slug}.mp4`;

// Phones fetch the services clips ahead of time, so they are there the moment they are needed.
const ready = {};
export const clipSrc = (slug) => ready[slug] || loopSrc(slug);
export async function fetchClips(slugs) {
  if (!isPhone) return;
  for (const s of slugs) {
    if (ready[s]) continue;
    try { const r = await fetch(loopSrc(s)); if (r.ok) ready[s] = URL.createObjectURL(await r.blob()); } catch (e) {}
  }
}
