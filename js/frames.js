// Pre-rendered image sequences, packed as JSON ({ frameIndex: base64 webp }).
// Pack "a" holds every 8th frame so scrubbing works early; pack "b" fills in the rest.

// Phones: many small cropped pictures ([x, y, base64 webp]), unpacked ahead of the scroll so drawing never waits.
// Packs b, c and d fill in the rest, first part of the scroll first. Pack "a" (every 8th) stays unpacked, so a fast flick always has something close. Call focus(i) as you move.
const unpack = (blob) => window.createImageBitmap ? createImageBitmap(blob) : new Promise((ok, no) => {
  const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = URL.createObjectURL(blob);
});
export function streamFrames(base, count, onFrame, { ahead = 14, behind = 4, atOnce = 3 } = {}) {
  const packed = Array(count).fill(null), open = Array(count).fill(null), keep = new Set(), busy = new Set();
  let dead = false, at = 0, dir = 1;
  const wanted = (i) => { const d = (i - at) * dir; return !dead && (keep.has(i) || (d <= ahead && d >= -behind)); };
  function fill() {
    open.forEach((f, i) => { if (f && !wanted(i)) { f.im.close?.(); open[i] = null; } });
    const order = [];
    for (let d = 0; d <= ahead; d++) { order.push(at + d * dir); if (d && d <= behind) order.push(at - d * dir); }
    for (const i of [...order, ...keep]) {
      if (busy.size >= atOnce) return;
      if (!packed[i] || open[i] || busy.has(i)) continue;
      const { x, y, blob } = packed[i];
      busy.add(i);
      unpack(blob).then((im) => {
        if (wanted(i)) { open[i] = { im, x, y }; onFrame?.(i); } else im.close?.();
      }).catch(() => { packed[i] = null; }).finally(() => { busy.delete(i); fill(); });
    }
  }
  const ready = (async () => {
    for (const pack of ["a", "b", "c", "d"]) {
      if (dead) return;
      let data;
      try { data = await (await fetch(`${base}-${pack}.json`)).json(); } catch (e) { continue; }
      for (const [i, [x, y, b64]] of Object.entries(data)) {
        if (dead) return;
        try { packed[i] = { x, y, blob: await (await fetch("data:image/webp;base64," + b64)).blob() }; } catch (e) { continue; }
        if (pack === "a") keep.add(+i);
      }
      fill();
    }
  })();
  return {
    ready,
    focus(i) { if (i !== at) { dir = i > at ? 1 : -1; at = i; fill(); } },
    nearest(i) {
      for (let d = 0; d < count; d++) { if (open[i - d]) return i - d; if (open[i + d]) return i + d; }
      return -1;
    },
    get: (i) => open[i],
    count,
    drop() { dead = true; packed.fill(null); fill(); },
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
