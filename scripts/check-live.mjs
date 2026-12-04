// `npm run live` — is the web app people open the latest version? Compares BYTES with this repo, never the
// version label: GitHub Pages serves origin/main, and a label can read the same over two different files.
// Read-only. LIVE_FAULT=1 compares against a doctored copy, and must come back "NOT the latest".
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://alfredjohn200101.github.io/ToTry/';
const sha = b => createHash('sha256').update(b).digest('hex').slice(0, 12);
const get = async f => {
  const r = await fetch(SITE + f + '?cb=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(60000) });
  return { status: r.status, body: Buffer.from(await r.arrayBuffer()) };
};
const version = b => (/const APP_VERSION\s*=\s*['"]([^'"]+)/.exec(b.toString('utf8')) || [])[1] || 'unknown';

// The instrument first: a site that answers 200 to anything would make every check below meaningless.
const ghost = await get('no-such-file-' + Date.now() + '.txt');
if (ghost.status !== 404) {
  console.log(`THE MEASUREMENT IS WRONG, NOT THE APP: a made-up file answered ${ghost.status}, expected 404.`);
  process.exit(2);
}

const FILES = ['index.html', 'sw.js', 'manifest.json', 'privacy.html', 'support.html'].filter(f => existsSync(path.join(ROOT, f)));
let bad = 0, live = 'unknown', here = 'unknown';
for (const f of FILES) {
  const mine = readFileSync(path.join(ROOT, f)), r = await get(f);
  const theirs = process.env.LIVE_FAULT ? Buffer.concat([r.body, Buffer.from('x')]) : r.body;
  if (f === 'index.html') { live = version(r.body); here = version(mine); }
  const ok = r.status === 200 && sha(theirs) === sha(mine);
  if (!ok) bad++;
  console.log(`  ${ok ? '✓' : '✗'} ${f.padEnd(14)} live ${r.status === 200 ? sha(theirs) : 'HTTP ' + r.status}  this repo ${sha(mine)}`);
}
console.log('');
if (!bad) {
  console.log(`✓ The web app is the latest: ${live}, the same files as this repo.`);
  console.log('  On your phone: close ToTry and open it again, or tap "A new version is ready". Settings shows the version.');
} else {
  console.log(`✗ The web app is NOT the latest: live is ${live}, this repo is ${here}.`);
  try {
    const ahead = execFileSync('git', ['rev-list', '--count', 'origin/main..HEAD'], { cwd: ROOT }).toString().trim();
    const dirty = execFileSync('git', ['status', '--porcelain', '--', ...FILES], { cwd: ROOT }).toString().trim();
    console.log(dirty ? '  Those files have changes that are not committed yet.'
      : ahead !== '0' ? `  ${ahead} commit(s) have not been pushed yet.`
      : '  Everything is pushed. GitHub Pages can take a few minutes: run this again, then check the Pages build.');
  } catch (_) { }
}
process.exit(bad ? 1 : 0);
