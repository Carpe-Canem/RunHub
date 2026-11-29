import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8').split(/\r?\n/);
// The one line that starts with this selector and its brace, SVG data URIs decoded.
const rule = (selector) => {
  const hits = css.filter((l) => l.startsWith(`${selector} {`));
  assert.equal(hits.length, 1, selector);
  return hits[0].replace(/url\("data:image\/svg\+xml,([^"]*)"\)/g, (_, s) => decodeURIComponent(s));
};
// A one-line rule's declarations, as { property: value }.
const decls = (line) => Object.fromEntries([...line.matchAll(/(?:\{|;)\s*([a-z-]+)\s*:\s*([^;]+)/g)].map((m) => [m[1], m[2].trim()]));
const lum =(hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('the bubble is the darker navy, with the same box as before', () => {
  const say = rule('.zs-say');
  for (const part of ['padding: 9px 17px;', 'color: #FFFFFF;', 'background: #1B2E52;', 'border: 2px solid #8FA8D8;', 'box-shadow: 0 3px 0 #04070D;']) assert.ok(say.includes(part), part);
  assert.ok(rule('.zs-say .go').includes('color: #6BF0BE;'));
  for (const ink of ['#FFFFFF', '#6BF0BE']) for (const fill of ['#1B2E52', '#222C42']) assert.ok(ratio(ink, fill) >= 4.5, `${ink} on ${fill}`);
  assert.doesNotMatch(css.join('\n'), /#FCF6EC|#EDE7DC/i);
});

test('every shaped part carries its bubble\'s fill and edge', () => {
  const happy = ['#1B2E52', '#8FA8D8'];
  const worried = ['#222C42', '#8D9EC0'];
  const parts = [
    ['.zs-tail', happy], ['.zs[data-mood="curious"] .zs-say::before', happy], ['.zs[data-mood="curious"] .zs-tail', happy],
    ['.zs[data-mood="worried"] .zs-say', worried], ['.zs[data-mood="worried"] .zs-tail', worried],
  ];
  for (const [selector, colours] of parts) for (const c of colours) assert.ok(rule(selector).includes(c), `${selector} ${c}`);
  assert.doesNotMatch(rule('.zs-tail'), /clip-path/);
  assert.ok(rule('.zs[data-mood="thrilled"] .zs-tail').includes('background: var(--led); clip-path:'));
});

// Every pointer takes 13 px of the stage's height (top margin + height + bottom margin), so no mood makes the hub taller.
test('every mood\'s pointer takes 13 px of height', () => {
  const px = (v) => { assert.match(v, /^-?[\d.]+px$|^0$/, v); return parseFloat(v); };
  const vertical = (d, into) => {
    if (d.margin) { const p = d.margin.split(/\s+/); into.top = px(p[0]); into.bottom = px(p[p.length > 2 ? 2 : 0]); }
    if (d['margin-top']) into.top = px(d['margin-top']);
    if (d['margin-bottom']) into.bottom = px(d['margin-bottom']);
    if (d.height) into.height = px(d.height);
    for (const k of ['padding', 'padding-top', 'padding-bottom', 'border', 'border-top', 'border-bottom', 'border-width', 'box-sizing', 'min-height', 'max-height']) assert.ok(!(k in d), `pointer rule sets ${k}`);
  };
  const base = {};
  vertical(decls(rule('.zs-tail')), base);
  for (const mood of ['happy', 'thrilled', 'eager', 'curious', 'worried', 'asleep']) {
    const own = css.filter((l) => l.startsWith(`.zs[data-mood="${mood}"] .zs-tail {`));
    assert.ok(own.length <= 1, mood);
    const box = { ...base };
    if (own.length) vertical(decls(own[0]), box);
    assert.equal(box.top + box.height + box.bottom, 13, `${mood}: ${box.top} + ${box.height} + ${box.bottom}`);
  }
});

// A raw # in a data URI starts the URL's fragment, so the browser drops the rest of the SVG and draws nothing.
test('no SVG data URI has a raw #', () => {
  const uris = [...css.join('\n').matchAll(/url\("data:image\/svg\+xml,([^"]*)"\)/g)].map((m) => m[1]);
  assert.ok(uris.length >= 4, `found ${uris.length} SVG data URIs`);
  for (const uri of uris) {
    assert.ok(!uri.includes('#'), `raw # in ${uri.slice(0, 60)}…`);
    assert.match(uri, /%23[0-9A-F]{6}/i, 'colours are written as %23');
  }
});

// v63 changed only the happy, curious and worried looks; these stay as v58 to v61 left them.
test('eager keeps its square balloon, blue pop shadow and bounce', () => {
  const eager = decls(rule('.zs[data-mood="eager"] .zs-say'));
  assert.equal(eager['border-radius'], '8px');
  assert.equal(eager['box-shadow'], '4px 4px 0 #35A5EA');
  const bounce = css.filter((l) => l.includes('.zs[data-mood="eager"][data-state="typing"]'));
  assert.equal(bounce.length, 1);
  assert.ok(bounce[0].startsWith('@media (prefers-reduced-motion: no-preference)'), 'the bounce is off under reduced motion');
  assert.ok(bounce[0].includes(':is(.zs-say, .zs-tail) { animation: zs-bounce'), 'bubble and pointer bounce together');
});

test('asleep keeps its empty dashed bubble, dim words and two-dot pointer', () => {
  const say = decls(rule('.zs[data-mood="asleep"] .zs-say'));
  assert.deepEqual(say, { color: 'var(--mut)', background: 'none', border: '2px dashed #3A4A70', 'box-shadow': 'none' });
  assert.equal(decls(rule('.zs[data-mood="asleep"] .zs-say .go')).color, 'var(--go)');
  const tail = decls(rule('.zs[data-mood="asleep"] .zs-tail')).background;
  assert.equal(tail.match(/#3A4A70/g).length, 2);
  assert.doesNotMatch(tail, /url\(|#1B2E52|#8FA8D8/);
});

test('the focus ring is amber and stands clear of the pointer', () => {
  assert.equal(decls(rule(':focus-visible')).outline, '2px solid var(--led)');
  assert.equal(decls(rule('.zs-say:focus-visible'))['outline-offset'], '9px');
  assert.equal(decls(rule('.zs:is([data-mood="curious"], [data-mood="asleep"]) .zs-say:focus-visible'))['outline-offset'], '8px');
  // Only thrilled recolours it (amber on an amber burst would vanish); nothing else in the stage touches the ring.
  const ringRules = css.filter((l) => /^\.zs\b.*focus-visible/.test(l));
  assert.equal(ringRules.length, 3, ringRules.join('\n'));
  assert.deepEqual(decls(rule('.zs[data-mood="thrilled"] .zs-say:focus-visible')), { 'outline-color': 'var(--tx)' });
});

// v64, Big bark: the stickers' box is the barks cell, and the shake swaps two frames only without Reduce Motion.
test('the bark sticker is one barks cell, and its shake is off under reduced motion', async () => {
  const { SHEETS } = await import('../js/ziggy-frames.js');
  const [w, h] = SHEETS.barks.cell;
  assert.deepEqual(decls(rule('.zg-barks')), { width: `${w}px`, height: `${h}px` });
  const at = css.findIndex((l) => l.trim().startsWith('.zs-bark.pop.shake {'));
  assert.ok(at > 0, 'a shake rule');
  assert.equal(css.filter((l) => l.includes('zs-shake') && !l.startsWith('@keyframes')).length, 1, 'one rule runs the shake');
  const open = css.slice(0, at).findLastIndex((l) => /^\S/.test(l));
  assert.ok(css[open].startsWith('@media (prefers-reduced-motion: no-preference) {'), 'the shake is inside the no-preference block');
  // The pop runs too: the shake rule names both, as one animation list.
  assert.match(css[at], /animation: zs-pop .+\), zs-shake [^;]+ infinite;/);
  assert.match(rule('@keyframes zs-shake'), /var\(--bark-a\).*var\(--bark-b\)/);
});
