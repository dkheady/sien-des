// Phones get lighter preview clips (media/loop-m, 480p). Bigger screens use the 720p ones in media/loop.
export const isPhone = matchMedia("(max-width: 900px)").matches;
export const loopSrc = (slug) => `media/${isPhone ? "loop-m" : "loop"}/${slug}.mp4`;
