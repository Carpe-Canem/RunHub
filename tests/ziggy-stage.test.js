import { test } from 'node:test';
import assert from 'node:assert/strict';
import { START, onLines, onPress, barkLeft, LINE_MS, lineDue } from '../js/ziggy-stage.js';
import { wordsFor } from '../js/ziggy-says.js';
import { lengthOf } from '../js/ziggy-moves.js';

const line = (key, text, mood = 'happy') => ({ key, mood, ways: [[{ text }]] });
const two = [line('a', 'First line.'), line('b', 'A second, longer line.')];

test('the first list starts at its first line and types from nothing', () => {
  const s = onLines(START, two, true);
  assert.deepEqual({ key: s.key, i: s.i, typed: s.typed, len: s.len, phase: s.phase }, { key: 'a', i: 0, typed: 0, len: 11, phase: 'typing' });
});

test('a redraw with the same lines changes nothing', () => {
  const s = { ...onLines(START, two, true), typed: 4 };
  assert.deepEqual(onLines(s, two, true), s);
  const still = { ...s, typed: 11, phase: 'still' };
  assert.deepEqual(onLines(still, two, true), still);
});

test('the line he is on is kept when the order changes, and its typing carries on', () => {
  const s = { ...onLines(START, two, true), typed: 4 };
  const n = onLines(s, [line('z', 'Something more important.'), two[0]], true);
  assert.deepEqual({ key: n.key, i: n.i, typed: n.typed, phase: n.phase }, { key: 'a', i: 1, typed: 4, phase: 'typing' });
});

test('new words for the same line: a part-typed line carries on, a finished one stays whole', () => {
  const typing = { ...onLines(START, two, true), typed: 4 };
  const grown = onLines(typing, [line('a', 'First line, grown.'), two[1]], true);
  assert.deepEqual([grown.typed, grown.len, grown.phase], [4, 18, 'typing']);
  const cut = onLines({ ...typing, typed: 9 }, [line('a', 'First.'), two[1]], true);
  assert.deepEqual([cut.typed, cut.len], [6, 6]);
  for (const phase of ['moving', 'still', 'play', 'wander']) {
    const done = onLines({ ...typing, typed: 11, phase, to: 40 }, [line('a', 'First line, grown.'), two[1]], true);
    assert.deepEqual([done.typed, done.len, done.phase], [18, 18, phase], phase);
  }
});

test('a line that is gone: he starts again from the first line', () => {
  const s = { ...onLines(START, two, true), typed: 11, phase: 'still', x: 120 };
  const n = onLines(s, [line('c', 'New.'), line('d', 'Newer.')], true);
  assert.deepEqual({ key: n.key, i: n.i, typed: n.typed, len: n.len, phase: n.phase, x: n.x },
    { key: 'c', i: 0, typed: 0, len: 4, phase: 'typing', x: 120 });
});

test('a press shows the next line, wraps to the first, and does nothing with one line', () => {
  let s = { ...onLines(START, two, true), typed: 11, phase: 'still' };
  s = onPress(s, two, true);
  assert.deepEqual([s.key, s.i, s.typed, s.len, s.phase], ['b', 1, 0, 22, 'typing']);
  s = onPress(s, two, true);
  assert.deepEqual([s.key, s.i, s.typed, s.phase], ['a', 0, 0, 'typing']);
  const one = onLines(START, [two[0]], true);
  assert.equal(onPress(one, [two[0]], true), one);
});

test('a press mid-wander puts him at his target at once, and the next line types', () => {
  const s = { ...onLines(START, two, true), typed: 11, phase: 'wander', x: 30, to: 210 };
  const n = onPress(s, two, true);
  assert.deepEqual({ key: n.key, typed: n.typed, phase: n.phase, x: n.x, to: n.to }, { key: 'b', typed: 0, phase: 'typing', x: 210, to: null });
});

test('a new list mid-wander: a kept line leaves the trip alone, a fresh one lands him', () => {
  const s = { ...onLines(START, two, true), typed: 11, phase: 'wander', x: 30, to: 210 };
  const kept = onLines(s, two, true);
  assert.deepEqual([kept.phase, kept.x, kept.to], ['wander', 30, 210]);
  const fresh = onLines(s, [line('c', 'New.')], true);
  assert.deepEqual([fresh.phase, fresh.x, fresh.to], ['typing', 210, null]);
});

