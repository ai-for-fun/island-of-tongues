(() => {
  const T = globalThis.T;
  const W = 132, H = 88;
  T.LAND = { W, H };
  T.RANGE = 56;

  const noise = (seed) => {
    const cache = new Map();
    const at = (x, y) => {
      const k = x * 4099 + y;
      let v = cache.get(k);
      if (v === undefined) cache.set(k, (v = T.hash(seed, x, y)));
      return v;
    };
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
      const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
      const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
  };

  class Heap {
    constructor() { this.k = []; this.v = []; }
    push(key, val) {
      const { k, v } = this;
      let i = k.length;
      k.push(key); v.push(val);
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (k[p] <= key) break;
        k[i] = k[p]; v[i] = v[p]; i = p;
      }
      k[i] = key; v[i] = val;
    }
    pop() {
      const { k, v } = this, top = v[0];
      this.key = k[0];
      const key = k.pop(), val = v.pop(), n = k.length;
      if (n) {
        let i = 0;
        for (;;) {
          let c = 2 * i + 1;
          if (c >= n) break;
          if (c + 1 < n && k[c + 1] < k[c]) c++;
          if (k[c] >= key) break;
          k[i] = k[c]; v[i] = v[c]; i = c;
        }
        k[i] = key; v[i] = val;
      }
      return top;
    }
    get size() { return this.k.length; }
  }

  const baseHeight = (seed) => {
    const r = T.rng(seed, 'shape');
    const n1 = noise(seed + ':a'), n2 = noise(seed + ':b'), n3 = noise(seed + ':c'), n4 = noise(seed + ':d');
    const tilt = r() * Math.PI, ca = Math.cos(tilt), sa = Math.sin(tilt);
    const bite = [0, 1].map(() => { const a = r() * 6.283; return [0.5 + Math.cos(a) * 0.4, 0.5 + Math.sin(a) * 0.38, 0.1 + r() * 0.1]; });
    const h = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / (W - 1), v = y / (H - 1);
      const wx = u + (n3(u * 5, v * 3.4) - 0.5) * 0.22, wy = v + (n3(u * 5 + 40, v * 3.4) - 0.5) * 0.26;
      const dx = (wx - 0.5) / 0.47, dy = (wy - 0.5) / 0.44;
      const d = Math.pow(Math.abs(dx), 2.3) + Math.pow(Math.abs(dy), 2.3);
      let b = 0;
      for (const [bx, by, br] of bite) b += 0.75 * Math.exp(-((wx - bx) ** 2 * 1.6 + (wy - by) ** 2) / (br * br));
      const px = (wx * 1.5) * ca - wy * sa, py = (wx * 1.5) * sa + wy * ca;
      const ridge = 1 - Math.abs(2 * n1(px * 2.6 + 7, py * 5.2 + 3) - 1);
      const ridge2 = 1 - Math.abs(2 * n2(px * 6 + 11, py * 4 + 5) - 1);
      const fine = n4(u * 22, v * 15) * 0.6 + n4(u * 44 + 9, v * 30 + 9) * 0.4;
      h[y * W + x] = 0.62 - d * 0.72 - b + Math.pow(ridge, 3) * 0.62 + Math.pow(ridge2, 4) * 0.22 + (n2(u * 7, v * 5) - 0.5) * 0.3 + (fine - 0.5) * 0.16;
      const edge = Math.min(x, W - 1 - x, y, H - 1 - y);
      const shore = 9 + 9 * n3(u * 9 + 80, v * 6 + 80);
      if (edge < shore) h[y * W + x] -= ((shore - edge) / shore) ** 1.5 * 1.7;
    }
    const sorted = Float32Array.from(h).sort();
    const sea = sorted[Math.floor(sorted.length * 0.52)], top = sorted[Math.floor(sorted.length * 0.997)];
    for (let i = 0; i < h.length; i++) h[i] = (h[i] - sea) / (top - sea);
    return h;
  };

  T.applyEdits = (base, edits) => {
    const h = Float32Array.from(base);
    for (const [ex, ey, kind] of edits) {
      const R = kind > 0 ? 3.4 : 3.8;
      for (let y = Math.max(0, Math.floor(ey - R * 2)); y < Math.min(H, ey + R * 2); y++) for (let x = Math.max(0, Math.floor(ex - R * 2)); x < Math.min(W, ex + R * 2); x++) {
        const g = Math.exp(-((x - ex) ** 2 + (y - ey) ** 2) / (R * R * 0.55)), i = y * W + x;
        if (kind > 0) h[i] = Math.max(h[i], h[i] + (1.02 + 0.12 * T.hash('peak', x, y) - h[i]) * g);
        else h[i] = Math.min(h[i], h[i] + (-0.3 - h[i]) * Math.min(1, g * 1.15));
      }
    }
    return h;
  };

  const N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

  const stepCost = (h) => {
    if (h > 0) return h < 0.32 ? 1 : 1 + 15 * ((h - 0.32) / 0.5) ** 1.5;
    return h > -0.35 ? 1.5 : 1.5 + 5 * (-0.35 - h);
  };
  const DX = N8.map((q) => q[0]), DY = N8.map((q) => q[1]), LEN = N8.map((q) => q[2] * 0.5);
  const heapK = new Float64Array(W * H * 8), heapV = new Int32Array(W * H * 8);
  const reach = (h, cost, starts, limit) => {
    const dist = new Float32Array(W * H).fill(Infinity);
    let n = 0;
    for (const s of starts) { dist[s] = 0; heapK[n] = 0; heapV[n++] = s; }
    while (n) {
      const d = heapK[0], i = heapV[0];
      n--;
      if (n) {
        const k = heapK[n], v = heapV[n];
        let p = 0;
        for (;;) {
          let c = 2 * p + 1;
          if (c >= n) break;
          if (c + 1 < n && heapK[c + 1] < heapK[c]) c++;
          if (heapK[c] >= k) break;
          heapK[p] = heapK[c]; heapV[p] = heapV[c]; p = c;
        }
        heapK[p] = k; heapV[p] = v;
      }
      if (d > dist[i] + 1e-4) continue;
      const x = i % W, y = (i / W) | 0;
      for (let q = 0; q < 8; q++) {
        const nx = x + DX[q], ny = y + DY[q];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        const nd = d + LEN[q] * (cost[i] + cost[j]) + (h[i] > 0 !== h[j] > 0 ? 5 : 0);
        if (nd < dist[j] - 1e-4 && nd <= limit) {
          dist[j] = nd;
          let c = n++;
          while (c > 0) {
            const p = (c - 1) >> 1;
            if (heapK[p] <= nd) break;
            heapK[c] = heapK[p]; heapV[c] = heapV[p]; c = p;
          }
          heapK[c] = nd; heapV[c] = j;
        }
      }
    }
    return dist;
  };

  const rivers = (h, seed) => {
    const fill = Float32Array.from(h), down = new Int32Array(W * H).fill(-1), done = new Uint8Array(W * H);
    const q = new Heap(), order = [];
    for (let i = 0; i < h.length; i++) if (h[i] <= 0) { done[i] = 1; q.push(h[i], i); }
    while (q.size) {
      const i = q.pop();
      order.push(i);
      const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of N8) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (done[j]) continue;
        done[j] = 1;
        fill[j] = Math.max(h[j], fill[i] + 1e-4);
        down[j] = i;
        q.push(fill[j], j);
      }
    }
    const flow = new Float32Array(W * H);
    for (let n = order.length - 1; n >= 0; n--) {
      const i = order[n];
      if (h[i] <= 0) continue;
      flow[i] += 1 + Math.max(0, h[i]) * 1.5;
      if (down[i] >= 0) flow[down[i]] += flow[i];
    }
    const lines = [], used = new Uint8Array(W * H), min = 62;
    const heads = [];
    for (let i = 0; i < h.length; i++) {
      if (h[i] <= 0 || flow[i] < min) continue;
      const x = i % W, y = (i / W) | 0;
      let source = true;
      for (const [dx, dy] of N8) { const j = (y + dy) * W + x + dx; if (down[j] === i && flow[j] >= min) source = false; }
      if (source) heads.push(i);
    }
    heads.sort((a, b) => h[b] - h[a]);
    for (const s of heads) {
      const line = [];
      let i = s;
      while (i >= 0) {
        line.push([i % W, (i / W) | 0, flow[i]]);
        if (h[i] <= 0 || (used[i] && line.length > 1)) break;
        used[i] = 1;
        i = down[i];
      }
      if (line.length > 5) lines.push(line);
    }
    return { lines, flow };
  };

  T.makeLand = (seed, edits = []) => {
    const base = baseHeight(seed);
    const baseFlow = rivers(base, seed).flow;
    const r = T.rng(seed, 'villages');
    const spots = [];
    for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
      const i = y * W + x;
      if (base[i] < 0.03 || base[i] > 0.4) continue;
      let shore = 0;
      for (const [dx, dy] of N8) if (base[(y + dy * 2) * W + x + dx * 2] <= 0) shore = 1;
      spots.push([r() - shore * 0.35 - Math.min(0.4, baseFlow[i] / 220), x, y]);
    }
    spots.sort((a, b) => a[0] - b[0]);
    const villages = [];
    for (const [, x, y] of spots) {
      if (villages.length >= 42) break;
      if (villages.every((v) => (v.x - x) ** 2 + ((v.y - y) * 1.15) ** 2 > 74)) villages.push({ x, y });
    }
    const coastal = villages.filter((v) => { for (let a = 0; a < 12; a++) { const x = Math.round(v.x + Math.cos(a * 0.5236) * 3.5), y = Math.round(v.y + Math.sin(a * 0.5236) * 3.5); if (base[y * W + x] <= 0) return true; } return false; });
    const land0 = (coastal.length ? coastal : villages).slice().sort((a, b) => T.hash(seed, 'landing', a.x, a.y) - T.hash(seed, 'landing', b.x, b.y))[0];
    villages.splice(villages.indexOf(land0), 1);
    villages.unshift(land0);

    const h = edits.length ? T.applyEdits(base, edits) : base;
    if (edits.length) for (let y = land0.y - 3; y <= land0.y + 3; y++) for (let x = land0.x - 3; x <= land0.x + 3; x++) h[y * W + x] = Math.max(h[y * W + x], base[y * W + x]);
    villages.forEach((v, i) => { v.i = i; v.cell = v.y * W + v.x; v.drowned = h[v.cell] <= 0; });
    const cost = Float32Array.from(h, stepCost);
    const fields = villages.map((v) => (v.drowned ? null : reach(h, cost, [v.cell], T.RANGE)));
    const lonely = reach(h, cost, villages.filter((v) => !v.drowned).map((v) => v.cell), Infinity);
    const D = villages.map((a) => villages.map((b) => (a === b ? 0 : a.drowned || b.drowned ? Infinity : fields[a.i][b.cell])));
    return { seed, edits, h, villages, fields, lonely, D, rivers: rivers(h, seed).lines };
  };
})();
