(() => {
  const T = globalThis.T;
  const CHOICES = 6;

  const RUDE = /shit|fu[ck]|fag|[ck]unt|^di[ck]+$|^[ck]o[ck]+$|^[ck]um$|^tit|^ass|^arse|nig+[ae]|^rap|porn|^pis|puss|slut|^anus|penis|nazi|hitl|^k?hu[iyj]|pizd|^eb[aiu]|blya|^suka?$|mudak|^k?hore?$|^sex/i;
  T.decent = (world, v, m) => !RUDE.test(T.plain(world.lex[v][T.GEN][m].s).normalize('NFD').replace(/[\u0300-\u036f]/g, ''));

  T.IDEAS = ['bear ask honey', 'give bread friend', 'cold night big fire', 'wolf ask moon', 'old dog new bone', 'dream big fish', 'three bird one tree', 'mother say sleep', 'small house big heart', 'wind carry song', 'snake two tongue', 'red moon black sea', 'give name star', 'white bear cold foot', 'child ask one word'];

  // One word per village, or the word asked for, among five others that share letters with it. Links depend on it: keep the draw as it is.
  T.makeFind = (world, v, asked = -1) => {
    const lex = world.lex[v] && world.lex[v][T.GEN];
    if (!lex || asked >= world.BASE || (asked >= 0 && !T.decent(world, v, asked))) return null;
    const r = T.rng(world.seed, 'find', v, asked);
    const signs = lex.slice(0, world.BASE).map((w) => T.spellOut(world, w));
    const key = (e) => e.id + (e.dot ? '.' : '');
    const apart = (a, b) => {
      let n = Math.abs(a.length - b.length);
      for (let i = 0; i < Math.min(a.length, b.length); i++) n += a[i].id !== b[i].id;
      return n;
    };
    const shared = (a, b) => new Set(a.map(key).filter((k) => b.some((e) => key(e) === k))).size;
    const all = signs.map((s, m) => m).filter((m) => T.decent(world, v, m)), fit = all.filter((m) => signs[m].length >= 3 && signs[m].length <= 6);
    const drawn = asked < 0 ? r.shuffle(fit.filter((q) => new Set(signs[q].map(key)).size >= 3 && signs[q].filter((e) => e.dot).length < 2)) : [asked];
    for (const m of drawn) {
      const picked = [m];
      const rest = r.shuffle(asked < 0 ? fit : all).map((q) => [q, shared(signs[m], signs[q]) - Math.abs(signs[m].length - signs[q].length) * 3]).sort((a, b) => b[1] - a[1]);
      for (const need of asked < 0 ? [2] : [2, 1]) for (const [q] of rest) if (picked.length < CHOICES && picked.every((p) => apart(signs[p], signs[q]) >= need)) picked.push(q);
      if (picked.length < CHOICES) continue;
      const options = r.shuffle(picked), used = new Map();
      for (const q of options) for (const e of signs[q]) used.set(key(e), { ...e, sounds: new Set([...(used.get(key(e))?.sounds || []), e.as]) });
      return { v, m, options, signs, table: [...used.values()].map((e) => ({ ...e, sounds: [...e.sounds].sort() })).sort((a, b) => a.id.localeCompare(b.id) || a.dot - b.dot) };
    }
    return null;
  };

  // The same island, village and three words for everybody on one day. No sign stands for two sounds in them.
  T.dayIsland = (day) => String(1 + Math.floor(T.rng('day', day)() * 9999));
  const UNLUCKY = /nigh?[aeo]|neg[er]|^jew|kik|dik|kut|^horh?$|^kun|homo|^hui|^huy/i;
  T.clean = (w) => { const s = T.plain(w.s).normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return !RUDE.test(s) && !UNLUCKY.test(s); };
  T.dayWords = (world, day) => {
    const r = T.rng('day', day, 'words');
    const clean = (v, m) => T.makeFind(world, v, m)?.options.every((o) => !UNLUCKY.test(T.plain(world.lex[v][T.GEN][o].s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')));
    for (const v of r.shuffle(world.lex.map((x, i) => i).filter((i) => world.lex[i][T.GEN]))) {
      const words = [], says = new Map();
      for (const m of r.shuffle(T.MEANINGS.map((x, i) => i))) {
        const signs = T.spellOut(world, world.lex[v][T.GEN][m]).map((e) => [e.id + (e.dot ? '.' : ''), e.as]);
        if (signs.length < 3 || signs.length > 5 || signs.filter(([k]) => k.endsWith('.')).length > 1) continue;
        if (signs.some(([k, as]) => (says.get(k) ?? as) !== as) || !clean(v, m)) continue;
        words.push(m);
        for (const [k, as] of signs) says.set(k, as);
        if (words.length === 3) return { v, words };
      }
    }
    return null;
  };
})();
