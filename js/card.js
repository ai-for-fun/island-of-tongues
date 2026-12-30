(() => {
  const T = globalThis.T;
  const WIDE = 1200, TALL = 1350, EDGE = 60, S = 9, TOP = 292;
  const INK = '#0b2730', RED = '#c0123a';
  const HEAD = '"Sofia Sans Condensed", "Arial Narrow", sans-serif', TEXT = '"Sofia Sans", "Helvetica Neue", Arial, sans-serif', FORM = '"Gentium Plus", "Charis SIL", "Times New Roman", serif';
  const theme = { dark: false, sea: [[187, 228, 225], [158, 213, 214], [134, 200, 204]], river: [110, 164, 167], ink: [11, 39, 48], red: [192, 18, 58], empty: [240, 238, 226], rock: [122, 96, 84], snow: [250, 250, 248] };
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  let drawn = null, land = null;
  const ground = (world) => {
    if (drawn === world) return land;
    const box = document.createElement('div');
    land = document.createElement('canvas');
    box.append(land);
    const view = T.MapView(box, { scale: S });
    view.setWorld(world);
    view.draw({ gen: T.GEN, wave: null, theme, still: true });
    drawn = world;
    return land;
  };

  T.namesOnMap = (world, proto) => {
    const G = T.GEN, seats = [...T.langsAt(world, G)].sort((a, b) => b[1] - a[1]).map(([l]) => T.seatOf(world, l));
    const rest = world.lex.map((x, v) => v).filter((v) => world.lex[v][G] && !seats.includes(v));
    const said = (v) => ({ v, text: cap(T.plain(T.trace(world, v, G, proto).at(-1).w.s)) });
    const first = seats.map(said), seen = new Set(first.map((q) => q.text));
    const more = rest.map(said).filter((q) => !seen.has(q.text) && seen.add(q.text));
    return [...first, ...more];
  };

  const fit = (c, text, size, font, wide) => {
    c.font = font(size);
    const w = c.measureText(text).width;
    if (w > wide) c.font = font(Math.floor((size * wide) / w));
  };
  const sheet = async (name, color, ink) => {
    const title = cap(name.trim().replace(/\s+/g, ' '));
    const fonts = [`800 100px ${HEAD}`, `600 34px ${TEXT}`, `700 40px ${FORM}`].map((f) => document.fonts?.load(f, title + 'aëšŋ'));
    await Promise.race([Promise.allSettled(fonts), new Promise((r) => { setTimeout(r, 1500); })]);
    const canvas = document.createElement('canvas');
    canvas.width = WIDE; canvas.height = TALL;
    const c = canvas.getContext('2d');
    c.fillStyle = color;
    c.fillRect(0, 0, WIDE, TALL);
    return { canvas, c, heading: () => {
      c.fillStyle = ink;
      fit(c, title, 168, (s) => `800 ${s}px ${HEAD}`, WIDE - EDGE * 2);
      c.fillText(title, EDGE, 186);
    } };
  };
  const finish = (canvas, c, seed, ask = 'What would yours become?', address = 'islandoftongues.com') => {
    c.fillStyle = INK;
    c.fillRect(0, TALL - 218, WIDE, 218);
    c.fillStyle = '#e8f4f1';
    c.textAlign = 'left';
    c.font = `800 76px ${HEAD}`;
    c.fillText(ask, EDGE, TALL - 122);
    c.font = `600 ${seed ? 38 : 44}px ${TEXT}`;
    c.fillText(address, EDGE, TALL - 56);
    c.textAlign = 'right';
    if (seed) c.fillText(`Island ${seed}`, WIDE - EDGE, TALL - 56);
    return new Promise((done) => { canvas.toBlob(done, 'image/png'); });
  };

  const SHEETS = {
    stone: { ground: '#b4b9b4', mark: '#2c3638', act: 'and cut it into stone like this:' },
    clay: { ground: '#c98f62', mark: '#45220f', act: 'and press it into clay like this:' },
    leaf: { ground: '#cdbb62', mark: '#33260c', act: 'and scratch it into a palm leaf like this:' },
    brush: { ground: '#f5f1e6', mark: '#14181b', act: 'and paint it with a brush like this:' },
    pen: { ground: '#eccfc0', mark: '#4b1a2a', act: 'and write it with a pen like this:' },
  };
  const grain = (c, hand, r) => {
    const many = { stone: 5200, clay: 1500, leaf: 90, brush: 700, pen: 700 }[hand];
    for (let i = 0; i < many; i++) {
      c.fillStyle = c.strokeStyle = r() < 0.5 ? 'rgba(255, 255, 255, .16)' : 'rgba(30, 20, 10, .09)';
      const x = r() * WIDE, y = r() * TALL;
      if (hand === 'leaf') {
        c.lineWidth = 1 + r() * 5;
        c.beginPath();
        c.moveTo(0, y);
        c.quadraticCurveTo(WIDE / 2, y + 26, WIDE, y);
        c.stroke();
      } else if (hand === 'stone' || hand === 'clay') {
        c.beginPath();
        c.ellipse(x, y, 1 + r() * 4, 1 + r() * 2.4, r() * 3, 0, 7);
        c.fill();
      } else c.fillRect(x, y, 4 + r() * 26, 1);
    }
  };
  const inkOn = (c, svg, color) => {
    c.fillStyle = c.strokeStyle = color;
    for (const [tag] of svg.matchAll(/<path[^>]*>/g)) {
      const say = (k) => tag.match(new RegExp(`(?:^|\\s)${k}="([^"]*)"`))?.[1], p = new Path2D(say('d'));
      if (say('fill') !== 'none') c.fill(p);
      if (!say('stroke')) continue;
      c.lineWidth = +say('stroke-width');
      c.lineCap = say('stroke-linecap') || 'butt';
      c.lineJoin = say('stroke-linejoin') || 'miter';
      c.miterLimit = +say('stroke-miterlimit') || 4;
      c.stroke(p);
    }
  };
  const press = (c, film, hand, mark, g, size, px, py, dot) => {
    const put = (shift, paint) => {
      c.save();
      c.translate(px + shift, py + shift);
      c.scale(size / 100, size / 100);
      inkOn(c, T.inkSign(film, hand, g), paint);
      if (dot) { c.beginPath(); c.arc(50, -13, 7, 0, 7); c.fill(); }
      c.restore();
    };
    if (g && (hand === 'stone' || hand === 'clay')) put(size * 0.018, 'rgba(255, 255, 255, .5)');
    put(0, mark);
  };
  const once = (id) => (['water', 'fire', 'rain', 'bread'].includes(id) ? id : `${['sun', 'moon'].includes(id) ? 'the' : /^[aeiou]/.test(id) ? 'an' : 'a'} ${id}`);

  T.drawLetters = async (world, name, proto, seed, l, where) => {
    const hand = T.handOf(world, l), { ground: color, mark, act } = SHEETS[hand], v = T.seatOf(world, l);
    const { canvas, c, heading } = await sheet(name, color, mark);
    grain(c, hand, T.rng(world.seed, 'grain', hand));
    heading();
    const w = T.trace(world, v, T.GEN, proto).at(-1).w, signs = T.spellOut(world, w);
    const line = `In ${where} they now say ${cap(T.plain(w.s))}`;
    fit(c, line, 46, (s) => `600 ${s}px ${TEXT}`, WIDE - EDGE * 2);
    c.fillText(line, EDGE, 256);
    c.font = `600 46px ${TEXT}`;
    c.fillText(act, EDGE, 314);

    const wide = WIDE - EDGE * 2, top = 350, high = TALL - 218 - 34 - top, head = signs.some((e) => e.dot) ? 0.2 : 0.02, tall = head + 1.42;
    const cell = (k) => Math.min(wide / k, high / Math.ceil(signs.length / k) / tall, 420);
    const cols = signs.map((e, i) => i + 1).sort((a, b) => cell(b) - cell(a) || a - b)[0], a = cell(cols), rows = Math.ceil(signs.length / cols);
    const step = Math.min(wide / cols, a * 1.25), down = top + (high - rows * a * tall) / 2;
    signs.forEach((e, i) => {
      const x = EDGE + (i % cols) * step, y = down + Math.floor(i / cols) * a * tall, film = T.letterFilm(world, l, e.id);
      const ink = (...at) => press(c, film, hand, mark, ...at);
      ink(T.COPIES, a * 0.86, x, y + a * head, e.dot);
      const foot = y + a * (head + 0.98), text = x + a * 0.36;
      ink(0, a * 0.28, x, foot, false);
      const size = Math.min(46, a * 0.17), lines = [`${T.plainOf(e.as)}, once`, once(e.id)];
      lines.forEach((s, n) => {
        fit(c, s, size, (q) => `600 ${q}px ${TEXT}`, a * 0.6);
        c.fillStyle = mark;
        c.fillText(s, text, foot + size * (0.85 + n * 1.12));
      });
    });
    return finish(canvas, c, seed);
  };

  T.drawNote = async (world, v, words, address) => {
    const l = world.lang[v][T.GEN], hand = T.handOf(world, l), { ground: color, mark } = SHEETS[hand];
    const { canvas, c, heading } = await sheet('Can you read this?', color, mark);
    grain(c, hand, T.rng(world.seed, 'grain', hand));
    heading();
    const rows = words.map((m) => T.spellOut(world, world.lex[v][T.GEN][m])), top = 236, step = (TALL - 218 - 24 - top) / rows.length;
    const a = Math.min((WIDE - EDGE * 2) / Math.max(...rows.map((r) => r.length)), step / 1.2, 330);
    rows.forEach((signs, i) => signs.forEach((e, k) => press(c, T.letterFilm(world, l, e.id), hand, mark, T.COPIES, a * 0.86, EDGE + k * a, top + i * step + (step - a * 0.86) / 2 + a * 0.06, e.dot)));
    return finish(canvas, c, '', 'Every letter was once a picture', address);
  };

  T.drawCard = async (world, name, proto, seed) => {
    const { canvas, c, heading } = await sheet(name, `rgb(${theme.sea[2]})`, INK);
    const map = ground(world), left = (WIDE - map.width) / 2;
    c.drawImage(map, left, TOP);
    heading();
    c.font = `600 42px ${TEXT}`;
    c.fillText('and what 2,000 years on an island did to the name', EDGE, 252);

    const at = (p) => [left + (p.x + 0.5) * S, TOP + (p.y + 0.5) * S];
    const boat = world.landing, bx = left + boat.x * S, by = TOP + boat.y * S;

    const names = T.namesOnMap(world, proto), langs = T.langsAt(world, T.GEN).size;
    const size = langs > 14 ? 34 : langs > 9 ? 40 : 46, most = Math.max(langs, 12);
    const taken = [];
    const free = (r) => r[0] > 14 && r[2] < WIDE - 14 && !taken.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
    for (const { v } of names.slice(0, langs)) { const [x, y] = at(world.land.villages[v]); taken.push([x - 9, y - 9, x + 9, y + 9]); }
    c.font = `700 ${size}px ${FORM}`;
    c.lineJoin = 'round';
    let shown = 0;
    names.forEach(({ v, text }, i) => {
      if (shown >= most) return;
      const [x, y] = at(world.land.villages[v]), w = c.measureText(text).width, seat = i < langs;
      if (!seat && !free([x - 9, y - 9, x + 9, y + 9])) return;
      const above = y - size * 0.24 - 11, below = y + size * 0.76 + 11;
      const spots = [[x - w / 2, above], [x - w / 2, below], [x + 15, y + size * 0.3], [x - 15 - w, y + size * 0.3], [x - w + 14, above], [x - 14, above], [x - w + 14, below], [x - 14, below]];
      const spot = spots.find(([a, b]) => free([a - 6, b - size * 0.76, a + w + 6, b + size * 0.24]));
      if (!spot) return;
      taken.push([spot[0] - 6, spot[1] - size * 0.76, spot[0] + w + 6, spot[1] + size * 0.24], [x - 9, y - 9, x + 9, y + 9]);
      c.lineWidth = 7;
      c.strokeStyle = 'rgba(253, 253, 249, .5)';
      c.strokeText(text, ...spot);
      c.fillStyle = INK;
      c.fillText(text, ...spot);
      shown++;
      c.beginPath();
      c.arc(x, y, 7, 0, 7);
      c.fillStyle = RED;
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#fff';
      c.stroke();
    });

    c.fillStyle = INK;
    if (free([bx - 24, by - 30, bx + 24, by + 18])) {
      c.save();
      c.translate(bx, by);
      c.scale(1.5, 1.5);
      for (const d of ['M-15 3H15L10 11H-10Z', 'M-1 0V-19L-12 0Z', 'M2 0V-15L11 0Z']) c.fill(new Path2D(d));
      c.restore();
    }
    return finish(canvas, c, seed);
  };
})();
