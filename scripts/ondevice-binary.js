// ── IS APPLE'S ON-DEVICE MODEL WEAK-LINKED IN THE BINARY THAT WOULD BE UPLOADED? ────────────────────
// Used by scripts/preflight.js on the archive stamped the current build, and by test/core.test.js on
// fixtures. ONE judge, so the check the gate tests and the check preflight runs cannot drift apart.
//
// WHY THIS EXISTS. The app's deployment target is iOS 15.0 and FoundationModels exists only on iOS 26+.
// If the binary loads that framework STRONG (LC_LOAD_DYLIB), dyld aborts the launch of every iPhone on
// iOS 15-25 before a line of the app runs — a crash on open for everybody on an older phone, and
// nothing in the JS gate, the browser suites or a simulator on iOS 26 can see it. Only the load
// commands of the built binary can. Measured 2 Dec 2026 on a Release build: the toolchain already
// weak-links it on its own (a relink with `-weak_framework` removed still read LC_LOAD_WEAK_DYLIB),
// and the project ALSO forces it with `-weak_framework FoundationModels`, so neither a toolchain change
// nor one strong reference added later can flip it silently. This is what proves it held.
//
// WHAT IT ASKS, and why each half is needed:
//   · exactly one FoundationModels load command, and it is LC_LOAD_WEAK_DYLIB;
//   · at least one symbol imported "(from FoundationModels)" AND none of them non-weak. The non-weak
//     count alone is 0 on a binary with NO FoundationModels at all (measured on build 17), so it
//     cannot fail on the binary that matters most — the one the plugin never reached;
//   · the OnDeviceAIPlugin class is in the binary. Read from the ObjC class list (`otool -oV`), NOT
//     from `nm`: an ARCHIVE is stripped, and measured on build 17's archive `nm` shows no
//     `_OBJC_CLASS_$_BiometricPlugin` either, while the class list names it. A check reading nm would
//     fail every correct archive. nm is accepted as well, for an unstripped build product;
//   · minos is still 15.0, so raising the deployment target is never the quiet "fix".
// CALIBRATION, in the same read: libswiftSpatial must read LC_LOAD_WEAK_DYLIB (it does in build 17 and
// in the first build carrying the plugin), and the class list must name BiometricPlugin. If either
// fails, the instrument is wrong, not the archive, and the caller says so rather than passing or
// failing the build on a reading it cannot trust.

const FM_PATH = '/System/Library/Frameworks/FoundationModels.framework/FoundationModels';
const SPATIAL = '/usr/lib/swift/libswiftSpatial.dylib';

/** [[cmd, name], …] for every load command that names a library, from `otool -l` text. */
function loadCommands(otoolL) {
  const out = [];
  let cmd = null;
  for (const line of String(otoolL || '').split('\n')) {
    const c = line.match(/^\s*cmd (LC_\w+)\s*$/);
    if (c) { cmd = c[1]; continue; }
    const n = line.match(/^\s*name (\S+) \(offset \d+\)\s*$/);
    if (n && cmd) out.push([cmd, n[1]]);
  }
  return out;
}

/** minos from the LC_BUILD_VERSION command, or null. */
function minosOf(otoolL) {
  const lines = String(otoolL || '').split('\n');
  let inBuild = false;
  for (const line of lines) {
    const c = line.match(/^\s*cmd (LC_\w+)\s*$/);
    if (c) { inBuild = c[1] === 'LC_BUILD_VERSION'; continue; }
    const m = inBuild && line.match(/^\s*minos (\S+)\s*$/);
    if (m) return m[1];
  }
  return null;
}

/** Every name the ObjC metadata lists, from `otool -oV` text. */
function objcNames(otoolOV) {
  const names = new Set();
  for (const line of String(otoolOV || '').split('\n')) {
    const m = line.match(/^\s+name\s+0x[0-9a-f]+\s+(\S+)\s*$/);
    if (m) names.add(m[1]);
  }
  return names;
}

/**
 * The judge. Pure: text in, verdict out.
 * @returns {{problems:string[], calibrated:boolean, calibration:string[], fmImports:number,
 *            fmStrong:number, fmLoads:string[], hasClass:boolean, minos:(string|null)}}
 */
