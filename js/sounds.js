(() => {
  const T = (globalThis.T = globalThis.T || {});

  T.hash = (...parts) => {
    let h = 2166136261;
    for (const p of parts) {
      const s = String(p);
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      h ^= 124;
      h = Math.imul(h, 16777619);
    }
    h ^= h >>> 15;
    h = Math.imul(h, 2246822507);
    h ^= h >>> 13;
    h = Math.imul(h, 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  T.rng = (...parts) => {
    let a = Math.floor(T.hash(...parts) * 4294967296);
    const next = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.pick = (arr) => arr[Math.floor(next() * arr.length)];
    next.shuffle = (arr) => {
      const a2 = arr.slice();
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    };
    return next;
  };

  const C = {
    p: ['lab', 'stop', 0], t: ['cor', 'stop', 0], k: ['vel', 'stop', 0], ʔ: ['glo', 'stop', 0],
    b: ['lab', 'stop', 1], d: ['cor', 'stop', 1], g: ['vel', 'stop', 1],
    ts: ['cor', 'affr', 0], tʃ: ['pal', 'affr', 0], dʒ: ['pal', 'affr', 1],
    f: ['lab', 'fric', 0], θ: ['cor', 'fric', 0], s: ['cor', 'fric', 0], ʃ: ['pal', 'fric', 0], x: ['vel', 'fric', 0], h: ['glo', 'fric', 0],
    v: ['lab', 'fric', 1], β: ['lab', 'fric', 1], ð: ['cor', 'fric', 1], z: ['cor', 'fric', 1], ʒ: ['pal', 'fric', 1], ɣ: ['vel', 'fric', 1],
    m: ['lab', 'nas', 1], n: ['cor', 'nas', 1], ɲ: ['pal', 'nas', 1], ŋ: ['vel', 'nas', 1],
    l: ['cor', 'liq', 1], ʎ: ['pal', 'liq', 1], r: ['cor', 'liq', 1], ʁ: ['vel', 'liq', 1],
    w: ['lab', 'gli', 1], j: ['pal', 'gli', 1],
  };
  const V = {
    i: [3, 1, 0], y: [3, 1, 1], u: [3, 0, 1], e: [2, 1, 0], ø: [2, 1, 1], o: [2, 0, 1],
    ə: [2, 0.5, 0], a: [1, 0, 0], ã: [1, 0, 0, 1], ẽ: [2, 1, 0, 1], õ: [2, 0, 1, 1],
  };
  T.CONS = Object.keys(C);
  T.VOWS = Object.keys(V);
  T.isC = (x) => x !== undefined && x in C;
  T.isV = (x) => x !== undefined && x in V;
  T.manner = (x) => (C[x] ? C[x][1] : 'vow');
  T.place = (x) => C[x] && C[x][0];
  T.voiced = (x) => !!(C[x] && C[x][2]);
  T.isFront = (x) => T.isV(x) && V[x][1] === 1;
  T.isNasalV = (x) => T.isV(x) && !!V[x][3];
  T.isObs = (x) => ['stop', 'affr', 'fric'].includes(T.manner(x));
  const SON = { stop: 0, affr: 0, fric: 1, nas: 2, liq: 3, gli: 4 };
  T.son = (x) => SON[T.manner(x)];

  T.segCost = (a, b) => {
    if (a === b) return 0;
    const va = V[a], vb = V[b];
    if (va && vb) return Math.min(1, 0.2 * Math.abs(va[0] - vb[0]) + 0.25 * Math.abs(va[1] - vb[1]) + 0.12 * Math.abs(va[2] - vb[2]) + (va[3] !== vb[3] ? 0.15 : 0) + 0.05);
    const ca = C[a], cb = C[b];
    if (ca && cb) return Math.min(1, (ca[0] !== cb[0] ? 0.4 : 0) + (ca[1] !== cb[1] ? 0.35 : 0) + (ca[2] !== cb[2] ? 0.2 : 0) + 0.05);
    return 1;
  };
  // Equal words are one object, so comparisons and rule results can be remembered.
  let shelf = new Map(), pairs = new Map(), serial = 0;
  T.forget = () => { shelf = new Map(); pairs = new Map(); };
  T.word = (s, k) => {
    const key = s.join('.') + '/' + k;
    let w = shelf.get(key);
    if (!w) shelf.set(key, (w = { s, k, id: serial++, after: [] }));
    return w;
  };
  let prev = new Float64Array(40), cur = new Float64Array(40);
  T.distance = (wa, wb) => {
    if (wa === wb) return 0;
    const pair = wa.id < wb.id ? wa.id * 4194304 + wb.id : wb.id * 4194304 + wa.id;
    const known = pairs.get(pair);
    if (known !== undefined) return known;
    const a = wa.s, b = wb.s, n = a.length, m = b.length;
    for (let j = 0; j <= m; j++) prev[j] = j * 0.8;
    for (let i = 1; i <= n; i++) {
      cur[0] = i * 0.8;
      for (let j = 1; j <= m; j++) cur[j] = Math.min(prev[j - 1] + T.segCost(a[i - 1], b[j - 1]), prev[j] + 0.8, cur[j - 1] + 0.8);
      [prev, cur] = [cur, prev];
    }
    const d = prev[m] / Math.max(n, m, 1);
    pairs.set(pair, d);
    return d;
  };

  const PLAIN = {
    ʔ: 'ʼ', θ: 'th', ʃ: 'sh', x: 'kh', β: 'bh', ð: 'dh', ʒ: 'zh', ɣ: 'gh', tʃ: 'ch', dʒ: 'j',
    ɲ: 'ny', ŋ: 'ng', ʎ: 'ly', ʁ: 'rh', j: 'y', y: 'ü', ø: 'ö', ə: 'ë',
  };
  T.plain = (s) => s.map((x) => PLAIN[x] || x).join('');
  T.plainOf = (x) => PLAIN[x] || x;
  T.ipa = (w) => {
    if (w.s.filter(T.isV).length < 2 || w.k < 0) return w.s.join('');
    let at = w.k;
    if (at > 0 && T.isC(w.s[at - 1])) {
      at--;
      if (at > 0 && T.isC(w.s[at - 1]) && (at === 1 || (T.son(w.s[at - 1]) < T.son(w.s[at]) && T.isObs(w.s[at - 1])))) at--;
    }
    return w.s.slice(0, at).join('') + 'ˈ' + w.s.slice(at).join('');
  };
  T.write = (w, mode) => (mode === 'ipa' ? T.ipa(w) : T.plain(w.s));

  T.toCells = (w) => w.s.map((x, i) => ({ x, st: i === w.k }));
  T.fromCells = (c) => {
    const k = c.findIndex((q) => q.st && T.isV(q.x));
    return T.word(c.map((q) => q.x), k >= 0 ? k : c.findIndex((q) => T.isV(q.x)));
  };

  T.tidy = (w) => {
    const c = T.toCells(w);
    let guard = 0, again = true;
    const drop = (i, heir) => {
      if (c[i].st && c[heir]) c[heir].st = true;
      c.splice(i, 1);
      again = true;
    };
    while (again && guard++ < 40) {
      again = false;
      for (let i = 0; i < c.length - 1 && !again; i++) {
        const a = c[i], b = c[i + 1], before = c[i - 1], after = c[i + 2];
        if (a.x === b.x) { drop(b.st ? i : i + 1, b.st ? i + 1 : i); continue; }
        const va = T.isV(a.x), vb = T.isV(b.x);
        if (va && vb) {
          if (a.x === 'ə') { drop(i, i + 1); continue; }
          if (b.x === 'ə') { drop(i + 1, i); continue; }
          if (after && T.isV(after.x)) { drop(i + 1, a.st ? i : i + 2); continue; }
          if (!b.st && (b.x === 'i' || b.x === 'y')) { b.x = 'j'; again = true; continue; }
          if (!b.st && b.x === 'u') { b.x = 'w'; again = true; continue; }
          if (!a.st && (a.x === 'i' || a.x === 'y' || a.x === 'e')) { a.x = 'j'; again = true; continue; }
          if (!a.st && (a.x === 'u' || a.x === 'o')) { a.x = 'w'; again = true; continue; }
          continue;
        }
        if ((a.x === 'i' && b.x === 'j' && !(after && T.isV(after.x))) || (a.x === 'u' && b.x === 'w' && !(after && T.isV(after.x)))) { drop(i + 1, i); continue; }
        if (before && T.isC(before.x) && ((a.x === 'j' && b.x === 'i') || (a.x === 'w' && b.x === 'u'))) { drop(i, i + 1); continue; }
        if (before && T.isC(before.x) && a.x === 'j' && (before.x === 'ɲ' || before.x === 'ʎ' || T.place(before.x) === 'pal')) { drop(i, i + 1); continue; }
        if ((a.x === 'j' || a.x === 'w') && T.isC(b.x) && T.manner(b.x) === 'gli') { drop(i, i + 1); continue; }
        if (a.x === 'ʔ' && T.isC(b.x)) { drop(i, i + 1); continue; }
        if (b.x === 'ʔ' && T.isC(a.x)) { drop(i + 1, i); continue; }
      }
    }
    return T.fromCells(c);
  };

  T.legal = (s) => {
    if (!s.some(T.isV)) return false;
    const n = s.length;
    let i = 0;
    while (i < n) {
      if (T.isV(s[i])) { i++; continue; }
      let j = i;
      while (j < n && T.isC(s[j])) j++;
      const run = s.slice(i, j), L = run.length, [a, b] = run, first = i === 0, last = j === n;
      if (L >= 2 && first) {
        const sib = a === 's' || a === 'ʃ';
        const ok2 = (T.son(a) <= 1 && T.son(b) >= 2 && a !== 'h' && a !== 'ʔ') || (sib && T.manner(b) === 'stop' && b !== 'ʔ');
        if (L === 2 ? !ok2 : !(L === 3 && sib && T.manner(b) === 'stop' && T.son(run[2]) >= 3)) return false;
      } else if (L >= 2 && last) {
        const ok = L === 2 && (T.son(a) > T.son(b) || (T.manner(a) === 'fric' && T.manner(b) === 'stop' && T.voiced(a) === T.voiced(b)) || (b === 's' && T.manner(a) === 'stop' && !T.voiced(a)));
        if (!ok || b === 'h') return false;
      } else if (L >= 3) {
        if (!(L === 3 && T.son(run[2]) >= 3 && T.son(a) >= 1)) return false;
      }
      i = j;
    }
    return true;
  };
})();
