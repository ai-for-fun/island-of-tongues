(() => {
  const T = globalThis.T;
  const G = T.GEN;

  // Stacks every language as a stream; children lie beside the stream they left.
  T.treeLayout = (world, height) => {
    const { langs } = world;
    const size = langs.map(() => new Float32Array(G + 1));
    for (let v = 0; v < world.N; v++) for (let g = 0; g <= G; g++) if (world.lang[v][g] >= 0) size[world.lang[v][g]][g]++;
    const kids = langs.map((l) => langs.filter((o) => o.parent === l.id).sort((a, b) => b.born - a.born || b.id - a.id));
    const order = (id) => {
      const up = [], down = [];
      kids[id].forEach((c, i) => ((i + id) % 2 ? up : down).push(c.id));
      return [...up.reverse().flatMap(order), id, ...down.flatMap(order)];
    };
    const row = order(0);
    const gapOf = (l, g) => { if (g < l.born) return 0; const grow = Math.min(1, (g - l.born) / 7); return l.died > 0 ? grow * Math.max(0, Math.min(1, (l.died + 4 - g) / 5)) : grow; };
    let most = 0;
    for (let g = 0; g <= G; g++) most = Math.max(most, langs.reduce((t, l) => t + gapOf(l, g), 0));
    const gap = Math.min(15, (height * 0.5) / Math.max(1, most)), unit = (height - gap * most) / world.N;
    const bands = langs.map(() => []);
    for (let g = 0; g <= G; g++) {
      const total = row.reduce((t, id) => t + size[id][g] * unit + gapOf(langs[id], g) * gap, 0);
      let y = (height - total) / 2;
      for (const id of row) {
        const l = langs[id], s = size[id][g] * unit;
        y += (gapOf(l, g) * gap) / 2;
        if (g >= l.born && (l.died < 0 || g <= l.died)) bands[id].push([g, y, y + s]);
        y += s + (gapOf(l, g) * gap) / 2;
      }
    }
    for (const l of langs) {
      const b = bands[l.id];
      for (let pass = 0; pass < 2; pass++) for (let i = 1; i < b.length - 1; i++) { b[i][1] = (b[i - 1][1] + 2 * b[i][1] + b[i + 1][1]) / 4; b[i][2] = (b[i - 1][2] + 2 * b[i][2] + b[i + 1][2]) / 4; }
      if (l.died > 0 && b.length) { const e = b[b.length - 1], c = (e[1] + e[2]) / 2; e[1] = e[2] = c; }
    }
    for (const l of langs) {
      if (l.parent < 0 || !bands[l.id].length) continue;
      const stem = bands[l.parent], up = row.indexOf(l.id) < row.indexOf(l.parent);
      const at = stem.findLast((q) => q[0] <= l.born - 4) || stem[0];
      bands[l.id].unshift([at[0], up ? at[1] : at[2] - 0.5, up ? at[1] + 0.5 : at[2]]);
    }
    return { bands, unit };
  };

  T.drawTree = (svg, world, { height = 460, lang, onPick }) => {
    const width = svg.clientWidth || 900, right = 128, top = 26, x = (g) => 4 + (g / G) * (width - right - 8);
    svg.setAttribute('viewBox', `0 0 ${width} ${height + top + 4}`);
    svg.style.height = height + top + 4 + 'px';
    const { bands } = T.treeLayout(world, height);
    const path = (b) => {
      const f = (n) => n.toFixed(1);
      const curve = (p) => p.slice(1, -1).map(([px, py], i) => `Q${f(px)} ${f(py)} ${f((px + p[i + 2][0]) / 2)} ${f((py + p[i + 2][1]) / 2)}`).join('') + `L${f(p.at(-1)[0])} ${f(p.at(-1)[1])}`;
      const upper = b.map(([g, a]) => [x(g), a + top]), lower = b.map(([g, , c]) => [x(g), c + top]).reverse();
      return `M${f(upper[0][0])} ${f(upper[0][1])}${curve(upper)}L${f(lower[0][0])} ${f(lower[0][1])}${curve(lower)}Z`;
    };
    const ends = world.langs.filter((l) => l.died < 0 && bands[l.id].length).map((l) => { const e = bands[l.id].at(-1); return { l, y: (e[1] + e[2]) / 2 + top }; }).sort((a, b) => a.y - b.y);
    const step = Math.min(17, (height + 10) / Math.max(1, ends.length));
    ends.forEach((e, i) => { e.t = Math.max(e.y, i ? ends[i - 1].t + step : top - 4); });
    const over = ends.length ? ends.at(-1).t - (height + top - 2) : 0;
    if (over > 0) for (let i = ends.length - 1, cap = height + top - 2; i >= 0; i--, cap -= step) ends[i].t = Math.min(ends[i].t, cap);
    const years = [0, 500, 1000, 1500, 2000];
    svg.innerHTML = years.map((y) => `<g class="tick"><line x1="${x(y / T.YEARS)}" x2="${x(y / T.YEARS)}" y1="20" y2="${height + top}"/><text x="${x(y / T.YEARS)}" y="13" text-anchor="${y === 0 ? 'start' : 'middle'}">${y === 0 ? 'Year 0' : y}</text></g>`).join('')
      + world.langs.map((l) => (bands[l.id].length ? `<path data-l="${l.id}" class="stream${l.id === lang ? ' on' : ''}" d="${path(bands[l.id])}" fill="${world.colors[l.id]}"><title>${l.name}</title></path>` : '')).join('')
      + world.langs.filter((l) => l.died > 0 && bands[l.id].length).map((l) => { const e = bands[l.id].at(-1); return `<g class="end" transform="translate(${x(e[0]) + 4} ${e[1] + top})"><path d="M-3 -3L3 3M3 -3L-3 3"/></g>`; }).join('')
      + ends.map(({ l, y, t }) => `<g class="name${l.id === lang ? ' on' : ''}" data-l="${l.id}"><path d="M${x(G) + 2} ${y}L${x(G) + 10} ${t}"/><text x="${x(G) + 14}" y="${t + 4.5}">${l.name}</text></g>`).join('')
      + '<line class="cursor" y1="18"/>';
    svg.onclick = (e) => { const t = e.target.closest('[data-l]'); if (t) onPick(+t.dataset.l); };
    return { cursor(g) { const c = svg.querySelector('.cursor'); c.setAttribute('x1', x(g)); c.setAttribute('x2', x(g)); c.setAttribute('y2', height + top); } };
  };
})();
