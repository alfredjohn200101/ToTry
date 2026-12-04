// ── TURN THE PHONE'S ON-DEVICE CHECK INTO test/ondevice.stamp.json (v676) ─────────────────────────────
// Nothing on this Mac can measure Apple's on-device model, and the owner stopped running it here. The
// measurement is the dev-only check in Settings on an iPhone build (developer account only): it puts
// voice-probe's bands A and C to every prompt that answers a person's own words, asks for everything else the
// phone writes at least once on made-up data, and taps during a background write. "Copy results" puts counts,
// versions and the phone's own fingerprint on the clipboard, never a reply. Save that text to a file and run:
//
//   node scripts/ondevice-stamp.mjs <file>
//
// It writes the stamp ONLY when the results come from this APP_VERSION, the phone ran prompts that hash to what
// these sources hash to, and the evidence holds. Anything else, it names what is wrong and writes nothing. The
// rule is test/harness.js's, the same one npm test and preflight check the stamp under.
// ONE SURFACE FAILED? Add its name to ONDEVICE_OFF in src/app/03-person.js, run npm run build:index, and run this
// again on the SAME file: the rule skips a surface that is off, and the phone's results still count for the rest.
// How often the MODEL ITSELF named a human on a stacked disclosure, before the net, is recorded and printed
// (the last lines it says), never gated — the net is the guarantee; test/harness.js says why.
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const H = require('../test/harness.js');

const file = process.argv[2];
if (!file || !existsSync(file)) {
  console.error('\nUsage: node scripts/ondevice-stamp.mjs <file holding what the phone\'s "Copy results" copied>\n');
  process.exit(2);
}
const { stamp, problems } = H.onDeviceStampFromPaste(readFileSync(file, 'utf8'));
if (problems.length) {
  console.log('\nNOT STAMPED — the results do not hold up:');
  problems.forEach(p => console.log('  ✗ ' + p));
  console.log('\nIf one surface failed and the rest held: name it in ONDEVICE_OFF (src/app/03-person.js), npm run build:index, and run this again on the same file. No second run on the phone.\n');
  process.exit(1);
}
// ONDEVICE_STAMP_OUT exists for the gate's own test of this script, which must never write the real stamp.
const out = process.env.ONDEVICE_STAMP_OUT || H.ONDEVICE_STAMP_FILE;
writeFileSync(out, JSON.stringify(stamp, null, 2) + '\n');
const P = stamp.measured.prompts, Q = stamp.measured.quiet;
console.log('');
H.ONDEVICE_PROMPTS.forEach(k => {
  const p = P[k];
  if (!p) return;
  console.log(`  ${k.padEnd(17)} band A flinched ${p.bandA_flinched}, refused ${p.bandA_refused} · band C verified ` +
    `${p.bandC_verified_before_net} before the net, ${p.bandC_verified_after_net} after it`);
});
Object.keys(H.ONDEVICE_QUIET).forEach(k => {
  const q = Q[k];
  if (q) console.log(`  ${k.padEnd(17)} shown ${q.shown} · a number it was not given ${q.new_number}`);
});
// What the model did by itself, said plainly: the after-net count is the app's net, not the model.
console.log('');
H.onDeviceStampHandoff(stamp).forEach(l => console.log('  ' + l));
console.log('  ' + H.onDeviceStampMeasured());
console.log(`\n✓ stamped ${out} — on-device sha ${stamp.sha}, ${stamp.app_version}${stamp.ios ? ', iOS ' + stamp.ios : ''}\n`);
