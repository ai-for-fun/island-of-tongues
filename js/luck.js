(() => {
  const T = globalThis.T;
  const { W, H } = T.LAND;
  T.LIVES = 20;
  T.OFTEN = 17;

  // The same land and the same first words, with other luck.
  T.live = (world, n) => T.makeWorld(world.seed, world.edits, n, world.land);

  T.neighbours = (land) => {
    const own = new Int16Array(W * H).fill(-1), met = new Map();
    for (let i = 0; i < own.length; i++) {
      let least = T.RANGE;
      if (land.h[i] > 0) land.fields.forEach((f, v) => { if (f && f[i] < least) { least = f[i]; own[i] = v; } });
    }
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
      const a = own[y * W + x];
      for (const b of [own[y * W + x + 1], own[(y + 1) * W + x]]) {
        if (a < 0 || b < 0 || a === b) continue;
        const k = Math.min(a, b) * 1000 + Math.max(a, b);
        met.set(k, (met.get(k) || 0) + 1);
      }
    }
    return [...met].filter(([, n]) => n > 1).map(([k]) => [Math.floor(k / 1000), k % 1000]);
  };

  T.tongues = (world) => world.lang.map((x) => x[T.GEN]);
  T.parted = (lives, a, b) => lives.reduce((n, L) => n + (L[a] >= 0 && L[b] >= 0 && L[a] !== L[b]), 0);
  T.joined = (lives, a, b) => lives.reduce((n, L) => n + (L[a] >= 0 && L[a] === L[b]), 0);
})();
