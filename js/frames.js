// Pre-rendered image sequences, packed as JSON ({ frameIndex: base64 webp }).
// Pack "a" holds every 8th frame so scrubbing works early; pack "b" fills in the rest.

// Same thing for phones: decodes off the main thread and keeps only the frames around the
// current one in memory, so scrubbing never waits for a picture to unpack. Call focus(i) as you move.
export function streamFrames(base, count, onFrame, reach = 4) {
  if (!window.createImageBitmap) return loadFrames(base, count, onFrame);
  const blobs = Array(count).fill(null), maps = Array(count).fill(null), busy = new Set();
  let dead = false, at = 0;
  const wanted = (i) => !dead && Math.abs(i - at) <= reach;
  function fill() {
    maps.forEach((m, i) => { if (m && !wanted(i)) { m.close(); maps[i] = null; } });
    for (let d = 0; d <= reach; d++) for (const i of d ? [at - d, at + d] : [at]) {
      if (!blobs[i] || maps[i] || busy.has(i)) continue;
      busy.add(i);
      createImageBitmap(blobs[i]).then((m) => {
        if (wanted(i)) { maps[i] = m; onFrame?.(i); } else m.close();
      }).catch(() => {}).finally(() => busy.delete(i));
    }
  }
  const ready = (async () => {
    for (const pack of ["a", "b"]) {
      let data;
      try { data = await (await fetch(`${base}-${pack}.json`)).json(); } catch (e) { continue; }
      if (dead) return;
      for (const [i, b64] of Object.entries(data)) {
        try { blobs[i] = await (await fetch("data:image/webp;base64," + b64)).blob(); } catch (e) {}
      }
      if (dead) return;
      fill();
    }
  })();
  return {
    ready,
    focus(i) { if (i !== at) { at = i; fill(); } },
    nearest(i) {
      for (let d = 0; d < count; d++) { if (maps[i - d]) return i - d; if (maps[i + d]) return i + d; }
      return -1;
    },
    get: (i) => maps[i],
    count,
    drop() { dead = true; blobs.fill(null); fill(); },
  };
}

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
