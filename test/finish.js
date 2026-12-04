// The second half of `npm test`. Every file in test/finish/ is loaded here, against the same harness and the same
// shipped bundle as the main suite, and reported together. One file per piece of work, so several people can add
// tests at once without editing the same very long file. A file that throws fails a NAMED line: a throw at module
// level would otherwise end the run with no summary and read as a pass.
// A test file is `module.exports = H => { H.section('…'); H.ok(cond, 'what is true'); }`. Use H.defer for async.
const fs = require('fs'), path = require('path');
const H = require('./harness.js');
const dir = path.join(__dirname, 'finish');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.test.js')).sort();
for (const f of files) {
  try { require(path.join(dir, f))(H); }
  catch (e) { H.section(f); H.ok(false, f + ' threw instead of reporting: ' + String((e && e.stack) || e).slice(0, 400)); }
}
H.section('the finish suite ran');
H.ok(files.length >= 1, files.length + ' files were found in test/finish (an empty folder must never read as a pass)');
H.report();
