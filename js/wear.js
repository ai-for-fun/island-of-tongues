(() => {
  const T = globalThis.T;

  T.RULE_GROUPS = [
    ['Vowels', 'umlaut mid-raise a-to-o a-to-e u-to-y unround high-break mid-break smooth weak-blur weak-lower nasal-vowels nasal-lost'],
    ['Sounds that fall silent', 'end-high-drop end-drop middle-drop blur-drop end-stop-drop h-drop r-drop loose-vanish stops-merge s-swallow catch-drop kn-to-n'],
    ['Sounds that melt together, move or are added', 'n-adapts ng-fuse kw-to-p cl-to-ly kt-to-yt l-to-r st-to-sht r-hop r-echo e-before-st w-to-gw'],
  ].map(([title, ids]) => [title, ids.split(' ')]);
  const placed = new Set(T.RULE_GROUPS.flatMap(([, ids]) => ids));
  T.RULE_GROUPS.push(['Consonants that turn into others', T.RULES.map((r) => r.id).filter((id) => !placed.has(id))]);

  // An island where each change travels far; 674 where nothing is said, 0 where none was found.
  const SEEN = { 'stops-voice': 27, 'stops-loosen': 107, 'loose-vanish': 2, 'end-unvoice': 30, umlaut: 96, 's-to-h': 75, 's-to-r': 120, 'w-to-v': 68, 'w-to-gw': 144, 'kw-to-p': 108, 'f-to-h': 85, 'p-to-h': 15, 'th-to-f': 133, 'a-to-o': 102, 'a-to-e': 31, unround: 28, 'high-break': 52, 'mid-break': 143, smooth: 28, 'weak-lower': 71, 't-to-ts': 25, 'ly-to-y': 30, 'ch-to-sh': 128, 'ts-to-s': 20, 'sh-to-kh': 128, 'kh-to-h': 4, 'r-drop': 120, 'r-hop': 128, 'r-echo': 48, 'l-to-r': 128, 'n-adapts': 59, 's-swallow': 107, 'st-to-sht': 91, 'e-before-st': 117, 'y-to-j': 82, 'k-catch': 18, 't-to-k': 146, 'catch-drop': 140, 'end-m-to-n': 107, 'end-stop-drop': 93, 'b-to-v': 70, 'cl-to-ly': 0, 'ng-fuse': 0, 'kn-to-n': 0 };
  T.islandFor = (id) => SEEN[id] ?? 674;
  T.widest = (world, id) => world.waves.filter((w) => w.kind === 'sound' && w.rule === id).map((w) => [w, w.reached.filter((g) => g >= 0).length]).sort((a, b) => b[1] - a[1])[0];

  // A typed word keeps every sound the page can write, not only those of one island.
  T.wordOf = (text, proto) => T.nameToProto(text, { ...proto, cons: T.CONS, vows: T.VOWS });
  T.fitting = (w) => T.RULES.map((r, n) => [n, r.apply(w)]).filter(([, q]) => !T.same(q, w));
  // Steps are places in T.RULES. A change that finds nothing in the word leaves it as it is.
  T.wear = (w, steps) => {
    const out = [{ w, n: -1, hit: true }];
    for (const n of steps) {
      const a = out.at(-1).w, b = T.RULES[n].apply(a);
      out.push({ w: b, n, hit: !T.same(a, b) });
    }
    return out;
  };

  // Riddle n: an English word and a goal three changes away, where the step that looks closest leads astray. Links depend on the draw.
  const RIDDLE = 3, look = (w) => T.plain(w.s);
  T.wordRiddle = (n) => {
    const r = T.rng('way', n);
    for (const m of r.shuffle(T.MEANINGS.map((x, i) => i))) {
      const from = T.nameToProto(T.MEANINGS[m].id, { cons: T.CONS, vows: T.VOWS, stressed: (s) => T.word(s, s.findIndex(T.isV)) });
      if (from.s.length < 3) continue;
      const near = new Set([look(from)]);
      let edge = [[from, []]];
      for (let d = 0; d < RIDDLE; d++) {
        const next = new Map();
        for (const [w, steps] of edge) for (const [k, q] of T.fitting(w)) if (T.clean(q) && !near.has(look(q)) && !next.has(look(q))) next.set(look(q), [q, [...steps, k]]);
        for (const s of next.keys()) near.add(s);
        edge = [...next.values()];
      }
      for (const [to, steps] of r.shuffle(edge).slice(0, 12)) {
        let w = from;
        for (let i = 0; i < RIDDLE; i++) w = T.fitting(w).map(([, q]) => [T.distance(q, to), q]).sort((a, b) => a[0] - b[0])[0]?.[1] || w;
        if (look(w) !== look(to) && to.s.length > 2) return { n, m, from, to, steps };
      }
    }
    return null;
  };
  // Riddles whose goal is an English word too, such as salt to salad.
  T.GOOD_RIDDLES = [8, 6650, 100, 1191, 79, 15, 1122, 465, 5094, 136, 1359, 728, 252, 701, 1747, 2993, 6069, 721, 1343, 135, 1037, 181, 3028, 594, 1666, 59, 291, 3617, 5302, 1014, 656, 1318, 2004, 1968, 624, 907, 568, 5505];
  T.solved = (riddle, w) => look(w) === look(riddle.to);

  // Meaning, Latin without its final m, the sounds with the stressed vowel in capitals, then Spanish, French, Italian. Links depend on this list.
  T.LATIN = [
    ['moon', 'luna', 'lUna', 'luna', 'lune', 'luna'],
    ['star', 'stella', 'stEla', 'estrella', 'étoile', 'stella'],
    ['night', 'nocte', 'nOkte', 'noche', 'nuit', 'notte'],
    ['milk', 'lacte', 'lAkte', 'leche', 'lait', 'latte'],
    ['bread', 'pane', 'pAne', 'pan', 'pain', 'pane'],
    ['full', 'plenu', 'plEnu', 'lleno', 'plein', 'pieno'],
    ['goat', 'capra', 'kApra', 'cabra', 'chèvre', 'capra'],
    ['life', 'vita', 'vIta', 'vida', 'vie', 'vita'],
    ['door', 'porta', 'pOrta', 'puerta', 'porte', 'porta'],
    ['friend', 'amicu', 'amIku', 'amigo', 'ami', 'amico'],
  ].map(([id, latin, s, ...real]) => ({ id, latin, real, w: T.word([...s.toLowerCase()], [...s].findIndex((x) => x < 'a')) }));
  // Changed forms, as the page writes them, that come out like the word of a real language.
  const MET = { vida: ['vida', 'Spanish'], pan: ['pan', 'Spanish'], kabra: ['cabra', 'Spanish'], amigo: ['amigo', 'Spanish'], noche: ['noche', 'Spanish'], leche: ['leche', 'Spanish'], note: ['notte', 'Italian'], late: ['latte', 'Italian'], ami: ['ami', 'French'] };
  T.metReal = (ws) => ws.flatMap((w, i) => { const q = MET[look(w)]; return q && T.LATIN[i].real.includes(q[0]) ? [[i, ...q]] : []; });
  T.LATIN_STEPS = 8;
  T.speakLatin = (steps) => steps.reduce((ws, n) => ws.map((w) => T.RULES[n].apply(w)), T.LATIN.map((x) => x.w));
  T.reaching = (ws) => T.RULES.map((r, n) => [n, ws.map((w) => r.apply(w))]).map(([n, q]) => [n, q, q.flatMap((w, i) => (T.same(w, ws[i]) ? [] : [i]))]).filter(([, , hit]) => hit.length).sort((a, b) => b[2].length - a[2].length);
  T.shared = (a, b) => a.filter((w, i) => T.distance(w, b[i]) <= 0.38).length;
})();