test('a new line faces him the way he was drawn', () => {
  const s = { ...onLines(START, two, true), typed: 11, phase: 'play', x: 120, flip: true, act: 'stroll' };
  const fresh = onLines(s, [line('c', 'New.')], true);
  assert.deepEqual([fresh.flip, fresh.phase], [false, 'typing']);
  const kept = onLines(s, two, true);
  assert.deepEqual([kept.flip, kept.act, kept.phase], [true, 'stroll', 'play']);
});

test('a press mid-activity lands him and the next line types', () => {
  const s = { ...onLines(START, two, true), typed: 11, phase: 'wander', x: 30, to: 210, flip: true, act: 'dash' };
  const n = onPress(s, two, true);
  assert.deepEqual({ x: n.x, to: n.to, phase: n.phase, flip: n.flip }, { x: 210, to: null, phase: 'typing', flip: false });
});

test('reduced motion: every line is whole at once and he is still where he stands', () => {
  const first = onLines(START, two, false);
  assert.deepEqual([first.typed, first.len, first.phase], [11, 11, 'still']);
  const next = onPress(first, two, false);
  assert.deepEqual([next.key, next.typed, next.len, next.phase], ['b', 22, 22, 'still']);
  // Motion was switched off part-way through a line, or a trip.
  const typing = { ...onLines(START, two, true), typed: 3 };
  assert.deepEqual([onLines(typing, two, false).typed, onLines(typing, two, false).phase], [11, 'still']);
  const trip = onLines({ ...typing, typed: 11, phase: 'wander', x: 30, to: 210 }, two, false);
  assert.deepEqual([trip.phase, trip.x, trip.to], ['still', 210, null]);
  const busy = onLines({ ...typing, typed: 11, phase: 'play', x: 30, flip: true, act: 'stroll' }, two, false);
  assert.deepEqual([busy.phase, busy.flip, busy.act], ['still', false, null]);
});

test('a line of several parts is as long as all of them', () => {
  const parts = [{ text: '20:36!', tone: 'go' }, { text: ' A new 5K record.' }];
  assert.equal(onLines(START, [{ key: 'record', mood: 'thrilled', ways: [parts] }], true).len, 23);
});

const wide = (key, a, b) => ({ key, mood: 'happy', ways: [[{ text: a }], [{ text: b }]] });
const turning = [wide('a', 'Short.', 'A rather longer wording.'), wide('b', 'Two.', 'Another, much longer, wording.')];

test('a line shown again takes its next wording', () => {
  const words = (s, raw) => wordsFor(raw[s.i], s.seed + (s.turns[s.key] ?? 0)).parts[0].text;
  const seen = [];
  let s = onLines(START, turning, true);
  seen.push(words(s, turning));
  assert.equal(s.len, lengthOf(wordsFor(turning[0], s.seed + s.turns.a)));
  s = onPress(s, turning, true);
  assert.equal(s.len, lengthOf(wordsFor(turning[1], s.seed + s.turns.b)));
  s = onPress(s, turning, true);
  seen.push(words(s, turning));
  assert.equal(s.len, lengthOf(wordsFor(turning[0], s.seed + s.turns.a)));
  assert.notEqual(seen[0], seen[1]);
  assert.deepEqual(s.turns, { a: 2, b: 1 });
});

test('a redraw keeps the wording', () => {
  const s = { ...onLines(START, turning, true), typed: 3 };
  const n = onLines(s, turning, true);
  assert.deepEqual(n, s);
  const grown = onLines(s, [wide('a', 'Short.', 'A rather longer wording, grown.'), turning[1]], true);
  assert.deepEqual(grown.turns, s.turns);
  const slot = (st) => (st.seed + st.turns.a) % 2;
  const grownLine = wide('a', 'Short, grown.', 'A rather longer wording, grown.');
  const bigger = onLines(s, [grownLine, turning[1]], true);
  assert.equal(slot(bigger), slot(s));
  assert.equal(bigger.len, lengthOf({ parts: grownLine.ways[slot(s)] }));
  assert.equal(bigger.len, lengthOf(wordsFor(grownLine, bigger.seed + bigger.turns.a)));
});

test('one line: a press keeps its words', () => {
  const one = [turning[0]];
  const s = onLines(START, one, true);
  assert.equal(onPress(s, one, true), s);
  assert.deepEqual(onPress(s, one, true).turns, s.turns);
});

