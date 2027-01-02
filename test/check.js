const assert = require('assert');
const T = require('./load.js')('sounds', 'rules', 'lexicon', 'land', 'history', 'luck', 'road', 'voice', 'game', 'scribes', 'alphabet', 'find', 'wear');
const N = +process.argv[2] || 100;
const seen = new Set();
const ends = [];
const barren = new Set();
let steps = 0, slow = 0, rounds = 0, roads = 0, letters = 0, finds = 0, names = 0;

for (let n = 1; n <= N; n++) {
  const seed = 'isle-' + n * 37;
  const edits = n % 4 ? [] : [[50, 30, 1], [54, 36, 1], [58, 42, 1], [62, 48, 1], [90, 50, -1]];
  const t = performance.now();
  const w = T.makeWorld(seed, edits);
  slow = Math.max(slow, performance.now() - t);
  const word = (x) => x.s.join('.') + '/' + x.k;

  for (const v of w.lex.keys()) for (const g of [10, 37, 60, 80]) {
    if (!w.lex[v][g]) { assert(w.founded[v] < 0 || w.founded[v] > g, 'unsettled village without a reason'); continue; }
    for (let m = 0; m < w.BASE; m++) {
      const f = w.lex[v][g][m];
      f.s.forEach((x) => seen.add(x));
      assert(f.s.some(T.isV) && T.isV(f.s[f.k]), `${seed}: word without a stressed vowel`);
      if (m % 7 === v % 7 && w.founded[v] < g) {
        assert.equal(word(T.wordTrace(w, v, g, m).at(-1).w), word(f), `${seed}: map and biography disagree at ${v}, ${g}, ${T.MEANINGS[m].id}`);
        steps++;
      }
    }
    assert.equal(word(T.nameTrace(w, v, g).at(-1).w), word(w.names[v][g]), `${seed}: village name ${v} at ${g}`);
    for (const x of w.names[v][g].s) seen.add(x);
  }
  const m0 = n % w.BASE, kept = T.follow(w, w.proto.words[m0]);
  for (const v of w.lex.keys()) for (let g = 0; g <= 80; g += 4) {
    assert.equal(!!kept[v][g], !!w.lex[v][g], `${seed}: a name in village ${v} at ${g} without people, or people without it`);
    if (!kept[v][g] || T.wordTrace(w, v, g, m0).some((s) => s.why && s.why.kind === 'word')) continue;
    assert.equal(word(kept[v][g]), word(w.lex[v][g][m0]), `${seed}: a name does not change like the other words in village ${v} at ${g}`);
    names++;
  }
  for (const g of [0, 20, 40, 60, 80]) {
    const map = [...T.langsAt(w, g).keys()].sort((a, b) => a - b);
    const tree = w.langs.filter((l) => l.born <= g && (l.died < 0 || l.died > g)).map((l) => l.id);
    assert.deepEqual(map, tree, `${seed}: languages on the map and in the tree at ${g}`);
  }
  for (const l of w.langs) if (l.died > 0) assert(l.last, 'dead language without its last words');
  assert.equal(new Set(w.langs.map((l) => l.name)).size, w.langs.length, 'two languages share a name');
  ends.push(T.langsAt(w, 80).size);
  for (const g of [40, 80]) for (const to of T.farEnds(w, 0, g)) {
    const stops = T.road(w, 0, to, g);
    roads++;
    assert(stops.length > 1 && stops[0].v === 0 && stops.at(-1).v === to, `${seed}: the road to ${to} does not arrive`);
    assert(stops.every((s) => w.lex[s.v][g] && s.home >= 0 && s.home <= 1 && s.last >= 0 && s.last <= 1), `${seed}: the road to ${to} has an empty stop`);
    assert.equal(new Set(stops.map((s) => s.v)).size, stops.length, `${seed}: the road to ${to} goes in a circle`);
  }
  const abc = [...T.alphabet(w).values()];
  assert.equal(new Set(abc.map((e) => e.id)).size, abc.length, `${seed}: one picture stands for two sounds`);
  for (const e of abc) assert(e.first ? e.w.s[0] === e.sound : e.w.s.includes(e.sound), `${seed}: the picture of ${e.id} has no ${e.sound} in its name`);
  for (const [l] of [...T.langsAt(w, 80)].slice(0, 4)) {
    const f = w.lex[T.seatOf(w, l)][80][n % w.BASE], signs = T.spellOut(w, f);
    assert.equal(signs.length, f.s.length, `${seed}: a sound without a letter`);
    for (const e of signs) for (const g of [0, 40, 80]) {
      const svg = T.letterSvg(T.letterFilm(w, l, e.id), T.handOf(w, l), g, e.dot);
      assert(svg.includes('<path') && !/NaN|Infinity|undefined/.test(svg), `${seed}: broken letter ${e.id}`);
      letters++;
    }
  }
  for (const v of w.lex.keys()) {
    const f = v % 5 === n % 5 && T.makeFind(w, v);
    if (!f) continue;
    finds++;
    const written = f.options.map((m) => f.signs[m].map((e) => e.id + e.dot).join());
    assert(f.options.length === 6 && f.options.includes(f.m) && new Set(written).size === 6, `${seed}: the word found in village ${v} can be read in two ways`);
    for (const m of f.options) for (const e of f.signs[m]) assert(f.table.some((t) => t.id === e.id && t.dot === e.dot && t.sounds.includes(e.as)), `${seed}: a letter in village ${v} has no picture to compare with`);
  }
  for (let r = 0; r < 4; r++) {
    const round = T.makeRound(w, r);
    if (!round) { barren.add(seed); continue; }
    rounds++;
    assert(round.sources.length >= 3 && round.helpers.length >= 1, `${seed}: round ${r} has too little evidence`);
    assert(T.judge(round.proto, round.proto).every((x) => x === 'right'));
    round.sources.forEach(({ v }) => assert.equal(word(T.trace(w, v, 80, w.proto.words[round.m]).at(-1).w), word(w.lex[v][80][round.m]), 'descendant does not follow from the ancestor'));
  }
}

