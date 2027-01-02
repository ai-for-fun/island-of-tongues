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
})();
