(() => {
  const T = globalThis.T;
  const { isV, isC, isObs, isFront, manner, place, voiced } = T;

  const rewrite = (w, f) => {
    const out = [];
    let heir = -1;
    w.s.forEach((x, i) => {
      const st = i === w.k, r = f(x, i, w.s, st);
      const a = r === undefined ? [x] : r === '' ? [] : Array.isArray(r) ? r : [r];
      if (st) heir = out.length;
      let mark = st ? (a.length > 1 && isV(a[0]) ? 0 : a.findIndex(isV)) : -1;
      a.forEach((y, n) => out.push({ x: y, st: n === mark }));
    });
    if (heir >= 0 && !out.some((q) => q.st)) {
      let best = -1;
      out.forEach((q, i) => { if (isV(q.x) && (best < 0 || Math.abs(i - heir) < Math.abs(best - heir))) best = i; });
      if (best >= 0) out[best].st = true;
    }
    return T.fromCells(out);
  };
  const shed = (w, pred) => {
    let cur = w;
    for (let i = cur.s.length - 1; i >= 0; i--) {
      if (!isV(cur.s[i]) || i === cur.k || !pred(cur.s, i, cur.k)) continue;
      const s = cur.s.slice(0, i).concat(cur.s.slice(i + 1));
      if (!T.legal(s)) continue;
      cur = { s, k: cur.k > i ? cur.k - 1 : cur.k };
    }
    return cur;
  };
  const map = (table, when) => (w) => rewrite(w, (x, i, s, st) => (x in table && (!when || when(s, i, st)) ? table[x] : undefined));
  const mid = (s, i) => isV(s[i - 1]) && isV(s[i + 1]);
  const last = (s, i) => i === s.length - 1;
  const coda = (s, i) => isV(s[i - 1]) && !isV(s[i + 1]) && !(s[i + 1] && manner(s[i + 1]) === 'gli');
  const open = (s, i) => !isC(s[i + 1]) || isV(s[i + 2]);
  const cells = (w, f) => { const c = T.toCells(w); f(c); return T.fromCells(c); };

  const R = [
    ['stops-breathe', 'Stops turn breathy', 'p t k → f θ x', 3, 'Latin pater, tres, cornu beside English father, three, horn.',
      map({ p: 'f', t: 'θ', k: 'x' }, (s, i) => !(isObs(s[i - 1]) || isObs(s[i + 1])))],
    ['stops-harden', 'Voiced stops lose their voice', 'b d g → p t k', 2.4, 'Latin duo, genu beside English two, knee.',
      map({ b: 'p', d: 't', g: 'k' })],
    ['stops-voice', 'Stops soften between vowels', 'p t k → b d g / V_V', 4, 'Latin lupus, vita, amica became Spanish lobo, vida, amiga.',
      map({ p: 'b', t: 'd', k: 'g' }, mid)],
    ['stops-loosen', 'Voiced stops loosen between vowels', 'b d g → β ð ɣ / V_V', 2.6, 'Spanish nada: the d is the th of English this.',
      map({ b: 'β', d: 'ð', g: 'ɣ' }, mid)],
    ['loose-vanish', 'Loose consonants vanish', 'β ð ɣ → ∅ / V_V', 1.7, 'Latin videre became Spanish ver; ligare became French lier.',
      map({ β: '', ð: '', ɣ: '' }, mid)],
    ['loose-harden', 'Loose consonants close up again', 'β ð ɣ θ → b d g t', 1.6, 'English that, three beside Swedish det, tre.',
      map({ β: 'b', ð: 'd', ɣ: 'g', θ: 't' })],
    ['end-unvoice', 'Voice dies at the end of a word', 'b d g z → p t k s / _#', 2.6, 'German Tag ends in k, and Russian sad, garden, ends in t.',
      map({ b: 'p', d: 't', g: 'k', v: 'f', β: 'f', ð: 'θ', z: 's', ʒ: 'ʃ', ɣ: 'x', dʒ: 'tʃ' }, last)],
    ['end-high-drop', 'Weak final vowels fall silent', 'i u y ə → ∅ / _#', 2.2, 'Latin murus, wall, became French mur.',
      (w) => shed(w, (s, i) => last(s, i) && ['i', 'u', 'y', 'ə'].includes(s[i]))],
    ['end-drop', 'Final vowels fall silent', 'V → ∅ / _#', 1.3, 'Old English nama lost its ending and became name.',
      (w) => shed(w, (s, i) => last(s, i))],
    ['middle-drop', 'Weak middle vowels are swallowed', 'V → ∅ / unstressed, inside', 1.5, 'Latin oculus was already oclus in the street; English says ev’ry for every.',
      (w) => shed(w, (s, i) => !last(s, i) && i > 0)],
    ['umlaut', 'Vowels lean toward a coming i', 'a o u → e ø y / _Ci', 3.4, 'This is why English has foot but feet, and mouse but mice.',
      map({ a: 'e', o: 'ø', u: 'y' }, (s, i) => { let j = i + 1; while (isC(s[j]) && s[j] !== 'j') j++; return j > i + 1 && (s[j] === 'i' || s[j] === 'j'); })],
    ['s-to-h', 'S thins to h', 's → h / _V', 2, 'Latin septem beside Greek hepta, seven.',
      map({ s: 'h' }, (s, i) => isV(s[i + 1]) && !isC(s[i - 1]))],
    ['h-drop', 'H is dropped', 'h → ∅', 2, 'Latin habere became Italian avere.', map({ h: '' })],
    ['s-to-r', 'S between vowels turns to r', 's z → r / V_V', 1.6, 'Latin flos, flower, but floris, of the flower.', map({ s: 'r', z: 'r' }, mid)],
    ['s-to-z', 'Hissing sounds pick up voice', 's f θ ʃ x → z v ð ʒ ɣ / V_V', 2, 'English wolf but wolves, house but houses.', map({ s: 'z', f: 'v', θ: 'ð', ʃ: 'ʒ', x: 'ɣ' }, mid)],
    ['l-to-w', 'L after a vowel melts into w', 'l → w / V_', 2.2, 'Brazilians end the name of their country in a w.', map({ l: 'w' }, coda)],
    ['nasal-vowels', 'Vowels swallow the n', 'Vn → Ṽ', 2, 'Latin bonus became French bon, with no n left to hear.',
      (w) => cells(w, (c) => {
        const N = { a: 'ã', ə: 'ã', e: 'ẽ', i: 'ẽ', y: 'ẽ', ø: 'ẽ', o: 'õ', u: 'õ' };
        for (let i = c.length - 1; i > 0; i--) if (['n', 'm', 'ŋ'].includes(c[i].x) && !(c[i + 1] && (isV(c[i + 1].x) || manner(c[i + 1].x) === 'gli')) && N[c[i - 1].x]) { c[i - 1].x = N[c[i - 1].x]; c.splice(i, 1); }
      })],
    ['nasal-lost', 'Nasal vowels clear', 'ã ẽ õ → a e u', 1.8, 'Polish ręka, hand, kept the nasal vowel; Russian ruka lost it.', map({ ã: 'a', ẽ: 'e', õ: 'u' })],
    ['w-to-v', 'W tightens to v', 'w → v / _V', 2.2, 'Latin vinum began like English wine; Italian vino does not.', map({ w: 'v' }, (s, i) => isV(s[i + 1]))],
    ['w-to-gw', 'W at the start grows a g', 'w → gw / #_', 1.2, 'English war beside French guerre: one Germanic word.', map({ w: ['g', 'w'] }, (s, i) => i === 0 && isV(s[1]))],
    ['kw-to-p', 'Kw closes into p', 'kw gw → p b', 2.4, 'Latin aqua, water, became Romanian apă.',
      (w) => cells(w, (c) => { for (let i = c.length - 2; i >= 0; i--) if (c[i + 1].x === 'w' && (c[i].x === 'k' || c[i].x === 'g')) { c[i].x = c[i].x === 'k' ? 'p' : 'b'; c.splice(i + 1, 1); } })],
    ['f-to-h', 'F thins to h', 'f → h / _V', 1.7, 'Latin filius became Spanish hijo, and later even the h fell silent.', map({ f: 'h' }, (s, i) => isV(s[i + 1]))],
    ['p-to-h', 'P thins to h', 'p → h / _V', 1.3, 'Japanese hana, flower, was once pana.', map({ p: 'h' }, (s, i) => isV(s[i + 1]) && !isC(s[i - 1]))],
    ['th-to-f', 'Th slips to f', 'θ ð → f v', 1.4, 'In London, think can come out as fink.', map({ θ: 'f', ð: 'v' })],
    ['mid-raise', 'Middle vowels climb', 'e o → i u / stressed', 1.9, 'English see and moon were once said with a long e and a long o.', map({ e: 'i', o: 'u' }, (s, i, st) => st)],
    ['a-to-o', 'A rounds to o', 'a → o / stressed', 1.7, 'Old English stan became stone.', map({ a: 'o' }, (s, i, st) => st)],
    ['a-to-e', 'A slides forward to e', 'a → e / stressed, open syllable', 1.7, 'Latin mare, sea, became French mer.', map({ a: 'e' }, (s, i, st) => st && open(s, i) && !isV(s[i + 1]) && !['j', 'w'].includes(s[i + 1]))],
    ['u-to-y', 'U moves to the front of the mouth', 'u → y', 1.5, 'Latin luna became French lune.', map({ u: 'y' })],
    ['unround', 'Rounded front vowels relax', 'y ø → i e', 1.8, 'Old English mys, said with a French u, became mice.', map({ y: 'i', ø: 'e' })],
    ['high-break', 'High vowels break in two', 'i u → aj aw / stressed', 1.7, 'Old English hus and wif became house and wife.', map({ i: ['a', 'j'], u: ['a', 'w'] }, (s, i, st) => st && !isV(s[i + 1]) && s[i + 1] !== 'j' && s[i + 1] !== 'w')],
    ['mid-break', 'Middle vowels break in two', 'e o → je wo / stressed', 1.5, 'Latin petra, focus became Italian pietra, fuoco.', map({ e: ['j', 'e'], o: ['w', 'o'] }, (s, i, st) => st && open(s, i) && (i < 2 || isV(s[i - 2])) && !['j', 'w'].includes(s[i - 1]))],
    ['smooth', 'Double vowels smooth out', 'aj aw → e o', 2.4, 'Latin aurum, gold, became Italian oro.',
      (w) => cells(w, (c) => { for (let i = c.length - 2; i >= 0; i--) if (c[i].x === 'a' && (c[i + 1].x === 'j' || c[i + 1].x === 'w') && !(c[i + 2] && isV(c[i + 2].x))) { c[i].x = c[i + 1].x === 'j' ? 'e' : 'o'; c.splice(i + 1, 1); } })],
    ['weak-blur', 'Unstressed vowels blur', 'V → ə / unstressed', 1.6, 'English about, sofa: the weak vowel is always the same one.', map({ a: 'ə', e: 'ə', o: 'ə', i: 'ə', u: 'ə', ø: 'ə', y: 'ə' }, (s, i, st) => !st && i > 0)],
    ['weak-lower', 'Weak i and u sink', 'i u → e o / unstressed', 1.7, 'Latin murum became Italian muro.', map({ i: 'e', u: 'o' }, (s, i, st) => !st && !isV(s[i - 1]) && !isV(s[i + 1]))],
    ['blur-drop', 'The blurred vowel disappears', 'ə → ∅', 2, 'French petit is mostly heard as p’tit.', (w) => shed(w, (s, i) => s[i] === 'ə')],
    ['k-to-ch', 'K, g and kh soften before i and e', 'k g x → tʃ dʒ ʃ / _i e', 3.6, 'Latin centum had a hard k; Italian cento starts with ch.', map({ k: 'tʃ', g: 'dʒ', x: 'ʃ', ɣ: 'ʒ' }, (s, i) => isFront(s[i + 1]) || s[i + 1] === 'j')],
    ['t-to-ch', 'T, d and s soften before i', 't d s → tʃ dʒ ʃ / _i', 2.6, 'Japanese has chi where you would expect ti.', map({ t: 'tʃ', d: 'dʒ', s: 'ʃ', z: 'ʒ' }, (s, i) => ['i', 'j', 'y'].includes(s[i + 1]) && s[i - 1] !== 's')],
    ['t-to-ts', 'T starts to hiss', 't → ts / _V', 1.3, 'English ten beside German zehn, said tsen.', map({ t: 'ts' }, (s, i) => isV(s[i + 1]) && !isC(s[i - 1]))],
    ['n-to-ny', 'N and l melt before i', 'n l → ɲ ʎ / _i', 1.8, 'Latin seniorem, filia became Italian signore, figlia.', map({ n: 'ɲ', l: 'ʎ' }, (s, i) => ['i', 'j'].includes(s[i + 1]) && !isC(s[i - 1]))],
    ['ly-to-y', 'Melted l becomes y', 'ʎ → j', 2.2, 'Most Spanish speakers now say llave, key, with a plain y.', map({ ʎ: 'j' })],
    ['ch-to-sh', 'Ch wears down to sh', 'tʃ dʒ → ʃ ʒ', 2.6, 'English borrowed chief before French made this change, and chef after it.', map({ tʃ: 'ʃ', dʒ: 'ʒ' })],
    ['ts-to-s', 'Ts wears down to s', 'ts → s', 2.4, 'Old French cent, hundred, began with ts.', map({ ts: 's' })],
    ['sh-to-kh', 'Sh falls back into the throat', 'ʃ ʒ → x', 1.4, 'The x in Don Quixote was sh; French Quichotte still remembers it.', map({ ʃ: 'x', ʒ: 'x' })],
    ['kh-to-h', 'Kh thins to h', 'x → h', 2, 'The h of English hundred was once a rough kh.', map({ x: 'h' })],
    ['throat-r', 'R moves to the throat', 'r → ʁ', 2, 'French r was once rolled with the tongue, as in Italian; Paris moved it to the throat.', map({ r: 'ʁ' })],
    ['r-drop', 'R after a vowel goes silent', 'r → ∅ / V_', 1.8, 'London car, park.', map({ r: '', ʁ: '' }, coda)],
    ['r-hop', 'R and l trade places with the vowel', 'VrC → rVC', 1.5, 'Old Slavic gord-, town, became Bulgarian grad.',
      (w) => cells(w, (c) => { for (let i = 1; i < c.length - 2; i++) if (isV(c[i].x) && isC(c[i - 1].x) && T.isObs(c[i - 1].x) && !(c[i - 2] && isC(c[i - 2].x)) && ['r', 'l', 'ʁ'].includes(c[i + 1].x) && isC(c[i + 2].x)) { [c[i], c[i + 1]] = [c[i + 1], c[i]]; } })],
    ['r-echo', 'The vowel echoes after r', 'VrC → VrVC', 1.3, 'Old Slavic gord-, town, became Russian gorod.',
      (w) => cells(w, (c) => { for (let i = c.length - 3; i >= 1; i--) if (isV(c[i].x) && ['r', 'l', 'ʁ'].includes(c[i + 1].x) && isC(c[i + 2].x)) c.splice(i + 2, 0, { x: c[i].x, st: false }); })],
    ['l-to-r', 'L turns to r after a consonant', 'pl kl → pr kr', 1.3, 'Latin placere, to please, became Portuguese prazer.', map({ l: 'r' }, (s, i) => isObs(s[i - 1]))],
    ['cl-to-ly', 'Pl and kl collapse', 'pl kl fl → ʎ / #_', 2, 'Latin plenus, clavis became Spanish lleno, llave.', (w) => (['p', 'k', 'f'].includes(w.s[0]) && w.s[1] === 'l' ? { s: ['ʎ', ...w.s.slice(2)], k: w.k - 1 } : w)],
    ['n-adapts', 'N adapts to its neighbour', 'np nk → mp ŋk', 2, 'In- plus possible gives impossible.', map({ n: 'm', m: 'n' }, (s, i) => s[i] === 'n' ? place(s[i + 1]) === 'lab' && isObs(s[i + 1]) : isObs(s[i + 1]) && place(s[i + 1]) === 'cor')],
    ['ng-fuse', 'N and g fuse', 'ng → ŋ', 2.2, 'English sing: the g is written and no longer said.', (w) => cells(w, (c) => { for (let i = c.length - 2; i > 0; i--) if (['n', 'ŋ'].includes(c[i].x) && ['g', 'ɣ'].includes(c[i + 1].x)) { c[i].x = 'ŋ'; c.splice(i + 1, 1); } })],
    ['stops-merge', 'The first of two stops gives way', 'kt pt → t', 2.2, 'Latin octo, septem became Italian otto, sette.', map({ p: '', t: '', k: '', b: '', d: '', g: '' }, (s, i) => i > 0 && ['stop', 'affr'].includes(manner(s[i + 1])) && isC(s[i + 1]))],
    ['kt-to-yt', 'K and kh before t melt to y', 'kt xt → jt', 1.8, 'Latin noctem, lactem became Portuguese noite, leite.', map({ k: 'j', x: 'j' }, (s, i) => isV(s[i - 1]) && ['t', 's', 'd', 'θ'].includes(s[i + 1]))],
    ['s-swallow', 'S before a consonant is lost', 's → ∅ / V_C', 1.8, 'Latin festa became French fête; the little roof marks the missing s.', map({ s: '', z: '' }, (s, i) => isV(s[i - 1]) && isC(s[i + 1]))],
    ['st-to-sht', 'S thickens before a stop', 'st sp → ʃt ʃp', 1.5, 'German Stein, Spiel are said with sh.', map({ s: 'ʃ' }, (s, i) => isC(s[i + 1]) && manner(s[i + 1]) === 'stop')],
    ['kn-to-n', 'A stop before n goes silent', 'kn tn gn → n / #_', 2, 'English knee and gnaw still write it.', (w) => (isObs(w.s[0]) && manner(w.s[0]) === 'stop' && T.isC(w.s[1]) && manner(w.s[1]) === 'nas' ? { s: w.s.slice(1), k: w.k - 1 } : w)],
    ['e-before-st', 'A vowel props up st', 'sC → esC / #_', 1.8, 'Latin schola, stella became Spanish escuela, estrella.', (w) => (['s', 'ʃ'].includes(w.s[0]) && isC(w.s[1]) && isObs(w.s[1]) ? { s: ['e', ...w.s], k: w.k + 1 } : w)],
    ['y-to-j', 'Y at the start hardens', 'j → dʒ / #_', 1.5, 'Latin Iulius became Italian Giulio.', map({ j: 'dʒ' }, (s, i) => i === 0)],
    ['t-catch', 'T becomes a catch in the throat', 't → ʔ / V_', 1.4, 'London water without its t.', map({ t: 'ʔ' }, (s, i) => isV(s[i - 1]) && !isC(s[i + 1]))],
    ['k-catch', 'K becomes a catch in the throat', 'k → ʔ', 1.1, 'Polynesian ika, fish, is iʼa in Hawaiian.', map({ k: 'ʔ' }, (s, i) => !isC(s[i + 1]) && !isC(s[i - 1]))],
    ['t-to-k', 'T moves into the place of k', 't → k', 6, 'Maori tapu, tangata beside Hawaiian kapu, kanaka.', map({ t: 'k' }, (s, i) => s[i - 1] !== 's'), (lex) => !lex.some((w) => w.s.includes('k'))],
    ['catch-drop', 'The catch in the throat is lost', 'ʔ → ∅', 1.8, 'Tongan ʻuha, rain, is simply ua in Maori.', map({ ʔ: '' })],
    ['end-m-to-n', 'Final m becomes n', 'm → n / _#', 1.4, 'Latin rem, thing, became French rien.', map({ m: 'n' }, last)],
    ['end-stop-drop', 'Final consonants fall silent', 'p t k s → ∅ / _#', 1.2, 'French loup, petit, temps: letters kept, sounds gone.',
      (w) => (w.s.length > 2 && isObs(w.s[w.s.length - 1]) && !voiced(w.s[w.s.length - 1]) ? { s: w.s.slice(0, -1), k: w.k } : w)],
    ['b-to-v', 'B between vowels becomes v', 'b β → v / V_V', 2, 'Latin caballus became Italian cavallo.', map({ b: 'v', β: 'v' }, mid)],
  ];
  T.RULES = R.map(([id, name, change, weight, like, fn, when], n) => ({ id, name, change, weight, like, when, apply: (w) => {
    if (w.after[n]) return w.after[n];
    const r = fn(w);
    return (w.after[n] = r.s.length && r.s.some(isV) ? T.tidy(r) : w);
  } }));
  T.ruleById = Object.fromEntries(T.RULES.map((r) => [r.id, r]));
  T.same = (a, b) => a === b || (a.k === b.k && a.s.length === b.s.length && a.s.every((x, i) => x === b.s[i]));
})();
