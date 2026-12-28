(() => {
  const T = globalThis.T;
  const RATE = 22050, HOP = 110;
  T.VOICE_RATE = RATE;

  const VOWEL = {
    i: [280, 2250, 2950], y: [280, 1850, 2300], u: [310, 800, 2250], e: [430, 2020, 2650], ø: [430, 1520, 2250], o: [450, 860, 2450],
    ə: [500, 1450, 2450], a: [760, 1260, 2550], ã: [700, 1120, 2500], ẽ: [500, 1820, 2600], õ: [490, 860, 2400],
  };
  const SONOR = {
    m: [250, 1000, 2200, 0.34], n: [250, 1550, 2600, 0.34], ɲ: [250, 2100, 2800, 0.34], ŋ: [250, 1900, 2400, 0.32],
    l: [350, 1200, 2700, 0.55], ʎ: [300, 2050, 2800, 0.5], r: [430, 1350, 1950, 0.6], ʁ: [470, 1050, 2350, 0.45], w: [310, 690, 2250, 0.55], j: [270, 2250, 3000, 0.55],
  };
  const LOCUS = { lab: [280, 900, 2250], cor: [300, 1750, 2700], pal: [280, 2150, 2900], vel: [290, 0, 2300], glo: [0, 0, 0] };
  const NOISE = {
    s: [6300, 2600, 0.5], z: [6000, 2600, 0.24], ʃ: [3100, 1300, 0.5], ʒ: [3000, 1300, 0.26], f: [6800, 8000, 0.2], v: [6500, 8000, 0.07], θ: [7200, 6000, 0.17], ð: [6800, 6000, 0.05],
    x: [1500, 700, 0.42], ɣ: [1300, 800, 0.08], β: [1100, 1500, 0.05], ʁ: [1250, 700, 0.12],
  };
  const BURST = { lab: [900, 1600, 0.5], cor: [4300, 2400, 0.7], vel: [0, 600, 0.9], pal: [3200, 1300, 0.6], glo: [0, 0, 0] };

  const plan = (w, lead) => {
    const parts = [];
    const vowelNear = (i) => { for (const d of [1, -1, 2, -2]) if (VOWEL[w.s[i + d]]) return VOWEL[w.s[i + d]]; return VOWEL.ə; };
    const add = (ms, f, o) => parts.push({ ms, f, av: 0, ah: 0, af: 0, nz: null, nasal: 0, am: 0, stress: 0, ...o });
    if (lead) add(lead, vowelNear(-1 + 1), {});
    const n = w.s.length;
    w.s.forEach((x, i) => {
      const st = i === w.k, last = i === n - 1, crowd = T.isC(w.s[i + 1]) || T.isC(w.s[i - 1]) ? 0.85 : 1;
      if (VOWEL[x]) {
        const ms = (st ? 165 : x === 'ə' ? 65 : 95) * (last ? 1.35 : 1);
        add(ms, VOWEL[x], { av: st ? 1 : x === 'ə' ? 0.62 : 0.78, stress: st ? 1 : 0, nasal: T.isNasalV(x) ? 1 : 0 });
        return;
      }
      const place = T.place(x), manner = T.manner(x), voice = T.voiced(x), near = vowelNear(i);
      const loc = LOCUS[place].map((q, j) => q || (j === 1 && place === 'vel' ? (near[1] > 1500 ? 2250 : near[1] * 1.15) : near[j]));
      if (manner === 'stop' || manner === 'affr') {
        const b = BURST[place], freq = b[0] || loc[1] * 1.05;
        add((x === 'ʔ' ? 60 : voice ? 58 : 76) * crowd, loc, { av: voice ? 0.11 : 0, bar: 1 });
        if (manner === 'affr') { const z = NOISE[x === 'ts' ? 's' : 'ʃ']; add(78 * crowd, loc, { af: z[2] * (voice ? 0.6 : 1), nz: z, av: voice ? 0.2 : 0 }); return; }
        if (x !== 'ʔ') add(11, loc, { af: b[2] * (voice ? 0.55 : 1), nz: [freq, b[1], 1], av: voice ? 0.25 : 0, snap: 1 });
        if (!voice && x !== 'ʔ') add(last ? 45 : 22, last ? loc : near, { ah: last ? 0.1 : 0.22 });
      } else if (manner === 'fric') {
        if (x === 'h') { add(75, near, { ah: 0.34 }); return; }
        const z = NOISE[x], q = place === 'vel' ? [Math.max(1100, near[1] * 1.05), z[1], z[2]] : z;
        add((voice ? 72 : 108) * crowd * (last ? 1.15 : 1), loc, { af: z[2], nz: q, av: voice ? (['β', 'ð', 'ɣ'].includes(x) ? 0.5 : 0.34) : 0 });
      } else {
        const q = SONOR[x], ms = { nas: 78, liq: 62, gli: 62 }[manner] * crowd * (last ? 1.3 : 1);
        add(x === 'ʁ' ? 78 : ms, q, { av: q[3], nasal: manner === 'nas' ? 1 : 0, am: x === 'r' ? 1 : x === 'ʁ' ? 0.5 : 0, af: x === 'ʁ' ? 0.1 : 0, nz: x === 'ʁ' ? NOISE.ʁ : null });
      }
    });
    add(70, parts[parts.length - 1].f, {});
    return parts;
  };

  const smooth = (a, r) => {
    const out = new Float32Array(a.length);
    let sum = 0;
    const at = (i) => a[Math.max(0, Math.min(a.length - 1, i))];
    for (let i = -r; i <= r; i++) sum += at(i);
    for (let i = 0; i < a.length; i++) { out[i] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); }
    return out;
  };

  // Formant synthesis after Klatt: a glottal pulse and noise through five resonators.
  T.speak = (w, { pitch = 120, size = 1, pace = 1 } = {}) => {
    const parts = plan(w, 15).map((p) => ({ ...p, n: Math.max(1, Math.round((p.ms * pace * RATE) / 1000 / HOP)) }));
    const total = parts.reduce((t, p) => t + p.n, 0);
    const tracks = { f1: 0, f2: 0, f3: 0, av: 0, ah: 0, nas: 0, st: 0 };
    for (const k in tracks) tracks[k] = new Float32Array(total);
    const af = new Float32Array(total), am = new Float32Array(total), nf = new Float32Array(total), nb = new Float32Array(total);
    let at = 0;
    for (const p of parts) for (let i = 0; i < p.n; i++, at++) {
      [tracks.f1[at], tracks.f2[at], tracks.f3[at]] = p.f;
      tracks.av[at] = p.av; tracks.ah[at] = p.ah; tracks.nas[at] = p.nasal; tracks.st[at] = p.stress;
      const edge = p.snap ? 1 : Math.min(1, (i + 1) / 4, (p.n - i) / 4);
      af[at] = p.af * edge; am[at] = p.am;
      nf[at] = p.nz ? p.nz[0] : 4000; nb[at] = p.nz ? p.nz[1] : 2000;
    }
    const f1 = smooth(tracks.f1, 4), f2 = smooth(tracks.f2, 5), f3 = smooth(tracks.f3, 5), av = smooth(tracks.av, 2), ah = smooth(tracks.ah, 1), nas = smooth(tracks.nas, 3), st = smooth(tracks.st, 9);
    const out = new Float32Array(total * HOP);
    const res = () => ({ a: 0, b: 0, c: 0, y1: 0, y2: 0 });
    const set = (r, f, bw) => { f = Math.min(f, RATE * 0.47); const e = Math.exp((-Math.PI * bw) / RATE); r.c = -e * e; r.b = 2 * e * Math.cos((2 * Math.PI * f) / RATE); r.a = 1 - r.b - r.c; };
    const run = (r, x) => { const y = r.a * x + r.b * r.y1 + r.c * r.y2; r.y2 = r.y1; r.y1 = y; return y; };
    const R = [res(), res(), res(), res(), res()], N1 = res(), N2 = res(), F = res();
    set(N2, 270, 90);
    const noise = T.rng('noise', w.s.join(''), pitch);
    let phase = 0, prevFlow = 0, tilt = 0, hiss = 0;
    for (let q = 0; q < total; q++) {
      const t = q / total, soft = nas[q];
      set(R[0], f1[q] * size, 65 + soft * 120); set(R[1], f2[q] * size, 95 + soft * 60); set(R[2], f3[q] * size, 140);
      set(R[3], 3500 * size, 220); set(R[4], 4500 * size, 300);
      set(F, nf[q], nb[q]);
      const f0 = pitch * (1.06 - 0.2 * t + 0.2 * st[q]) * (t > 0.85 ? 1 - (t - 0.85) * 0.7 : 1);
      for (let i = 0; i < HOP; i++) {
        phase += (f0 * (1 + (noise() - 0.5) * 0.012)) / RATE;
        if (phase >= 1) phase -= 1;
        const flow = phase < 0.42 ? 0.5 * (1 - Math.cos((Math.PI * phase) / 0.42)) : phase < 0.6 ? Math.cos((Math.PI * 0.5 * (phase - 0.42)) / 0.18) : 0;
        const pulse = (flow - prevFlow) * 6.5;
        prevFlow = flow;
        tilt += 0.78 * (pulse - tilt);
        const white = noise() * 2 - 1;
        hiss = 0.4 * hiss + 0.6 * white;
        const sec = (q * HOP + i) / RATE;
        const flutter = am[q] ? 1 - am[q] * 0.8 * Math.max(0, Math.sin(2 * Math.PI * 27 * sec)) : 1;
        let x = tilt * av[q] * flutter + hiss * (ah[q] * 0.5 + av[q] * 0.012);
        for (const r of R) x = run(r, x);
        if (soft > 0.01) x = x * (1 - 0.35 * soft) + run(N2, tilt * av[q]) * 0.5 * soft;
        const n = run(F, white) * af[q] * 0.3 * (af[q] && av[q] > 0.1 ? 0.6 + 0.4 * (phase < 0.6 ? 1 : 0) : 1);
        out[q * HOP + i] = x * 0.9 + n;
      }
    }
    let peak = 0;
    for (const x of out) peak = Math.max(peak, Math.abs(x));
    const gain = peak ? 0.8 / peak : 0, fade = 200;
    for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * gain * 1.15) * Math.min(1, i / fade, (out.length - i) / fade);
    return out;
  };

  T.voiceOf = (seed, v) => {
    const low = T.hash(seed, 'voice', v) < 0.5, q = T.hash(seed, 'pitch', v);
    return low ? { pitch: 100 + q * 35, size: 0.97 + q * 0.06, pace: 1 } : { pitch: 178 + q * 45, size: 1.13 + q * 0.06, pace: 1 };
  };

  let ctx = null, playing = [], timers = [];
  T.hush = () => {
    playing.forEach((s) => { try { s.stop(); } catch { /* already ended */ } });
    timers.forEach(clearTimeout);
    playing = [];
    timers = [];
  };
  // items: [{w, voice, gap}], onStep(i) when item i starts and onStep(-1) at the end.
  T.say = (items, onStep = () => {}) => {
    T.hush();
    onStep(-1);
    try {
      const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
      ctx = ctx || new Ctx();
      ctx.resume();
      let at = ctx.currentTime + 0.06, wait = 60;
      items.forEach(({ w, voice, gap = 0.12 }, i) => {
        const data = T.speak(w, voice);
        const buf = ctx.createBuffer(1, data.length, RATE);
        buf.getChannelData(0).set(data);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(at);
        playing.push(src);
        timers.push(setTimeout(() => onStep(i), wait));
        const len = data.length / RATE + gap;
        at += len;
        wait += len * 1000;
      });
      timers.push(setTimeout(() => onStep(-1), wait));
      return true;
    } catch {
      onStep(-1);
      return false;
    }
  };
})();
