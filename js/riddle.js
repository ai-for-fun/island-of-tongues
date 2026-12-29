(() => {
  const T = globalThis.T, $ = (s) => document.querySelector(s);
  const KEYS = Object.keys(T.HANDS), STOPS = [80, 40, 20, 10, 4, 0], MARK = '#guess-';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const home = () => (location.protocol === 'file:' ? 'https://islandoftongues.com/letters.html' : location.href.split('#')[0]);
  const inYear = (g) => (g * T.SPAN).toLocaleString('en');
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  let quiz = null, timer = 0;

  T.guessLink = (kind, turn, code) => `${MARK}${T.hideSign(kind, turn, code)}`;

  // The share sheet on a phone, the clipboard elsewhere, a field to copy from as the last way.
  T.passOn = async (text, hash, told) => {
    const url = home() + hash;
    told.textContent = '';
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      told.textContent = 'Link copied. Now paste it to a friend.';
    } catch {
      told.innerHTML = '<input readonly aria-label="Link to copy">';
      told.firstChild.value = url;
      told.firstChild.select();
    }
  };

  const paint = () => {
    for (const key of KEYS) $(`#signs [data-hand=${key}] svg`).innerHTML = T.inkSign(quiz.films[key], key, quiz.year);
    $('#signs .when b').textContent = inYear(quiz.year);
  };
  const walk = () => {
    clearInterval(timer);
    if (calm) { quiz.year = quiz.goal; paint(); return; }
    timer = setInterval(() => {
      if (quiz.year > quiz.goal) { quiz.year--; paint(); }
      if (quiz.year <= quiz.goal) clearInterval(timer);
    }, 55);
  };
  const next = () => STOPS.find((g) => g < quiz.goal);
  const offer = () => {
    const g = next();
    $('#deeper').hidden = g === undefined;
    if (g !== undefined) $('#older').textContent = g ? `Go back to the year ${inYear(g)}` : 'Show the drawing itself';
  };
  const back = (said) => {
    const g = next();
    if (g === undefined) { $('#verdict').textContent = `${said} And this is the drawing itself.`; return; }
    quiz.goal = g;
    $('#verdict').textContent = `${said} ${g ? `Look at the year ${inYear(g)}.` : 'Now look at the drawing itself.'}`.trim();
    offer();
    walk();
  };
  const guess = (i, button) => {
    if (button.getAttribute('aria-disabled') === 'true') return;
    const { names, kind } = quiz, other = names.length - 1;
    if (i !== kind) {
      button.setAttribute('aria-disabled', 'true');
      back(i === other ? 'No, it is one of the others.' : `Not ${names[i]}.`);
      return;
    }
    quiz.saw = quiz.year;
    const how = quiz.saw === T.COPIES ? 'You saw it after 2,000 years of copying. Or you were lucky.' : quiz.saw ? `You saw it in the year ${inYear(quiz.saw)}.` : 'You needed the drawing itself. The scribes won.';
    $('#riddle').textContent = `Yes, ${names[i]}.`;
    $('#verdict').textContent = i === other ? `${how} Only the one who drew it can tell you what it is.` : how;
    $('#picks').hidden = $('#deeper').hidden = true;
    $('#solved').hidden = false;
    $('#riddle').focus({ preventScroll: true });
    quiz.goal = 0;
    walk();
    quiz.done(quiz);
  };

  T.askRiddle = (hash, names, done) => {
    T.endRiddle();
    const found = hash.startsWith(MARK) ? T.findSign(hash.slice(MARK.length)) : null;
    if (!found || found.kind >= names.length || !T.openSign(found.text)) return false;
    quiz = { ...found, names, done, year: T.COPIES, goal: T.COPIES, saw: null, films: Object.fromEntries(KEYS.map((key) => [key, T.copySign(found.text, key, found.turn)])) };
    $('#riddle').textContent = 'What was this?';
    $('#verdict').textContent = 'Somebody drew one picture. Five villages copied it for 2,000 years, each scribe from the copy before.';
    $('#picks').innerHTML = names.map((n) => `<button type="button">${cap(n)}</button>`).join('');
    $('#picks').hidden = false;
    $('#solved').hidden = true;
    $('#solved .told').textContent = '';
    offer();
    paint();
    return true;
  };
  T.endRiddle = () => { clearInterval(timer); quiz = null; };

  T.riddleCard = async (films) => {
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
    canvas.width = 1200; canvas.height = 1350;
    const HEAD = '"Sofia Sans Condensed", "Arial Narrow", sans-serif', TEXT = '"Sofia Sans", "Helvetica Neue", Arial, sans-serif';
    const fonts = [`800 100px ${HEAD}`, `600 34px ${TEXT}`].map((f) => document.fonts?.load(f));
    await Promise.race([Promise.allSettled(fonts), new Promise((r) => { setTimeout(r, 1500); })]);
    c.fillStyle = '#86c8cc';
    c.fillRect(0, 0, 1200, 1350);
    c.fillStyle = '#0b2730';
    c.font = `800 176px ${HEAD}`;
    c.fillText('What was this?', 60, 186);
    c.font = `600 42px ${TEXT}`;
    c.fillText('One drawing, copied by hand for 2,000 years', 60, 254);
    const at = (i) => [60 + (i % 3) * 367, 300 + Math.floor(i / 3) * 420];
    const signs = await Promise.all(KEYS.map(async (key) => {
      const css = getComputedStyle($(`#hands [data-hand=${key}]`)), img = new Image();
      img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="346" height="346" viewBox="-14 -14 128 128" color="${css.getPropertyValue('--mark').trim()}">${T.inkSign(films[key], key, T.COPIES)}</svg>`)}`;
      await img.decode();
      return { img, ground: css.getPropertyValue('--ground').trim() };
    }));
    c.font = `800 42px ${HEAD}`;
    signs.forEach(({ img, ground }, i) => {
      const [x, y] = at(i);
      c.fillStyle = ground;
      c.fillRect(x, y, 346, 346);
      c.drawImage(img, x, y, 346, 346);
      c.fillStyle = '#0b2730';
      c.fillText(T.HANDS[KEYS[i]].name, x, y + 390);
    });
    const [x, y] = at(5);
    c.strokeStyle = '#0b2730';
    c.lineWidth = 4;
    c.setLineDash([14, 10]);
    c.strokeRect(x + 2, y + 2, 342, 342);
    c.font = `800 260px ${HEAD}`;
    c.textAlign = 'center';
    c.fillText('?', x + 173, y + 264);
    c.textAlign = 'left';
    c.fillRect(0, 1168, 1200, 182);
    c.fillStyle = '#e8f4f1';
    c.font = `800 56px ${HEAD}`;
    c.fillText('An ox, a fish, a hand, a house, the sun? Or something else?', 60, 1246, 1080);
    c.font = `600 38px ${TEXT}`;
    c.fillText('islandoftongues.com', 60, 1308);
    return new Promise((done) => { canvas.toBlob(done, 'image/png'); });
  };

  $('#signs').innerHTML = '<div class="when"><span>Year</span><b></b></div>' + KEYS.map((key) => `<div class="hand" data-hand="${key}"><svg viewBox="-14 -14 128 128" aria-hidden="true"></svg><b>${T.HANDS[key].name}</b></div>`).join('');
  $('#picks').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && quiz) guess([...$('#picks').children].indexOf(b), b); });
  $('#older').addEventListener('click', () => { if (quiz) back(''); });
  $('#tell').addEventListener('click', () => {
    if (quiz) T.passOn(quiz.saw ? `I saw it in the year ${inYear(quiz.saw)}. And you?` : 'I needed the drawing itself. And you?', location.hash, $('#solved .told'));
  });
})();
