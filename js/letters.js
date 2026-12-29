(() => {
  const T = globalThis.T, $ = (s) => document.querySelector(s);
  const KEYS = Object.keys(T.HANDS);
  const THINGS = { ox: 'an ox', fish: 'a fish', hand: 'a hand', house: 'a house', sun: 'the sun', any: 'anything' };
  const REAL = {
    stone: 'On old Greek stones every second line could run backwards, and the letters in it were turned round, as in a mirror.',
    clay: 'In Mesopotamia people first drew their signs in clay with a point. Later they pressed them in with a wedge. At some time the signs were also turned by a quarter. Nobody knows why.',
    leaf: 'The letters of Burmese are round. The usual explanation is the palm leaf: a straight line could tear it.',
    brush: 'In the clerical script of China long curved lines gave way to straighter, separate strokes.',
    pen: 'Our small letters come from capitals written fast with a pen. The shapes became rounder and simpler.',
  };
  const ring = (x, y, rx, ry, n = 14) => Array.from({ length: n + 1 }, (_, i) => [x + rx * Math.cos((i / n) * 6.283 - 1.5), y + ry * Math.sin((i / n) * 6.283 - 1.5)]);
  const OURS = {
    ox: [[[30, 34], [27, 50], [38, 72], [45, 88], [56, 88], [63, 72], [73, 50], [70, 34], [50, 29], [30, 34]], [[31, 34], [15, 31], [7, 18], [12, 5]], [[69, 34], [85, 31], [93, 18], [88, 5]], [[27, 42], [12, 47], [25, 52]], [[73, 42], [88, 47], [75, 52]], [[40, 50], [41, 53]], [[60, 50], [59, 53]], [[45, 80], [46, 82]], [[55, 80], [54, 82]]],
    fish: [[[8, 50], [25, 33], [48, 28], [68, 40], [80, 52], [95, 70]], [[8, 50], [25, 66], [48, 71], [68, 60], [80, 48], [95, 30]], [[95, 30], [88, 50], [95, 70]], ring(24, 46, 3, 3, 8), [[36, 36], [42, 50], [36, 64]], [[45, 28], [55, 16], [62, 35]], [[52, 45], [57, 50], [52, 56]], [[62, 45], [66, 50], [62, 55]]],
    hand: [[[32, 95], [30, 72], [14, 52], [8, 40], [14, 37], [31, 54], [28, 18], [34, 14], [40, 46], [42, 8], [49, 7], [51, 45], [58, 11], [65, 13], [62, 48], [74, 24], [80, 28], [70, 62], [66, 76], [66, 95]], [[38, 66], [50, 62], [60, 66]], [[36, 76], [46, 80]]],
    house: [[[18, 45], [18, 92], [82, 92], [82, 45]], [[8, 50], [50, 10], [92, 50]], [[42, 92], [42, 66], [58, 66], [58, 92]], [[26, 55], [36, 55], [36, 66], [26, 66], [26, 55]], [[66, 55], [76, 55], [76, 66], [66, 66], [66, 55]], [[68, 26], [68, 12], [76, 12], [76, 34]]],
    sun: [ring(50, 50, 20, 20), ...Array.from({ length: 8 }, (_, i) => [28, 45].map((d) => [50 + d * Math.cos(i * 0.785), 50 + d * Math.sin(i * 0.785)]))],
    any: [[[10, 60], [22, 40], [34, 60], [46, 40], [58, 60], [70, 40], [82, 60], [94, 40]], [[30, 58], [30, 20], [62, 48]], [[14, 72], [86, 72]]],
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NAMES = Object.values(THINGS).map((n) => (n === 'anything' ? 'something else' : n));
  let thing = 'ox', lines = [], turn = 0, code = '', films = {}, year = 0, chosen = 'clay', timer = 0, own = true;

  const frame = (inside, more = '') => `<svg viewBox="-14 -14 128 128" aria-hidden="true" ${more}>${inside}</svg>`;
  const said = (g) => `Year ${(g * T.SPAN).toLocaleString('en')}`;

  const show = () => {
    $('#sheet').innerHTML = lines.map((p) => `<path d="${p.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('')}${p.length < 2 ? 'h.1' : ''}" fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
    $('#hint').hidden = lines.length > 0;
    $('#give').disabled = $('#undo').disabled = !lines.length;
  };
  const ask = () => { $('#ask').textContent = `Draw ${THINGS[thing]}.`; };

  const paint = () => {
    $('#year').value = year;
    $('#now').textContent = said(year);
    for (const key of KEYS) {
      const tile = $(`#hands [data-hand=${key}]`);
      tile.querySelector('svg').innerHTML = T.inkSign(films[key], key, year);
    }
    $('#result').textContent = year === T.COPIES ? (thing === 'any' ? 'Five letters. Who would guess what they were?' : `Five letters. Do you still see ${THINGS[thing].replace(/^an? /, 'the ')}?`) : 'Everybody copies the copy before';
  };
  const chain = () => {
    const film = films[chosen], told = film.map((c, g) => g).filter((g) => film[g].note).filter((g, i, all) => film[g].note !== film[all[i + 1]]?.note);
    while (told.length > 10) {
      let at = 1;
      for (let i = 1; i < told.length - 1; i++) if (told[i + 1] - told[i - 1] < told[at + 1] - told[at - 1] && ![film.wedge, film.foot].includes(told[i])) at = i;
      told.splice(at, 1);
    }
    const hand = T.HANDS[chosen];
    $('#which').textContent = `${hand.name}: ${hand.how}`;
    $('#true').textContent = REAL[chosen];
    $('#copies').dataset.hand = chosen;
    $('#copies').innerHTML = [0, ...told, ...(told.at(-1) === T.COPIES ? [] : [T.COPIES])].map((g) => `<li>${frame(T.inkSign(film, chosen, g))}<b>${said(g)}</b><span>${film[g].note || (g ? 'This is what is left.' : own ? 'Your drawing.' : 'The drawing.')}</span></li>`).join('');
    for (const tile of document.querySelectorAll('button.hand')) tile.setAttribute('aria-pressed', tile.dataset.hand === chosen);
  };
  const stop = () => { clearInterval(timer); timer = 0; $('#play').textContent = 'Play'; };
  const play = () => {
    if (timer) return stop();
    if (year === T.COPIES) year = 0;
    paint();
    $('#play').textContent = 'Stop';
    timer = setInterval(() => { year++; paint(); if (year >= T.COPIES) stop(); }, 170);
  };
  const face = (guessing) => {
    $('#guess').hidden = !guessing;
    $('#draw').hidden = $('#real').hidden = guessing;
    $('#lost').hidden = true;
  };
  const run = (from, mine = true) => {
    stop();
    own = mine;
    films = Object.fromEntries(KEYS.map((key) => [key, T.copySign(code, key, turn)]));
    if (own) history.replaceState(null, '', `#${thing}~${turn}~${code}`);
    $('#peep').href = T.guessLink(Object.keys(THINGS).indexOf(thing), turn, code);
    $('#years').hidden = false;
    $('#friend').hidden = $('#again').hidden = !own;
    $('#friend .told').textContent = '';
    $('#zero').textContent = own ? 'your drawing' : 'the drawing';
    $('.yours b').textContent = own ? 'Yours' : 'The drawing';
    $('.yours svg').innerHTML = T.inkSign(films.pen, 'pen', 0);
    year = from;
    paint();
    chain();
  };
  const start = () => {
    run(calm ? T.COPIES : 0);
    $('#years').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    $('#result').focus({ preventScroll: true });
    if (!calm) setTimeout(() => { if (!timer && !year) play(); }, 900);
  };
  const riddle = () => {
    stop();
    const found = T.askRiddle(location.hash, NAMES, (sign) => {
      thing = Object.keys(THINGS)[sign.kind]; turn = sign.turn; code = sign.text;
      $('#real').hidden = false;
      run(0, false);
    });
    face(Boolean(found));
    $('#years').hidden = true;
    $('#lost').hidden = Boolean(found);
    scrollTo({ top: 0 });
  };
  const fresh = () => {
    stop();
    T.endRiddle();
    face(false);
    lines = [];
    show();
    $('#years').hidden = true;
    history.replaceState(null, '', location.pathname + location.search);
    scrollTo({ top: 0 });
  };
  const open = () => {
    if (location.hash.startsWith('#guess-')) return riddle();
    if (!$('#guess').hidden) { T.endRiddle(); face(false); $('#years').hidden = true; }
    const [what, n, text] = location.hash.slice(1).split('~');
    if (!THINGS[what] || !/^\d{1,3}$/.test(n) || !text || !T.openSign(text)) return;
    $('#lost').hidden = true;
    thing = what; turn = +n; code = text;
    lines = T.openSign(text).map((p) => p.map((q) => [40 + q[0] * 320, 40 + q[1] * 320]));
    $(`#thing-${thing}`).checked = true;
    ask(); show(); run(T.COPIES);
  };

  $('#things').insertAdjacentHTML('beforeend', Object.entries(THINGS).map(([k, name]) => `<label><input type="radio" name="thing" id="thing-${k}" value="${k}"${k === thing ? ' checked' : ''}><span>${name}</span></label>`).join(''));
  $('#hands').innerHTML = `<div class="hand yours">${frame('')}<b>Yours</b><small>the first one</small></div>` + KEYS.map((key) => `<button type="button" class="hand" data-hand="${key}">${frame('')}<b>${T.HANDS[key].name}</b><small>${T.HANDS[key].how}</small></button>`).join('');

  let pen = null;
  const spot = (e) => { const b = $('#sheet').getBoundingClientRect(); return [((e.clientX - b.left) * 400) / b.width, ((e.clientY - b.top) * 400) / b.height].map((v) => Math.max(4, Math.min(396, v))); };
  $('#sheet').addEventListener('pointerdown', (e) => {
    if (pen !== null || e.button) return;
    e.preventDefault();
    pen = e.pointerId;
    try { $('#sheet').setPointerCapture(pen); } catch { /* a synthetic pointer cannot be captured */ }
    lines.push([spot(e)]);
    show();
  });
  $('#sheet').addEventListener('pointermove', (e) => {
    if (e.pointerId !== pen) return;
    for (const m of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const q = spot(m), p = lines.at(-1);
      if (Math.hypot(q[0] - p.at(-1)[0], q[1] - p.at(-1)[1]) > 2) p.push(q);
    }
    show();
  });
  for (const end of ['pointerup', 'pointercancel']) $('#sheet').addEventListener(end, (e) => { if (e.pointerId === pen) pen = null; });

  $('#things').addEventListener('change', (e) => { thing = e.target.value; ask(); });
  $('#undo').addEventListener('click', () => { lines.pop(); show(); });
  $('#lend').addEventListener('click', () => { lines = OURS[thing].map((p) => T.bentLine(p.map((q) => [q[0] / 100, q[1] / 100]), 1).map((q) => [30 + q[0] * 340, 30 + q[1] * 340])); show(); });
  $('#give').addEventListener('click', () => { turn = 0; code = T.packSign(lines); start(); });
  $('#again').addEventListener('click', () => { turn = (turn + 1) % 1000; start(); });
  $('#new').addEventListener('click', fresh);
  $('#mine').addEventListener('click', () => {
    const all = Object.keys(THINGS);
    thing = all[(all.indexOf(thing) + 1) % (all.length - 1)];
    $(`#thing-${thing}`).checked = true;
    ask();
    fresh();
  });
  $('#send').addEventListener('click', () => T.passOn('What was this, 2,000 years ago?', $('#peep').getAttribute('href'), $('#friend .told')));
  $('#save').addEventListener('click', async () => {
    const a = document.createElement('a'), url = URL.createObjectURL(await T.riddleCard(films));
    a.href = url;
    a.download = 'what-was-this.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  });
  $('#play').addEventListener('click', play);
  $('#year').addEventListener('input', (e) => { stop(); year = +e.target.value; paint(); });
  $('#hands').addEventListener('click', (e) => { const tile = e.target.closest('button.hand'); if (tile) { chosen = tile.dataset.hand; chain(); } });

  addEventListener('hashchange', open);
  T.ours = OURS;
  ask(); show(); open();
})();
