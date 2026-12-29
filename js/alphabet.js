(() => {
  const T = globalThis.T;
  const FIRST = 20;

  // Strokes on a sheet of 100 by 100, parted by slashes. "o" is a ring: middle and radius.
  const PICTURES = {
    water: '5 28 20 18 35 28 50 38 65 28 80 18 95 28/5 52 20 42 35 52 50 62 65 52 80 42 95 52/5 76 20 66 35 76 50 86 65 76 80 66 95 76',
    fire: '50 4 63 30 80 48 77 78 50 95 23 78 20 50 36 40 50 4/50 52 61 72 50 84 39 72 50 52',
    sun: 'o 50 50 20 20/78 50 95 50/70 70 82 82/50 78 50 95/30 70 18 82/22 50 5 50/30 30 18 18/50 22 50 5/70 30 82 18',
    moon: '66 7 36 14 18 44 28 78 63 94 46 74 40 50 47 26 66 7',
    star: '50 5 22 90 95 38 5 38 78 90 50 5',
    river: '30 5 45 26 28 50 45 75 32 95/58 5 73 26 56 50 73 75 60 95',
    mountain: '5 90 35 22 52 58 68 38 95 90/25 46 34 54 44 44',
    rain: '8 30 92 30/26 44 20 64/52 44 46 64/78 44 72 64/39 70 33 92/65 70 59 92',
    tree: '50 95 50 5/50 62 22 40/50 62 78 40/50 38 30 18/50 38 70 18',
    leaf: '15 88 22 45 50 18 88 8 80 48 55 76 15 88/5 97 74 23/44 56 44 34/42 58 66 58',
    root: '5 14 95 14/50 14 50 95/50 40 18 82/50 40 82 82/34 61 10 58/66 61 90 58',
    bird: '6 34 22 26 36 22 45 36 62 48 95 48 70 70 45 74 28 60 24 42 6 34/45 52 60 60 78 55/46 75 44 95/60 73 62 95',
    fish: '8 50 25 33 48 28 68 40 80 52 95 70/8 50 25 66 48 71 68 60 80 48 95 30/95 30 88 50 95 70/36 36 42 50 36 64/o 24 46 3 3',
    snake: '8 20 20 9 33 20 28 38 15 54 26 70 46 63 55 43 70 37 83 52 75 73 90 92',
    bee: 'o 50 62 16 30/35 54 65 54/35 70 65 70/44 34 16 8 7 34 37 46/56 34 84 8 93 34 63 46',
    eye: '5 50 28 29 50 22 72 29 95 50 72 70 50 77 28 70 5 50/o 50 50 12 12',
    ear: '35 90 30 62 21 36 40 9 68 12 80 36 66 60 58 84 46 95 35 90/40 42 50 26 63 38 50 60',
    mouth: '5 48 34 30 50 38 66 30 95 48 72 68 50 74 28 68 5 48/5 48 50 54 95 48',
    head: '62 95 61 78 76 78 76 62 90 58 77 42 72 18 48 5 22 16 15 44 30 68 28 95/56 38 65 38',
    hand: '32 95 30 72 14 52 8 40 14 37 31 54 28 18 34 14 40 46 42 8 49 7 51 45 58 11 65 13 62 48 74 24 80 28 70 62 66 76 66 95/38 66 50 62 60 66',
    foot: '36 5 40 52 10 74 10 90 76 90 74 58 64 5/21 78 21 89/32 72 32 82',
    tooth: '20 12 50 21 80 12 88 40 72 93 61 62 50 54 39 62 28 93 12 40 20 12',
    heart: '50 94 12 50 14 22 34 13 50 32 66 13 86 22 88 50 50 94',
    bread: '8 72 12 42 35 26 65 26 88 42 92 72 8 72/32 32 40 54/50 30 58 52/68 32 76 54',
    house: '18 45 18 92 82 92 82 45/8 50 50 10 92 50/42 92 42 64 60 64 60 92',
    door: '20 95 20 6 80 6 80 95/8 95 92 95/50 6 50 95/60 52 60 62',
    road: '26 95 44 5/74 95 56 5/50 88 50 70/50 54 50 40/50 28 50 18',
    boat: '5 62 20 90 78 90 95 62 5 62/48 62 48 4/48 8 84 48 48 48',
  };
  const ring = ([x, y, rx, ry]) => Array.from({ length: 15 }, (_, i) => [x + rx * Math.cos((i / 14) * 6.283 - 1.5), y + ry * Math.sin((i / 14) * 6.283 - 1.5)]);
  const strokes = (text) => text.split('/').map((line) => {
    if (line[0] === 'o') return ring(line.slice(2).split(' ').map(Number));
    const n = line.split(' ').map(Number);
    return T.bentLine(n.filter((_, i) => i % 2 === 0).map((x, i) => [x / 100, n[i * 2 + 1] / 100]), 1).map((q) => [q[0] * 100, q[1] * 100]);
  });
  const codes = {};
  T.pictureCode = (id) => (codes[id] = codes[id] || T.packSign(strokes(PICTURES[id])));
  T.PICTURES = Object.keys(PICTURES);

  // In the year 500 one village gives every sound it has the picture of a thing whose name begins with it.
  T.alphabet = (world) => {
    if (world.alphabet) return world.alphabet;
    const lex = world.lex[0][FIRST], out = new Map(), used = new Set();
    const sounds = [...new Set(lex.flatMap((w) => w.s))];
    const things = T.PICTURES.map((id) => ({ id, w: lex[T.M[id]] }));
    const give = (test) => {
      const open = sounds.filter((x) => !out.has(x)).map((x) => [x, things.filter((t) => test(t.w.s, x))]).sort((a, b) => a[1].length - b[1].length);
      for (const [x, list] of open) {
        const free = list.filter((t) => !used.has(t.id)).sort((a, b) => a.w.s.indexOf(x) - b.w.s.indexOf(x) || a.w.s.length - b.w.s.length)[0];
        if (free) { used.add(free.id); out.set(x, { sound: x, ...free, first: free.w.s[0] === x }); }
      }
    };
    give((s, x) => s[0] === x);
    give((s, x) => s.includes(x));
    return (world.alphabet = out);
  };
  T.handOf = (world, l) => T.rng(world.seed, 'hands').shuffle(Object.keys(T.HANDS))[l % 5];

  // A sound that is younger than the letters takes the letter of its nearest relative, with a dot.
  T.spellOut = (world, w) => {
    const abc = T.alphabet(world);
    return w.s.map((x) => {
      if (abc.has(x)) return { ...abc.get(x), as: x, dot: false };
      const near = [...abc.keys()].sort((a, b) => T.segCost(x, a) - T.segCost(x, b))[0];
      return { ...abc.get(near), as: x, dot: true, known: world.lex[0][FIRST].some((q) => q.s.includes(x)) };
    });
  };
  T.letterFilm = (world, l, id) => {
    const films = (world.films = world.films || {}), key = `${l}/${id}`;
    return (films[key] = films[key] || T.copySign(T.pictureCode(id), T.handOf(world, l), Math.floor(T.hash(world.seed, 'scribes', l) * 1e6)));
  };
  T.letterSvg = (film, hand, g, dot) => `<svg viewBox="-14 ${dot ? -34 : -14} 128 ${dot ? 148 : 128}" aria-hidden="true">${T.inkSign(film, hand, g)}${dot ? '<circle cx="50" cy="-20" r="8" fill="currentColor"/>' : ''}</svg>`;
  T.LETTERS_FROM = FIRST;
})();
