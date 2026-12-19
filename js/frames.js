// Pre-rendered image sequences, packed as JSON ({ frameIndex: base64 webp }).
// Pack "a" holds every 8th frame so scrubbing works early; pack "b" fills in the rest.

export function loadFrames(base, count, onFrame) {
  const frames = Array(count).fill(null);
  let dead = false;
  const ready = (async () => {
    for (const pack of ["a", "b"]) {
      let data;
      try { data = await (await fetch(`${base}-${pack}.json`)).json(); } catch (e) { continue; }
      if (dead) return;
      await Promise.all(Object.entries(data).map(([i, b64]) => new Promise((ok) => {
        const im = new Image();
        im.onload = () => { frames[i] = im; onFrame?.(+i); ok(); };
        im.onerror = ok;
        im.src = "data:image/webp;base64," + b64;
      })));
      if (dead) return;
    }
  })();
  return {
    ready,
    nearest(i) { // closest frame that has loaded, or -1
      for (let d = 0; d < count; d++) { if (frames[i - d]) return i - d; if (frames[i + d]) return i + d; }
      return -1;
    },
    get: (i) => frames[i],
    count,
    drop() { dead = true; frames.fill(null); },
  };
}
