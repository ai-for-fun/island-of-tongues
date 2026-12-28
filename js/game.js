(() => {
  const T = globalThis.T;

  T.align = (a, b) => {
    const n = a.length, m = b.length, D = Array.from({ length: n + 1 }, () => new Float32Array(m + 1));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      D[i][j] = i && j ? Math.min(D[i - 1][j - 1] + T.segCost(a[i - 1], b[j - 1]), D[i - 1][j] + 0.7, D[i][j - 1] + 0.7) : (i + j) * 0.7;
    }
    const cost = new Array(n).fill(1);
    let i = n, j = m;
    while (i && j) {
      const c = T.segCost(a[i - 1], b[j - 1]);
      if (Math.abs(D[i][j] - D[i - 1][j - 1] - c) < 1e-4) { cost[i - 1] = c; i--; j--; } else if (Math.abs(D[i][j] - D[i - 1][j] - 0.7) < 1e-4) i--; else j--;
    }
    return cost;
  };

  const inherited = (world, v, m) => {
    const seen = (world.kept = world.kept || new Map()), id = v * 1000 + m;
    if (!seen.has(id)) seen.set(id, T.wordTrace(world, v, T.GEN, m).every((s) => !s.why || s.why.kind !== 'word'));
    return seen.get(id);
  };

  T.seatOf = (world, lang, gen = T.GEN) => {
    const seat = world.langs[lang].seat;
    if (world.lang[seat][gen] === lang) return seat;
    return world.lang.findIndex((x) => x[gen] === lang);
  };

  // A round is fair only if the descendants together still show almost every ancestral sound.
  T.makeRound = (world, n) => {
    const r = T.rng(world.seed, world.edits.length, 'round', n), G = T.GEN;
    const living = [...T.langsAt(world, G).keys()].map((l) => T.seatOf(world, l));
    const others = world.lex.map((x, v) => v).filter((v) => world.lex[v][G] && !living.includes(v));
    const order = r.shuffle(T.MEANINGS.map((_, m) => m)).filter((m) => world.proto.words[m].s.length >= 3 && world.proto.words[m].s.length <= 6);
    for (const strict of [true, false]) for (const m of order) {
      const proto = world.proto.words[m].s;
      const pool = [], forms = new Set([proto.join('.')]);
      for (const v of [...living, ...others]) {
        const f = world.lex[v][G][m], k = f.s.join('.');
        if (forms.has(k) || !inherited(world, v, m)) continue;
        forms.add(k);
        pool.push({ v, w: f, cost: T.align(proto, f.s) });
      }
      const picked = [], best = new Array(proto.length).fill(1);
      while (picked.length < 6 && pool.length) {
        const tongue = (p) => world.lang[p.v][G];
        const gain = (p) => p.cost.reduce((t, c, i) => t + Math.max(0, best[i] - c), 0) + (picked.some((q) => tongue(q) === tongue(p)) ? 0 : 0.8);
        pool.sort((a, b) => gain(b) - gain(a));
        const p = pool.shift();
        p.cost.forEach((c, i) => { best[i] = Math.min(best[i], c); });
        picked.push(p);
      }
      const exact = best.filter((c) => c === 0).length;
      if (picked.length < (strict ? 4 : 3) || best.some((c) => c > 0.45) || exact < proto.length - (strict ? 1 : 2)) continue;
      const need = new Set(proto);
      const helpers = r.shuffle(T.MEANINGS.map((_, i) => i)).filter((i) => i !== m && picked.filter((p) => inherited(world, p.v, i)).length >= Math.min(3, picked.length));
      const chosen = [];
      while (helpers.length && chosen.length < 9) {
        const score = (i) => new Set(world.proto.words[i].s.filter((x) => need.has(x))).size * 3 + picked.filter((p) => inherited(world, p.v, i)).length * 0.4;
        helpers.sort((a, b) => score(b) - score(a));
        const h = helpers.shift();
        world.proto.words[h].s.forEach((x) => need.delete(x));
        if (!need.size) proto.forEach((x) => need.add(x));
        chosen.push(h);
      }
      return { n, m, proto, sources: r.shuffle(picked).map(({ v, w }) => ({ v, w })), helpers: chosen, inherited: (v, i) => inherited(world, v, i) };
    }
    return null;
  };
  T.judge = (guess, proto) => guess.map((x, i) => (x === proto[i] ? 'right' : T.segCost(x, proto[i]) <= 0.45 ? 'near' : 'wrong'));
})();
