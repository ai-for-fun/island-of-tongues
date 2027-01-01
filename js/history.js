(() => {
  const T = globalThis.T;
  T.GEN = 80;
  T.YEARS = 25;
  const BASE = T.MEANINGS.length;
  T.P = { split: 0.23, alike: 0.21, reach: 9.5, pass: 2.1, novelty: 0.065, shift: 0.3 };
  const P = T.P;

  // With `luck` the land and the first language stay the same and only chance falls differently.
  T.makeWorld = (number, edits = [], luck = 0, ground = null) => {
    T.forget();
    const land = ground || T.makeLand(number, edits);
    const proto = T.protoLanguage(number);
    const seed = luck ? `${number}/${luck}` : number;
    const N = land.villages.length, { D } = land;
    const contact = D.map((row) => row.map((d) => (d === 0 || d > T.RANGE ? 0 : Math.exp(-d / P.reach))));
    const near = contact.map((row, i) => row.map((c, j) => [c, j]).filter(([c]) => c > 0.012).sort((a, b) => b[0] - a[0]).map(([, j]) => j));

    const lex = Array.from({ length: N }, () => new Array(T.GEN + 1).fill(null));
    const names = Array.from({ length: N }, () => new Array(T.GEN + 1).fill(null));
    const lang = Array.from({ length: N }, () => new Int16Array(T.GEN + 1).fill(-1));
    const log = Array.from({ length: N }, () => []);
    const founded = new Int16Array(N).fill(-1);
    const waves = [], events = [], langs = [];
    const used = new Set();
    const toponym = land.villages.map((v, i) => T.placeName(number, i, used));
    const cur = new Array(N).fill(null), curName = new Array(N).fill(null), curLang = new Int16Array(N).fill(-1);

    const stemOf = (v, skip = 0) => {
      let s = T.plain(curName[v].s.slice(skip)).replace(/[ʼ]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      s = s.replace(/([rgbd])h/g, '$1').replace(/^([^aeiou]{2})[^aeiou]+/, '$1').replace(/([^aeiou]{2})[^aeiou]+/g, '$1');
      const cut = s.match(/^[^aeiou]*[aeiou]+[^aeiou]+(?:[aeiou]+[^aeiou]*)?/);
      const stem = (cut ? cut[0] : s + 'n').replace(/[aeiou]+$/, '');
      return stem[0].toUpperCase() + stem.slice(1);
    };
    const rude = /f[au][ck]|fag|shit|shat|[ck]unt|di[ck]|co[ck]|[ck]um|tit|ass|sex|nig|rap|porn|pis|puss|slut|anus|peni|nazi|jap|hu[iyj]|khu|pizd|eb[aiu]|blya|suk|mud[ai]/i;
    const stems = [];
    const addLang = (parent, seats, gen) => {
      const fresh = (v) => { const s = stemOf(v); return !rude.test(s) && !stems.some((q) => q.slice(0, 3) === s.slice(0, 3)); };
      const seat = seats.find(fresh) ?? seats.find((v) => !rude.test(stemOf(v)) && !stems.includes(stemOf(v))) ?? seats[0];
      let stem = stemOf(seat);
      if (stems.includes(stem) || rude.test(stem)) stem = stemOf(seat, 2);
      const end = T.rng(seed, 'suffix', langs.length).shuffle(['ic', 'ish', 'an', 'ese', 'ian']).find((e) => !langs.some((l) => l.name === stem + e)) ?? 'ic of the ' + ['north', 'south', 'east', 'west'][langs.length % 4];
      stems.push(stem);
      const l = { id: langs.length, parent, seat, born: gen, died: -1, name: stem + end };
      langs.push(l);
      return l.id;
    };
    const settle = (v, from, gen) => {
      founded[v] = gen;
      cur[v] = from < 0 ? proto.words : cur[from];
      const [a, b] = toponym[v];
      curName[v] = T.join(cur[v][a], cur[v][b], proto.stress);
      curLang[v] = from < 0 ? addLang(-1, [v], gen) : curLang[from];
      log[v].push({ gen, kind: 'found', from });
      events.push({ gen, kind: 'found', v, from });
    };

    const dcache = new Map();
    const apart = (a, b) => {
      const id = a < b ? a * N + b : b * N + a, hit = dcache.get(id);
      if (hit && ((hit.a === cur[a] && hit.b === cur[b]) || (hit.a === cur[b] && hit.b === cur[a]))) return hit.d;
      let t = 0;
      for (let m = 0; m < BASE; m += 3) t += cur[a][m] === cur[b][m] ? 0 : T.distance(cur[a][m], cur[b][m]);
      const d = t / Math.ceil(BASE / 3);
      dcache.set(id, { a: cur[a], b: cur[b], d });
      return d;
    };

    const applyRule = (v, rule) => {
      let n = 0;
      const next = cur[v].map((w) => { const q = rule.apply(w); if (q !== w) n++; return q; });
      return { next, n };
    };
    const takeSound = (v, wave, from, gen) => {
      const rule = T.ruleById[wave.rule];
      const { next, n } = applyRule(v, rule);
      cur[v] = next;
      curName[v] = rule.apply(curName[v]);
      wave.reached[v] = gen;
      wave.size++;
      log[v].push({ gen, kind: 'sound', rule: wave.rule, wave: wave.id, from, n });
    };
    const takeWord = (v, wave, from, gen) => {
      const form = from < 0 ? wave.form : cur[from][wave.m];
      cur[v] = cur[v].map((w, m) => (m === wave.m ? form : w));
      wave.reached[v] = gen;
      wave.size++;
      log[v].push({ gen, kind: 'word', m: wave.m, wave: wave.id, from, form });
    };
    const newWave = (data) => {
      const w = { id: waves.length, reached: new Int16Array(N).fill(-1), size: 0, ...data };
      waves.push(w);
      events.push({ gen: w.gen, kind: w.kind, v: w.origin, wave: w.id });
      return w;
    };
    const coin = (v, m, gen, reason, other) => {
      const r = T.rng(seed, 'coin', v, m, gen);
      const options = T.COMPOUNDS[m].filter(([a, b]) => a !== m && b !== m && a !== other && b !== other && cur[v][a].s.length + cur[v][b].s.length <= 9);
      if (!options.length) return false;
      const parts = r.pick(options);
      const form = T.join(cur[v][parts[0]], cur[v][parts[1]], proto.stress);
      const w = newWave({ kind: 'word', gen, origin: v, m, parts, form, reason, other, old: cur[v][m], vigor: 0.35 + r() * 0.9 });
      takeWord(v, w, -1, gen);
      return true;
    };

    settle(0, -1, 0);
    for (let v = 0; v < N; v++) { lex[v][0] = cur[v]; names[v][0] = curName[v]; lang[v][0] = curLang[v]; }

    for (let g = 1; g <= T.GEN; g++) {
      for (let v = 0; v < N; v++) {
        if (founded[v] >= 0 || land.villages[v].drowned) continue;
        let stay = 1, best = -1, pull = 0;
        for (const u of near[v]) if (founded[u] >= 0 && founded[u] < g) {
          const p = 0.95 * contact[u][v];
          stay *= 1 - Math.min(0.9, p);
          const q = contact[u][v] * (0.5 + T.hash(seed, 'come', u, v));
          if (q > pull) { pull = q; best = u; }
        }
        if (best >= 0 && T.hash(seed, 'settle', v, g) > stay) settle(v, best, g);
      }

      const before = cur.slice();
      for (const w of waves) {
        if (g - w.gen > 12 || g === w.gen) continue;
        const fade = Math.exp(-(g - w.gen) / 7);
        const incoming = [];
        for (let v = 0; v < N; v++) {
          if (!cur[v] || w.reached[v] >= 0 || founded[v] >= g) continue;
          let stay = 1, best = -1, pull = 0;
          for (const u of near[v]) {
            if (w.reached[u] < 0 || w.reached[u] >= g) continue;
            const alike = Math.exp(-((apart(u, v) / P.alike) ** 2));
            const p = Math.min(0.92, P.pass * contact[u][v] * w.vigor * fade * alike);
            stay *= 1 - p;
            if (p > pull) { pull = p; best = u; }
          }
          if (best >= 0 && T.hash(seed, 'pass', w.id, v, g) > stay) incoming.push([v, best]);
        }
        for (const [v, u] of incoming) {
          if (w.kind === 'sound') {
            const { n } = applyRule(v, T.ruleById[w.rule]);
            if (n) takeSound(v, w, u, g);
          } else if (w.reached[u] >= 0) takeWord(v, w, u, g);
        }
      }

      for (let v = 0; v < N; v++) {
        if (!cur[v] || founded[v] >= g) continue;
        const r = T.rng(seed, 'novelty', v, g);
        if (r() < P.novelty) {
          const len = cur[v].reduce((t, w) => t + w.s.length, 0) / BASE;
          const recent = new Set(log[v].filter((e) => e.kind === 'sound' && g - e.gen < 14).map((e) => e.rule));
          const pool = [];
          let total = 0;
          for (const rule of T.RULES) {
            if (recent.has(rule.id) || (rule.when && !rule.when(cur[v]))) continue;
            let n = 0, grow = 0;
            for (const w of cur[v]) { const q = rule.apply(w); if (q !== w) { n++; grow += q.s.length - w.s.length; } }
            if (n < 4) continue;
            let p = rule.weight * Math.sqrt(Math.min(n, 26));
            if (grow < 0) p *= Math.max(0.04, Math.min(1, (len - 3.0) / 1.2)) ** (1 + Math.min(2, -grow / 20));
            if (grow > 0) p *= Math.max(0.15, Math.min(1.5, (5.6 - len) / 1.4));
            total += p;
            pool.push([p, rule.id]);
          }
          let t = r() * total;
          for (const [p, id] of pool) if ((t -= p) <= 0) {
            takeSound(v, newWave({ kind: 'sound', gen: g, origin: v, rule: id, vigor: 0.18 + 1.25 * r() ** 1.4 }), -1, g);
            break;
          }
        }
        if (r() < 0.012) coin(v, Math.floor(r() * BASE), g, 'fashion');
      }

      for (let v = 0; v < N; v++) {
        if (!cur[v] || founded[v] >= g) continue;
        const seen = new Map();
        for (let m = 0; m < BASE; m++) {
          const w = cur[v][m];
          if (w.s.length < 2 && T.hash(seed, 'worn', v, m, g) < 0.4) { coin(v, m, g, 'worn'); continue; }
          const k = w.s.join('.');
          if (seen.has(k)) {
            const o = seen.get(k);
            if (T.hash(seed, 'clash', v, m, o, g) < 0.16) {
              const first = T.hash(seed, 'loser', m, o) < 0.5;
              if (!coin(v, first ? m : o, g, 'clash', first ? o : m)) coin(v, first ? o : m, g, 'clash', first ? m : o);
            }
          } else seen.set(k, m);
        }
      }

      for (let v = 0; v < N; v++) {
        if (!cur[v] || founded[v] >= g) continue;
        const L = curLang[v];
        const kin = curLang.reduce((n, l) => n + (l === L), 0);
        if (kin > 2) continue;
        for (const u of near[v]) {
          if (!cur[u] || curLang[u] === L) continue;
          const crowd = curLang.reduce((n, l) => n + (l === curLang[u]), 0);
          if (crowd < 5 || g - langs[L].born < 6) continue;
          if (T.hash(seed, 'shift', v, u, g) < P.shift * contact[u][v]) {
            const old = { lex: cur[v], lang: L };
            cur[v] = cur[u];
            curLang[v] = curLang[u];
            for (const w of waves) w.reached[v] = w.reached[u];
            log[v].push({ gen: g, kind: 'shift', from: u });
            events.push({ gen: g, kind: 'shift', v, from: u, old: L, now: curLang[u] });
            if (kin === 1) {
              langs[L].died = g;
              langs[L].last = old.lex;
              langs[L].lastAt = v;
              events.push({ gen: g, kind: 'death', lang: L, v, now: curLang[u] });
            }
            break;
          }
        }
      }

      const alive = [...new Set(curLang)].filter((l) => l >= 0);
      for (const L of alive) {
        const members = [];
        for (let v = 0; v < N; v++) if (curLang[v] === L) members.push(v);
        if (members.length < 2) continue;
        const group = new Map(members.map((v) => [v, -1])), parts = [];
        for (const s of members) {
          if (group.get(s) >= 0) continue;
          const part = [s];
          group.set(s, parts.length);
          for (let i = 0; i < part.length; i++) for (const o of members) if (group.get(o) < 0 && apart(part[i], o) < P.split * (contact[part[i]][o] > 0.012 ? 1 : 0.86)) { group.set(o, parts.length); part.push(o); }
          parts.push(part);
        }
        const gap = (a, b) => { let d = 9; for (const x of a) for (const y of b) d = Math.min(d, apart(x, y)); return d; };
        for (const part of parts.slice().sort((a, b) => a.length - b.length)) {
          if (part.length > 1 || parts.length < 2) continue;
          let to = null, least = P.split * 1.3;
          for (const o of parts) if (o !== part) { const d = gap(part, o); if (d < least) { least = d; to = o; } }
          if (to) { to.push(...part); parts.splice(parts.indexOf(part), 1); }
        }
        if (parts.length < 2) continue;
        const seat = langs[L].seat;
        parts.sort((a, b) => b.length - a.length || (b.includes(seat) ? 1 : 0) - (a.includes(seat) ? 1 : 0));
        if (!parts[0].includes(seat)) langs[L].seat = parts[0][0];
        for (const part of parts.slice(1)) {
          const id = addLang(L, part, g);
          for (const v of part) curLang[v] = id;
          events.push({ gen: g, kind: 'split', v: langs[id].seat, lang: id, parent: L, n: part.length });
        }
      }

      for (let v = 0; v < N; v++) { lex[v][g] = cur[v]; names[v][g] = curName[v]; lang[v][g] = curLang[v]; }
    }

    return { seed: number, edits, luck, land, proto, N, contact, near, lex, names, lang, log, founded, waves, events, langs, toponym, BASE };
  };

  // Rebuilds a form from the log alone: [{gen, w, why}], first step is the ancestor.
  T.trace = (world, v, gen, start, { m = -1, suffix = null, village = false } = {}) => {
    const { proto, log } = world;
    const chain = (v0, g0) => {
      let at = -1;
      const L = log[v0];
      for (let i = 0; i < L.length && L[i].gen <= g0; i++) if (L[i].kind === 'found' || L[i].kind === 'shift') at = i;
      const own = L.slice(at + 1).filter((e) => e.gen <= g0).map((e) => ({ ...e, v: v0 }));
      const from = L[at].from;
      return from < 0 ? own : [...chain(from, L[at].gen - (L[at].kind === 'found' ? 1 : 0)), { gen: L[at].gen, kind: L[at].kind, from, v: v0 }, ...own];
    };
    let events = chain(v, gen);
    if (village) events = log[v].filter((e) => e.gen <= gen && e.kind !== 'found' && e.gen >= world.founded[v]).map((e) => ({ ...e, v }));
    let w = T.word(start.s, start.k), tail = suffix && T.word(['a', ...suffix], 0);
    if (suffix) w = proto.stressed(start.s.concat(suffix));
    w = suffix ? T.tidy(w) : w;
    const steps = [{ gen: village ? world.founded[v] : 0, w, why: null, v: 0 }];
    for (const e of events) {
      let q = w;
      if (e.kind === 'sound') {
        const rule = T.ruleById[e.rule];
        q = rule.apply(w);
        if (tail) tail = rule.apply(tail);
      } else if (e.kind === 'word' && e.m === m) {
        q = e.form;
        if (tail) q = T.tidy(T.word(e.form.s.concat(tail.s.slice(tail.k + 1)), e.form.k));
      } else continue;
      if (e.kind === 'word' || !T.same(q, w)) steps.push({ gen: e.gen, w: q, why: e, v: e.v });
      w = q;
    }
    return steps;
  };
  T.wordTrace = (world, v, gen, m) => T.trace(world, v, gen, world.proto.words[m], { m });
  T.wordForm = (world, v, gen, m, suffix) => (suffix ? T.trace(world, v, gen, world.proto.words[m], { m, suffix: world.proto.affix[suffix] }).at(-1).w : world.lex[v][gen][m]);
  // What a newcomer's word sounds like in every village and every step of time: [village][gen].
  T.follow = (world, start) => world.log.map((L, v) => {
    const out = new Array(T.GEN + 1).fill(null);
    const turns = L.filter((e) => e.kind === 'found' || e.kind === 'shift').map((e) => e.gen);
    turns.forEach((from, i) => {
      const to = i + 1 < turns.length ? turns[i + 1] - 1 : T.GEN;
      if (to < from) return;
      const steps = T.trace(world, v, to, start);
      for (let g = from, n = 0; g <= to; g++) {
        while (n + 1 < steps.length && steps[n + 1].gen <= g) n++;
        out[g] = steps[n].w;
      }
    });
    return out;
  });
  T.nameTrace = (world, v, gen) => {
    const g = world.founded[v], [a, b] = world.toponym[v];
    return T.trace(world, v, gen, T.join(world.lex[v][g][a], world.lex[v][g][b], world.proto.stress), { village: true });
  };
  T.langsAt = (world, gen) => {
    const n = new Map();
    for (let v = 0; v < world.N; v++) { const l = world.lang[v][gen]; if (l >= 0) n.set(l, (n.get(l) || 0) + 1); }
    return n;
  };
})();
