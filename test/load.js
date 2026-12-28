const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = (...files) => {
  for (const f of files) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8'), { filename: f + '.js' });
  return globalThis.T;
};
