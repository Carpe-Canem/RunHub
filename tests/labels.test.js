import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');

test('the first tab is Home, and its view is named Home', () => {
  const html = read('index.html');
  assert.match(html, /<a href="#hub" data-view="hub">Home<\/a>/);
  assert.match(html, /<section id="view-hub" aria-label="Home" hidden>/);
  assert.match(read('js/hub.js'), /class: 'vh' \}, 'Home'\)/);
});

test('the countdown is labelled Next race, and only the changelog still says next start', () => {
  const hub = read('js/hub.js');
  assert.match(hub, /'aria-label': 'Next race'/);
  assert.match(hub, /class: 'label' \}, 'Next race'\)/);
  for (const f of readdirSync(new URL('js/', root)).filter((n) => n.endsWith('.js') && n !== 'version.js')) {
    assert.doesNotMatch(read(`js/${f}`), /next start/i, f);
  }
  assert.doesNotMatch(read('index.html'), /next start/i);
  assert.doesNotMatch(read('README.md'), /next start/i);
});