function judgeOnDeviceBinary({ otoolL, nm, otoolOV }) {
  const loads = loadCommands(otoolL);
  const fmLoads = loads.filter(([, n]) => n === FM_PATH).map(([c]) => c);
  const fmLines = String(nm || '').split('\n').filter(l => /\(from FoundationModels\)\s*$/.test(l));
  const fmImports = fmLines.length;
  const fmStrong = fmLines.filter(l => !/\bweak external\b/.test(l)).length;
  const names = objcNames(otoolOV);
  const hasClass = names.has('OnDeviceAIPlugin') || /_OBJC_CLASS_\$_OnDeviceAIPlugin\b/.test(String(nm || ''));
  const minos = minosOf(otoolL);

  const problems = [];
  if (fmLoads.length !== 1)
    problems.push(`FoundationModels has ${fmLoads.length} load command(s), expected exactly one`);
  else if (fmLoads[0] !== 'LC_LOAD_WEAK_DYLIB')
    problems.push(`FoundationModels is loaded by ${fmLoads[0]}, not LC_LOAD_WEAK_DYLIB — iOS 15-25 would abort at launch`);
  if (fmImports === 0)
    problems.push('no symbol is imported from FoundationModels — the plugin is not compiled in, or this is the wrong binary');
  if (fmStrong > 0)
    problems.push(`${fmStrong} FoundationModels symbol(s) imported non-weak`);
  if (!hasClass) problems.push('the OnDeviceAIPlugin class is not in the binary');
  if (minos !== '15.0') problems.push(`minos is ${minos || 'unreadable'}, not 15.0`);

  const calibration = [];
  if (!loads.some(([c, n]) => n === SPATIAL && c === 'LC_LOAD_WEAK_DYLIB'))
    calibration.push('libswiftSpatial did not read as LC_LOAD_WEAK_DYLIB');
  if (!names.has('BiometricPlugin'))
    calibration.push('the ObjC class list did not name BiometricPlugin');

  return { problems, calibrated: calibration.length === 0, calibration,
           fmImports, fmStrong, fmLoads, hasClass, minos };
}

/**
 * WHETHER AN ARCHIVE MUST CARRY THE WEAK LINK, DECIDED FROM ITS BYTES (v676 fix). preflight used to pick
 * the archives to judge by CFBundleVersion >= the first plugin build, so an archive cut from HEAD before
 * the bump — stamped 17 and carrying the plugin — was skipped with a green "predates the plugin", the one
 * check that proves the launch-crash guard waved through on a label. Now the binary decides:
 *   · anything of the plugin in it (the class, or any FoundationModels load or import) → it is judged in
 *     full, whatever its build number: weak load, no strong import, the class, minos 15.0;
 *   · none of it → it predates the plugin — unless its build is one that must carry it (from firstBuild,
 *     while the plugin is in the source), which is the wrong binary for that build;
 *   · and NOTHING is called "predates" from a read that failed its calibration or could not run, because
 *     an empty or unreadable dump reads exactly like a binary with no plugin in it.
 * Pure: the judge's verdict in, a decision out. preflight and npm test both call it.
 * @returns {{verdict:'carries'|'broken'|'predates'|'missing'|'uncalibrated'|'unreadable', problems:string[]}}
 */
function onDeviceArchiveVerdict(r, build, firstBuild, pluginInSource) {
  if (!r || r.error) return { verdict: 'unreadable', problems: [] };
  if (!r.calibrated) return { verdict: 'uncalibrated', problems: [] };
  const carries = r.hasClass === true || (Array.isArray(r.fmLoads) && r.fmLoads.length > 0) || r.fmImports > 0;
  if (!carries) {
    const n = Number(build);
    return (pluginInSource !== false && isFinite(n) && n >= firstBuild)
      ? { verdict: 'missing', problems: [`build ${build} is meant to carry the on-device plugin and this binary has none of it (no OnDeviceAIPlugin class, no FoundationModels)`] }
      : { verdict: 'predates', problems: [] };
  }
  return r.problems.length ? { verdict: 'broken', problems: r.problems } : { verdict: 'carries', problems: [] };
}

/** Runs otool and nm on a real binary and judges it. Never throws: a failure to read is `error`. */
function inspectOnDeviceBinary(binPath) {
  try {
    const { execFileSync } = require('child_process');
    const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
    const otoolL = run('otool', ['-l', binPath]);
    const nm = run('nm', ['-m', binPath]);
    const otoolOV = run('otool', ['-oV', binPath]);
    return judgeOnDeviceBinary({ otoolL, nm, otoolOV });
  } catch (e) {
    return { error: String((e && e.message) || e).split('\n')[0] };
  }
}

module.exports = { judgeOnDeviceBinary, inspectOnDeviceBinary, onDeviceArchiveVerdict, loadCommands, minosOf, objcNames };
