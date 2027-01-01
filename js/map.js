(() => {
  const T = globalThis.T;
  const { W, H } = T.LAND;
  const NONE = 255, SEA = 254, GRASP = [240, 140, 60], SAND = [238, 224, 180];
  const NS = 'http://www.w3.org/2000/svg';

  T.PALETTE = ['#f2a7b5', '#f0c24b', '#b9a3e3', '#c3d67a', '#f08c5a', '#8ca9ee', '#8ed3a5', '#e37fb8', '#f5e6b0', '#cf9478', '#e0695f', '#d6c4f5', '#a9b96a', '#f7a73e', '#ffd3bf', '#b8d4f2', '#d9d6c8', '#c98bd0'];
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const far = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot((p[0] - q[0]) * 0.8, p[1] - q[1], (p[2] - q[2]) * 0.6); };
  T.colorsOf = (world) => {
    const out = [];
    for (const l of world.langs) {
      if (l.parent < 0) { out.push(T.PALETTE[1]); continue; }
      const alive = world.langs.filter((o) => o.id < l.id && (o.died < 0 || o.died + 6 > l.born));
      const free = T.PALETTE.filter((c) => !alive.some((o) => out[o.id] === c));
      const mine = [];
      for (let v = 0; v < world.N; v++) if (world.lang[v][l.born] === l.id) mine.push(v);
      const around = new Set([l.parent]);
      for (const v of mine) for (const u of world.near[v].slice(0, 8)) if (world.lang[u][l.born] >= 0 && world.lang[u][l.born] !== l.id) around.add(world.lang[u][l.born]);
      const close = [...around].filter((o) => out[o]).map((o) => out[o]);
      const score = (c) => Math.min(...close.map((o) => far(c, o)), 400) - T.PALETTE.indexOf(c) * 3;
      out.push((free.length ? free : T.PALETTE).slice().sort((a, b) => score(b) - score(a))[0]);
    }
    return out;
  };

  T.MapView = (box, hooks) => {
    const canvas = box.querySelector('canvas'), svg = box.querySelector('svg');
    const ctx = canvas.getContext('2d');
    let world, S = 0, w = 0, h = 0, img, buf, owner, tone, coast, contour, edges, colors, now, goal, raf = 0, last = {}, stroke = null, tool = 'look';

    const build = () => {
      const css = box.clientWidth || 600, dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      S = hooks.scale || Math.max(5, Math.min(12, Math.round((css * dpr) / W)));
      w = W * S; h = H * S;
      canvas.width = w; canvas.height = h;
      img = ctx.createImageData(w, h);
      buf = new Uint32Array(img.data.buffer);
      owner = new Uint8Array(w * h); tone = new Uint8Array(w * h);
      const hh = world.land.h, { fields, lonely } = world.land;
      const own = new Uint8Array(W * H).fill(NONE), light = new Float32Array(W * H);
      for (let i = 0; i < own.length; i++) {
        let best = Infinity;
        for (let v = 0; v < world.N; v++) if (fields[v] && fields[v][i] < best) { best = fields[v][i]; own[i] = v; }
        const x = i % W, y = (i / W) | 0;
        const at = (a, b) => Math.max(-0.1, hh[Math.max(0, Math.min(H - 1, b)) * W + Math.max(0, Math.min(W - 1, a))]);
        light[i] = at(x + 1, y + 1) - at(x - 1, y - 1) + 0.6 * (at(x, y + 1) - at(x, y - 1)) + 0.6 * (at(x + 1, y) - at(x - 1, y));
      }
      const level = new Int8Array(w * h);
      for (let py = 0; py < h; py++) {
        const gy = Math.max(0, Math.min(H - 1.001, (py + 0.5) / S - 0.5)), y0 = gy | 0, fy = gy - y0;
        for (let px = 0; px < w; px++) {
          const gx = Math.max(0, Math.min(W - 1.001, (px + 0.5) / S - 0.5)), x0 = gx | 0, fx = gx - x0;
          const a = y0 * W + x0, b = a + 1, c = a + W, d = c + 1, i = py * w + px;
          const wa = (1 - fx) * (1 - fy), wb = fx * (1 - fy), wc = (1 - fx) * fy, wd = fx * fy;
          const z = hh[a] * wa + hh[b] * wb + hh[c] * wc + hh[d] * wd;
          if (z <= 0) { owner[i] = SEA; tone[i] = z > -0.1 ? 0 : z > -0.24 ? 1 : 2; level[i] = -1; continue; }
          let o = own[a];
          if (own[b] !== o || own[c] !== o || own[d] !== o) {
            let best = Infinity;
            o = NONE;
            const far = (q) => Math.min(q, 400);
            if (far(lonely[a]) * wa + far(lonely[b]) * wb + far(lonely[c]) * wc + far(lonely[d]) * wd <= T.RANGE) for (const v of [own[a], own[b], own[c], own[d]]) {
              if (v === NONE) continue;
              const f = fields[v], q = Math.min(f[a], 90) * wa + Math.min(f[b], 90) * wb + Math.min(f[c], 90) * wc + Math.min(f[d], 90) * wd;
              if (q < best) { best = q; o = v; }
            }
          }
          owner[i] = o;
          const s = light[a] * wa + light[b] * wb + light[c] * wc + light[d] * wd;
          const alt = z < 0.42 ? 0 : z < 0.6 ? 1 : z < 0.8 ? 2 : z < 0.98 ? 3 : 4;
          tone[i] = alt * 4 + (s > 0.2 ? 3 : s > 0.07 ? 2 : s < -0.1 ? 0 : 1);
          level[i] = Math.min(9, (z / 0.14) | 0);
        }
      }
      coast = []; contour = []; edges = [];
      const near = Math.max(1, Math.round(S / 5));
      for (let y = near; y < h - near; y++) for (let x = near; x < w - near; x++) {
        const i = y * w + x, o = owner[i];
        if (o === SEA) continue;
        if (owner[i - 1] === SEA || owner[i + 1] === SEA || owner[i - w] === SEA || owner[i + w] === SEA) { coast.push(i); continue; }
        if (level[i] !== level[i + 1] || level[i] !== level[i + w]) contour.push(i);
        for (const j of [i + near, i - near, i + near * w, i - near * w]) if (owner[j] !== o && owner[j] !== SEA) { edges.push(i, o, owner[j]); break; }
      }
    };

    const pack = (r, g, b) => (255 << 24) | (Math.max(0, Math.min(255, b)) << 16) | (Math.max(0, Math.min(255, g)) << 8) | Math.max(0, Math.min(255, r));
    const LIGHT = [1.09, 1, 0.9, 0.79], ROCK = [0, 0.2, 0.44, 0.7, 0.9];

    const paint = () => {
      const { theme, wave, gen } = last;
      const lut = new Uint32Array(256 * 32);
      const inside = (v) => wave && v < world.N && wave.reached[v] >= 0 && wave.reached[v] <= gen;
      const dim = theme.dark ? 0.84 : 1;
      const cell = (o, base) => {
        for (let t = 0; t < 20; t++) {
          const k = LIGHT[t & 3], a = ROCK[t >> 2], rock = t >> 2 === 4 ? theme.snow : theme.rock;
          lut[o * 32 + t] = pack(...base.map((c, n) => Math.round((c * (1 - a) + rock[n] * a) * k * dim)));
        }
      };
      for (let v = 0; v < world.N; v++) {
        let base = [now[v * 3], now[v * 3 + 1], now[v * 3 + 2]];
        if (wave && !inside(v)) base = base.map((c, n) => c * 0.35 + theme.empty[n] * 0.65);
        cell(v, base);
      }
      cell(NONE, theme.empty);
      theme.sea.forEach((c, t) => { lut[SEA * 32 + t] = pack(...c); });
      for (let i = 0; i < buf.length; i++) buf[i] = lut[owner[i] * 32 + tone[i]];
      const shade = (i, k, c) => {
        const q = buf[i], r = q & 255, g = (q >> 8) & 255, b = (q >> 16) & 255;
        buf[i] = pack(Math.round(r + (c[0] - r) * k), Math.round(g + (c[1] - g) * k), Math.round(b + (c[2] - b) * k));
      };
      for (const i of contour) shade(i, 0.16, theme.ink);
      const L = (last.as || world).lang;
      if (last.borders) {
        const often = [];
        for (let e = 0; e < edges.length; e += 3) often.push([edges[e], edges[e + 1] < world.N && edges[e + 2] < world.N ? last.borders(edges[e + 1], edges[e + 2]) : 0]);
        for (const [i, f] of often) shade(i, 0.06 + f * 0.5, theme.ink);
        for (const [least, r, k, c] of [[0.6, Math.round(S / 9), 0.7, theme.ink], [0.85, Math.max(1, Math.round(S / 3.5)), 0.9, theme.red]]) for (const [i, f] of often) {
          if (f < least || (least < 0.85 && f >= 0.85)) continue;
          for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1 && owner[i + y * w + x] !== SEA) shade(i + y * w + x, k, c);
        }
      } else for (let e = 0; e < edges.length; e += 3) {
        const a = edges[e + 1], b = edges[e + 2];
        const la = a < world.N ? L[a][gen] : -1, lb = b < world.N ? L[b][gen] : -1;
        if (wave && inside(a) !== inside(b)) shade(edges[e], 0.95, theme.red);
        else if (la !== lb) shade(edges[e], 0.62, theme.ink);
      }
      for (const i of coast) shade(i, 0.8, theme.ink);
      ctx.putImageData(img, 0, 0);
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgb(${theme.river})`;
      for (const line of world.land.rivers) for (let n = 1; n < line.length; n++) {
        const a = line[n - 1], b = line[n], p = line[n - 2] || a;
        ctx.lineWidth = Math.min(1, 0.16 + Math.sqrt(a[2]) * 0.024) * S * 0.62;
        ctx.beginPath();
        ctx.moveTo(((p[0] + a[0]) / 2 + 0.5) * S, ((p[1] + a[1]) / 2 + 0.5) * S);
        ctx.quadraticCurveTo((a[0] + 0.5) * S, (a[1] + 0.5) * S, ((a[0] + b[0]) / 2 + 0.5) * S, ((a[1] + b[1]) / 2 + 0.5) * S);
        ctx.stroke();
      }
    };

    const tick = () => {
      raf = 0;
      let left = 0;
      for (let i = 0; i < now.length; i++) { const d = goal[i] - now[i]; if (Math.abs(d) > 1.5) { now[i] += d * 0.3; left++; } else now[i] = goal[i]; }
      paint();
      if (left) raf = requestAnimationFrame(tick);
    };

    const el = (name, attrs, text) => {
      const e = document.createElementNS(NS, name);
      for (const k in attrs) e.setAttribute(k, attrs[k]);
      if (text !== undefined) e.textContent = text;
      return e;
    };
    const ruler = document.createElement('canvas').getContext('2d');

    const labels = () => {
      const { gen, said, tag, mode, village, road } = last, src = last.as || world;
      const cw = box.clientWidth, k = cw / W, size = cw > 760 ? 17 : cw > 520 ? 15 : 12.5;
      svg.setAttribute('viewBox', `0 0 ${cw} ${H * k}`);
      svg.replaceChildren();
      const taken = [], count = new Map(), list = [];
      for (let v = 0; v < world.N; v++) {
        if (!src.lex[v][gen]) continue;
        const l = src.lang[v][gen], n = count.get(l) || 0;
        count.set(l, n + 1);
        list.push({ v, l, rank: v === village ? -2 : road?.some((s) => s.v === v) ? -1 : n });
      }
      list.sort((a, b) => a.rank - b.rank || a.v - b.v);
      const hits = (r) => r[0] < 2 || r[2] > cw - 2 || taken.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
      for (const { v } of list) { const p = world.land.villages[v], x = (p.x + 0.5) * k, y = (p.y + 0.5) * k; taken.push([x - 4, y - 4, x + 4, y + 4]); }
      const boat = world.landing;
      const g0 = el('g', { class: 'boat', transform: `translate(${boat.x * k} ${boat.y * k}) scale(${Math.max(0.6, k / 6.4)})` });
      g0.append(el('path', { d: 'M-15 3H15L10 11H-10Z' }), el('path', { d: 'M-1 0V-19L-12 0Z' }), el('path', { d: 'M2 0V-15L11 0Z' }));
      svg.append(g0);
      const bs = Math.max(0.6, k / 6.4);
      taken.push([boat.x * k - 17 * bs, boat.y * k - 21 * bs, boat.x * k + 17 * bs, boat.y * k + 13 * bs]);
      for (const cls of road ? ['road under', 'road'] : []) for (let i = 1; i < road.length; i++) {
        const [a, b] = [road[i - 1], road[i]].map((s) => world.land.villages[s.v]);
        svg.append(el('path', { class: cls + (road[i].ok ? '' : ' lost'), d: `M${(a.x + 0.5) * k} ${(a.y + 0.5) * k}L${(b.x + 0.5) * k} ${(b.y + 0.5) * k}` }));
      }
      for (const { v } of list) {
        const p = world.land.villages[v], x = (p.x + 0.5) * k, y = (p.y + 0.5) * k, me = v === village;
        const heard = said(v), text = tag ? tag(v) : heard ? T.write(heard, mode) : '';
        const fs = me ? size * 1.3 : size;
        ruler.font = `${me ? 700 : 400} ${fs}px "Gentium Plus", serif`;
        const tw = ruler.measureText(text).width, up = fs * 0.36;
        const spots = [[x + 7, y + up, 'start'], [x - 7, y + up, 'end'], [x, y - 8, 'middle'], [x, y + fs + 3, 'middle']];
        let done = false;
        for (const [tx, ty, anchor] of text ? spots : []) {
          const left = anchor === 'start' ? tx : anchor === 'end' ? tx - tw : tx - tw / 2;
          const air = cw > 520 ? 2 : 5, r = [left - air, ty - fs * 0.76, left + tw + air, ty + fs * 0.24];
          if (hits(r)) continue;
          taken.push(r);
          svg.append(el('text', { x: tx, y: ty, 'text-anchor': anchor, 'font-size': fs, class: me ? 'me' : '' }, text));
          done = true;
          break;
        }
        svg.append(el('circle', { cx: x, cy: y, r: me ? 6 : done ? 3.2 : 2.4, class: me ? 'me' : '' }));
      }
      if (stroke) drawStroke(k);
    };
    const drawStroke = (k) => {
      svg.querySelector('.stroke')?.remove();
      const g = el('g', { class: 'stroke ' + (stroke.kind > 0 ? 'up' : 'down') });
      for (const [x, y] of stroke.points) g.append(el('path', { transform: `translate(${(x + 0.5) * k} ${(y + 0.5) * k}) scale(${k / 6})`, d: stroke.kind > 0 ? 'M-17 11L0 -15L17 11Z' : 'M-19 0Q-9 -9 0 0T19 0' }));
      svg.append(g);
    };

    const cellAt = (e) => {
      const r = box.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W - 0.5, ((e.clientY - r.top) / r.height) * H - 0.5];
    };
    const addPoint = (e) => {
      const [x, y] = cellAt(e).map(Math.round);
      if (x < 1 || y < 1 || x > W - 2 || y > H - 2) return;
      const p = stroke.points.at(-1);
      if (p && Math.hypot(p[0] - x, p[1] - y) < 3) return;
      if (stroke.points.length < 60) stroke.points.push([x, y]);
      drawStroke(box.clientWidth / W);
    };
    box.addEventListener('pointerdown', (e) => {
      if (tool === 'look' || e.button) return;
      e.preventDefault();
      stroke = { kind: tool === 'raise' ? 1 : -1, points: [] };
      box.setPointerCapture(e.pointerId);
      addPoint(e);
    });
    box.addEventListener('pointermove', (e) => { if (stroke) addPoint(e); });
    const finish = () => {
      if (!stroke) return;
      const s = stroke;
      stroke = null;
      if (s.points.length) hooks.edit(s.points.map(([x, y]) => [x, y, s.kind]));
    };
    box.addEventListener('pointerup', finish);
    box.addEventListener('pointercancel', () => { stroke = null; svg.querySelector('.stroke')?.remove(); });
    box.addEventListener('click', (e) => {
      if (tool !== 'look') return;
      const [x, y] = cellAt(e);
      let best = -1, d = 6 ** 2;
      world.land.villages.forEach((p, v) => { const q = (p.x - x) ** 2 + (p.y - y) ** 2; if (world.lex[v][last.gen] && q < d) { d = q; best = v; } });
      if (best < 0) {
        const o = owner[Math.max(0, Math.min(h - 1, Math.round((y + 0.5) * S))) * w + Math.max(0, Math.min(w - 1, Math.round((x + 0.5) * S)))];
        if (o < world.N && world.lex[o][last.gen]) best = o;
      }
      if (best >= 0) hooks.pick(best);
    });

    const findLanding = () => {
      const p = world.land.villages[0], { h: z } = world.land;
      let best = { x: p.x, y: p.y, d: Infinity };
      for (let y = 4; y < H - 4; y++) for (let x = 5; x < W - 5; x++) {
        if (z[y * W + x] > -0.12 || z[y * W + x + 3] > 0 || z[y * W + x - 3] > 0 || z[(y - 3) * W + x] > 0 || z[(y + 2) * W + x] > 0) continue;
        const d = (x - p.x) ** 2 + (y - p.y) ** 2;
        if (d < best.d) best = { x, y, d };
      }
      world.landing = best;
    };

    return {
      setWorld(next) {
        world = next;
        colors = world.colors.map(rgb);
        findLanding();
        build();
        now = null;
      },
      resize() { if (world && Math.abs(Math.max(5, Math.min(12, Math.round((box.clientWidth * Math.min(2, globalThis.devicePixelRatio || 1)) / W))) - S) >= 1) build(); },
      setTool(t) { tool = t; box.dataset.tool = t; },
      draw(view) {
        last = view;
        goal = new Float32Array(world.N * 3);
        const src = view.as || world, hue = view.as ? view.as.colors.map(rgb) : colors;
        for (let v = 0; v < world.N; v++) { const l = src.lang[v][view.gen]; goal.set(view.know ? GRASP.map((c, n) => view.theme.empty[n] + (c - view.theme.empty[n]) * view.know[v] ** 1.6) : view.borders ? SAND : l < 0 ? view.theme.empty : hue[l], v * 3); }
        const jump = !now || view.still;
        if (jump) now = goal.slice();
        if (svg) labels();
        if (jump) { cancelAnimationFrame(raf); raf = 0; paint(); } else if (!raf) raf = requestAnimationFrame(tick);
      },
    };
  };
})();
