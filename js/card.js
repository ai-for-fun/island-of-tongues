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

  T.drawCard = async (world, name, proto, seed) => {
    const title = cap(name.trim().replace(/\s+/g, ' '));
    const fonts = [`800 100px ${HEAD}`, `600 34px ${TEXT}`, `700 40px ${FORM}`].map((f) => document.fonts?.load(f, title + 'aëšŋ'));
    await Promise.race([Promise.allSettled(fonts), new Promise((r) => { setTimeout(r, 1500); })]);

    const canvas = document.createElement('canvas');
    canvas.width = WIDE; canvas.height = TALL;
    const c = canvas.getContext('2d');
    c.fillStyle = `rgb(${theme.sea[2]})`;
    c.fillRect(0, 0, WIDE, TALL);
    const map = ground(world), left = (WIDE - map.width) / 2;
    c.drawImage(map, left, TOP);

    const fit = (text, size, font, wide) => {
      c.font = font(size);
      const w = c.measureText(text).width;
      if (w > wide) c.font = font(Math.floor((size * wide) / w));
    };
    c.fillStyle = INK;
    fit(title, 168, (s) => `800 ${s}px ${HEAD}`, WIDE - EDGE * 2);
    c.fillText(title, EDGE, 186);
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
    c.fillRect(0, TALL - 218, WIDE, 218);
    c.fillStyle = '#e8f4f1';
    c.font = `800 76px ${HEAD}`;
    c.fillText('What would yours become?', EDGE, TALL - 122);
    c.font = `600 38px ${TEXT}`;
    c.fillText('islandoftongues.com', EDGE, TALL - 56);
    c.textAlign = 'right';
    c.fillText(`Island ${seed}`, WIDE - EDGE, TALL - 56);
    return new Promise((done) => { canvas.toBlob(done, 'image/png'); });
  };
})();
