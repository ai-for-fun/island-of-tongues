(() => {
  const T = globalThis.T;
  const { isV } = T;

  // meaning, kind, compounds that may replace it
  const W = [
    ['water', 'n', ['rain river', 'cold milk']],
    ['fire', 'n', ['red wind', 'house sun']],
    ['stone', 'n', ['earth bone', 'old earth']],
    ['earth', 'n', ['old mother', 'bread mother']],
    ['sky', 'n', ['star house', 'bird sea']],
    ['sun', 'n', ['day eye', 'sky fire']],
    ['moon', 'n', ['night eye', 'cold sun', 'night sun']],
    ['star', 'n', ['night fire', 'sky salt']],
    ['night', 'n', ['sun sleep', 'black day']],
    ['day', 'n', ['sun road', 'white night']],
    ['sea', 'n', ['big water', 'salt water']],
    ['river', 'n', ['water road', 'water snake']],
    ['mountain', 'n', ['big stone', 'sky root']],
    ['wind', 'n', ['sky song', 'sky word']],
    ['rain', 'n', ['sky water', 'sky river']],
    ['snow', 'n', ['white rain', 'cold salt']],
    ['tree', 'n', ['bird house', 'big leaf']],
    ['leaf', 'n', ['tree hand', 'tree ear']],
    ['root', 'n', ['tree foot', 'earth hand']],
    ['bird', 'n', ['sky fish', 'sky child']],
    ['fish', 'n', ['water bird', 'sea leaf']],
    ['dog', 'n', ['house wolf', 'door friend']],
    ['wolf', 'n', ['night dog', 'snow dog']],
    ['bear', 'n', ['honey hand', 'honey father']],
    ['snake', 'n', ['cold road', 'earth fish']],
    ['bee', 'n', ['honey bird', 'honey mother']],
    ['honey', 'n', ['bee milk', 'bee bread']],
    ['milk', 'n', ['white water', 'mother water']],
    ['bread', 'n', ['fire earth', 'house stone']],
    ['salt', 'n', ['sea stone', 'white earth']],
    ['mother', 'n', ['house heart', 'milk friend']],
    ['father', 'n', ['old hand', 'house mountain']],
    ['child', 'n', ['new name', 'small foot']],
    ['friend', 'n', ['bread child', 'road child']],
    ['name', 'n', ['child word', 'door word']],
    ['word', 'n', ['mouth bird', 'tongue leaf']],
    ['tongue', 'n', ['mouth fish', 'word hand']],
    ['mouth', 'n', ['bread door', 'word house']],
    ['eye', 'n', ['dream door', 'head star']],
    ['ear', 'n', ['word door', 'head leaf']],
    ['head', 'n', ['dream house', 'eye mountain']],
    ['hand', 'n', ['bread foot', 'fire friend']],
    ['foot', 'n', ['road hand', 'earth hand']],
    ['heart', 'n', ['blood house', 'blood father']],
    ['blood', 'n', ['red water', 'heart river']],
    ['bone', 'n', ['white root', 'blood stone']],
    ['tooth', 'n', ['mouth stone', 'mouth bone']],
    ['house', 'n', ['sleep stone', 'fire mother']],
    ['door', 'n', ['house mouth', 'house eye']],
    ['road', 'n', ['foot river', 'foot word']],
    ['boat', 'n', ['water house', 'sea foot']],
    ['song', 'n', ['bird word', 'big word']],
    ['sleep', 'n', ['small death', 'night house']],
    ['dream', 'n', ['sleep word', 'night song']],
    ['death', 'n', ['big sleep', 'other house']],
    ['old', 'a', ['white head', 'stone day']],
    ['new', 'a', ['child day', 'snow leaf']],
    ['big', 'a', ['mountain foot', 'bear hand']],
    ['small', 'a', ['child hand', 'salt child']],
    ['cold', 'a', ['snow hand', 'night stone']],
    ['white', 'a', ['milk day', 'snow eye']],
    ['black', 'a', ['night leaf', 'night stone']],
    ['red', 'a', ['blood leaf', 'fire leaf']],
    ['other', 'a', ['road house', 'river friend']],
    ['one', '#', []],
    ['two', '#', ['eye eye', 'hand hand']],
    ['three', '#', ['two one']],
    ['give', 'v', ['hand carry', 'hand road']],
    ['carry', 'v', ['road hand', 'hand road']],
    ['ask', 'v', ['word fish', 'word door']],
    ['say', 'v', ['mouth give', 'word give']],
  ];
  T.MEANINGS = W.map(([id, kind]) => ({ id, kind }));
  T.M = Object.fromEntries(W.map(([id], i) => [id, i]));
  T.COMPOUNDS = W.map(([, , list]) => list.map((c) => c.split(' ').map((p) => T.M[p])));
  const PLACE_FIRST = ['old', 'new', 'big', 'small', 'cold', 'white', 'black', 'red', 'other', 'wolf', 'bear', 'bee', 'snake', 'wind', 'salt', 'moon', 'three', 'two', 'honey', 'mother', 'bird', 'fish', 'snow', 'sun'];
  const PLACE_SECOND = ['water', 'stone', 'river', 'mountain', 'house', 'door', 'tree', 'road', 'root', 'mouth', 'boat', 'fire', 'head', 'earth'];

  T.protoLanguage = (seed) => {
    const r = T.rng(seed, 'proto');
    const extra = r.shuffle(['b', 'd', 'g', 'h', 'w', 'j', 'ts', 'f', 'ŋ']).slice(0, 4);
    if (extra.includes('g') && !extra.includes('b') && !extra.includes('d')) extra[0] = 'd';
    const cons = [...new Set(['p', 't', 'k', 's', 'm', 'n', 'l', 'r', ...extra])];
    const vows = r() < 0.35 ? ['a', 'i', 'u'] : ['a', 'i', 'u', 'e', 'o'];
    const stress = r() < 0.5 ? 'initial' : 'penult';
    const weight = { p: 5, t: 7, k: 7, s: 5, m: 5, n: 6, l: 5, r: 5, b: 3, d: 3, g: 3, h: 3, w: 3, j: 2, ts: 2, f: 3, ŋ: 1.5, a: 9, i: 6, u: 5, e: 4, o: 4 };
    const roll = (set) => {
      let t = set.reduce((q, x) => q + weight[x], 0) * r();
      for (const x of set) if ((t -= weight[x]) <= 0) return x;
      return set[0];
    };
    const codas = ['n', 'r', 'l', 's', 'k', 't'].filter((x) => cons.includes(x));
    const make = (n) => {
      const s = [];
      for (let i = 0; i < n; i++) {
        if (!(i === 0 && r() < 0.12)) s.push(roll(cons));
        s.push(roll(vows));
        const end = i === n - 1;
        if (r() < (n === 1 ? 1 : end ? 0.14 : 0.24)) s.push(roll(codas));
      }
      return s.filter((x, i) => x !== s[i - 1]);
    };
    const stressed = (s) => {
      const v = s.map((x, i) => (isV(x) ? i : -1)).filter((i) => i >= 0);
      return T.word(s, stress === 'initial' || v.length === 1 ? v[0] : v[v.length - 2]);
    };
    const seen = new Set();
    const words = T.MEANINGS.map(({ kind }) => {
      for (;;) {
        const q = r();
        const n = kind === '#' ? (q < 0.5 ? 1 : 2) : q < 0.1 ? 1 : q < 0.72 ? 2 : 3;
        const s = make(n), key = s.join('.');
        const v = s.filter(isV).length;
        if (seen.has(key) || v !== n || s.length < 3 || s.some((x, i) => (x === 'j' && s[i + 1] === 'i') || (x === 'w' && s[i + 1] === 'u'))) continue;
        if (s.some((x, i) => isV(x) && isV(s[i + 1]))) continue;
        seen.add(key);
        return stressed(s);
      }
    });
    const affix = {
      PL: r.pick([['i'], ['r', 'i'], ['t', 'i'], ['s', 'i'], ['k', 'i']]),
      PAST: r.pick([['t', 'a'], ['n', 'a'], ['s', 'a'], ['l', 'a']]),
      ACC: r.pick([['n'], ['m', 'a'], ['t', 'u']]),
      TO: r.pick([['k', 'i'], ['l', 'u'], ['r', 'a']]),
    };
    return { cons, vows, stress, words, affix, stressed };
  };

  T.join = (a, b, stress) => {
    const s = a.s.concat(b.s);
    return T.tidy({ s, k: stress === 'initial' ? a.k : a.s.length + b.k });
  };

  T.placeName = (seed, i, used) => {
    const r = T.rng(seed, 'place', i);
    for (let t = 0; t < 60; t++) {
      const a = r.pick(PLACE_FIRST), b = r.pick(PLACE_SECOND);
      if (a !== b && !used.has(a + b)) { used.add(a + b); return [T.M[a], T.M[b]]; }
    }
    return [T.M.old, T.M.house];
  };

  const LETTERS = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'je', ё: 'jo', ж: 'ʒ', з: 'z', и: 'i', й: 'j', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'tʃ', ш: 'ʃ', щ: 'ʃ', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'ju', я: 'ja', і: 'i', ї: 'ji', є: 'je', ґ: 'g', ў: 'w', ј: 'j', љ: 'lj', њ: 'nj', џ: 'dʒ', ћ: 'tʃ', ђ: 'dʒ',
    a: 'a', b: 'b', c: 'k', d: 'd', e: 'e', f: 'f', g: 'g', h: 'h', i: 'i', j: 'dʒ', k: 'k', l: 'l', m: 'm', n: 'n', o: 'o', p: 'p', q: 'k', r: 'r', s: 's', t: 't', u: 'u', v: 'v', w: 'w', x: 'ks', y: 'i', z: 'z',
    ł: 'w', ø: 'o', æ: 'e', œ: 'e', ß: 's', þ: 't', ð: 'd', đ: 'd', ı: 'i',
    α: 'a', β: 'v', γ: 'g', δ: 'd', ε: 'e', ζ: 'z', η: 'i', θ: 't', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'ks', ο: 'o', π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'i', φ: 'f', χ: 'x', ψ: 'ps', ω: 'o',
  };
  const PAIRS = [['sch', 'ʃ'], ['tch', 'tʃ'], ['ch', 'tʃ'], ['sh', 'ʃ'], ['zh', 'ʒ'], ['th', 't'], ['ph', 'f'], ['ck', 'k'], ['ts', 'ts'], ['ee', 'i'], ['oo', 'u'], ['ou', 'u'], ['qu', 'kw'], ['kh', 'x'], ['ce', 'se'], ['ci', 'si'], ['cy', 'si'], ['ge', 'dʒe'], ['ya', 'ja'], ['yo', 'jo'], ['yu', 'ju'], ['ye', 'je'], ['дж', 'dʒ']];
  const NEAR = {
    b: ['b', 'p'], d: ['d', 't'], g: ['g', 'k'], v: ['w', 'b', 'f', 'p'], f: ['f', 'p'], z: ['s'], ʃ: ['s'], ʒ: ['s'], tʃ: ['ts', 't'], dʒ: ['d', 'j', 't'], ts: ['ts', 's'], x: ['h', 'k'], h: ['h', 'k'], w: ['w', 'b', 'p'], j: ['j', 'i'], e: ['e', 'i'], o: ['o', 'u'],
  };
  T.nameToProto = (text, proto) => {
    let t = text.toLowerCase().trim();
    const keep = { й: '\u0001', ё: '\u0002', ї: '\u0003', ў: '\u0004' };
    t = t.replace(/[йёїў]/g, (c) => keep[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u0001-\u0004]/g, (c) => 'йёїў'['\u0001\u0002\u0003\u0004'.indexOf(c)]);
    const raw = [];
    const push = (str) => { for (const m of str.match(/tʃ|dʒ|ts|./gu) || []) raw.push(m); };
    for (let i = 0; i < t.length;) {
      const p = PAIRS.find(([k]) => t.startsWith(k, i));
      if (p) { push(p[1]); i += p[0].length; continue; }
      if (LETTERS[t[i]]) push(LETTERS[t[i]]);
      i++;
    }
    const all = [...proto.cons, ...proto.vows];
    let s = raw.map((x) => (all.includes(x) ? x : (NEAR[x] || []).find((y) => all.includes(y)))).filter(Boolean);
    s = s.filter((x, i) => x !== s[i - 1]);
    if (!s.length) return null;
    const echo = (i) => { for (let j = i - 1; j >= 0; j--) if (isV(s[j])) return s[j]; for (let j = i + 1; j < s.length; j++) if (isV(s[j])) return s[j]; return 'a'; };
    const codas = ['n', 'r', 'l', 's', 'k', 't', 'm'];
    const out = [];
    s.forEach((x, i) => {
      out.push(x);
      const next = s[i + 1];
      if (isV(x)) { if (isV(next)) out.push(proto.cons.includes('h') ? 'h' : 'n'); return; }
      if (isV(next)) return;
      const prevV = isV(out[out.length - 2]);
      if (!(prevV && codas.includes(x))) out.push(echo(i));
    });
    return proto.stressed(out.slice(0, 14).filter((x, i, a) => x !== a[i - 1]));
  };
})();
