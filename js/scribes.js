(() => {
  const T = globalThis.T = globalThis.T || {};
  const COPIES = 80, SPAN = 25;
  const HANDS = {
    stone: { name: 'Stone', how: 'cut with a chisel', soft: 0, shake: 0.006, joins: 0.3, aim: 3.6 },
    clay: { name: 'Clay', how: 'pressed with a reed', soft: 0, shake: 0.005, joins: 0.1, aim: 4 },
    leaf: { name: 'Palm leaf', how: 'scratched with a needle', soft: 0.02, shake: 0.007, joins: 1.4, aim: 3.8 },
    brush: { name: 'Brush', how: 'painted with a soft brush', soft: 0.008, shake: 0.006, joins: 0.5, aim: 4.8 },
    pen: { name: 'Pen', how: 'written fast with a pen', soft: 0.018, shake: 0.008, joins: 3, aim: 3.4 },
  };
  const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  const dice = (text) => {
    let a = 2166136261;
    for (const ch of text) a = Math.imul(a ^ ch.charCodeAt(0), 16777619);
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const long = (p) => p.slice(1).reduce((n, q, i) => n + far(p[i], q), 0);
  const heading = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const bend = (p, i) => wrap(heading(p[i], p[i + 1]) - heading(p[i - 1], p[i]));
  const turning = (p) => p.slice(1, -1).reduce((n, q, i) => n + Math.abs(bend(p, i + 1)), 0);
  const cost = (p) => 1 + (0.35 * turning(p)) / (Math.PI / 2);
  const total = (sign) => sign.reduce((n, p) => n + cost(p), 0);
  const middle = (p) => mix(p[0], p.at(-1), 0.5);
  const closed = (p) => p.length > 3 && long(p) > 0.4 && far(p[0], p.at(-1)) < 0.09;

  const off = (q, a, b) => {
    const l = far(a, b);
    return l < 1e-6 ? far(q, a) : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / l;
  };
  const nearLine = (q, a, b) => {
    const l = far(a, b) ** 2 || 1, t = ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / l;
    return far(q, mix(a, b, Math.max(0, Math.min(1, t))));
  };
  const spare = (p, eps) => {
    if (p.length < 3) return p;
    let at = 0, most = 0;
    for (let i = 1; i < p.length - 1; i++) { const d = off(p[i], p[0], p.at(-1)); if (d > most) { most = d; at = i; } }
    return most <= eps ? [p[0], p.at(-1)] : [...spare(p.slice(0, at + 1), eps).slice(0, -1), ...spare(p.slice(at), eps)];
  };
  const even = (p, gap) => {
    const all = long(p), n = Math.max(2, Math.round(all / gap)), out = [p[0]];
    let i = 0, gone = 0;
    for (let k = 1; k < n; k++) {
      const want = (all * k) / n;
      while (i < p.length - 2 && gone + far(p[i], p[i + 1]) < want) { gone += far(p[i], p[i + 1]); i++; }
      out.push(mix(p[i], p[i + 1], Math.min(1, (want - gone) / (far(p[i], p[i + 1]) || 1))));
    }
    return [...out, p.at(-1)];
  };
  const crop = (p, share, hand) => {
    const q = even(p, 0.04), kept = q.slice(0, Math.max(2, Math.ceil(q.length * share)));
    return hand.soft ? kept : spare(kept, 0.02);
  };
  const box = (sign) => {
    const x = sign.flat().map((q) => q[0]), y = sign.flat().map((q) => q[1]);
    return { l: Math.min(...x), r: Math.max(...x), t: Math.min(...y), b: Math.max(...y) };
  };
  const fit = (sign, press) => {
    const { l, r, t, b } = box(sign), w = r - l, h = b - t;
    let sx = 1 / Math.max(w, h, 0.01), sy = sx;
    if (press && w > 0.2 && h > 0.2) {
      if (w > h * 1.05) { sx *= 1 - press; sy *= 1 + press; }
      if (h > w * 1.5) sx *= 1 + press;
    }
    return sign.map((p) => p.map((q) => [0.5 + (q[0] - (l + r) / 2) * sx, 0.5 + (q[1] - (t + b) / 2) * sy]));
  };

  T.packSign = (raw) => {
    const lines = raw.map((p) => (p.length > 1 ? p : [p[0], [p[0][0] + 0.5, p[0][1] + 0.5]]));
    const signs = fit(lines).slice(0, 40).map((p) => spare(p, 0.012));
    return signs.map((p) => p.map((q) => CODE[Math.round(q[0] * 63)] + CODE[Math.round(q[1] * 63)]).join('')).join('.');
  };
  T.openSign = (text) => {
    if (!/^[\w-]+(\.[\w-]+)*$/.test(text) || text.length > 6000) return null;
    const sign = text.split('.').map((part) => (part.match(/../g) || []).map((two) => [CODE.indexOf(two[0]) / 63, CODE.indexOf(two[1]) / 63]));
    if (sign.some((p) => !p.length)) return null;
    return sign.map((p) => (p.length > 1 && long(p) > 0.03 ? p : [p[0], [p[0][0] + 0.03, p[0][1] + 0.03]]));
  };

  // A link that shows neither the drawing nor its name to somebody who reads it.
  const sum = (list) => list.reduce((n, v) => (n * 31 + v + 7) % 65521, 1);
  const veil = (list, salt, way) => { const r = dice(`veil${salt}`); return list.map((v) => (v + way * Math.floor(r() * 64) + 64) % 64); };
  T.hideSign = (kind, turn, text) => {
    const list = [kind, turn >> 6, turn & 63];
    for (const part of text.split('.')) {
      let n = part.length / 2;
      for (; n >= 63; n -= 63) list.push(63);
      list.push(n, ...[...part].map((ch) => CODE.indexOf(ch)));
    }
    const check = sum(list), salt = check % 64;
    return CODE[salt] + veil(list, salt, 1).map((v) => CODE[v]).join('') + CODE[Math.floor(check / 64) % 52];
  };
  T.findSign = (hidden) => {
    if (!/^[\w-]{8,7000}$/.test(hidden)) return null;
    const all = [...hidden].map((ch) => CODE.indexOf(ch)), salt = all[0], list = veil(all.slice(1, -1), salt, -1), check = sum(list);
    if (check % 64 !== salt || Math.floor(check / 64) % 52 !== all.at(-1)) return null;
    const parts = [];
    for (let i = 3; i < list.length;) {
      let n = 0;
      while (list[i] === 63) { n += 63; i++; }
      n += list[i++];
      parts.push(list.slice(i, i + n * 2).map((v) => CODE[v]).join(''));
      i += n * 2;
    }
    return { kind: list[0], turn: list[1] * 64 + list[2], text: parts.join('.') };
  };

  const twins = (sign) => {
    let best = null;
    const flat = (p) => turning(p) < 1.1;
    const alike = (a, b) => {
      const turn = Math.abs(wrap(2 * (heading(a[0], a.at(-1)) - heading(b[0], b.at(-1))))) / 2, share = long(a) / long(b);
      return flat(a) && flat(b) && turn < 0.45 && share > 0.5 && share < 2;
    };
    sign.forEach((a, i) => sign.forEach((b, j) => {
      if (j <= i || !alike(a, b)) return;
      const d = far(middle(a), middle(b));
      if (d < 0.5 && (!best || d < best.d)) best = { i, j, d, n: sign.filter((c) => c === a || alike(a, c)).length };
    }));
    return best;
  };
  const meeting = (sign) => {
    let best = null;
    sign.forEach((a, i) => sign.forEach((b, j) => {
      if (i >= j) return;
      for (const [fa, fb] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
        const p = fa ? a : [...a].reverse(), q = fb ? b : [...b].reverse(), d = far(p.at(-1), q[0]);
        if (d < 0.24 && (!best || d < best.d)) best = { i, j, d, p, q };
      }
    }));
    return best;
  };
  const without = (sign, ...gone) => sign.filter((p, i) => !gone.includes(i));

  const changes = (sign, hand) => {
    const out = [], sizes = sign.map(long), small = sizes.indexOf(Math.min(...sizes));
    if (sign.length > 2) {
      out.push({ w: sizes[small] < 0.2 ? 3 : 1.2, note: sizes[small] < 0.12 ? 'A dot is left out.' : 'A short line is left out. Nobody misses it.', make: () => without(sign, small) });
    }
    const pair = twins(sign);
    if (pair) {
      const { i, j, n } = pair, a = sign[i], b = Math.cos(heading(a[0], a.at(-1)) - heading(sign[j][0], sign[j].at(-1))) < 0 ? [...sign[j]].reverse() : sign[j];
      const one = even(a, long(a) / 6).map((q, k, all) => mix(q, even(b, long(b) / 6)[k] || b.at(-1), 0.5));
      const word = COUNT[n] || 'many';
      out.push({ w: 2.4, note: `${word[0].toUpperCase() + word.slice(1)} lines side by side become ${COUNT[n - 1] || 'fewer'}.`, make: () => [...without(sign, i, j), one] });
    }
    const meet = meeting(sign);
    if (meet) {
      const { i, j, p, q } = meet, mid = mix(p.at(-1), q[0], 0.5);
      out.push({ w: hand.joins, note: 'Two strokes become one. The hand is not lifted any more.', make: () => [...without(sign, i, j), [...p.slice(0, -1), mid, ...q.slice(1)]] });
    }
    sign.forEach((p, i) => {
      const t = turning(p);
      if (closed(p) && hand.soft && t > 4) out.push({ w: 0.7, note: 'The ring is not closed any more. That saves a moment.', make: () => sign.map((q, k) => (k === i ? crop(q, 0.84, hand) : q)) });
      else if (t > 5 && !closed(p)) out.push({ w: t > 9 ? 2 : 0.5,note: 'A long line stops earlier.', make: () => sign.map((q, k) => (k === i ? crop(q, t > 14 ? 0.55 : 0.78, hand) : q)) });
    });
    return out;
  };

  const drift = (sign, hand, r) => {
    const g = () => (r() + r() + r() - 1.5) * hand.shake * 2;
    return sign.map((p) => {
      const [x, y, a, b, c, d, grow] = [g(), g(), g(), g(), g(), g(), 1 + g()], m = middle(p), n = p.length - 1;
      return p.map((q, i) => {
        const s = Math.sin((Math.PI * i) / n), z = Math.sin((2 * Math.PI * i) / n);
        return [m[0] + (q[0] - m[0]) * grow + x + a * s + c * z, m[1] + (q[1] - m[1]) * grow + y + b * s + d * z];
      });
    });
  };
  const smooth = (sign, k) => sign.map((p) => p.map((q, i) => (i && i < p.length - 1 ? mix(q, mix(p[i - 1], p[i + 1], 0.5), k * 2) : q)));
  const straighten = (sign, eps) => sign.map((p) => {
    if (p.length < 3) return p;
    let at = 0, least = Infinity;
    for (let i = 1; i < p.length - 1; i++) { const d = Math.min(off(p[i], p[i - 1], p[i + 1]), Math.min(far(p[i], p[i - 1]), far(p[i], p[i + 1])) * 0.75); if (d < least) { least = d; at = i; } }
    if (least > eps) return p;
    return p.filter((q, i) => i !== at);
  });
  const square = (sign, step) => sign.map((p) => {
    const move = p.map(() => [0, 0]);
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1], m = mix(a, b, 0.5), now = heading(a, b), by = (Math.round(now / (Math.PI / 4)) * (Math.PI / 4) - now) * step;
      for (const [k, q] of [[i, a], [i + 1, b]]) {
        const x = q[0] - m[0], y = q[1] - m[1];
        move[k][0] += x * Math.cos(by) - y * Math.sin(by) - x;
        move[k][1] += x * Math.sin(by) + y * Math.cos(by) - y;
      }
    }
    return p.map((q, i) => [q[0] + move[i][0], q[1] + move[i][1]]);
  });
  const curl = (sign, sides) => sign.map((p, i) => {
    const t = turning(p), a = p[0], b = p.at(-1), l = far(a, b), n = p.length - 1;
    if (t < 2.6 && l > 0.12) {
      const side = sides[i % sides.length] * 0.011, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
      const lean = Math.sign(p.reduce((s, q) => s + (q[0] - a[0]) * nx + (q[1] - a[1]) * ny, 0)) || 1, way = t > 0.3 ? lean * 0.011 : side;
      return p.map((q, k) => { const s = Math.sin((Math.PI * k) / n) * way; return [q[0] + nx * s, q[1] + ny * s]; });
    }
    if (t > 3.6 && t < 7.5 && l > 0.02) return p.map((q, k) => mix(q, mix(a, b, 0.5), 0.07 * Math.abs(1 - (2 * k) / n) ** 3));
    return p;
  });
  // A loose piece moves towards the rest, so a sign stays one sign.
  const gather = (sign) => sign.map((p, i) => {
    let near = null;
    sign.forEach((q, j) => { if (j !== i) for (const a of p) for (const b of q) { const d = far(a, b); if (!near || d < near.d) near = { d, a, b, share: long(q) / (long(p) + long(q)) }; } });
    if (!near || near.d < 0.07) return p;
    const step = 0.09 * near.share * (1 - 0.07 / near.d);
    return p.map((q) => [q[0] + (near.b[0] - near.a[0]) * step, q[1] + (near.b[1] - near.a[1]) * step]);
  });
  const safe = (was, now) => (total(now) < 2.3 && total(now) < total(was) - 0.05 ? was : now);
  const quarter = (sign) => sign.map((p) => p.map(([x, y]) => [y, 1 - x]));
  const mirror = (sign) => sign.map((p) => p.map(([x, y]) => [1 - x, y]));

  // Every copy is made from the copy before it, never from the first drawing.
  T.copySign = (text, key, turn = 0) => {
    const hand = HANDS[key], r = dice(`${text}/${key}/${turn}`), out = [];
    let sign = fit(T.openSign(text));
    out.push({ sign, note: '' });
    const aim = hand.aim * (0.85 + r() * 0.35), sides = [1, 2, 3, 4].map(() => (r() < 0.5 ? -1 : 1));
    const wedge = key === 'clay' ? 18 + Math.floor(r() * 7) : 0;
    const lie = key === 'clay' && r() < 0.75 ? 32 + Math.floor(r() * 18) : 0;
    const flip = key === 'stone' && r() < 0.6 ? 20 + Math.floor(r() * 30) : 0;
    const tail = key === 'pen' ? 48 + Math.floor(r() * 16) : 0;
    const foot = key === 'stone' ? 54 + Math.floor(r() * 10) : 0;
    let rested = 0;
    for (let g = 1; g <= COPIES; g++) {
      let note = '';
      if (g === 1 && hand.soft) sign = sign.map((p) => even(p, 0.05));
      sign = gather(drift(sign, hand, r));
      if (hand.soft) sign = smooth(sign, hand.soft);
      else { sign = safe(sign, straighten(sign, 0.012 + 0.09 * Math.min(1, g / 26))); sign = square(sign, 0.05); }
      if (key === 'leaf' && g > 4) sign = curl(sign, sides);
      if (key === 'brush') sign = sign.map((p) => (turning(p) < 0.9 ? square([p], 0.03)[0] : p));
      if (g === wedge) { sign = safe(sign, sign.map((p) => spare(p, 0.1))); note = 'A new reed: it is pressed into the clay, not pulled. Every line becomes a wedge.'; }
      else if (g === lie) { sign = quarter(sign); note = 'The sign now lies on its side. It never gets up again.'; }
      else if (g === flip) { sign = mirror(sign); note = 'The lines now run the other way, and the sign turns round with them.'; }
      else if (g === foot) note = 'The ends get small feet.';
      else if (g === tail) {
        const at = sign.reduce((b, p, i) => (p.at(-1)[1] + p.at(-1)[0] > sign[b].at(-1)[1] + sign[b].at(-1)[0] ? i : b), 0), p = sign[at], e = p.at(-1), a = heading(p.at(-2), e);
        sign = sign.map((q, i) => (i === at ? [...q, ...[1, 2, 3, 4].map((k) => [e[0] + 0.07 * k * Math.cos(a * (1 - k / 4)), e[1] + 0.07 * k * Math.sin(a * (1 - k / 4))])] : q));
        note = 'The last stroke gets a tail, on the way to the next letter.';
      } else {
        const over = (total(sign) - aim) / aim;
        rested++;
        if (over > 0 && rested > 1 && r() < 0.08 + 0.3 * Math.min(1.6, over)) {
          for (let k = Math.min(6, 1 + Math.floor(over / 2)); k > 0; k--) {
            const can = changes(sign, hand).map((c) => ({ ...c, next: c.make() })).filter((c) => total(c.next) > 2.3);
            let left = r() * can.reduce((n, c) => n + c.w, 0);
            const pick = can.find((c) => (left -= c.w) <= 0);
            if (pick) { sign = pick.next; note = pick.note; rested = 0; }
          }
        }
      }
      sign = fit(sign, 0.012);
      out.push({ sign, note });
    }
    return Object.assign(out, { wedge, foot });
  };

  const curve = (p, hard) => {
    if (p.length < 3) return even(p, 0.02);
    const out = [];
    for (let i = 0; i < p.length - 1; i++) {
      const b = p[i], c = p[i + 1], sharpB = i && Math.abs(bend(p, i)) > hard, sharpC = i < p.length - 2 && Math.abs(bend(p, i + 1)) > hard;
      const a = i && !sharpB ? p[i - 1] : b, d = i < p.length - 2 && !sharpC ? p[i + 2] : c;
      const n = Math.max(2, Math.ceil(far(b, c) / 0.02));
      for (let k = 0; k < n; k++) {
        const t = k / n, f = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t);
        out.push([f(0), f(1)]);
      }
    }
    return [...out, p.at(-1)];
  };
  const n2 = (v) => (v * 100).toFixed(1);
  const path = (p) => p.map((q, i) => `${i ? 'L' : 'M'}${n2(q[0])} ${n2(q[1])}`).join('');
  const shape = (p) => {
    const area = p.reduce((s, q, i) => { const o = p[(i + 1) % p.length]; return s + q[0] * o[1] - o[0] * q[1]; }, 0);
    return `${path(area < 0 ? [...p].reverse() : p)}Z`;
  };
  const line = (d, w, more = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" ${more}/>`;
  const round = 'stroke-linecap="round" stroke-linejoin="round"';
  const blob = (p, wide) => {
    let d = '';
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1], h = heading(a, b) + Math.PI / 2, u = wide(i / (p.length - 1)), v = wide((i + 1) / (p.length - 1)), x = Math.cos(h), y = Math.sin(h);
      d += shape([[a[0] + x * u, a[1] + y * u], [b[0] + x * v, b[1] + y * v], [b[0] - x * v, b[1] - y * v], [a[0] - x * u, a[1] - y * u]]);
      d += shape(Array.from({ length: 10 }, (_, k) => [b[0] + v * Math.cos(k * 0.628), b[1] + v * Math.sin(k * 0.628)]));
    }
    return d;
  };

  T.inkSign = (copies, key, g) => {
    const { sign } = copies[g], age = Math.min(1, g / 16);
    if (!g) return sign.map((p) => line(path(curve(p, 1)), 5, round)).join('');
    if (key === 'stone') {
      const feet = g < copies.foot ? '' : sign.flatMap((p) => (closed(p) ? [] : [[p[0], p[1]], [p.at(-1), p.at(-2)]])).filter(([e, q]) => far(e, q) > 0.16 && !sign.some((o) => !o.includes(e) && o.some((a, i) => i && nearLine(e, o[i - 1], a) < 0.1))).map(([e, q]) => {
        const h = heading(q, e) + Math.PI / 2, x = Math.cos(h) * 0.075, y = Math.sin(h) * 0.075;
        return line(path([[e[0] - x, e[1] - y], [e[0] + x, e[1] + y]]), 4.5);
      }).join('');
      return sign.map((p) => line(path(p) + (closed(p) ? 'Z' : ''), 5 + 3.5 * age, 'stroke-linejoin="miter" stroke-miterlimit="3" stroke-linecap="square"')).join('') + feet;
    }
    if (key === 'clay') {
      if (g < copies.wedge) return sign.map((p) => line(path(p), 5, round)).join('');
      return sign.map((p) => p.slice(1).map((b, i) => {
        const a = p[i], l = far(a, b), h = heading(a, b), x = Math.cos(h), y = Math.sin(h), w = Math.min(0.1, 0.05 + l * 0.09), deep = Math.min(l * 0.6, 0.15);
        const put = (along, side) => [a[0] + x * along - y * side, a[1] + y * along + x * side];
        return `<path fill="currentColor" d="${shape([put(-0.03, -w), put(deep, -0.022), put(l, -0.012), put(l, 0.012), put(deep, 0.022), put(-0.03, w)])}"/>`;
      }).join('')).join('');
    }
    if (key === 'leaf') return sign.map((p) => line(path(curve(p, 9)), 5 - 0.6 * age, round)).join('');
    if (key === 'brush') return sign.map((p) => `<path fill="currentColor" d="${blob(curve(p, 1), (t) => 0.025 + age * (0.034 * (1 - t) ** 2 + 0.03 * t ** 6 + 0.004))}"/>`).join('');
    const nib = [0.052 * Math.cos(-0.7), 0.052 * Math.sin(-0.7)], s = 0.35 + 0.65 * age;
    return sign.map((p) => {
      const q = curve(p, 9), d = q.slice(1).map((b, i) => { const a = q[i]; return shape([[a[0] - nib[0] * s, a[1] - nib[1] * s], [b[0] - nib[0] * s, b[1] - nib[1] * s], [b[0] + nib[0] * s, b[1] + nib[1] * s], [a[0] + nib[0] * s, a[1] + nib[1] * s]]); }).join('');
      return `<path fill="currentColor" stroke="currentColor" stroke-width="${(3.4 - 1.6 * age).toFixed(1)}" stroke-linejoin="round" d="${d}"/>`;
    }).join('');
  };

  Object.assign(T, { HANDS, COPIES, SPAN, signCost: total, bentLine: curve });
})();
