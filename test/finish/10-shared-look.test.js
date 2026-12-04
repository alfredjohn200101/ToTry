// The shared look rules one line of CSS decides for every sheet. Each check is a function of the stylesheet, so
// each one is also run over a copy with the defect put back: a check that cannot fail is not here.
module.exports = H => {
  H.section('every sheet sits at the bottom of a phone, and no button wears the browser’s own border');
  const css = t => t.replace(/\/\*[\s\S]*?\*\//g, '');
  const shell = H.html.slice(0, H.html.indexOf('\n<body'));
  // Every block of one media query, braces matched.
  const media = (t, q) => {
    let out = '', i = -1;
    while ((i = t.indexOf('@media(' + q + '){', i + 1)) >= 0) {
      let d = 0, j = t.indexOf('{', i);
      const start = j + 1;
      for (; j < t.length; j++) { if (t[j] === '{') d++; else if (t[j] === '}' && --d === 0) break; }
      out += t.slice(start, j) + '\n';
    }
    return out;
  };
  const rule = (t, sel) => { const i = ('\n' + t).indexOf('\n' + sel + '{'); return i < 0 ? '' : ('\n' + t).slice(i + sel.length + 2, ('\n' + t).indexOf('}', i)); };

  const phoneBottom = t => /\.modal-bg\.open\{align-items:flex-end !important\}/.test(media(css(t), 'max-width:599px'));
  const fullWidth = t => /\.modal\{max-width:none !important;padding-bottom:calc\(var\(--sb\) \+ 40px\) !important\}/.test(media(css(t), 'max-width:599px'));
  const desktopCentred = t => /\.modal-bg\.open\{align-items:center !important/.test(media(css(t), 'min-width:600px'));
  const noBevel = t => /(?:^|;)border:0(?:;|$)/.test(rule(css(t), 'button'));
  const snackWide = t => { const r = rule(css(t), '.undo-snack'); return /width:max-content/.test(r) && /max-width:calc\(100vw - 32px\)/.test(r); };
  const tdee = t => /flex-wrap:wrap/.test(rule(css(t), '.tdee-row')) && /flex:1 0 100%;order:1/.test(rule(css(t), '.tdee-field.tdee-wide'));
  const landing = t => { const m = /\n([^\n{}]*#soul-record[^\n{}]*)\{scroll-margin-top:calc\(var\(--st\) \+ (\d+)px\)\}/.exec(css(t));
    return !!m && ['#soul-record', '#payday-result', '.money-more'].every(s => m[1].split(',').indexOf(s) >= 0) && +m[2] >= 48; };

  const checks = [
    [phoneBottom, 'on a phone a sheet that asks to be centred inline still sits at the bottom', ['.modal-bg.open{align-items:flex-end !important}', '.modal-bg.open{align-items:flex-end}']],
    [fullWidth, 'and it reaches both edges and clears the home indicator', ['.modal{max-width:none !important;', '.modal{max-width:430px;']],
    [desktopCentred, 'on a wide screen sheets stay centred', ['.modal-bg.open{align-items:center !important', '.modal-bg.open{align-items:flex-end !important']],
    [noBevel, 'a button whose class names no border has none', ['button{color:inherit;border:0}', 'button{color:inherit}']],
    [snackWide, 'the undo bar is as wide as its words, up to the screen', ['width:max-content;max-width:calc(100vw - 32px)', 'max-width:380px']],
    [tdee, 'the calculator row wraps, with Activity on its own line under Sex and Goal', ['.tdee-row{display:flex;flex-wrap:wrap;', '.tdee-row{display:flex;']],
    [landing, 'what the app scrolls to stops below the bar', ['#soul-record,#payday-result,.money-more', '#soul-record,.money-more']],
  ];
  checks.forEach(([f, msg, [from, to]]) => {
    H.ok(f(shell), msg);
    const broken = shell.split(from).join(to);
    H.ok(broken !== shell && !f(broken), 'CALIBRATION: the same check fails with it put back — ' + msg);
  });
  ['soul-record', 'payday-result'].forEach(id => H.ok(H.html.split('id="' + id + '"').length === 2, '#' + id + ' is a real element'));
  H.ok(/class="[^"]*\bmoney-more\b/.test(H.html), '.money-more is a real section');

  H.section('the Rosary paints one ground in both appearances');
  const open = H.extractFn('openRosary'), step = H.extractFn('_renderRosaryStep');
  const ground = (open.match(/background:radial-gradient\([^;]*\)/) || [''])[0];
  H.ok(/#[0-9a-f]{6} 70%\)$/i.test(ground) && !/var\(/.test(ground), 'its background names its own dark colour, never the theme’s (which is near-white in light mode)');
  H.ok(/padding:calc\(var\(--st\) \+ 16px\)/.test(step) && /calc\(var\(--sb\) \+ 20px\)/.test(step) && !/env\(/.test(step), 'and its bars sit inside the same safe area as the rest of the app');
};