const again = (s) => { const w = T.makeWorld(s); return JSON.stringify([w.lex.map((x) => x[80] && x[80].map((q) => q.s.join(''))), w.langs.map((l) => l.name)]); };
assert.equal(again('isle-7'), again('isle-7'), 'same number, different island');
assert.notEqual(again('isle-7'), again('isle-8'));

const home = T.makeWorld('isle-674');
const found = (v, m) => { const f = T.makeFind(home, v, m); return f && [f.m, f.options]; };
const drawn = require('crypto').createHash('sha256').update(JSON.stringify([...home.lex.keys()].map((v) => [found(v, -1), found(v, v)]))).digest('hex').slice(0, 16);
assert.equal(drawn, 'ed40bedec0d1dc3b', 'links to words and notes that people have already sent would show something else');
for (let m = 0; m < home.BASE; m++) assert.equal(T.makeFind(home, m % 9, m).m, m, 'a note cannot be written with ' + T.MEANINGS[m].id);

const ridge = 'alpalxam5amdamlamtan1an9anhanpanx', beside = 2; // the link under the map in index.html
const split = T.makeWorld('isle-674', ridge.match(/.{3}/g).map((p) => { const n = parseInt(p, 36), c = n >> 1; return [c % 132, Math.floor(c / 132), n & 1 ? 1 : -1]; }));
const cutOff = [...home.lex.keys()].filter((v) => T.understood(home, beside, v, 80) >= 0.7 && T.understood(split, beside, v, 80) < 0.3);
assert(cutOff.length >= 5, 'the ridge under the map no longer separates anybody');

const print = (w) => JSON.stringify([w.lex.map((x) => x[80] && x[80].map((q) => q.s.join(''))), w.langs.map((l) => l.name)]);
const first = print(home), lives = Array.from({ length: T.LIVES }, (_, i) => T.live(home, i + 1));
assert.equal(print(T.makeWorld('isle-674')), first, 'living an island again has changed its first history');
assert.equal(new Set([first, ...lives.map(print)]).size, T.LIVES + 1, 'two histories of one island are the same');
assert.equal(print(T.makeWorld('isle-674', [], 6)), print(lives[5]), 'a link to one of the histories opens another one');
for (const z of lives) assert.deepEqual([z.seed, z.land, z.proto.words.map((q) => q.s.join(''))], [home.seed, home.land, home.proto.words.map((q) => q.s.join(''))], 'another history has another land or other first words');
const often = T.neighbours(home.land).map(([a, b]) => T.parted(lives.map(T.tongues), a, b));
assert(often.filter((n) => n >= T.OFTEN).length >= 3, 'no border of island 674 comes back any more');

const order = require('crypto').createHash('sha256').update(T.RULES.slice(0, 66).map((r) => r.id).join()).digest('hex').slice(0, 16);
assert.equal(order, '985261447bfd0e12', 'links with a row of sound changes would open other changes: add new ones at the end');
assert.deepEqual(T.RULE_GROUPS.flatMap(([, ids]) => ids).sort(), T.RULES.map((r) => r.id).sort(), 'a sound change is missing from the list, or stands there twice');
for (const { id } of T.RULES) if (T.islandFor(id)) assert((T.widest(T.makeWorld('isle-' + T.islandFor(id)), id)?.[1] || 0) >= 4, `the link for ${id} leads to an island where it does not spread`);
for (const name of ['Anna', 'Peter', 'Мария', 'Li', 'Christopher', 'water']) {
  let p = T.wordOf(name, home.proto);
  const steps = [];
  for (let i = 0; i < 20 && T.fitting(p).length; i++) { const f = T.fitting(p), [n, q] = f[(i * 7 + name.length) % f.length]; steps.push(n); p = q; }
  assert(steps.length > 3 && T.wear(T.wordOf(name, home.proto), steps).every((s) => s.hit && s.w.s.some(T.isV)), `${name} breaks when it is worn down`);
  assert.equal(T.wear(T.wordOf(name, home.proto), steps).at(-1).w, p, 'the same changes give a friend another word');
}

