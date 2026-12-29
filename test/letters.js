const assert = require('node:assert/strict'), { createHash } = require('node:crypto');
const T = require('./load.js')('scribes');

let s = 7;
const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
for (let n = 0; n < 60; n++) {
  const raw = Array.from({ length: 1 + Math.floor(r() * (n % 10 ? 9 : 60)) }, () => {
    let x = r() * 400, y = r() * 400, a = r() * 6;
    return Array.from({ length: 1 + Math.floor(r() * (n % 7 ? 30 : 300)) }, () => { a += (r() - 0.4) * 0.9; x += Math.cos(a) * 9; y += Math.sin(a) * 9; return [x, y]; });
  });
  const code = T.packSign(raw);
  assert(T.openSign(code), 'a drawing cannot be opened again');
  assert.deepEqual({ ...T.findSign(T.hideSign(n % 6, n * 5, code)) }, { ...T.findSign(T.hideSign(n % 6, n * 5, code)), kind: n % 6, turn: n * 5, text: code }, 'the link for a friend loses something');
  for (const key of Object.keys(T.HANDS)) T.copySign(code, key).forEach((c, g, film) => {
    assert(c.sign.length && c.sign.flat(2).every((v) => v > -0.2 && v < 1.2), 'a sign is lost or leaves its tile');
    assert(!/NaN|Infinity/.test(T.inkSign(film, key, g)), 'a sign cannot be drawn');
  });
}

const old = 'RWOfQnc-k-wjwduWgTRW.SWHVCQAJEB.tW4V9Q_J7B.PcEgNk.wc7gyk.YiZk.nimk.c4d6.j4i6';
const now = createHash('sha256').update(JSON.stringify(Object.keys(T.HANDS).map((key) => [0, 5].map((turn) => T.copySign(old, key, turn).at(-1).sign)))).digest('hex').slice(0, 16);
assert.equal(now, '0f3d7ca01b0bab1c', 'links that people have already sent would show other letters');
