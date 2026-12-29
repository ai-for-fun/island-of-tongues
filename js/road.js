(() => {
  const T = globalThis.T;
  const CLOSE = 0.38, STOPS = 9;

  T.understood = (world, a, b, g) => {
    const p = world.lex[a][g], q = world.lex[b][g];
    return p.reduce((n, w, m) => n + (T.distance(w, q[m]) <= CLOSE), 0) / p.length;
  };

  // Short hops cost less than one long one, so the road goes from neighbour to neighbour.
  const reach = (world, from, g) => {
    const { D, villages } = world.land, cost = new Array(world.N).fill(Infinity), back = new Array(world.N).fill(-1), done = new Set();
    cost[from] = 0;
    for (;;) {
      let at = -1;
      for (let v = 0; v < world.N; v++) if (!done.has(v) && cost[v] < (at < 0 ? Infinity : cost[at])) at = v;
      if (at < 0) return { cost, back };
      done.add(at);
      for (let v = 0; v < world.N; v++) {
        if (!world.lex[v][g] || villages[v].drowned || !(D[at][v] <= T.RANGE)) continue;
        const c = cost[at] + D[at][v] ** 1.5;
        if (c < cost[v]) { cost[v] = c; back[v] = at; }
      }
    }
  };
  const walk = (back, to) => {
    const out = [to];
    while (back[out[0]] >= 0) out.unshift(back[out[0]]);
    return out;
  };

  T.road = (world, from, to, g) => {
    if (!world.lex[from][g] || !world.lex[to][g]) return null;
    const { cost, back } = reach(world, from, g);
    if (from === to || cost[to] === Infinity) return null;
    const stops = walk(back, to);
    return stops.map((v, i) => ({ v, home: T.understood(world, from, v, g), last: i ? T.understood(world, stops[i - 1], v, g) : 1 }));
  };

  T.farEnds = (world, from, g) => {
    const { cost, back } = reach(world, from, g);
    const worth = (v) => {
      const stops = walk(back, v), hops = stops.slice(1).map((s, i) => T.understood(world, stops[i], s, g));
      return Math.min(0.5, ...hops) * 2 + Math.min(stops.length, 6) * 0.1 - Math.max(0.45, T.understood(world, from, v, g)) * 2;
    };
    const answers = new Set();
    return cost.map((c, v) => v).filter((v) => v !== from && cost[v] < Infinity && walk(back, v).length <= STOPS)
      .map((v) => [v, worth(v)]).sort((a, b) => b[1] - a[1]).map(([v]) => v)
      .filter((v) => {
        const lost = walk(back, v).find((s) => T.understood(world, from, s, g) < 0.5);
        return !answers.has(lost) && answers.add(lost);
      });
  };
})();