const riddles = Array.from({ length: 300 }, (_, i) => T.wordRiddle(i + 1));
for (const q of riddles) {
  assert(q && q.steps.length === 3 && T.wear(q.from, q.steps).every((s) => s.hit && T.clean(s.w)), 'a riddle has no way, or a rude one');
  assert(T.solved(q, T.wear(q.from, q.steps).at(-1).w), `riddle ${q.n} is not solved by its own way`);
  for (const [, a] of T.fitting(q.from)) assert(!T.solved(q, a) && !(T.clean(a) && T.fitting(a).some(([, b]) => T.solved(q, b))), `riddle ${q.n} can be solved in fewer than three changes`);
}
assert.equal(T.GOOD_RIDDLES.map((n) => T.wordRiddle(n)).map((q) => T.plain(q.to.s)).join(' '), 'pater salad one moth here son bind pig hold hare son bone oat ear sigh slip bite war far tog hive bay sir soar wise saw hot bather hone soda user beg sang washer chili sad awe nit', 'a riddle from the good ones has another goal');
const posed = require('crypto').createHash('sha256').update(riddles.slice(0, 50).map((q) => q.m + T.plain(q.to.s)).join()).digest('hex').slice(0, 16);
assert.equal(posed, 'cd569f6eb51d572e', 'links to riddles would ask something else');

assert.equal(T.LATIN.map((x) => x.w.s.join('') + x.w.k).join(' '), 'luna1 stela2 nokte1 lakte1 pane1 plenu2 kapra1 vita1 porta1 amiku2', 'links to Latin would start from other words');
for (let i = 0; i < 300; i++) {
  const r = T.rng('latin', i), steps = [];
  for (let k = 0; k < T.LATIN_STEPS; k++) {
    const good = T.reaching(T.speakLatin(steps)).filter(([, q]) => q.every(T.clean));
    assert(good.length, `no change is left for Latin after ${steps.join()}`);
    steps.push(good[Math.floor(r() * good.length)][0]);
  }
  assert(T.speakLatin(steps).every((x) => T.clean(x) && x.s.some(T.isV)), `Latin breaks after ${steps.join()}`);
}
assert.equal(T.shared(T.speakLatin([]), T.LATIN.map((x) => x.w)), 10, 'Latin does not understand itself');

const w = T.makeWorld('isle-5');
for (const name of ['Александр', 'Мария', 'John', 'Zoë', 'Łukasz', 'Нгуен', 'Ελένη', 'Щукин', 'Xi', 'Jo', 'Йосип', 'Christopher']) {
  const p = T.nameToProto(name, w.proto);
  assert(p && p.s.every((x) => w.proto.cons.includes(x) || w.proto.vows.includes(x)), name);
  assert(p.s.some(T.isV));
}
for (const junk of ['', '   ', '123', '山']) assert.equal(T.nameToProto(junk, w.proto), null);

for (const x of [...T.CONS, ...T.VOWS]) {
  const d = T.speak(T.isV(x) ? T.word(['t', x, 't', 'a'], 1) : T.word(['a', x, 'a'], 0));
  const loud = Math.sqrt(d.reduce((a, q) => a + q * q, 0) / d.length);
  assert(d.every(Number.isFinite) && loud > 0.03, 'silent or broken sound ' + x);
}
const missing = [...T.CONS, ...T.VOWS].filter((x) => !seen.has(x));
ends.sort((a, b) => a - b);
require('./letters.js');
console.log(`${N} islands, ${steps} biographies agree with the map`);
console.log(`languages alive at the end: min ${ends[0]}, median ${ends[N >> 1]}, max ${ends[N - 1]}`);
console.log(`slowest island ${slow.toFixed(0)} ms; sounds never met: ${missing.join(' ') || 'none'}`);
console.log(`${names} names on the map changed like the words around them`);
console.log(`${roads} roads arrive`);
console.log(`${letters} letters can be drawn`);
for (const idea of T.IDEAS) assert(idea.split(' ').length <= 4 && idea.split(' ').every((w) => w in T.M), `an idea for a note uses a word the island does not have: ${idea}`);
for (let day = 20817; day < 20817 + N; day++) {
  const w = T.makeWorld('isle-' + T.dayIsland(day)), q = T.dayWords(w, day);
  assert(q && new Set(q.words).size === 3 && q.words.every((m) => T.makeFind(w, q.v, m)), `day ${day} has no three words to read`);
}
console.log(`${N} days have three words to read`);
console.log(`${finds} found words can be read in one way only`);
console.log(`${rounds} reconstruction rounds are fair; islands without one: ${[...barren].join(' ') || 'none'}`);