test('a seed offsets the first wording, and three wordings wrap', () => {
  const three = { key: 'a', mood: 'happy', ways: [[{ text: 'One.' }], [{ text: 'Two, longer.' }], [{ text: 'Three, longest of all.' }]] };
  const other = line('b', 'Other.');
  const raw = [three, other];
  let s = onLines({ ...START, seed: 3 }, raw, true);
  const lens = [];
  for (let k = 0; k < 3; k++) {
    lens.push(s.len);
    s = onPress(onPress(s, raw, true), raw, true);   // away to b and back to a: shown afresh
  }
  const want = [1, 2, 3].map((k) => lengthOf({ parts: three.ways[(3 + k) % 3] }));
  assert.deepEqual(lens, want);
  assert.equal(new Set(lens).size, 3);
});

test('a press shows a new bark; a redraw keeps the one showing', () => {
  const raw = [line('a', 'First.', 'happy'), line('b', 'Second.', 'thrilled'), line('c', 'Third.', 'asleep')];
  let s = onLines(START, raw, true, () => 0);
  assert.equal(s.bark, 'woof');                                       // the first line's mood bark
  assert.equal(onLines(s, raw, true, () => 0.99).bark, 'woof');         // a redraw keeps it, whatever the dice say
  assert.equal(onLines(s, raw, false, () => 0.99).bark, 'woof');        // also under Reduce Motion
  const two = onPress(s, raw, true, () => 0);
  assert.equal(two.key, 'b');
  assert.equal(two.bark, 'zoom');                                       // a new line: a thrilled bark
  assert.equal(onPress(two, raw, true, () => 0).bark, 'zzz');           // asleep has its rising ZZZ (v64)
  // Back to the first line later: shown afresh, so it barks again, with one of that mood's barks.
  const again = onPress(onPress(two, raw, true, () => 0), raw, true, () => 0);
  assert.equal(again.key, 'a');
  assert.ok(['woof', 'arf'].includes(again.bark));
});

test('one line: a press does nothing, so its sticker never repeats', () => {
  const one = [line('a', 'Only.', 'worried')];
  const s = onLines(START, one, true, () => 0);
  assert.equal(s.bark, 'whine');
  assert.equal(onPress(s, one, true, () => 0.99), s);
  assert.equal(onLines(s, one, true, () => 0.99).bark, 'whine');
});

test('the quiet line, always alone, has its ZZZ sticker when it is shown (v64)', () => {
  const s = onLines(START, [line('quiet', 'All quiet.', 'asleep')], true, () => 0.5);
  assert.equal(s.bark, 'zzz');
  assert.equal(onLines(s, [line('quiet', 'All quiet.', 'asleep')], true, () => 0.5).bark, 'zzz');   // a redraw keeps it
});

test('a bark due before the strip was measured shows for what is left of its 1600 ms', () => {
  assert.equal(barkLeft(1000, 1000), 1600);
  assert.equal(barkLeft(1000, 1400), 1200);   // the strip got its width 400 ms after the line started
  assert.equal(barkLeft(1000, 2600), 0);
  assert.equal(barkLeft(1000, 9000), 0);       // too late: never shown
});

test('the first line of a load has its bark in state before anything is measured (x is still null)', () => {
  const s = onLines(START, [line('a', 'First.', 'eager')], true, () => 0);
  assert.equal(s.x, null);
  assert.equal(s.bark, 'wuf');
});

// Auto-advance (2026-11-29, the owner: his remarks should change on their own, not only on a tap).
test('a line is due for the next after LINE_MS, with more than one line and the bubble not focused', () => {
  assert.equal(LINE_MS, 45000);
  assert.equal(lineDue(1000, 1000 + LINE_MS - 1, 2, false), false, 'not yet');
  assert.equal(lineDue(1000, 1000 + LINE_MS, 2, false), true, 'due');
  assert.equal(lineDue(1000, 1000 + 5 * LINE_MS, 1, false), false, 'one line: nothing to move to');
  assert.equal(lineDue(1000, 1000 + 5 * LINE_MS, 3, true), false, 'the bubble has focus: someone may be reading it');
});

test('auto-advance moves on exactly as a press does, wrapping to the first', () => {
  const s = { ...onLines(START, two, true), typed: 11, phase: 'play', to: null };
  const n = onPress(s, two, true);
  assert.deepEqual([n.key, n.i, n.phase], ['b', 1, 'typing']);
  assert.equal(onPress(n, two, true).key, 'a');
});
