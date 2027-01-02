(() => {
  const T = globalThis.T, G = T.GEN, M = T.M;
  const $ = (id) => document.getElementById(id);
  const START = '674';
  const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight', 'twenty-nine', 'thirty'];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const cap = (s) => s.replace(/[^ʼ'’]/, (c) => c.toUpperCase());
  const count = (n) => COUNT[n] || String(n);
  const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  const year = (g) => g * T.YEARS;
  const word = (m) => T.MEANINGS[m].id;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const state = { seed: START, strokes: [], gen: G, m: M.sun, village: 0, mode: 'plain', wave: -1, lang: -1, name: 'Alexander', tool: 'look', allDead: false, game: null, trip: null, find: null, read: [], luck: 0, again: null };
  let base = {}, lives = {};
  let world, view, tree, timer = 0;

  const W = (w) => T.write(w, state.mode);
  const form = (w, cls = '') => `<span class="form ${cls}" lang="und">${W(w)}</span>`;
  const spell = (w) => cap(T.plain(w.s).replace(/[ãẽõ]/g, (c) => ({ ã: 'an', ẽ: 'en', õ: 'on' })[c]));
  const place = (v, g = G) => (world.names[v][g] ? spell(world.names[v][g]) : 'an empty valley');
  const langName = (l) => world.langs[l].name;
  const swatch = (l) => `<span class="swatch" style="background:${world.colors[l]}"></span>`;
  const literal = (parts) => parts.map(word).join('-');
  const members = (l, g) => world.lang.reduce((n, x) => n + (x[g] === l), 0);
  const living = () => [...T.langsAt(world, G)].sort((a, b) => b[1] - a[1]).map(([l]) => l);

  const fill = (el, make) => {
    const acts = [];
    el.innerHTML = make((fn) => `data-a="${acts.push(fn) - 1}"`);
    el.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => acts[+b.dataset.a](b); });
  };

  let speaking = null;
  const quiet = () => {
    if (!speaking) return;
    const s = speaking;
    speaking = null;
    T.hush();
    s.button.classList.remove('live');
    s.step(-1);
  };
  const speak = (button, items, step = () => {}) => {
    if (speaking && speaking.button === button) { quiet(); return; }
    quiet();
    let begun = false;
    const me = (speaking = { button, step });
    button.classList.add('live');
    const ok = T.say(items, (i) => {
      if (speaking !== me) return;
      if (i >= 0) { begun = true; step(i); } else if (begun) quiet();
    });
    if (!ok) { quiet(); $('status').textContent = 'This browser did not let the page play sound.'; }
  };
  const voice = (v) => T.voiceOf(world.seed, v);
  const ear = (act, items, label, step) => `<button type="button" class="ear" aria-label="${label}" ${act((b) => speak(b, items(), step))}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 7h4l5-4v14l-5-4H2zM13 6.5q3 3.5 0 7l1 1q4-4.500 0-9zM15.500 4q5 6 0 12l1 1q6-7 0-14z"/></svg></button>`;

  const today = (d = new Date()) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
  const dateOf = (day) => new Date(day * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const encode = (luck = state.luck) => {
    const pts = state.strokes.flat();
    return `isle-${state.seed}` + landCode(pts) + (luck ? `.life-${luck}` : '');
  };
  const landCode = (pts) => {
    return (pts.length ? '-' + pts.map(([x, y, k]) => ((y * 132 + x) * 2 + (k > 0 ? 1 : 0)).toString(36).padStart(3, '0')).join('') : '');
  };
  const decode = (hash) => {
    if (hash === '#today') return { seed: T.dayIsland(today()), strokes: [], sent: 'today' };
    if (hash === '#write') return { seed: START, strokes: [], sent: 'write' };
    const f = /^#?read-(\d{1,6})-(\d{1,3})((?:-\d{1,2}){0,4})$/.exec(hash);
    if (f) return { seed: f[1], strokes: [], sent: [+f[2], f[3].split('-').slice(1).map(Number)] };
    if (/^#read\b/.test(hash)) return { seed: START, strokes: [], sent: 'lost' };
    const q = /^#?isle-(\d{1,6})(?:-([0-9a-z]+))?(?:\.(again)|(?:\.life-(\d{1,2}))?(?:\.who-(\d{1,3})-(\d{1,2})|\.change-([a-z-]+))?)$/.exec(hash);
    if (!q) return null;
    const pts = (q[2] || '').match(/.{3}/g) || [];
    const stroke = pts.map((p) => { const n = parseInt(p, 36), c = n >> 1; return [c % 132, Math.floor(c / 132), n & 1 ? 1 : -1]; }).filter(([, y]) => y < 88);
    return { seed: q[1], strokes: stroke.length ? [stroke] : [], shown: q[5] ? [+q[5], Math.min(G, +q[6])] : null, luck: +q[4] <= T.LIVES ? +q[4] : 0, twenty: !!q[3], spread: q[7] || null };
  };
  const openSpread = () => {
    const [w] = (state.spread && T.widest(world, state.spread)) || [];
    state.spread = null;
    if (!w) return;
    const rule = T.ruleById[w.rule], old = world.lex[w.origin][w.gen - 1], hit = old.map((q, m) => m).filter((m) => m < world.BASE && !T.same(rule.apply(old[m]), old[m]) && T.clean(old[m]) && T.clean(rule.apply(old[m])));
    Object.assign(state, { wave: w.id, village: w.origin, gen: w.gen, trip: null, near: false });
    if (hit.length) show(hit.includes(M.sun) ? M.sun : hit[0]);
    setTimeout(() => { go('time'); replay(w); }, 500);
  };
  const openShown = () => {
    openSpread();
    if (state.twenty) setTimeout(() => { history.replaceState(null, '', '#' + encode()); relive(); }, 500);
    state.twenty = false;
    const [v, g] = state.shown || [];
    state.shown = null;
    if (!world.lex[v]?.[g]) return;
    Object.assign(state, { near: true, village: v, gen: g, trip: null, wave: -1 });
    setTimeout(seeNear, 300);
  };
  const sendNear = async () => {
    const url = `https://islandoftongues.com/#${encode()}.who-${state.village}-${state.gen}`, note = $('mine').querySelector('.sent');
    const was = before(), know = grasp(), lost = was ? know.filter((k, u) => cutOff(was, know, u)).length : 0, what = landWord(state.strokes);
    const text = lost ? `On this invented island ${count(lost)} ${lost === 1 ? 'village does' : 'villages do'} not understand the people of ${place(state.village, state.gen)} in the year ${year(state.gen)}. Without ${what} ${lost === 1 ? 'it' : 'they'} would. You can take ${what === 'the new water' ? 'it' : 'them'} away and look.` : state.strokes.length ? 'I changed the land of an island, and 2,000 years of its languages came out differently. The map shows who understands one village.' : 'An island where one language became many. The map shows who still understands one village.';
    if (matchMedia('(pointer: coarse)').matches && navigator.share) {
      try { await navigator.share({ text: `${text} ${url}` }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(`${text} ${url}`); note.textContent = 'Copied. Paste it to a friend.'; } catch { note.textContent = url; }
  };

  const theme = () => {
    const probe = document.createElement('i');
    document.body.append(probe);
    const read = (v) => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3).map(Number); };
    const sea = read('--sea'), dark = sea[1] < 128;
    const out = { dark, sea: [read('--surf'), read('--shoal'), sea], river: read('--sea').map((c) => Math.round(c * (dark ? 1.15 : 0.82))), ink: [11, 39, 48], red: [192, 18, 58], empty: dark ? [176, 178, 166] : [240, 238, 226], rock: [122, 96, 84], snow: [250, 250, 248] };
    probe.remove();
    return out;
  };
  let colors;

  let own = null;
  const follow = () => {
    const p = state.own && T.nameToProto(state.name, world.proto);
    own = p ? { p, by: T.follow(world, p), any: !T.clean(p) } : null;
  };
  const said = (v, g = state.gen) => (own ? own.by[v][g] : world.lex[v][g] && world.lex[v][g][state.m]);
  const topic = () => (own ? esc(state.name.trim()) : word(state.m));
  const show = (m) => { state.m = m; state.own = state.near = false; state.again = null; follow(); };
  const pickWord = (e) => {
    state.near = false;
    state.again = null;
    if (+e.target.value >= 0) show(+e.target.value);
    else if (!$('myname').value.trim()) { e.target.value = state.m; $('myname').focus(); return; }
    else {
      state.own = true;
      state.name = $('yourname').value = $('myname').value;
      follow();
      drawName();
    }
    moment();
    drawLife();
  };
  const ashore = () => {
    const box = $('myname');
    if (!T.nameToProto(box.value, world.proto)) { box.setCustomValidity('Type at least one letter from the Latin, Cyrillic or Greek alphabet.'); box.reportValidity(); return; }
    state.name = $('yourname').value = box.value;
    Object.assign(state, { own: true, near: false, wave: -1, trip: null });
    follow();
    box.blur();
    run(0, G, 210);
    if (!wear.steps.length && !wear.goal) { $('wearword').value = box.value; drawWear(); }
    drawLife();
    drawName();
    if (innerWidth < 760) go('time');
    else $('mine').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'nearest' });
  };

  const grasp = () => (state.near && world.lex[state.village][state.gen] ? world.lex.map((x, v) => (x[state.gen] ? T.understood(world, state.village, v, state.gen) : 0)) : null);
  const showNear = () => {
    Object.assign(state, { near: true, wave: -1, trip: null, again: null });
    moment();
    seeNear();
  };
  const seeNear = () => {
    if (innerWidth < 760) go('time');
    else $('mine').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'end' });
  };
  const landWord = (strokes) => {
    const up = strokes.flat().filter((p) => p[2] > 0).length;
    return up === strokes.flat().length ? 'the new mountains' : up ? 'the changes' : 'the new water';
  };
  const before = () => {
    const g = state.gen, v = state.village, old = base.world;
    return state.strokes.length && old.lex[v][g] ? old.lex.map((x, u) => (u !== v && x[g] && world.lex[u][g] ? T.understood(old, v, u, g) : null)) : null;
  };
  const cutOff = (was, know, u) => was && was[u] !== null && was[u] >= 0.5 && know[u] < 0.5;
  const compared = (know) => {
    const was = before(), what = landWord(state.strokes);
    if (!was) return '';
    const all = know.map((k, u) => u), lost = all.filter((u) => cutOff(was, know, u)).length, won = all.filter((u) => was[u] !== null && was[u] < 0.5 && know[u] >= 0.5).length;
    const numbers = lost ? ` On the map, 7→1 means seven of ten words known without ${what}, one with ${what === 'the new water' ? 'it' : 'them'}. Five are enough here.` : ' The numbers show how many of ten words people there know. Five are enough here.';
    if (!lost && !won) return ` <b>Without ${what} it would be the same villages.</b>${numbers}`;
    return `${lost ? ` <b>${cap(count(lost))} more would without ${what}.</b>` : ''}${numbers}${won ? ` ${cap(count(won))} of them ${won === 1 ? 'understands' : 'understand'} only with ${what}: new land changes who meets whom, so chance falls differently everywhere.` : ''}`;
  };
  const NORWAY = `<details><summary>Do mountains really do this?</summary><p>In Norway they did. In 1900 the quickest way from Bergen to Bø led around the mountains, by steamship, train and horse carriage, and took 60 hours. In 2000 it was 6 hours by car. A study of 15 Norwegian dialects found that the differences between them fit the travel times of 1900 better than those of 2000. The roads are new, but the way people speak still remembers the old journey.</p><p>I tried the same on 40 of my islands. On 37 of them the length of the way around told more about two villages than the straight line between them. I built them so that words travel with people, and 2,000 years of luck did not hide it. A single ridge promises little, though. I drew one down the middle of 25 islands. Villages that now had a much longer way to each other shared about one word in ten less, but chance alone often moves more than that. The ridge I show on island 674 is one that worked very well.</p><p class="meta">Charlotte Gooskens, “Traveling time as a predictor of linguistic distance”, 2005.</p></details>`;
  const drawNear = () => {
    const g = state.gen, v = state.village, know = grasp();
    fill($('mine'), (act) => {
      let text = `<b>Year ${year(g)}: nobody lives here yet.</b>`;
      if (know) {
        const rest = know.map((k, u) => [k, world.lang[u][g] === world.lang[v][g], u]).filter(([, , u]) => u !== v && world.lex[u][g]);
        const good = rest.filter(([k]) => k >= 0.5), abroad = good.filter(([, same]) => !same).length, lost = rest.filter(([k, same]) => same && k < 0.5).length;
        const n = good.length, all = n === rest.length;
        text = `<b>Year ${year(g)}: ${!rest.length ? `${place(v, g)} is the only village.` : `${all ? 'the whole island understands' : n ? (n === 1 ? 'one other village understands' : `${count(n)} other villages understand`) : 'no other village understands'} people from ${place(v, g)}${timer ? '' : ', the red dot'}.`}</b>`;
        if (!timer && rest.length) {
          const versus = compared(know);
          text += versus || ' The numbers show how many of ten words people there know. Five are enough here.';
          if (!versus && abroad) text += ` ${cap(count(abroad))} of these villages ${abroad === 1 ? 'speaks' : 'speak'} what the map counts as another language.`;
          if (!versus && lost) text += ` ${cap(count(lost))} ${lost === 1 ? 'village' : 'villages'} of the same language ${lost === 1 ? 'does' : 'do'} not understand them.`;
          if (!versus && n && !all && !abroad && !lost) text += ' Understanding ends exactly at the border of the language.';
        }
      }
      const swap = state.strokes.length ? `Take ${landWord(state.strokes)} away` : state.held ? `Put ${landWord(state.held)} back` : '';
      return `<p>${text}</p>${timer ? '' : `<p class="meta">Choose another village to compare, or raise a mountain next to this one.</p><div class="acts">${swap ? `<button type="button" class="solid" ${act(flip)}>${swap}</button>` : ''}<button type="button" ${act(() => { state.near = false; moment(); })}>Back to the words</button>${know ? `<button type="button" ${act(sendNear)}>Send this map</button>` : ''}</div><p class="meta sent" role="status"></p>${NORWAY}`}`;
    });
  };

  const drawMine = () => {
    const box = $('mine'), g = state.gen;
    box.hidden = (!own && !state.near) || !!state.again;
    if (box.hidden) return;
    if (state.near) { drawNear(); return; }
    if (!own) return;
    const at = own.by.map((x, v) => [v, x[g]]).filter(([, w]) => w && (own.any || T.clean(w))).map(([v, w]) => [v, w, T.distance(own.p, w)]).sort((a, b) => a[2] - b[2]);
    const forms = new Set(at.map(([, w]) => T.plain(w.s))).size, near = at[0], far = at.at(-1);
    const born = T.trace(world, 0, 0, own.p)[0].w, name = topic();
    fill(box, (act) => {
      const text = !at.length ? '' : g === 0 ? `<b>${name} comes ashore.</b> The first settlers say it with the sounds they have: ${form(born)}.`
        : forms === 1 ? `<b>Year ${year(g)}: still one name.</b> Everybody says ${form(near[1])}.`
          : `<b>Year ${year(g)}: ${name} is now ${count(forms)} different names.</b>${timer ? '' : ` If they call you ${form(near[1])} in ${place(near[0], g)}, you ${near[2] < 0.25 ? 'will probably' : 'may'} turn around. If they call you ${form(far[1])} in ${place(far[0], g)}, you ${far[2] > 0.4 ? 'will walk on' : 'may not'}.`}`;
      if (timer) return `<p>${text}</p>`;
      return `<p>${text}</p><div class="acts"><button type="button" ${act(() => go('postcard'))}>Make a picture of it</button>${g && forms > 1 && world.lex[far[0]][G] ? `<button type="button" ${act(() => { stop(); state.village = far[0]; moment(); drawLife(); go('word'); })}>How it became ${form(far[1])}</button>` : ''}<button type="button" ${act(() => { show(state.m); moment(); drawLife(); })}>Back to “${word(state.m)}”</button></div>`;
    });
  };

  const landKey = () => `${state.seed}${landCode(state.strokes.flat())}`;
  const relive = () => {
    stop();
    if (lives.key !== landKey()) lives = { key: landKey(), ends: [], sizes: [], past: [], pairs: T.neighbours(world.land) };
    const me = { z: null, v: -1 };
    Object.assign(state, { near: false, wave: -1, trip: null, tool: 'look', gen: G, again: me });
    view.setTool('look');
    $('tool-look').checked = true;
    moment();
    if (innerWidth < 760) go('time'); else $('again').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'end' });
    const next = () => {
      if (state.again !== me) return;
      if (lives.ends.length >= T.LIVES) { me.z = null; me.done = true; moment(); return; }
      const t = performance.now(), z = T.live(world, lives.ends.length + 1);
      z.colors = T.colorsOf(z);
      lives.ends.push(T.tongues(z));
      lives.sizes.push(T.langsAt(z, G).size);
      lives.past.push({ proto: z.proto, log: z.log });
      me.z = z;
      drawMap();
      drawAgain();
      setTimeout(next, Math.max(60, 520 - (performance.now() - t)));
    };
    setTimeout(next, 700);
  };
  const enter = (n, v = state.village) => {
    state.luck = n;
    state.village = v;
    rebuild(true);
    go(innerWidth < 760 ? 'map' : 'island');
  };
  const sendAgain = async (note) => {
    const url = `https://islandoftongues.com/#${encode(0)}.again`, [low, high] = [Math.min(...lives.sizes), Math.max(...lives.sizes)];
    const text = `The same island, lived through twenty times. It ended with anything from ${count(low)} to ${count(high)} languages. Watch which borders come back.`;
    if (matchMedia('(pointer: coarse)').matches && navigator.share) {
      try { await navigator.share({ text: `${text} ${url}` }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(`${text} ${url}`); note.textContent = 'Copied. Paste it to a friend.'; } catch { note.textContent = url; }
  };
  const friends = (v) => {
    const all = world.lex.map((x, u) => [T.joined(lives.ends, v, u), u]).filter(([, u]) => u !== v && world.lex[u][G]).sort((a, b) => b[0] - a[0]), never = all.filter(([n]) => !n).length, empty = lives.ends.filter((x) => x[v] < 0).length;
    if (!all.length) return '';
    return `${all[0][0] ? `${place(all[0][1])} comes first, with ${all[0][0]}.` : 'Nobody ever does.'}${never && all[0][0] ? ` With ${plural(never, 'village')} it never happened.` : ''}${empty ? ` In ${plural(empty, 'history', 'histories')} nobody lives in this place at all.` : ''}`;
  };
  const fates = (v, act) => {
    const forms = lives.past.map((z, i) => (lives.ends[i][v] < 0 ? null : (own ? T.trace(z, v, G, own.p) : T.wordTrace(z, v, G, state.m)).at(-1).w));
    const first = own ? own.p : world.proto.words[state.m], kinds = new Set(forms.filter(Boolean).map((w) => T.plain(w.s))).size;
    const kept = forms.filter((w) => w && T.plain(w.s) === T.plain(first.s)).length;
    return `<p><b>${own ? `${topic()}, as they would call you there` : `The word for ${topic()} there`}, in all ${count(T.LIVES)}.</b> It began as ${form(first)} and became ${kinds === 1 ? 'the same every time' : `${count(kinds)} different ${own ? 'names' : 'words'}`}. ${kept ? `In ${plural(kept, 'history', 'histories')} it is still ${form(first)}.` : 'Nobody there says it the old way any more.'} Open the history you like best.</p>
      <div class="lives said-there${forms.some((w) => w && W(w).length > 9) ? ' wide' : ''}">${forms.map((w, i) => `<button type="button" aria-label="History ${i + 1}"${state.luck === i + 1 ? ' aria-pressed="true"' : ''} ${act(() => enter(i + 1, v))}>${!w ? '<small>nobody</small>' : (own && own.any) || T.clean(w) ? form(w) : '…'}</button>`).join('')}</div>`;
  };
  const drawAgain = () => {
    const box = $('again'), s = state.again;
    box.classList.toggle('open', !!s || !!state.luck);
    fill(box, (act) => {
      const known = state.luck ? `<button type="button" ${act(() => enter(0))}>Back to the first history</button>` : '';
      if (!s) return state.luck ? `<p><b>You are in history ${state.luck} of ${count(T.LIVES)}.</b> The land, the boat and the first words are the same. Only luck fell differently, and everything on this page follows it.</p><div class="acts"><button type="button" class="solid" ${act(relive)}>See all ${count(T.LIVES)}</button>${known}</div>`
        : `<p>Did it have to end like this?</p><button type="button" ${act(relive)}>Live these 2,000 years ${count(T.LIVES)} times</button>`;
      const close = `<button type="button" ${act(() => { state.again = null; moment(); })}>Back to the words</button>`;
      if (!s.done) return `<p><b>${s.z ? `History ${lives.ends.length} of ${count(T.LIVES)}: ${count(lives.sizes.at(-1))} ${lives.sizes.at(-1) === 1 ? 'language' : 'languages'}.` : 'Back to the landing.'}</b> Same land, same boat, same first words. Only luck is different.</p><div class="acts">${close}</div>`;
      const now = T.tongues(world), met = lives.pairs.map(([a, b]) => [T.parted(lives.ends, a, b), now[a] >= 0 && now[b] >= 0 && now[a] !== now[b]]);
      const red = met.filter(([n]) => n >= T.OFTEN).length, mine = met.filter(([, x]) => x), rare = mine.filter(([n]) => n <= T.LIVES / 2).length;
      const low = Math.min(...lives.sizes), high = Math.max(...lives.sizes);
      const homes = lives.ends.map((x) => x.filter((l) => l >= 0).length), stuck = homes.filter((n) => n * 2 < Math.max(...homes)).length;
      const text = s.v < 0 ? `<b>${cap(count(T.LIVES))} histories of one island. They ended with ${low === high ? count(low) : `anything from ${count(low)} to ${count(high)}`} languages.</b> ${red ? `Red borders were there at least ${count(T.OFTEN)} times, black ones at least twelve.` : met.some(([n]) => n >= 12) ? `Black borders were there at least twelve times, none of them ${count(T.OFTEN)} times.` : 'No border was there more than eleven times.'} The thin lines came and went.${mine.length && !state.luck ? ` The map you know has ${plural(mine.length, 'border')} between neighbouring villages. ${rare ? cap(count(rare)) : 'None'} of them came back in only half of the histories or fewer.` : ''}${!mine.length && !state.luck ? ' The history you know has no border between two villages.' : ''}`
        : `<b>How often does ${place(s.v)}, the red dot, share a language with the others?</b> The numbers say in how many of the ${count(T.LIVES)} histories they do. ${friends(s.v)}`;
      return `<p>${text}</p>${s.v < 0 ? `<p>${stuck > 1 ? `In ${count(stuck)} of the histories people never reach the larger part of the island. One crossing more or less decides everything here.` : red ? 'Land draws some borders, luck draws the rest.' : 'On this island luck draws nearly all the borders.'} Real history ran only once, so nobody can count this for a real country.</p><p class="meta">Choose a village to see who usually ends up with the same language, and what became of ${own ? 'your name' : `“${topic()}”`} there.</p>` : ''}
        ${s.v >= 0 ? fates(s.v, act) : `<p>Open one of them. The number says how many languages it has.</p>
        <div class="lives">${lives.sizes.map((n, i) => `<button type="button" aria-label="History ${i + 1}, ${plural(n, 'language')}"${state.luck === i + 1 ? ' aria-pressed="true"' : ''} ${act(() => enter(i + 1))}>${n}</button>`).join('')}</div>`}
        <div class="acts">${s.v < 0 ? '' : `<button type="button" ${act(() => { s.v = -1; moment(); })}>Only the borders</button>`}<button type="button" class="solid" ${act(() => sendAgain(box.querySelector('.sent')))}>Send this map</button>${known || close}</div><p class="meta sent" role="status"></p>`;
    });
  };
  const drawLuck = (still) => {
    const s = state.again, { mode, village } = state, view0 = { gen: G, mode, village: -1, road: null, wave: null, theme: colors, still: still || calm.matches };
    if (!s.done) { const src = s.z || world, name = own && T.follow(src, own.p); view.draw({ ...view0, as: src, said: (v) => { const w = name ? name[v][G] : src.lex[v][G]?.[state.m]; return w && T.clean(w) ? w : null; } }); return; }
    const share = s.v < 0 ? null : world.lex.map((x, v) => T.joined(lives.ends, s.v, v));
    view.draw({ ...view0, village: s.v < 0 ? -1 : village, borders: (a, b) => T.parted(lives.ends, a, b) / T.LIVES, know: share && share.map((n) => n / T.LIVES), said: () => null, tag: (v) => (!share ? '' : v === s.v ? place(v) : String(share[v])) });
  };

  const drawMap = (still = false) => {
    if (state.again) { drawLuck(still); return; }
    const { gen, mode, village } = state;
    const know = grasp(), was = know && !timer && before(), ten = (k) => String(Math.floor(k * 10 + 1e-9));
    view.draw({ gen, know, tag: know && ((v) => (v === village ? place(v, gen) : (cutOff(was, know, v) ? ten(was[v]) + '→' : '') + ten(know[v]))), said: (v) => { const w = said(v); return !own || own.any || T.clean(w) ? w : null; }, mode, village, road: road(), wave: state.wave >= 0 ? world.waves[state.wave] : null, theme: colors, still: still || calm.matches });
  };

  const headline = () => {
    const g = state.gen, n = T.langsAt(world, g).size, y = year(g).toLocaleString('en-US');
    const said = g === 0 ? ['One boat, one bay,', 'one language.'] : n === 1 ? [`${y} years after the landing,`, 'the island still speaks one language.'] : ['One language came ashore.', `${y} years later there are ${count(n)}.`];
    $('headline').innerHTML = said.map((s) => `<span>${s}</span>`).join(' ');
  };

  const story = (e, m) => {
    const w = world.waves[e.wave], lit = `<i>${literal(w.parts)}</i>`, there = e.from >= 0 && w.origin !== e.v;
    const cause = w.reason === 'clash' ? `“${word(m)}” and “${word(w.other)}” had come to sound alike` : w.reason === 'worn' ? `“${word(m)}” had worn down to a single sound` : '';
    if (!cause) return `A new way of saying it caught on: ${lit}.${there ? ` It started in ${place(w.origin, Math.min(G, w.gen))}.` : ''}`;
    return there ? `In ${place(w.origin, w.gen)}, ${cause}, so people there began to say ${lit}. The new word spread here.` : `${cap(cause.replace(/^“/, '“'))}, so people began to say ${lit}.`;
  };
  const waveTitle = (w) => (w.kind === 'sound' ? T.ruleById[w.rule].name : `“${word(w.m)}” becomes ${literal(w.parts)}`);
  const reachedBy = (w, g) => w.reached.reduce((n, x) => n + (x >= 0 && x <= g), 0);

  const drawPanel = () => {
    const { village: v, gen: g } = state;
    fill($('panel'), (act) => {
      const moving = world.waves.filter((w) => w.gen <= g && w.gen > g - 7).map((w) => [w, reachedBy(w, g)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).filter(([w], i, all) => all.findIndex(([o]) => waveTitle(o) === waveTitle(w)) === i).slice(0, 4);
      const news = `<div><h3>Spreading around year ${year(g)}</h3>${moving.length ? `<ul class="news">${moving.map(([w, n]) => `<li><time>${year(w.gen)}</time><span><button type="button" class="bare" ${act(() => pickWave(w.id))}>${waveTitle(w)}</button><br>${plural(n, 'village')} so far</span></li>`).join('')}</ul>` : '<p class="meta">Nothing new is moving across the island.</p>'}</div>`;
      if (!world.lex[v][g]) {
        const f = world.founded[v];
        const later = f >= 0 ? `The first people arrive in year ${year(f)}, from ${place(world.log[v][0].from, f)}.` : 'No one ever settles here.';
        return `<div><h2>An empty valley</h2><p class="meta">${later}</p></div>${news}`;
      }
      const l = world.lang[v][g], w = said(v), from = world.log[v][0].from, f = world.founded[v];
      const start = spell(world.names[v][f]), renamed = place(v, g) !== start;
      const recent = world.log[v].filter((e) => e.gen <= g && e.kind !== 'found').slice(-4).reverse();
      const line = (e) => {
        if (e.kind === 'shift') return `Took over the language of ${place(e.from, e.gen)}`;
        const wv = world.waves[e.wave];
        return `<button type="button" class="bare" ${act(() => pickWave(wv.id))}>${waveTitle(wv)}</button><br>${e.from >= 0 ? `from ${place(e.from, e.gen)}` : 'begun here'}`;
      };
      return `<div>
          <h2>${place(v, g)}</h2>
          <p class="meta">${renamed ? `Founded as <i>${start}</i>, ` : 'The name means '}“${world.toponym[v].map(word).join(' ')}”${renamed ? `, in year ${year(f)}` : ''}${from >= 0 ? ` by people from ${place(from, g)}` : ', where the first boat landed'}.</p>
        </div>
        <div class="said">${ear(act, () => [{ w, voice: voice(v) }], 'Listen')}<div>“${topic()}”<br>${form(w, 'big')}</div></div>
        <div class="signs">${g < T.LETTERS_FROM ? `<p class="meta">Nobody on the island can write yet.</p>` : `${written(l, v, w, g, T.spellOut(world, w).map((e) => inked(l, e, g)).join(''), act, own ? 'The name' : `The word for ${word(state.m)}`)}<p class="meta">The same word in their letters. Touch them to see the pictures they come from.</p>`}</div>
        <p class="meta">${swatch(l)}<b>${langName(l)}</b>, spoken in ${plural(members(l, g), 'village')}. <button type="button" class="bare" ${act(() => { go('word'); })}>How this word came about</button></p>
        ${state.near ? '' : `<div><button type="button" ${act(showNear)}>Who understands them?</button></div>`}
        <div><h3>Last changes here</h3>${recent.length ? `<ul class="news">${recent.map((e) => `<li><time>${year(e.gen)}</time><span>${line(e)}</span></li>`).join('')}</ul>` : '<p class="meta">Nothing has changed yet.</p>'}</div>${news}`;
    });
  };

  const drawPeek = () => {
    const { village: v, gen: g } = state, box = $('peek');
    box.hidden = !state.peek;
    if (!state.peek) return;
    const w = said(v), l = w && world.lang[v][g];
    fill(box, (act) => `${w ? ear(act, () => [{ w, voice: voice(v) }], 'Listen') : ''}<div>${w ? `<span class="meta">“${topic()}” in ${place(v)} ${swatch(l)}${langName(l)}</span>${form(w)}` : '<b>An empty valley</b>'}</div><button type="button" ${act(() => go('panel'))}>More</button>`);
  };

  const drawWave = () => {
    const box = $('wave'), w = world.waves[state.wave];
    box.hidden = !w;
    if (!w) return;
    const n = reachedBy(w, G), last = Math.max(...w.reached), v0 = w.origin;
    fill(box, (act) => {
      let body;
      if (w.kind === 'sound') {
        const rule = T.ruleById[w.rule], before = world.lex[v0][w.gen - 1];
        const hit = before.map((q, m) => [m, q, rule.apply(q)]).filter(([, a, b]) => a !== b && !T.same(a, b)).slice(0, 4);
        body = `<div class="row"><h3>${rule.name}</h3><span class="form">${rule.change}</span></div>
          <p>${rule.like}</p>
          <div class="row">${hit.map(([m, a, b]) => `<span>“${word(m)}” ${form(a)} became ${form(b)}</span>`).join('')}</div>`;
      } else {
        body = `<h3>${waveTitle(w)}</h3><p>${story({ wave: w.id, from: -1, v: v0 }, w.m)} The old word was ${form(w.old)}, the new one ${form(w.form)}.</p>`;
      }
      return `${body}<p>It began in ${place(v0, w.gen)} in year ${year(w.gen)} and ${n > 1 ? `reached ${plural(n, 'village')} by year ${year(last)}` : 'never left the village'}. The red line shows how far it had come by year ${year(state.gen)}.</p>
        <div class="acts"><button type="button" ${act(() => replay(w))}>Watch it spread</button>${w.kind === 'sound' ? `<button type="button" ${act(() => (wear.goal ? pose(0) : go('changes')))}>Try such changes on your own word</button>` : ''}<button type="button" ${act(() => pickWave(-1))}>Close</button></div>`;
    });
  };

  const road = () => {
    const t = state.trip, stops = t && T.road(world, t.from, t.to, state.gen);
    return stops && stops.map((s) => ({ ...s, ok: t.guess < 0 || s.home >= 0.5 }));
  };
  const setOut = (from) => {
    const ends = T.farEnds(world, from, state.gen);
    state.trip = { from, to: ends[0] ?? from, ends, at: state.gen, guess: -1 };
    state.wave = -1;
    state.near = false;
    state.again = null;
    stop();
    moment();
  };
  const headFor = (to) => { state.trip = { ...state.trip, to, guess: -1 }; };
  const ofTen = (x) => `${Math.floor(x * 10 + 1e-9)} of 10`;

  const tripEnd = (stops) => {
    const t = state.trip, g = state.gen, lost = stops.findIndex((s) => s.home < 0.5), end = stops.at(-1);
    const off = Math.abs((lost < 0 ? stops.length : lost) - t.guess);
    const fact = lost < 0 ? `You are understood all the way. In ${place(end.v, g)} people know ${ofTen(end.home)} of your words.` : `${place(stops[lost].v, g)} is the first village that understands less than half: ${ofTen(stops[lost].home)} words.`;
    const weak = stops.reduce((n, s, i) => (i && s.last < stops[n].last ? i : n), 1), least = stops[weak].last;
    let why = 'On this road you could get by with your own way of speaking.';
    if (least < 0.5) why = `The road has a break in it. Between ${place(stops[weak - 1].v, g)} and ${place(stops[weak].v, g)} even the neighbours share only ${ofTen(least)} words.`;
    else if (lost >= 0) why = `Yet neighbours on this road can still talk to each other: they always share at least ${ofTen(least)} words. So where does one language stop and the next begin? The borders on the map are only one answer. Linguists call this a dialect continuum. The old village dialects between the Dutch coast and the Alps were one.`;
    return `<p class="verdict">${t.at === g ? (off === 0 ? 'Right. ' : off === 1 ? 'Close. ' : 'Not there. ') : ''}${fact}</p><p>${why}</p>`;
  };

  const drawTrip = () => {
    const box = $('trip'), t = state.trip, g = state.gen;
    box.hidden = !t && (!world.lex[state.village][g] || world.lex.filter((x) => x[g]).length < 5);
    box.classList.toggle('open', !!t);
    if (box.hidden) return;
    const stops = road();
    fill(box, (act) => {
      if (!t) return `<p>How far could you walk and still be understood?</p><button type="button" ${act(() => setOut(state.village))}>Set out from ${place(state.village, g)}</button>${state.near ? '' : `<button type="button" ${act(showNear)}>See who understands them</button>`}`;
      const close = `<button type="button" ${act(() => { state.trip = null; moment(); })}>Close</button>`;
      if (!stops) return `<p>There is no such road in year ${year(g)}. Move the year, or choose another village on the map.</p><div class="acts">${close}</div>`;
      const open = t.guess < 0, a = t.from, b = t.to;
      const guess = (n) => act(() => { state.trip = { ...state.trip, guess: n, at: state.gen }; moment(); });
      const lit = (i) => { box.querySelectorAll('.stop').forEach((c, n) => c.classList.toggle('live', n === i)); };
      const items = () => stops.map(({ v }) => ({ w: said(v), voice: voice(v), gap: 0.35 }));
      const cards = stops.map(({ v, home, last }, i) => {
        const text = `<small>${i ? `${i}. ` : ''}${place(v, g)}</small>${form(said(v))}`, look = `style="--c:${world.colors[world.lang[v][g]]}"`;
        if (!i) return `<div class="stop" ${look}>${text}<small>your home</small></div>`;
        if (open) return `<button type="button" class="stop" ${look} ${guess(i)}>${text}</button>`;
        return `<div class="stop${home < 0.5 ? ' lost' : ''}${t.at === g && t.guess === i ? ' mine' : ''}" ${look}>${text}<span class="meter"><i style="width:${home * 100}%"></i></span><small>knows ${ofTen(home)} words of yours${i > 1 ? `, ${ofTen(last)} of the last village` : ''}</small></div>`;
      }).join('');
      const after = t.ends.indexOf(b) + 1, next = [...t.ends.slice(after), ...t.ends].find((v) => world.lex[v][g] && v !== b);
      return `<div class="said">${ear(act, items, 'Hear the word at every stop', lit)}<h3>From ${place(a, g)} to ${place(b, g)}</h3></div>
        ${open ? `<p>You speak the way they do in ${place(a, g)}, and you learn nothing on the way. Which is the first village that understands less than half of your words? Each card shows how they say “${topic()}” there. Choose one.</p>` : tripEnd(stops)}
        <div class="stops">${cards}</div>
        ${open ? '' : '<p class="meta">A word counts as understood when two villages say it in much the same way.</p>'}
        <div class="acts">${open ? `<button type="button" ${guess(stops.length)}>They all understand me</button>` : ''}${next === undefined ? '' : `<button type="button" ${act(() => { headFor(next); moment(); })}>Another road</button>`}${close}</div>
        <p class="meta">You can also choose a village on the map to walk there.</p>`;
    });
  };

  const FINDS = { stone: 'a stone', clay: 'a clay tablet', leaf: 'a palm leaf', brush: 'a painted board', pen: 'a scrap of paper' };
  const thing = (v) => FINDS[T.handOf(world, world.lang[v][G])];
  const NOTE = 4;
  const seats = () => Object.keys(FINDS).map((h) => living().map((l) => T.seatOf(world, l)).find((v) => T.handOf(world, world.lang[v][G]) === h)).filter((v) => v !== undefined);
  const easiest = () => seats().find((v) => T.handOf(world, world.lang[v][G]) === 'brush') ?? seats()[0];
  const blankNote = (v = easiest()) => ({ v, words: [], note: true, writing: true });
  const showFind = () => (alone ? scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }) : $('find').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }));

  // A note fills the page by itself; the island comes back when it is closed.
  const TITLE = document.title;
  let alone = false;
  const setAlone = (on) => {
    document.body.classList.toggle('alone', on);
    document.title = !on ? TITLE : state.find?.day ? 'Today’s three words' : 'A note in unknown letters';
    if (on === alone) return;
    alone = on;
    const noted = /^#(read|write|today)/.test(location.hash);
    if (on && !noted) history.pushState(null, '', '#write');
    if (on) return;
    if (noted) history.replaceState(null, '', '#' + encode());
    view.resize();
    drawMap(true);
    drawTree();
    scrollTo({ top: 0 });
  };
  const turnFind = (find, up) => {
    state.find = find;
    setAlone(!!find && (alone || find.note));
    drawFind();
    if (find) $('find').focus({ preventScroll: true });
    if (up) showFind();
  };
  const dayFind = (day) => { const q = T.dayWords(world, day); return q && { ...readFind(q.v, q.words), day }; };
  const dayDots = (s) => s.words.map((x, i) => '○'.repeat(s.tries[i] || 0) + '●').join(' ');
  const dayScore = (s) => `Three words from an unknown island, ${dateOf(s.day)}: ${dayDots(s)}${s.back ? `, with letters from the year ${year(G - s.back * 20)}` : ''}`;
  const readFind = (v, note = []) => {
    const words = note.length ? note : [T.makeFind(world, v)?.m];
    return words.every((m) => m >= 0 && T.makeFind(world, v, note.length ? m : -1)) ? { v, words, note: note.length > 0, at: 0, back: 0, wrong: [], missed: 0, tries: [] } : null;
  };
  const nextFind = () => {
    const at = state.find.v, known = state.read.map((v) => T.makeFind(world, v).m), size = Math.min(6, 3 + (state.read.length >> 1));
    const cost = (q) => Math.abs(q.signs[q.m].length - size) + (thing(q.v) === thing(at) ? 1.5 : 0) + (world.lang[q.v][G] === world.lang[at][G] ? 1 : 0) + (known.includes(q.m) ? 4 : 0);
    return world.lex.map((x, v) => v !== at && !state.read.includes(v) && T.makeFind(world, v)).filter(Boolean).sort((a, b) => cost(a) - cost(b))[0]?.v;
  };
  const linkOf = ({ v, words, note, day }) => day ? 'https://islandoftongues.com/#today' : `https://islandoftongues.com/#read-${[state.seed, v, ...(note ? words : [])].join('-')}`;
  const letterTo = (n) => `I wrote you ${n === 1 ? 'one word' : `${count(n)} words`} in letters you have never seen. Can you read ${n === 1 ? 'it' : 'them'}?`;
  let picture = null;
  const pictureOf = (find) => {
    const url = linkOf(find);
    if (picture?.url !== url) picture = { url, file: T.drawNote(world, find.v, find.words, url.slice(8)).then((blob) => new File([blob], 'note.png', { type: 'image/png' })) };
    return picture.file;
  };
  const sendPicture = async () => {
    const find = state.find, said = $('find').querySelector('.sent'), file = await pictureOf(find);
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: `${letterTo(find.words.length)} ${linkOf(find)}` }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 9000);
    said.textContent = 'The picture is saved. The address to answer at is written on it.';
  };
  const sendFind = async (text) => {
    const url = linkOf(state.find), said = $('find').querySelector('.sent');
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(`${text} ${url}`); said.textContent = `The ${state.find.day ? 'result' : 'link'} is copied. It does not give the answer away.`; } catch { said.textContent = `Copy this link: ${url}`; }
  };

  const drawFind = () => {
    const box = $('find'), s = state.find, here = state.village;
    const offer = !s && world.lex[here][G] && T.makeFind(world, here);
    box.hidden = !s && !offer;
    box.classList.toggle('open', !!s);
    if (box.hidden) return;
    fill(box, (act) => {
      const shared = !state.strokes.length && !state.luck;
      const write = (v, text) => (shared ? `<button type="button" ${act(() => turnFind(blankNote(v), true))}>${text}</button>` : '');
      if (!s) return `<p>In ${place(here)} somebody found ${thing(here)} with one word on it.</p><button type="button" ${act(() => turnFind(readFind(here), true))}>Can you read it?</button>${write(here, 'Write to a friend')}`;
      const { v, words, note } = s, l = world.lang[v][G], hand = T.handOf(world, l), lex = world.lex[v][G], signs = words.map((m) => T.spellOut(world, lex[m]));
      const line = (list, at) => list.map((e) => inked(l, e, at)).join('');
      const close = alone ? '' : `<button type="button" ${act(() => turnFind(null))}>Close</button>`;
      const home = alone ? `<p>The island is invented. Its first people all spoke one language. <button type="button" class="bare" ${act(() => turnFind(null))}>See what became of it</button></p>` : '';
      const sent = '<p class="meta sent" role="status"></p>';
      const slab = (inside, cls = '', label = '') => `<div class="slab ${cls}" data-hand="${hand}"${label ? ` role="img" aria-label="${label}"` : ''}>${inside}</div>`;

      if (s.writing) {
        const change = (list) => act((b) => {
          const m = b.dataset.m;
          turnFind({ ...s, words: list, lost: false });
          if (m) box.querySelector(`[data-m="${m}"]:not(:disabled)`)?.focus({ preventScroll: true });
        });
        const off = words.length ? '' : 'disabled', handAt = (u) => T.handOf(world, world.lang[u][G]);
        const says = words.map(word).join(' '), ideas = T.IDEAS.filter((q) => q.split(' ').every((w) => T.decent(world, v, M[w]))), at = ideas.indexOf(says);
        const idea = ideas.length && (at >= 0 || !words.length) ? `<button type="button" class="bare idea" ${act(() => {
          turnFind({ ...s, words: ideas[at < 0 ? Math.floor(Math.random() * ideas.length) : (at + 1) % ideas.length].split(' ').map((w) => M[w]), lost: false });
          box.querySelector('.idea')?.focus({ preventScroll: true });
        })}>${at < 0 ? 'Give me an idea' : 'Another idea'}</button>` : '';
        if (words.length) setTimeout(() => { if (state.find === s) pictureOf(s); }, 500);
        return `${s.lost ? '<p class="lure">This link is not complete. Ask your friend to send it again, or write something yourself.</p>' : ''}
          <h1>${s.reply ? 'Write back' : 'Write a note your friend has to decode'}</h1>
          ${s.reply ? `<p class="lure">Your friend wrote “${s.reply}”.</p>` : ''}
          <p class="lure said-so">${words.length ? `<span>“${says}”</span>` : ''}${idea}</p>
          ${slab(words.length ? signs.map((x) => `<div class="part"><span>${line(x, G)}</span></div>`).join('') : `<p>Choose up to ${count(NOTE)} of the words below.</p>`)}
          <div class="acts"><button type="button" class="solid" ${off} ${act(() => sendFind(letterTo(words.length)))}>Send it</button><button type="button" ${off} ${act(sendPicture)}>${matchMedia('(pointer: coarse)').matches ? 'Send a picture' : 'Save a picture'}</button><button type="button" ${off} ${change(words.slice(0, -1))}>Undo</button></div>${sent}
          <p>${words.length >= NOTE ? 'The note is full. Undo takes the last word away. ' : ''}Each letter was once a picture. Your friend sees the old pictures too, and works the words out from them.</p>
          <div class="chips" role="group" aria-label="What it is written on">${seats().map((u) => `<button type="button" data-hand="${handAt(u)}" aria-pressed="${thing(u) === thing(v)}" ${act(() => turnFind({ ...s, v: u, words: words.filter((m) => T.decent(world, u, m)) }))}>${LOOKS[handAt(u)]}</button>`).join('')}</div>
          <div class="words">${T.MEANINGS.map((x, m) => !T.decent(world, v, m) ? '' : `<button type="button" data-m="${m}" ${words.length >= NOTE ? 'disabled' : ''} ${change([...words, m])}>${x.id}</button>`).join('')}</div>
          ${home}`;
      }

      const g = G - s.back * 20, solved = s.at >= words.length, says = words.map(word).join(' ');
      const title = alone ? `<h1>${solved ? `“${says}”` : s.day ? `Three words for ${dateOf(s.day)}` : 'Can you read this?'}</h1>` : `<h3>${cap(thing(v))} from ${place(v)}</h3>`;
      if (solved) {
        const helped = [s.back ? `with letters from the year ${year(g)}` : '', s.missed ? `after ${plural(s.missed, 'wrong word')}` : ''].filter(Boolean).join(', ');
        const more = note ? undefined : nextFind();
        return `${title}
          ${slab(signs.map((x, i) => `<div class="part">${note ? `<em>${word(words[i])}</em>` : ''}<span>${x.map((e) => `<div>${inked(l, e, G)}${inked(l, e, T.LETTERS_FROM)}<b>${letter(e.as)}</b><small>${e.id}</small></div>`).join('')}</span></div>`).join(''), 'solved')}
          <div class="said">${ear(act, () => words.map((m) => ({ w: lex[m], voice: voice(v), gap: 0.2 })), 'Listen')}<p class="verdict">${note ? '' : `It says ${form(lex[words[0]])}, “${says}”. `}You read it ${helped || 'at first sight'}.</p></div>
          ${s.day ? `<p><b>${dayDots(s)}</b> An empty circle is a wrong guess. Everybody gets the same three words today.</p>` : ''}
          <div class="acts">${s.day ? `<button type="button" class="solid" ${act(() => sendFind(dayScore(s)))}>Send your result</button>${write(v, 'Write a friend a note')}` : note && shared ? `<button type="button" class="solid" ${act(() => turnFind({ ...blankNote(v), reply: says }, true))}>Write back</button>` : ''}${more === undefined ? '' : `<button type="button" class="solid" ${act(() => turnFind(readFind(more), true))}>Read ${thing(more)} from ${place(more)}</button>`}${note ? '' : write(v, 'Write to a friend')}${close}</div>${sent}
          <p>These are the letters as people in ${place(v)} write them. Below each is the picture it was in the year ${year(T.LETTERS_FROM)}. Scribes copied the pictures for 1,500 years, each from the copy before.</p>
          ${state.read.length ? `<p class="meta">You have read ${plural(state.read.length, 'word')} on this island.</p>` : ''}
          ${home}`;
      }
      const older = s.back < 3 ? `<button type="button" ${act(() => { s.back++; turnFind(s, alone); })}>${alone ? 'Too hard? See the letters of' : 'Show them as in'} the year ${year(g - 20)}</button>` : '<span>This is how the letters began.</span>';
      const q = T.makeFind(world, v, note ? words[s.at] : -1);
      const pick = (m) => act(() => {
        const right = m === q.m;
        if (!right) { s.wrong.push(m); s.missed++; s.tries[s.at] = (s.tries[s.at] || 0) + 1; } else { s.at++; s.wrong = []; if (!note && !state.read.includes(v)) state.read.push(v); }
        turnFind(s, right);
      });
      return `${title}
        ${slab(signs.map((x, i) => `<div class="part${i === s.at ? '' : ' dim'}"><span>${line(x, g)}</span>${i < s.at ? `<em>${word(words[i])}</em>` : ''}</div>`).join(''), '', `${plural(words.length, 'word')} in the letters of ${langName(l)}`)}
        ${alone ? '' : `<div class="acts">${older}</div>`}
        <p>Each letter grew out of one of these pictures and stands for the sound under it.${q.table.some((e) => e.dot) ? ' With a dot it is another sound.' : ''}</p>
        <ul class="table">${q.table.map((e) => `<li>${inked(l, e, T.LETTERS_FROM)}<b${e.sounds.length > 1 ? ' class="many"' : ''}>${[...new Set(e.sounds.map(letter))].join(', ')}</b><small>${e.id}</small></li>`).join('')}</ul>
        <h4>${words.length > 1 ? `What does the ${['first', 'second', 'third', 'fourth'][s.at]} word say?` : 'Which word is it?'}</h4>
        <div class="guesses">${q.options.map((m) => (s.wrong.includes(m) ? `<div class="miss" data-hand="${hand}"><small>${word(m)} would be</small><span>${line(q.signs[m], g)}</span></div>` : `<button type="button" ${pick(m)} aria-label="${T.plain(lex[m].s)}, ${word(m)}"><span class="form" lang="und">${q.signs[m].map((e) => `<span>${letter(e.as)}</span>`).join('')}</span><small>${word(m)}</small></button>`)).join('')}</div>
        <div class="acts">${alone ? older : `${shared ? `<button type="button" ${act(() => sendFind('Can you read this?'))}>Send it to a friend</button>` : ''}${close}`}</div>${sent}`;
    });
  };

  const drawMarks = () => {
    $('marks').innerHTML = world.events.filter((e) => e.kind === 'split' || e.kind === 'death').map((e) => `<span class="${e.kind === 'death' ? 'gone' : ''}" style="left:${(e.gen / G) * 100}%;${e.kind === 'split' ? `background:${world.colors[e.lang]}` : ''}"></span>`).join('');
  };

  const drawTree = () => {
    tree = T.drawTree($('tree'), world, {
      height: innerWidth < 700 ? 420 : 500,
      lang: world.lang[state.village][state.gen],
      onPick(l) {
        const q = world.langs[l];
        const end = q.died < 0 ? G : q.died - 1;
        if (state.gen < q.born || state.gen > end) state.gen = end;
        state.village = T.seatOf(world, l, state.gen);
        state.peek = true;
        state.wave = -1;
        if (q.died < 0) state.lang = l;
        moment();
        drawStory();
        drawLife();
        go('island');
      },
    });
    tree.cursor(state.gen);
  };

  const drawDead = () => {
    const dead = world.langs.filter((l) => l.died > 0).sort((a, b) => b.died - a.died);
    fill($('dead'), (act) => {
      if (!dead.length) return '<h3>Every language of this island is still alive</h3>';
      const shown = state.allDead ? dead : dead.slice(0, 4);
      return `<h3>${dead.length === 1 ? 'One language nobody speaks any more' : `${cap(count(dead.length))} languages nobody speaks any more`}</h3>
        <div class="graves">${shown.map((l) => {
          const words = [M.water, M.mother, M.name, M.word];
          const next = world.events.find((e) => e.kind === 'death' && e.lang === l.id).now;
          return `<div class="grave" style="--c:${world.colors[l.id]}"><b>${l.name}</b>
            <p class="meta">Last spoken in ${place(l.lastAt, l.died)}, year ${year(l.died)}. The village went over to ${langName(next)}.</p>
            <div class="said">${ear(act, () => words.map((m) => ({ w: l.last[m], voice: voice(l.lastAt), gap: 0.35 })), `Listen to ${l.name}`)}
            <div>${words.map((m) => form(l.last[m])).join(', ')}<br><small>water, mother, name, word</small></div></div></div>`;
        }).join('')}</div>${dead.length > 4 ? `<div><button type="button" ${act(() => { state.allDead = !state.allDead; drawDead(); })}>${state.allDead ? 'Show fewer' : `Show all ${dead.length}`}</button></div>` : ''}`;
    });
  };

  const pluralOf = (v, m) => T.wordForm(world, v, G, m, 'PL');
  const settledAt = (v) => (world.lex[v][G] ? v : 0);

  const drawLife = () => {
    const m = state.m, v = settledAt(state.village), l = world.lang[v][G];
    $('lifeword').value = own ? -1 : m;
    $('lifeplace').value = v;
    const past = (u) => (own ? T.trace(world, u, G, own.p) : T.wordTrace(world, u, G, m));
    const steps = past(v);
    const items = () => steps.map((s) => ({ w: s.w, voice: voice(v), gap: 0.3 }));
    fill($('life'), (act) => {
      const lit = (i) => { $('life').querySelectorAll('.steps li').forEach((li, n) => li.classList.toggle('live', n === i)); };
      const rows = steps.map((s) => {
        if (!s.why) return `<li><time>0</time>${form(s.w)}<p>${own ? `${topic()}, fitted to the sounds the first settlers had.` : 'What the first settlers said.'}</p></li>`;
        if (s.why.kind === 'word') return `<li class="new"><time>${year(s.gen)}</time>${form(s.w)}<p>${story(s.why, m)}</p></li>`;
        const r = T.ruleById[s.why.rule];
        return `<li><time>${year(s.gen)}</time>${form(s.w)}<p><span class="rule">${r.name}.</span> ${r.like}</p></li>`;
      }).join('');
      const shift = world.log[v].filter((e) => e.kind === 'shift').at(-1);
      const nouns = T.MEANINGS.map((q, i) => i).filter((i) => T.MEANINGS[i].kind === 'n');
      const odd = nouns.filter((i) => { const a = world.lex[v][G][i].s, b = pluralOf(v, i).s; return a.some((x, n) => b[n] !== x); });
      const isNoun = !own && T.MEANINGS[m].kind === 'n';
      const kin = living().map((q) => [q, T.seatOf(world, q)]);
      return `<div>
          <div class="said">${ear(act, items, 'Listen to every stage', lit)}<p><b>Hear 2,000 years in a row.</b> ${plural(steps.length - 1, 'step')} from ${form(steps[0].w)} to ${form(steps.at(-1).w)}.</p></div>
          ${shift ? `<p class="meta">People in ${place(v)} gave up their own language in year ${year(shift.gen)} and took over that of ${place(shift.from, shift.gen)}. This is the history of the ${own ? 'name' : 'word'} they took.</p>` : ''}
          <ol class="steps">${rows}</ol>
        </div>
        <div class="kin">
          ${isNoun ? `<div><h3>One and many in ${langName(l)}</h3><div class="pair"><div>one ${word(m)}${form(world.lex[v][G][m])}</div><div>many${form(pluralOf(v, m))}</div></div>
            <p class="meta">The first settlers simply added <i>-${T.plain(world.proto.affix.PL)}</i>. Today ${odd.length} of ${nouns.length} nouns change inside as well, the way English has foot and feet. Nobody decided that. Regular changes did it.</p></div>` : ''}
          <div><h3>“${own ? topic() : cap(word(m))}” in every living language</h3><ul class="list">${kin.map(([q, u]) => {
            const t = past(u), w = t.at(-1).w, e = t.filter((s) => s.why && s.why.kind === 'word').at(-1);
            return `<li>${ear(act, () => [{ w, voice: voice(u) }], `Listen in ${langName(q)}`)}${form(w)}<span>${swatch(q)}${langName(q)}${e ? `<small>once ${literal(world.waves[e.why.wave].parts)}</small>` : ''}</span></li>`;
          }).join('')}</ul></div>
        </div>`;
    });
  };

  const drawFossils = () => {
    const found = [];
    for (const l of living()) {
      const v = T.seatOf(world, l);
      for (let m = 0; m < world.BASE; m++) {
        const t = T.wordTrace(world, v, G, m);
        const at = t.findLastIndex((s) => s.why && s.why.kind === 'word');
        if (at > 0 && t.length - 1 - at >= 4) found.push({ l, v, m, w: t.at(-1).w, wave: world.waves[t[at].why.wave], worn: t.length - 1 - at });
      }
    }
    found.sort((a, b) => b.worn - a.worn);
    const list = [], seen = new Set(), used = new Map();
    for (const f of found) {
      if (seen.has(f.m) || (used.get(f.l) || 0) > 2) continue;
      seen.add(f.m);
      used.set(f.l, (used.get(f.l) || 0) + 1);
      if (list.push(f) === 8) break;
    }
    fill($('fossils'), (act) => (list.length ? `<h3>Poems nobody hears any more</h3><p>Each of these words was once two. The seam has worn away, and people who say it no longer know what it meant.</p>
      <ul class="poems">${list.map((f) => `<li><button type="button" style="--c:${world.colors[f.l]}" ${act(() => { show(f.m); state.village = f.v; moment(); drawLife(); go('word'); })}><span class="form">${W(f.w)}</span><span>“${word(f.m)}” in ${langName(f.l)}</span><b>once ${literal(f.wave.parts)}</b></button></li>`).join('')}</ul>` : ''));
  };

  const TALE = [
    ['The mother gave the river a name.', [['mother', null, 'mother'], ['river', 'TO', 'to the river'], ['name', 'ACC', 'a name'], ['give', 'PAST', 'gave']]],
    ['The river carried the name to the sea.', [['river', null, 'the river'], ['name', 'ACC', 'the name'], ['sea', 'TO', 'to the sea'], ['carry', 'PAST', 'carried']]],
    ['The children asked the sea.', [['child', 'PL', 'children'], ['sea', 'TO', 'the sea'], ['ask', 'PAST', 'asked']]],
    ['The sea said another word.', [['sea', null, 'the sea'], ['other', null, 'other'], ['word', 'ACC', 'a word'], ['say', 'PAST', 'said']]],
  ];
  const drawStory = () => {
    const list = living();
    if (state.lang !== -2 && !list.includes(state.lang)) state.lang = list[0];
    const old = state.lang === -2, v = old ? 0 : T.seatOf(world, state.lang), g = old ? 0 : G;
    $('story').style.setProperty('--tint', old ? '#f5e6b0' : world.colors[state.lang]);
    fill($('tellers'), (act) => `<button type="button" aria-pressed="${old}" ${act(() => { state.lang = -2; drawStory(); })}>The first settlers</button>` + list.map((l) => `<button type="button" aria-pressed="${l === state.lang}" ${act(() => { state.lang = l; drawStory(); })}>${langName(l)}</button>`).join(''));
    const lines = TALE.map(([en, ws]) => [en, ws.map(([m, end, g2]) => [T.wordForm(world, v, g, M[m], end) , g2])]);
    const flat = lines.flatMap(([, ws]) => ws.map(([w], i) => ({ w, voice: voice(v), gap: i === ws.length - 1 ? 0.55 : 0.06 })));
    const mark = (i) => $('tale').querySelectorAll('.gloss span').forEach((s, n) => s.classList.toggle('live', n === i));
    const sea = [T.wordForm(world, v, g, M.sea), T.wordForm(world, v, g, M.sea, 'TO')];
    const bent = sea[0].s.some((x, i) => sea[1].s[i] !== x);
    fill($('tale'), (act) => `<div class="said">${ear(act, () => flat, 'Listen to the story', mark)}<p><b>Listen to the story.</b> ${old ? 'This is how it sounded in the year 0.' : `This is how they tell it in ${place(v)}.`}</p></div>`
      + lines.map(([en, ws]) => `<div class="line"><div class="gloss">${ws.map(([w, t]) => `<span><b lang="und">${W(w)}</b><small>${t}</small></span>`).join('')}</div><p>${en}</p></div>`).join('')
      + (bent ? `<p>The sea is ${form(sea[0])} when it speaks and ${form(sea[1])} when it is spoken to. It used to be the same word with an ending; the changes went through both, and came out different.</p>` : ''));
  };

  const LOOKS = { stone: 'Stone', clay: 'Clay', leaf: 'Palm leaf', brush: 'Brush', pen: 'Pen' };
  let cardWait = 0, cardTurn = 0, cardFile = null, cardLook = '';
  const drawCard = (p) => {
    const turn = ++cardTurn;
    clearTimeout(cardWait);
    $('postcard').hidden = !p;
    $('postcard').classList.add('busy');
    if (!p) return;
    const writers = Object.keys(LOOKS).map((h) => [h, living().find((l) => T.handOf(world, l) === h)]).filter(([, l]) => l !== undefined);
    const l = writers.find(([h]) => h === cardLook)?.[1];
    fill($('cardlook'), (act) => [['', 'Map'], ...writers.map(([h]) => [h, LOOKS[h]])].map(([h, text]) => `<button type="button" ${h ? `data-hand="${h}"` : ''} aria-pressed="${l === undefined ? !h : h === cardLook}" ${act(() => { cardLook = h; drawCard(p); $('cardlook').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); })}>${text}</button>`).join(''));
    cardWait = setTimeout(async () => {
      const name = state.name.trim(), seed = state.seed + (state.strokes.length ? ', reshaped by hand' : '');
      const blob = await (l === undefined ? T.drawCard(world, name, p, seed) : T.drawLetters(world, name, p, seed, l, place(T.seatOf(world, l))));
      if (turn !== cardTurn || !blob) return;
      cardFile = new File([blob], `island-${state.seed}-${l === undefined ? 'name' : 'letters'}.png`, { type: 'image/png' });
      URL.revokeObjectURL($('cardpic').src);
      $('cardpic').src = $('cardsave').href = URL.createObjectURL(cardFile);
      $('cardpic').alt = l === undefined ? `Map of island ${state.seed} with what became of the name ${name} in its languages`
        : `The name ${name} in the letters of ${langName(l)}. The letters were once pictures: ${T.spellOut(world, T.trace(world, T.seatOf(world, l), G, p).at(-1).w).map((e) => e.id).join(', ')}`;
      $('cardsave').download = cardFile.name;
      $('cardsend').hidden = !navigator.canShare?.({ files: [cardFile] });
      $('postcard').classList.remove('busy');
    }, 300);
  };
  const sendCard = () => {
    if (cardFile) navigator.share({ files: [cardFile], text: `https://islandoftongues.com/#${encode()}` }).catch(() => {});
  };

  const drawName = () => {
    const p = T.nameToProto(state.name, world.proto);
    drawCard(p);
    fill($('nameout'), (act) => {
      if (!p) return '<p>Type at least one letter from the Latin, Cyrillic or Greek alphabet.</p>';
      const start = T.trace(world, 0, 0, p)[0].w;
      return `<div class="said first">${ear(act, () => [{ w: start, voice: voice(0) }], 'Listen')}<p>The first settlers fitted it to the sounds they had: ${form(start)}.</p></div>
        <div class="pens"><h3>They also learned to write it</h3><p>In the year 500 people in ${place(0, T.LETTERS_FROM)} drew the first letters. Each was the picture of a thing that had the sound in its name. Since then scribes have copied them by hand, each copy from the copy before. Touch the letters to see what they once were.</p></div>
        <div class="fates">${living().map((l) => {
          const v = T.seatOf(world, l), t = T.trace(world, v, G, p), w = t.at(-1).w;
          return `<div class="fate">${ear(act, () => [{ w, voice: voice(v) }], `Listen in ${langName(l)}`)}<div>${form(w)}${swatch(l)}${langName(l)}
            ${written(l, v, w, G, w.s.map(() => '<svg viewBox="0 0 1 1"></svg>').join(''), act, 'The name')}
            <details><summary>${plural(t.length - 1, 'change')}</summary><ul class="news">${t.slice(1).map((s) => `<li><time>${year(s.gen)}</time><span>${form(s.w)}, ${T.ruleById[s.why.rule].name.toLowerCase()}</span></li>`).join('')}</ul></details></div></div>`;
        }).join('')}</div>`;
    });
    writeName(p);
  };

  const inked = (l, e, g, dot = e.dot) => T.letterSvg(T.letterFilm(world, l, e.id), T.handOf(world, l), Math.round(((g - T.LETTERS_FROM) * T.COPIES) / (G - T.LETTERS_FROM)), dot);
  const written = (l, v, w, g, inside, act, what) => `<button type="button" class="written" data-hand="${T.handOf(world, l)}" aria-expanded="false" aria-label="${what} in the letters of ${langName(l)}. Show what the letters once were" ${act((b) => showOrigins(b, l, v, w, g))}>${inside}</button>`;
  let writeWait = 0;
  const writeName = (p) => {
    clearTimeout(writeWait);
    if (!p) return;
    const buttons = [...$('nameout').querySelectorAll('.written')], list = living();
    const next = (i) => {
      if (i >= list.length) return;
      const l = list[i], w = T.trace(world, T.seatOf(world, l), G, p).at(-1).w;
      buttons[i].innerHTML = T.spellOut(world, w).map((e) => inked(l, e, G)).join('');
      writeWait = setTimeout(next, 0, i + 1);
    };
    writeWait = setTimeout(next, 200, 0);
  };
  let abcSeen = null;
  const drawAbc = () => {
    const box = $('abc'), signs = [...T.alphabet(world).values()].sort((a, b) => a.id.localeCompare(b.id));
    const rows = Object.keys(LOOKS).map((h) => [h, living().find((l) => T.handOf(world, l) === h)]).filter(([, l]) => l !== undefined);
    box.innerHTML = `<h3>The same pictures, ${rows.length === 1 ? 'copied for 1,500 years' : `${count(rows.length)} ways of writing`}</h3>
      <p>On top is what people drew in the year ${year(T.LETTERS_FROM)}. Below is what scribes made of it by the year 2000. Nobody planned a new letter.${rows.length > 1 ? ' Each tool changed the pictures in its own way.' : ''}</p>
      <div class="scroll"><table><thead><tr><th scope="col">Year ${year(T.LETTERS_FROM)}</th>${signs.map((e) => `<th scope="col">${inked(rows[0][1], { ...e, dot: false }, T.LETTERS_FROM)}${e.id}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([h, l]) => `<tr data-hand="${h}"><th scope="row">${LOOKS[h]}<small>${langName(l)}</small></th>${signs.map((e) => `<td>${inked(l, { ...e, dot: false }, G)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  };
  const waitAbc = () => {
    abcSeen?.disconnect();
    $('abc').innerHTML = '';
    abcSeen = new IntersectionObserver((all) => { if (all.some((x) => x.isIntersecting)) { abcSeen.disconnect(); drawAbc(); } }, { rootMargin: '600px' });
    abcSeen.observe($('abc'));
  };
  const MADE = { stone: 'Cut into stone with a chisel.', clay: 'Pressed into clay with a reed.', leaf: 'Scratched into a palm leaf with a needle.', brush: 'Painted with a soft brush.', pen: 'Written fast with a pen.' };
  const showOrigins = (b, l, v, w, g) => {
    const host = b.closest('.fate, .signs'), open = b.getAttribute('aria-expanded') === 'true';
    document.querySelectorAll('.origins').forEach((o) => { o.parentNode.classList.remove('open'); o.remove(); });
    document.querySelectorAll('.written').forEach((o) => o.setAttribute('aria-expanded', 'false'));
    if (open) return;
    const from = T.LETTERS_FROM, first = place(0, from), seen = new Set();
    const stops = [...new Set([0, 1, 2, 3].map((k) => Math.round(from + ((g - from) * k) / 3)))];
    const rows = T.spellOut(world, w).filter((e) => !seen.has(e.as) && seen.add(e.as)).map((e) => {
      const now = world.lex[v][g][T.M[e.id]], old = letter(e.sound), as = letter(e.as);
      const why = e.first ? `Its first sound was <i>${old}</i>, so the picture came to stand for <i>${old}</i>.` : `It had the sound <i>${old}</i> in it, and nobody found a better picture.`;
      const dot = e.dot ? ` ${e.known ? `There was no picture left for the sound <i>${as}</i>` : `Nobody in ${first} had the sound <i>${as}</i> then`}, so it borrowed this letter and got a dot.` : '';
      return `<li><h4>${stops.length > 1 ? `<i>${as}</i> was once “${e.id}”` : `“${e.id}” stands for <i>${as}</i>`}</h4><div class="film">${stops.map((s, i) => inked(l, e, s, e.dot && i === stops.length - 1 && i > 0)).join('')}</div>
        <p>The word was ${form(e.w)}. ${why}${dot}${T.same(now, e.w) ? '' : ` In ${place(v, g)} they ${g === G ? 'now say' : `say`} ${form(now)}.`}</p></li>`;
    }).join('');
    host.classList.add('open');
    b.setAttribute('aria-expanded', 'true');
    host.insertAdjacentHTML('beforeend', `<div class="origins" data-hand="${T.handOf(world, l)}"><p><b>${MADE[T.handOf(world, l)]}</b> ${stops.length > 1 ? `The picture in the year ${year(from)}, then the letter in the years ${stops.slice(1).map(year).join(', ')}.` : 'The pictures are new. Nobody has copied them yet.'}</p><ul>${rows}</ul></div>`);
  };

  const TRIES = 5;
  const score = { solved: 0, streak: 0, best: 0 };
  try { Object.assign(score, JSON.parse(localStorage.getItem('island-of-tongues') || '{}')); } catch { /* storage is optional */ }
  let round;
  const newRound = (n) => {
    round = T.makeRound(world, n);
    state.game = { n, guess: round ? round.proto.map(() => null) : [], at: 0, tries: [], done: false, shown: 3 };
  };
  const put = (x) => {
    const s = state.game;
    if (s.done) return;
    s.guess[s.at] = x;
    const next = s.guess.findIndex((q, i) => !q && i > s.at);
    s.at = next >= 0 ? next : Math.max(0, s.guess.findIndex((q) => !q) >= 0 ? s.guess.findIndex((q) => !q) : s.at);
    drawGame();
  };
  const erase = () => {
    const s = state.game;
    if (s.done) return;
    if (!s.guess[s.at] && s.at > 0) s.at--;
    s.guess[s.at] = null;
    drawGame();
  };
  const check = () => {
    const s = state.game;
    if (s.done || s.guess.some((x) => !x)) return;
    const marks = T.judge(s.guess, round.proto), won = marks.every((x) => x === 'right');
    s.tries.push({ guess: s.guess.slice(), marks });
    s.done = won || s.tries.length >= TRIES;
    s.won = won;
    if (won) { score.solved++; score.streak++; score.best = Math.max(score.best, score.streak); } else if (s.done) score.streak = 0;
    if (s.done) try { localStorage.setItem('island-of-tongues', JSON.stringify(score)); } catch { /* storage is optional */ }
    if (!s.done) { s.guess = s.guess.map((x, i) => (marks[i] === 'right' ? x : null)); s.at = s.guess.findIndex((x) => !x); }
    drawGame();
  };
  const letter = (x) => (state.mode === 'ipa' ? x : T.plainOf(x));
  const drawGame = () => {
    const s = state.game;
    fill($('board'), (act) => {
      if (!round) return '<p>This island has too few surviving words to compare. Try a new island.</p>';
      const mean = word(round.m), left = TRIES - s.tries.length, proto = world.proto;
      const said = { right: 'right', near: 'close', wrong: 'no' };
      const cards = round.sources.map(({ v, w }) => `<div class="card" style="--c:${world.colors[world.lang[v][G]]}"><div class="said">${form(w)}</div><small>${langName(world.lang[v][G])}, in ${place(v)}</small><div>${ear(act, () => [{ w, voice: voice(v) }], 'Listen')}</div></div>`).join('');
      const tries = s.tries.length ? `<ul class="tries">${s.tries.map((t) => `<li>${t.guess.map((x, i) => `<span class="${t.marks[i]}">${letter(x)}<small>${said[t.marks[i]]}</small></span>`).join('')}</li>`).join('')}</ul>` : '';
      const play = s.done
        ? `<p class="verdict">${s.won ? `Yes. The first settlers said ${form(proto.words[round.m])}.` : `Not this time. The first settlers said ${form(proto.words[round.m])}.`}</p>
           <div class="acts">${ear(act, () => [{ w: proto.words[round.m], voice: voice(0) }], 'Listen to the ancestor')}<button type="button" class="solid" ${act(() => { newRound(s.n + 1); drawGame(); })}>Next word</button><button type="button" ${act(() => { show(round.m); state.village = round.sources[0].v; moment(); drawLife(); go('word'); })}>See what happened to it</button></div>`
        : `<div class="slots"><span class="star" aria-hidden="true">*</span>${s.guess.map((x, i) => `<button type="button" class="slot${i === s.at ? ' on' : ''}" aria-label="Sound ${i + 1}${x ? ', ' + letter(x) : ', empty'}" ${act(() => { s.at = i; drawGame(); })}>${x ? letter(x) : ''}</button>`).join('')}</div>
           <p class="meta">These are all the sounds the first language had:</p>
           <div class="keys">${[...proto.vows, ...proto.cons].map((x) => `<button type="button" ${act(() => put(x))}>${letter(x)}</button>`).join('')}</div>
           <div class="acts"><button type="button" class="solid" ${s.guess.some((x) => !x) ? 'disabled' : ''} ${act(check)}>Check</button><button type="button" ${act(erase)}>Erase</button><span>${plural(left, 'try', 'tries')} left</span></div>`;
      const rows = round.helpers.slice(0, s.shown).map((h) => `<tr><th scope="row">${word(h)}</th><td class="form">*${W(proto.words[h])}</td>${round.sources.map(({ v }) => `<td class="form">${round.inherited(v, h) ? W(world.lex[v][G][h]) : ''}</td>`).join('')}</tr>`).join('');
      return `<div><h3>The word for “${mean}” today</h3><div class="cards" style="margin-top:12px">${cards}</div></div>
        <div><h3>Its ancestor, ${plural(round.proto.length, 'sound')}</h3>${tries}${play}
          ${score.solved || score.best ? `<p class="meta" style="margin-top:12px">Recovered so far: ${score.solved}. In a row: ${score.streak}. Best run: ${score.best}.</p>` : ''}</div>
        <div style="grid-column:1/-1"><h3>Words already recovered</h3><p>The same sound in the same position changes in the same way, so these show you what to expect. An empty cell means the village replaced the word.</p>
          <div class="scroll"><table class="proof"><thead><tr><th scope="col">Meaning</th><th scope="col">Ancestor</th>${round.sources.map(({ v }) => `<th scope="col">${place(v)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
          ${s.shown < round.helpers.length ? `<div style="margin-top:14px"><button type="button" ${act(() => { s.shown += 2; drawGame(); })}>Show more words</button></div>` : ''}</div>`;
    });
  };
  const moment = () => {
    headline();
    drawMap();
    drawMine();
    drawAgain();
    drawPanel();
    drawPeek();
    drawWave();
    drawTrip();
    if (!state.find) drawFind();
    $('year').value = state.gen;
    $('year').setAttribute('aria-valuetext', `Year ${year(state.gen)}`);
    $('yearout').textContent = `Year ${year(state.gen)}`;
    tree?.cursor(state.gen);
    $('tree').querySelectorAll('[data-l]').forEach((e) => e.classList.toggle('on', +e.dataset.l === world.lang[state.village][state.gen]));
    $('pickword').value = own ? -1 : state.m;
  };
  const pickWave = (id) => { state.wave = id; state.near = false; state.again = null; moment(); };
  // The alphabet table is drawn late; a jump to anything below it would stop short.
  const settle = (id) => { if (!$('abc').innerHTML && $('abc').compareDocumentPosition($(id)) & 4) { abcSeen?.disconnect(); drawAbc(); } };
  const go = (id) => settle(id) || $(id).scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });

  const wear = { steps: [], sent: 0, goal: null, told: false };
  const posed = new Set();
  const nextRiddle = () => T.GOOD_RIDDLES.find((n) => !posed.has(n)) ?? 1 + Math.floor(Math.random() * 9999);
  const pose = (n) => {
    posed.add(n);
    Object.assign(wear, { goal: n ? T.wordRiddle(n) : null, steps: [], sent: 0, told: false });
    drawWear();
    go('changes');
  };
  const sendWear = async (first, last) => {
    const q = wear.goal, url = `https://islandoftongues.com/#${q ? `riddle-${q.n}` : `wear-${wear.steps.map((n) => n + 1).join('-')}`}`, n = wear.steps.length, note = $('bench').querySelector('.sent');
    const text = q ? `Can you turn “${word(q.m)}” into “${T.plain(q.to.s)}”? Three changes are enough, and each one has really happened in some language.${wear.told || !T.solved(q, T.wear(q.from, wear.steps).at(-1).w) ? '' : ` I needed ${count(n)}.`}` : `I put “${first}” through ${n === 1 ? 'a sound change that really happened' : `${count(n)} sound changes that really happened`} in some language. It came out as “${last}”. What comes out of your name?`;
    if (matchMedia('(pointer: coarse)').matches && navigator.share) {
      try { await navigator.share({ text: `${text} ${url}` }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(`${text} ${url}`); note.textContent = q ? 'Copied. Paste it to a friend.' : 'Copied, with your word in it. Paste it to a friend.'; } catch { note.textContent = url; }
  };
  // Latin split between two people: west began, east answers. The west stays hidden until the east is ready.
  const LATIN = T.LATIN, FULL = T.LATIN_STEPS;
  let latin = null;
  const setLatin = (q) => {
    const on = !!q;
    if (on !== document.body.classList.contains('latin')) {
      document.body.classList.toggle('latin', on);
      document.title = on ? 'Ten words of Latin' : TITLE;
      if (!on) {
        if (/^#latin/.test(location.hash)) history.replaceState(null, '', '#' + encode());
        view.resize();
        drawMap(true);
        drawTree();
      }
    }
    latin = q;
    drawWear();
  };
  const startLatin = () => {
    if (!/^#latin$/.test(location.hash)) history.pushState(null, '', '#latin');
    setLatin({ west: null, east: [], sent: false });
    scrollTo({ top: 0 });
  };
  const leaveLatin = () => { setLatin(null); scrollTo({ top: 0 }); };
  const latinCode = (steps) => steps.map((n) => n + 1).join('-');
  const sendLatin = async () => {
    const { west, east } = latin, note = $('bench').querySelector('.sent');
    let text = `I made a language out of ten Latin words, with ${count(FULL)} sound changes that really happened somewhere. Make yours from the same ten, and see whether we still understand each other.`, code = latinCode(east);
    if (west) {
      const a = T.speakLatin(west), b = T.speakLatin(east), n = T.shared(a, b);
      const i = LATIN.map((x, k) => k).filter((k) => T.clean(a[k]) && T.clean(b[k])).sort((x, y) => T.distance(a[y], b[y]) - T.distance(a[x], b[x]))[0];
      text = `We both started from the same ten Latin words. ${cap(count(FULL))} sound changes each, and we would still know ${n === 10 ? 'all ten' : n ? `${count(n)} of the ten` : 'none of them'}.${i === undefined ? '' : ` Your word for “${LATIN[i].id}” is “${T.plain(a[i].s)}”, mine is “${T.plain(b[i].s)}”.`}`;
      code = `${latinCode(west)}.${code}`;
    }
    const url = `https://islandoftongues.com/#latin-${code}`;
    if (matchMedia('(pointer: coarse)').matches && navigator.share) {
      try { await navigator.share({ text: `${text} ${url}` }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(`${text} ${url}`); note.textContent = 'Copied. Paste it to a friend.'; } catch { note.textContent = url; }
  };
  const seeLatin = () => {
    const el = $('bench').querySelector('.tenwords') || $('changes').querySelector('h2'), top = el.getBoundingClientRect().top;
    if (top < 0) scrollTo({ top: scrollY + top - 12, behavior: calm.matches ? 'auto' : 'smooth' });
  };
  const drawLatin = () => {
    const { west, east, sent } = latin, left = FULL - east.length, now = T.speakLatin(east), was = T.speakLatin(east.slice(0, -1)), put = (w) => (T.clean(w) ? form(w) : '<span class="form">…</span>');
    const other = west && !left ? T.speakLatin(west) : null, n = other ? T.shared(other, now) : T.shared(LATIN.map((x) => x.w), now), all = (k) => (k === 10 ? 'all ten' : k ? `${count(k)} of the ten` : 'none of the ten');
    $('wearform').hidden = true;
    $('changes').querySelector('h2').textContent = other ? (n > 7 ? 'You still understand each other' : n > 4 ? 'You still catch most of it' : 'You have become foreigners') : left ? (west ? 'A friend changed these words. Now you' : 'Make your own language out of Latin') : 'Your language is ready';
    $('wearlead').textContent = other ? `Two people began with the same ten words of Latin and chose ${count(FULL)} sound changes each. By the island’s measure, they would still know ${all(n)} words.${sent ? ' The first language belongs to the one who began, the second to the one who answered.' : ''}`
      : !left ? `By the island’s measure, somebody who speaks Latin would still know ${all(n)} words. Now let a friend begin with the same Latin, without seeing what you did.`
      : west ? `They began with the same ten words of Latin and chose ${count(FULL)} sound changes. Choose ${count(FULL)} of your own. Then you see both languages, and whether you still understand each other.`
      : `A sound change does not pick one word. It takes every word it can reach. Choose ${count(FULL)}, each of which has really happened somewhere, and see what is left of ten words of Latin.`;
    fill($('bench'), (act) => {
      const step = (to) => act(() => { latin.east = to; latin.sent = false; drawLatin(); });
      const hear = (ws, label) => ear(act, () => ws.map((w) => ({ w, voice: voice(state.village), gap: 0.3 })), label);
      const again = `<button type="button"${sent ? ' class="solid"' : ''} ${act(startLatin)}>${sent ? 'Make another language' : 'Start again'}</button>`, away = `<button type="button" ${act(leaveLatin)}>See an island full of such languages</button>`;
      if (!left) {
        const mine = sent ? 'The second' : 'Yours', theirs = sent ? 'The first' : 'Your friend’s';
        const past = (title, steps) => `<div><h3>${title}</h3><ol class="recipe">${steps.map((k) => `<li>${T.RULES[k].name}<small>${T.RULES[k].like}</small></li>`).join('')}</ol></div>`;
        const found = (who, ws) => {
          const q = T.metReal(ws), names = q.map(([, r, l]) => `<i>${r}</i> (${l})`);
          return q.length ? `<p>${who} arrived at ${q.length === 1 ? 'a word that is' : 'words that are'} real, or very nearly: ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}.</p>` : '';
        };
        const met = [...T.metReal(now), ...(other ? T.metReal(other) : [])];
        return `<div class="twin"><div><div class="tablebox"><table class="ten"><thead><tr><th>Latin</th>${other ? `<th>${theirs} ${hear(other, `Listen: ${theirs}`)}</th>` : ''}<th>${mine} ${hear(now, `Listen: ${mine}`)}</th></tr></thead><tbody>${LATIN.map((x, i) => `<tr${T.distance(other ? other[i] : x.w, now[i]) > 0.38 ? ' class="lost"' : ''}><th><i lang="la">${x.latin}</i> <small>${x.id}</small></th>${other ? `<td>${put(other[i])}</td>` : ''}<td>${put(now[i])}</td></tr>`).join('')}</tbody></table></div>
          <p class="meta">Red: ${other ? 'the two would not know each other’s word.' : 'somebody who speaks Latin would not know the word.'}</p>
          <div class="acts">${sent ? '' : `<button type="button" class="solid" ${act(sendLatin)}>${other ? 'Send the result back' : 'Send it to a friend'}</button>`}${sent ? '' : `<button type="button" ${step(east.slice(0, -1))}>Undo the last change</button>`}${again}${away}</div><p class="meta sent" role="status"></p></div>
          <div><h3>What really became of them</h3>${other ? found(sent ? 'The first language' : 'Your friend', other) : ''}${found(sent ? 'The second language' : 'You', now)}
          <div class="tablebox"><table class="ten real"><thead><tr><th>Latin</th><th>Spanish</th><th>French</th><th>Italian</th></tr></thead><tbody>${LATIN.map((x) => `<tr><th><i lang="la">${x.latin}</i></th>${x.real.map((r, k) => `<td lang="${['es', 'fr', 'it'][k]}">${met.some((q) => q[1] === r) ? `<mark>${r}</mark>` : r}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
          <p class="meta">Real languages had far more than ${count(FULL)} changes, and about two thousand years. The Latin words stand here without the final m that many of them had in old texts. People had stopped saying it.</p></div></div>
          <div class="pasts">${other ? past(`${theirs}: the changes`, west) : ''}${past(`${mine}: the changes`, east)}</div>`;
      }
      const pick = (k) => act(() => { latin.east = [...east, k()]; drawLatin(); seeLatin(); });
      const last = T.RULES[east.at(-1)], next = T.reaching(now), good = next.filter(([, q]) => q.every(T.clean));
      return `<ul class="tenwords">${LATIN.map((x, i) => `<li${east.length && !T.same(was[i], now[i]) ? ' class="hit"' : ''}><small>${x.id}</small>${put(now[i])}</li>`).join('')}</ul>
        <p class="case">${last ? `<b>${last.name}.</b> ${last.like}` : 'This is how the page hears the ten words. Press a change below.'}</p>
        <div class="acts"><b>${cap(count(left))} left</b><button type="button"${east.length ? '' : ' disabled'} ${step(east.slice(0, -1))}>Undo</button><button type="button"${good.length ? '' : ' disabled'} ${pick(() => good[Math.floor(Math.random() * good.length)][0])}>Let chance choose</button></div>
        <div class="nexts">${next.map(([k, q, hit]) => { const i = hit.find((j) => T.clean(q[j])) ?? hit[0], ok = q.every(T.clean); return `<button type="button"${ok ? '' : ' disabled'} ${pick(() => k)}><span>${T.RULES[k].name}</span>${ok ? `<small>${hit.length === 1 ? 'one word' : `${count(hit.length)} words`}, such as</small>${form(q[i])}` : '<small>would make a rude word</small>'}</button>`; }).join('')}</div><div class="acts">${away}</div>`;
    });
  };
  const openLatin = () => {
    const q = /^#latin((?:-\d{1,2})*)(?:\.(\d{1,2}(?:-\d{1,2})*))?$/.exec(location.hash);
    if (!q) return false;
    const read = (s) => { const steps = (s || '').split('-').filter(Boolean).map((n) => n - 1); return steps.length === FULL && steps.every((n) => T.RULES[n]) ? steps : null; };
    const west = read(q[1]), east = west && read(q[2]);
    setLatin({ west, east: east || [], sent: !!east });
    scrollTo({ top: 0 });
    return true;
  };
  const drawWear = () => {
    if (latin) return drawLatin();
    const goal = wear.goal, typed = $('wearword').value.trim(), first = goal ? goal.from : T.wordOf(typed, world.proto);
    $('wearform').hidden = !!goal;
    $('changes').querySelector('h2').textContent = goal ? `Turn “${word(goal.m)}” into “${W(goal.to)}”` : 'Wear a word down yourself';
    $('wearlead').textContent = goal ? 'Three changes are enough. Each of them has happened to a real language. Be careful: the word that looks closest is not always on the way.' : wear.sent ? `Somebody put a word through ${wear.sent === 1 ? 'one change' : `${count(wear.sent)} changes`} and sent you the same ${wear.sent === 1 ? 'one' : count(wear.sent)}. Each of them really happened in some language. Type your name and see what comes out.` : 'Every change below has happened to a real language. Type a word and press one. Then press another.';
    fill($('bench'), (act) => {
      if (!first) return wear.steps.length ? `<ol class="recipe">${wear.steps.map((n) => `<li>${T.RULES[n].name}</li>`).join('')}</ol>` : '<p>Type at least one letter from the Latin, Cyrillic or Greek alphabet.</p>';
      const path = T.wear(first, wear.steps), { w, n, hit } = path.at(-1), ok = (q) => q === first || T.clean(q) || !T.clean(first), put = (q) => (ok(q) ? form(q) : '<span class="form">…</span>');
      const far = path.map((s) => T.distance(first, s.w) > 0.38), since = path.slice(1, far.lastIndexOf(false) + 2).filter((s) => s.hit).length, full = wear.steps.length >= 30, done = goal && T.solved(goal, w), next = full || done ? [] : T.fitting(w), good = next.filter(([, q]) => ok(q));
      const step = (to) => act(() => { wear.steps = to; if (!to.length) wear.sent = 0; drawWear(); });
      const passed = path.filter((s) => !s.hit).length, rule = T.RULES[n], lit = (i) => { $('bench').querySelectorAll('.trail li').forEach((li, k) => li.classList.toggle('live', k === i)); };
      const used = wear.steps.length, verdict = done ? (wear.told ? '<b>This is one way.</b> There may be others.' : `<b>Done, in ${count(used)} changes.</b> ${used > 3 ? 'It can be done in three.' : 'There is no shorter way.'}${goal.n === 6650 ? ' The real word salad took another road, but it goes back to salt too: Latin sal.' : ''}`)
        : goal ? (used ? `${cap(count(used))} ${used === 1 ? 'change' : 'changes'} so far.${used > 2 ? ' Not there yet. Press an earlier word to go back to it.' : ''}` : `This is how the page hears “${word(goal.m)}”.`) : n < 0 ? `This is how the page hears it. ${cap(count(next.length))} of the ${T.RULES.length} changes find something in it.`
        : far.at(-1) ? `By the island’s measure, people who say ${form(first)} no longer know this word. ${since === 1 ? 'One change was enough.' : `It took ${count(since)} changes.`}` : `By the island’s measure, people who say ${form(first)} still know this word.`;
      return `<div class="said worn">${ear(act, () => path.map((s) => ({ w: s.w, voice: voice(state.village), gap: 0.3 })), 'Listen to every stage', lit)}<span class="form big">${put(w).replace(/<\/?span[^>]*>/g, '')}</span>${goal && !done ? `<span class="aim">to ${form(goal.to)}</span>` : ''}</div>
        <p class="verdict2">${verdict}</p>
        <ol class="trail">${path.map((s, i) => `<li><button type="button" ${step(wear.steps.slice(0, i))}>${s.hit ? put(s.w) : '<span class="form">same</span>'}</button><small>${i ? T.RULES[s.n].name : goal ? 'the start' : 'the word you typed'}</small></li>`).join('')}</ol>
        <p class="case">${n < 0 ? 'Press a change. Its real case appears here.' : `<b>${rule.name}.</b> ${hit ? '' : 'It found nothing in this word. '}${rule.like}`}${passed > 1 ? ` <span class="meta">${cap(count(passed))} of these changes found nothing in your word.</span>` : ''}</p>
        ${goal ? `<div class="acts">${done ? `<button type="button" class="solid" ${act(() => pose(nextRiddle()))}>Another riddle</button>` : `<button type="button"${used ? '' : ' disabled'} ${step(wear.steps.slice(0, -1))}>Undo</button><button type="button" ${act(() => { wear.steps = [...goal.steps]; wear.told = true; drawWear(); })}>Show me a way</button>`}<button type="button" ${act(() => sendWear())}>Send it</button><button type="button" ${act(() => pose(0))}>Use my own word</button></div>`
          : `<div class="acts"><button type="button" class="solid"${good.length ? '' : ' disabled'} ${act(() => { wear.steps.push(good[Math.floor(Math.random() * good.length)][0]); drawWear(); })}>Let chance choose</button><button type="button"${n < 0 ? ' disabled' : ''} ${step(wear.steps.slice(0, -1))}>Undo</button><button type="button"${n < 0 || !ok(w) ? ' disabled' : ''} ${act(() => sendWear(typed, W(w)))}>Send it</button><button type="button" ${act(() => pose(nextRiddle()))}>Give me a riddle</button></div>`}<p class="meta sent" role="status"></p>
        <h3>${done ? '' : next.length ? 'What could happen next' : full ? 'Thirty changes are enough for one word' : 'Nothing on the list can change this word any more'}</h3>
        <div class="nexts">${next.map(([k, q]) => `<button type="button"${ok(q) ? '' : ' disabled'} ${step([...wear.steps, k])}><span>${T.RULES[k].name}</span>${ok(q) ? form(q) : '<small>would make it a rude word</small>'}</button>`).join('')}</div>`;
    });
    const trail = $('bench').querySelector('.trail');
    if (trail) trail.scrollLeft = trail.scrollWidth;
  };
  const drawList = () => {
    $('changelist').innerHTML = `<p>In the short form, V is any vowel, C any consonant, # the edge of the word and ∅ nothing. The line _ marks where the sound stands.</p>${T.RULE_GROUPS.map(([title, ids]) => `<h3>${title}</h3><ul>${ids.map((id) => {
      const r = T.ruleById[id], n = T.islandFor(id);
      return `<li><b>${r.name}</b><span class="form">${r.change}</span><p>${r.like}</p>${n ? `<a href="#isle-${n}.change-${id}">Watch it on island ${n}</a>` : '<small>I looked through 151 islands and never saw it happen.</small>'}</li>`;
    }).join('')}</ul>`).join('')}`;
  };
  const openWear = () => {
    const q = /^#(changes|wear((?:-\d{1,2}){1,30})|riddle-(\d{1,4}))$/.exec(location.hash);
    if (!q) return false;
    if (q[3]) setTimeout(() => pose(+q[3] || 1), 300);
    else if (q[2]) {
      wear.goal = null;
      wear.steps = q[2].split('-').slice(1).map((n) => n - 1).filter((n) => T.RULES[n]);
      wear.sent = wear.steps.length;
      $('wearword').value = '';
      drawWear();
    } else $('allchanges').open = true;
    if (!q[3]) setTimeout(() => { const id = q[2] ? 'changes' : 'allchanges'; settle(id); $(id).scrollIntoView({ block: 'start' }); }, 300);
    return true;
  };

  const stop = () => {
    const was = timer;
    clearInterval(timer);
    timer = 0;
    $('play').textContent = 'Play';
    if (was) drawMine();
  };
  const run = (from, to, pace) => {
    stop();
    state.gen = from;
    state.again = null;
    moment();
    $('play').textContent = 'Pause';
    timer = setInterval(() => {
      if (state.gen >= to) { stop(); return; }
      state.gen++;
      moment();
    }, pace);
    drawMine();
  };
  const replay = (w) => run(Math.max(0, w.gen - 1), Math.min(G, Math.max(...w.reached) + 1), 420);

  const status = () => {
    const box = $('status'), now = living().length;
    fill(box, (act) => {
      const tip = state.tool === 'raise' ? 'Draw a ridge across the map. All 2,000 years are then worked out again.' : state.tool === 'flood' ? 'Draw a channel across the land. All 2,000 years are then worked out again.' : '';
      if (!state.strokes.length) return tip;
      const was = T.langsAt(base.world, G).size;
      const verdict = now === was ? `The changes to the land did not alter the number of languages: still ${count(now)}. They are other languages, though.` : `With the changes to its land the island ends up with ${count(now)} living ${now === 1 ? 'language' : 'languages'}. Without them it had ${count(was)}.`;
      return `<span>${verdict}</span><button type="button" class="bare" ${act(() => { state.strokes.pop(); rebuild(true); })}>Undo</button><button type="button" class="bare" ${act(() => { state.strokes = []; rebuild(true); })}>Original island</button>`;
    });
  };

  const options = () => {
    const words = T.MEANINGS.map((q, i) => `<option value="${i}">${q.id}</option>`).join('');
    $('pickword').innerHTML = $('lifeword').innerHTML = `<option value="-1">your name</option>${words}`;
    $('lifeplace').innerHTML = world.lex.map((x, v) => v).filter((v) => world.lex[v][G]).map((v) => [place(v), v]).sort((a, b) => a[0].localeCompare(b[0])).map(([n, v]) => `<option value="${v}">${n}, ${langName(world.lang[v][G])}</option>`).join('');
  };

  const compute = () => {
    quiet();
    state.trip = state.find = state.again = null;
    state.read = [];
    const edits = state.strokes.flat(), { seed, luck } = state;
    if (edits.length && (base.seed !== seed || base.luck !== luck)) base = { seed, luck, world: T.makeWorld('isle-' + seed, [], luck) };
    world = T.makeWorld('isle-' + seed, edits, luck);
    if (!edits.length) base = { seed, luck, world };
    world.colors = T.colorsOf(world);
    follow();
    if (!world.lex[state.village] || !world.lex[state.village][G]) state.village = 0;
    if (!world.waves[state.wave]) state.wave = -1;
  };
  const showAll = () => {
    options();
    view.setWorld(world);
    drawMarks();
    status();
    drawTree();
    moment();
    drawDead();
    drawLife();
    drawFossils();
    drawStory();
    drawName();
    drawGame();
    waitAbc();
    if (state.sent) {
      const got = state.sent === 'today' ? dayFind(today()) : Array.isArray(state.sent) && world.lex[state.sent[0]]?.[G] ? readFind(...state.sent) : null;
      state.find = got || { ...blankNote(), lost: state.sent !== 'write' };
      state.village = state.find.v;
      setAlone(true);
      drawFind();
      moment();
      drawLife();
      scrollTo({ top: 0 });
    } else setAlone(false);
    state.sent = undefined;
    $('seed').value = state.seed;
    $('footseed').textContent = state.seed;
    $('nvillages').textContent = world.lex.filter((x) => x[G]).length;
  };
  const flip = () => {
    const held = state.strokes.length ? state.strokes : null;
    state.strokes = held ? [] : state.held;
    history.replaceState(null, '', '#' + encode());
    rebuild(true, held);
  };
  const rebuild = (same = false, held = null) => {
    const sent = !!state.sent;
    state.held = held;
    stop();
    $('map').classList.add('busy');
    $('status').textContent = 'Working out 2,000 years again.';
    setTimeout(() => {
      state.wave = -1;
      if (!same) { state.gen = G; state.village = 0; state.lang = -1; state.allDead = false; state.peek = false; }
      compute();
      if (!same) state.village = bestVillage();
      openShown();
      newRound(0);
      showAll();
      $('map').classList.remove('busy');
      if (/\.(who-|again|change-)/.test(location.hash) || (!location.hash && encode() === `isle-${START}`)) history.replaceState(null, '', '#' + encode());
      else if (!sent && location.hash !== '#' + encode()) location.hash = encode();
    }, 40);
  };
  const bestVillage = () => T.seatOf(world, living()[0]);

  const start = (saved) => {
    const from = decode(location.hash);
    if (saved && saved.seed) Object.assign(state, saved, { tool: 'look' });
    else if (from) Object.assign(state, from);
    colors = theme();
    view = T.MapView($('map'), { pick(v) { if (state.trip && v !== state.trip.from) headFor(v); if (state.again) { if (!state.again.done) return; state.again.v = v; } state.village = v; state.peek = !state.again; moment(); drawLife(); }, edit(points) { state.strokes.push(points); rebuild(true); } });
    compute();
    if (!saved || !saved.seed) state.village = bestVillage();
    openShown();
    const g = saved && saved.game;
    newRound(g ? g.n : 0);
    if (g && round && g.guess.length === round.proto.length) state.game = g;
    $('yourname').value = state.name;
    if (state.own) $('myname').value = state.name;
    $(state.mode === 'ipa' ? 'mode-ipa' : 'mode-plain').checked = true;
    $('nrules').textContent = T.RULES.length;
    $('nwords').textContent = T.MEANINGS.length;
    document.querySelector('.nrules').textContent = T.RULES.length;
    $('wearword').value = 'Peter';
    showAll();
    drawWear();
    drawList();
    bind();
    openLatin() || openWear();
    for (const f of ['17px', '700 17px']) document.fonts?.load(`${f} "Gentium Plus"`, 'aʃŋθɣëũ').then(() => drawMap(true), () => {});
    document.fonts?.ready.then(() => drawMap(true));
  };

  const bind = () => {
    $('year').oninput = (e) => { stop(); state.again = null; state.gen = +e.target.value; moment(); };
    $('play').onclick = () => {
      if (timer) { stop(); return; }
      run(state.gen >= G ? 0 : state.gen, G, 210);
      if ($('map').getBoundingClientRect().bottom > innerHeight) go('time');
    };
    $('pickword').onchange = $('lifeword').onchange = pickWord;
    $('mynameform').onsubmit = (e) => { e.preventDefault(); ashore(); };
    $('myname').oninput = (e) => e.target.setCustomValidity('');
    $('lifeplace').onchange = (e) => { state.village = +e.target.value; moment(); drawLife(); };
    $('mode').onchange = (e) => { state.mode = e.target.value; moment(); drawLife(); drawFossils(); drawStory(); drawName(); drawGame(); drawDead(); drawFind(); drawWear(); };
    $('riddle').onclick = () => pose(nextRiddle());
    $('latin').onclick = startLatin;
    $('wearword').oninput = drawWear;
    $('wearform').onsubmit = (e) => { e.preventDefault(); $('wearword').blur(); };
    $('tool').onchange = (e) => { state.tool = e.target.value; view.setTool(state.tool); status(); };
    $('yourname').oninput = (e) => {
      state.name = e.target.value;
      drawName();
      if (!state.own) return;
      $('myname').value = state.name;
      follow();
      moment();
      drawLife();
    };
    $('cardsend').onclick = sendCard;
    $('nameform').onsubmit = (e) => e.preventDefault();
    $('isle').onsubmit = (e) => {
      e.preventDefault();
      const n = $('seed').value.replace(/\D/g, '').slice(0, 6);
      if (!n) { $('seed').value = state.seed; return; }
      state.seed = String(+n);
      state.strokes = [];
      state.luck = 0;
      rebuild();
    };
    const refuse = (text) => { status(); $('status').prepend(text); $('status').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'center' }); };
    $('writenote').onclick = () => { if (state.luck) refuse('Notes can only be written in the first history of an island. Press “Back to the first history” below the map.'); else if (state.strokes.length) refuse('Notes can only be written on an island whose land has not been changed. Press “Original island” first.'); else turnFind(blankNote(), true); };
    $('fresh').onclick = () => { state.seed = String(1 + Math.floor(Math.random() * 9999)); state.strokes = []; state.luck = 0; rebuild(); };
    $('home').onclick = (e) => { e.preventDefault(); if (alone) turnFind(null); if (latin) setLatin(null); scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); };
    document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => (b.dataset.go === 'changes' && wear.goal ? pose(0) : go(b.dataset.go)); });
    $('board').addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !round || state.game.done) return;
      const x = [...world.proto.vows, ...world.proto.cons].find((q) => q === e.key.toLowerCase());
      if (x) { e.preventDefault(); put(x); $('board').querySelector('.slot.on')?.focus(); }
      if (e.key === 'Backspace') { e.preventDefault(); erase(); $('board').querySelector('.slot.on')?.focus(); }
    });
    addEventListener('hashchange', () => {
      const q = decode(location.hash) || (!location.hash && encode() !== `isle-${START}` ? { seed: START, strokes: [] } : null);
      if (alone && !q?.sent) turnFind(null);
      if (openLatin()) return;
      if (latin) setLatin(null);
      if (openWear()) return;
      if (!q || location.hash === '#' + encode()) return;
      Object.assign(state, { near: false, luck: 0 }, q);
      rebuild();
    });
    const repaint = () => { colors = theme(); drawMap(true); };
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', repaint);
    new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    let width = innerWidth;
    const resize = new ResizeObserver(() => {
      if (innerWidth === width) return;
      width = innerWidth;
      view.resize();
      drawMap(true);
      drawTree();
    });
    resize.observe(document.body);
  };

  const hot = globalThis.claude?.hot;
  hot?.snapshot?.(() => state);
  if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
})();
