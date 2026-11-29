import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHEETS, HEAD, FRAME_HEAD, FRAME_MOUTH, FRAME_KNOT, SLEEP_TOP, headAt, FRAME_LIFT, BALL_CENTRE, BALL_D, BARK_SIZE, framePos, sheetSize, anchorOf } from '../js/ziggy-frames.js';
import { POUNCE_ARC, ROLL_PX } from '../js/ziggy-play.js';
import { readPalette, paletteOf, readFrame, parseGrid, sheetIndices, buildSheet } from '../scripts/build-sprites.mjs';
import { decodePng } from '../scripts/sprite-png.mjs';

const HUB = SHEETS.hub.frames;
const SIDE = SHEETS.side.frames;
const AWAKE = ['happy', 'thrilled', 'eager', 'curious', 'worried'];
const opaque = (rows) => rows.join('').replaceAll('.', '').length;
const count = (rows, letters) => [...rows.join('')].filter((ch) => letters.includes(ch)).length;

// The smallest box holding every pixel where two grids differ: { w, h }, or zeros when they are the same.
function diffBox(a, b) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  a.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === b[y][x]) return;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }));
  return x1 < 0 ? { w: 0, h: 0 } : { w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

test('each palette has at most 16 colours, each one letter and #RRGGBB', () => {
  for (const palette of [readPalette(), readPalette('props-palette.txt')]) {
    assert.ok(palette.length >= 1 && palette.length <= 16, `${palette.length} colours`);
    for (const { letter, hex, name } of palette) {
      assert.match(letter, /^[a-z]$/);
      assert.match(hex, /^#[0-9A-F]{6}$/);
      assert.ok(name.length > 0, `${letter} has a name`);
    }
    assert.equal(new Set(palette.map((c) => c.letter)).size, palette.length, 'letters are unique');
  }
  // The props are outlined in his blue-grey, so they sit in the same picture.
  assert.equal(readPalette('props-palette.txt').find((c) => c.letter === 'o').hex, readPalette().find((c) => c.letter === 'o').hex);
});

test("every frame has a grid of exactly its cell, in its own palette's letters", () => {
  for (const [sheet, { cell: [w, h], frames }] of Object.entries(SHEETS)) {
    const letters = `.${paletteOf(sheet).map((c) => c.letter).join('')}`;
    for (const name of frames) {
      const rows = readFrame(sheet, name);
      assert.equal(rows.length, h, `${sheet}/${name} has ${h} rows`);
      for (const row of rows) {
        assert.equal(row.length, w, `${sheet}/${name} rows are ${w} wide`);
        for (const ch of row) assert.ok(letters.includes(ch), `${sheet}/${name} uses "${ch}"`);
      }
    }
  }
});

test('a missing or mis-sized grid is an error naming the file', () => {
  assert.throws(() => readFrame('hub', 'no-such-frame'), /no-such-frame\.txt/);
  assert.throws(() => parseGrid('ok\nok\n', [2, 3], '.ok', 'short.txt'), /short\.txt.*2 rows.*3/);
  assert.throws(() => parseGrid('ok\no\n', [2, 2], '.ok', 'narrow.txt'), /narrow\.txt.*row 2/);
  assert.throws(() => parseGrid('ok\nox\n', [2, 2], '.ok', 'letters.txt'), /letters\.txt.*"x"/);
  assert.deepEqual(parseGrid('ok\r\n.o\r\n', [2, 2], '.ok', 'crlf.txt'), ['ok', '.o']);
});

test('the outline is one colour', () => {
  for (const [sheet, { cell: [w, h], frames }] of Object.entries(SHEETS)) {
    for (const name of frames) {
      const rows = readFrame(sheet, name);
      const clear = (x, y) => x < 0 || y < 0 || x >= w || y >= h || rows[y][x] === '.';
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (rows[y][x] === '.' || rows[y][x] === 'o') continue;
        assert.ok(!clear(x - 1, y) && !clear(x + 1, y) && !clear(x, y - 1) && !clear(x, y + 1),
          `${sheet}/${name}: "${rows[y][x]}" at ${x},${y} is on the edge, where only the outline goes`);
      }
    }
  }
});

test('every hub frame stands on the bottom row', () => {
  for (const name of HUB) assert.match(readFrame('hub', name).at(-1), /[^.]/, name);
});

test('tan is a small accent', () => {
  for (const name of HUB) {
    const rows = readFrame('hub', name);
    const share = count(rows, 'tu') / opaque(rows);
    assert.ok(share > 0 && share < 0.015, `${name}: tan is ${(share * 100).toFixed(2)}% of him`);   // the approved still: 0.72%
  }
});

test('he talks with the opposite mouth: tongue out in the still means none in the talking frame, and the other way round', () => {
  for (const mood of AWAKE) {
    const still = count(readFrame('hub', mood), 'p') > 0;
    const talk = count(readFrame('hub', `${mood}-talk`), 'p') > 0;
    assert.notEqual(still, talk, `${mood}: the still's mouth is ${still ? 'open' : 'shut'}, and so is the talking frame's`);
  }
  assert.ok(count(readFrame('hub', 'happy'), 'p') > 0, 'the happy still has his tongue out');
});

test('the collar is in every frame', () => {
  for (const name of HUB) assert.ok(count(readFrame('hub', name), 'b') > 0, name);
});

test('the collar is in every side frame', () => {
  for (const name of SIDE) assert.ok(count(readFrame('side', name), 'b') > 0, name);
});

test('every talking, blink and ear frame differs from its still only in a small box', () => {
  // Measured from the rebuilt frames as drawn (rebuild batch 1, 2026-11-29): the widest mouth is thrilled's (10 × 6),
  // the widest pair of eyes 13 wide, and eager's blink 8 rows tall (the lid line sits on the eye's bottom row and lays
  // a row of gloss under it, so the box runs a row past the eye; the happy and thrilled blinks stay within 6 rows); the longest ear curious's (14 × 15). Curious has his
  // head cocked, so one eye sits above the other and his blink spans 13 × 9. v68: eager's stand pants with his tongue
  // hanging below his jaw, so his shut talking mouth differs over 8 × 7 (the tongue's tip is the seventh row).
  const LIMIT = { talk: [10, 6], 'eager-talk': [10, 7], blink: [13, 6], 'eager-blink': [13, 8], ear: [14, 15], 'curious-blink': [13, 9] };
  for (const name of HUB) {
    const [mood, move] = name.split('-');
    if (!LIMIT[move]) continue;
    const box = diffBox(readFrame('hub', mood), readFrame('hub', name));
    const [w, h] = LIMIT[name] ?? LIMIT[move];
    assert.ok(box.w > 0 && box.w <= w && box.h <= h, `${name} differs in a ${box.w} × ${box.h} box, and the limit is ${w} × ${h}`);
  }
});

// A cheap guard that the anchors are on the drawing: a typo or a stale number from an older cell would put the bubble's
// pointer, the ball or the zees in the air. Each point is within 4 cells of a filled cell, as x, y are cell px from the
// frame's top left.
const filledNear = (rows, x, y, r) => rows.some((row, yy) => Math.abs(yy - y) <= r && [...row].some((ch, xx) => ch !== '.' && Math.abs(xx - x) <= r));

test('the head points, mouth points and knots lie on the drawing, and the zees start over the head', () => {
  for (const [name, x] of Object.entries(FRAME_HEAD)) {
    // x only: his head sits low in the bow, pin, nap and roll (its first filled row there is 51 to 67), so any row counts.
    assert.ok(readFrame('hub', name).some((row) => [...row].some((ch, xx) => ch !== '.' && Math.abs(xx - x) <= 4)), `${name}: no filled cell within 4 columns of the head point ${x}`);
  }
  for (const [label, table] of [['mouth', FRAME_MOUTH], ['knot', FRAME_KNOT]]) {
    for (const [name, [x, y]] of Object.entries(table)) {
      assert.ok(filledNear(readFrame('hub', name), x, y, 4), `${name}: no filled cell within 4 of the ${label} point ${x},${y}`);
    }
  }
  for (const [name, y] of Object.entries(SLEEP_TOP)) {
    // roll1's row is its raised forepaw's top (columns 65-69 on row 58), which stands 11 columns back from the head point (80).
    const reach = name === 'happy-roll1' ? 12 : 8;
    const x = headAt(name, false);
    const rows = readFrame('hub', name);
    assert.ok(rows[y] && [...rows[y]].some((ch, xx) => ch !== '.' && Math.abs(xx - x) <= reach), `${name}: row ${y} has no filled cell within ${reach} columns of the head ${x}`);
  }
});

test('the approved happy frames keep their boxes', () => {
  const still = readFrame('hub', 'happy');
  const talk = diffBox(still, readFrame('hub', 'happy-talk'));
  const ear = diffBox(still, readFrame('hub', 'happy-ear'));
  // The owner approved these 2026-11-29 (rebuild batch 1): the mouth shut is 6 × 5 (the tongue in), the ear swung out
  // is 11 × 13.
  assert.ok(talk.w > 0 && talk.w <= 6 && talk.h <= 5, `talk differs in a ${talk.w} × ${talk.h} box`);
  assert.ok(ear.w > 0 && ear.w <= 11 && ear.h <= 13, `ear differs in a ${ear.w} × ${ear.h} box`);
});

test('every frame but the still differs from its still', () => {
  for (const name of HUB) {
    const mood = name.split('-')[0];
    if (name !== mood) assert.ok(diffBox(readFrame('hub', mood), readFrame('hub', name)).w > 0, name);
  }
});

test("every mood's head point has him under it", () => {
  for (const [mood, x] of Object.entries(HEAD)) {
    assert.ok(readFrame('hub', mood).some((row) => row[x] !== '.'), `${mood}: column ${x} is empty`);
  }
});

test('the side frames stand on the bottom row, and the sit fills the cell top to bottom', () => {
  for (const name of SIDE) assert.match(readFrame('side', name).at(-1), /[^.]/, name);
  assert.match(readFrame('side', 'sit')[0], /[^.]/, 'sit reaches the top row');
});

test('a built sheet holds each frame at its place', () => {
  const letters = `.${readPalette().map((c) => c.letter).join('')}`;
  const { w } = sheetSize('hub');
  const sheet = sheetIndices('hub');
  assert.equal(sheet.length, w * sheetSize('hub').h);
  for (const name of HUB) {
    const rows = readFrame('hub', name);
    const pos = framePos('hub', name);
    for (let y = 0; y < pos.h; y++) for (let x = 0; x < pos.w; x++) {
      assert.equal(letters[sheet[(pos.y + y) * w + pos.x + x]], rows[y][x], `${name} at ${x},${y}`);
    }
  }
});

test('the PNG a sheet builds into decodes back to the grids, in the palette\'s colours', () => {
  const png = decodePng(buildSheet('hub'));
  assert.deepEqual({ w: png.width, h: png.height }, sheetSize('hub'));
  assert.deepEqual([...png.indices], [...sheetIndices('hub')]);
  const first = readPalette()[0];
  assert.equal(`#${png.palette[1].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase()}`, first.hex);
});

test('the committed sheets are what the grids build', () => {
  for (const sheet of Object.keys(SHEETS)) {
    const png = decodePng(readFileSync(new URL(`../sprites/ziggy-${sheet}.png`, import.meta.url)));
    assert.deepEqual({ w: png.width, h: png.height }, sheetSize(sheet), sheet);
    assert.deepEqual([...png.indices], [...sheetIndices(sheet)], `${sheet}: run node scripts/build-sprites.mjs`);
  }
});

test('he sniffs with his mouth shut, and his scratching paw is white', () => {
  for (const name of ['happy-sniff1', 'happy-sniff2']) assert.equal(count(readFrame('hub', name), 'p'), 0, name);
  for (const name of ['happy-scratch1', 'happy-scratch2']) {
    const rows = readFrame('hub', name), still = readFrame('hub', 'happy');
    // the raised paw is white well above where his feet are: on the teen (rebuild batch 2) the raised paw and its sock
    // are white in rows 42-53 (scratch1) and 39-50 (scratch2), behind his neck; the still's paws are at rows 76-86 and
    // its only white in these rows is the bib
    assert.ok(rows.slice(39, 54).join('').split('').filter((ch) => ch === 'w').length >
      still.slice(39, 54).join('').split('').filter((ch) => ch === 'w').length + 20, name);
  }
});

test('a lifted frame is drawn whole: its top row clears the lift', () => {
  for (const [name, px] of Object.entries(FRAME_LIFT)) {
    const top = readFrame('hub', name).findIndex((row) => /[^.]/.test(row));
    assert.ok(top >= px, `${name}: top row ${top}, lifted ${px}`);
  }
});

test('the walk and the gallop keep his head still: the nose sits in one column through each cycle', () => {
  // The nose's front: the rightmost column holding the nose colour in the top half of the cell.
  const front = (name) => Math.max(...readFrame('hub', name).slice(0, 60).map((row) => row.lastIndexOf('n')));
  for (const cycle of [['happy-walk1', 'happy-walk2', 'happy-walk3', 'happy-walk4'], ['happy-run1', 'happy-run2', 'happy-run3']]) {
    const xs = cycle.map(front);
    assert.ok(Math.max(...xs) - Math.min(...xs) <= 3, `${cycle[0]}: nose fronts ${xs}`);
  }
});

test('in the pounce he is drawn whole at the top of his leap: his top row clears the arc', () => {
  const top = readFrame('hub', 'happy-pounce').findIndex((row) => /[^.]/.test(row));
  assert.ok(top >= POUNCE_ARC, `top row ${top}, arc ${POUNCE_ARC}`);
});

test('the ball rests on the bottom row of its cell, round about its centre, in tennis yellow-green', () => {
  const [cx, cy] = BALL_CENTRE;
  for (const name of SHEETS.props.frames.filter((n) => n.startsWith('ball'))) {
    const rows = readFrame('props', name);
    assert.match(rows.at(-1), /[^.]/, `${name} sits on the bottom row`);
    // the 9-across ball (rebuild batch 4, the owner, 2026-11-29): its squash holds 15 fill cells, its round frames 23-27
    assert.ok(count(rows, 'f') > 14, `${name} is mostly ball`);
    if (!/roll/.test(name)) continue;
    // a rolling ball is BALL_D across (9; 13 until rebuild batch 4), its middle column and row at the centre, and the
    // roll turns it a frame (45°) per eighth of its measured circumference, so a resized ball cannot leave ROLL_PX stale
    const cols = rows.map((r) => [r.search(/[^.]/), r.length - 1 - [...r].reverse().join('').search(/[^.]/)]).filter(([a]) => a >= 0);
    const x0 = Math.min(...cols.map(([a]) => a)), x1 = Math.max(...cols.map(([, b]) => b));
    const y0 = rows.findIndex((r) => /[^.]/.test(r));
    assert.deepEqual([x1 - x0 + 1, (x0 + x1) / 2, (y0 + rows.length - 1) / 2], [BALL_D, cx, cy], name);
    assert.ok(Math.abs(ROLL_PX - (Math.PI * (x1 - x0 + 1)) / 8) < 1e-9, `${name}: ROLL_PX ${ROLL_PX} for a ball ${x1 - x0 + 1} across`);
  }
});

test('the toy is the rawhide bone and the rope red and cream (owner, 2026-11-28), each anchored on itself', () => {
  for (const name of ['toy-flat', 'toy-up']) {
    const rows = readFrame('props', name);
    assert.match(rows.at(-1), /[^.]/, `${name} lies on the bottom row`);
    assert.ok(count(rows, 'tuv') > 40 && count(rows, 'rdwc') === 0, `${name} is rawhide`);
  }
  const ropes = [['props', 'knot'], ['rope', 'rope'], ...SHEETS.ropes.frames.map((n) => ['ropes', n])];
  for (const [sheet, name] of ropes) {
    const rows = readFrame(sheet, name);
    assert.ok(count(rows, 'rd') > 10 && count(rows, 'wc') > 10 && count(rows, 'tuvfsh') === 0, `${sheet}/${name} is red and cream`);
  }
  for (const name of [...SHEETS.props.frames, ...SHEETS.ropes.frames]) {
    const [ax, ay] = anchorOf(name); const sheet = name.startsWith('short') ? 'ropes' : 'props';
    const [w, h] = SHEETS[sheet].cell;
    assert.ok(ax >= 0 && ax < w && ay >= 0 && ay < h, `${name}: ${ax},${ay}`);
    if (sheet === 'ropes' || name === 'knot') assert.notEqual(readFrame(sheet, name)[ay][ax], '.', `${name} is anchored on itself`);
  }
  // the long rope: one piece, three rows of rope between outline, its knot end on the left
  const long = readFrame('rope', 'rope');
  assert.deepEqual([long[0].replaceAll('o', '').replaceAll('.', ''), long[4].replaceAll('o', '').replaceAll('.', '')], ['', '']);
});

test('facing left, his nose is ringed in white as it is facing right, not set in black fur (v57)', () => {
  // The nose's box in each left-facing still (the owner saw a black patch on the muzzle there, 2026-11-28).
  // Re-read on the rebuilt frames (rebuild batch 1, 2026-11-29). The worried pace (rebuild batch 6): its nose is a
  // painted 3 x 3 block at the muzzle's front, so its box reads cleanly off each frame.
  const NOSE = {
    worried: [26, 29, 59, 61], 'worried-low': [26, 29, 61, 63], asleep: [48, 52, 75, 78],
    'worried-pace1': [20, 22, 61, 63], 'worried-pace2': [20, 22, 60, 62], 'worried-pace3': [20, 22, 63, 65], 'worried-pace4': [20, 22, 61, 63],
  };
  for (const [name, [x0, x1, y0, y1]] of Object.entries(NOSE)) {
    const rows = readFrame('hub', name);
    let white = 0, black = 0;
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1) continue;
      if ('wc'.includes(rows[y][x])) white++;
      if ('kgd'.includes(rows[y][x])) black++;
    }
    assert.ok(white >= 2 * black, `${name}: ${white} white and ${black} black round the nose`);
  }
});

test("each bark sticker fills exactly the size BARK_SIZE says, from the cell's top left", () => {
  assert.deepEqual(Object.keys(BARK_SIZE), SHEETS.barks.frames);
  for (const name of SHEETS.barks.frames) {
    const rows = readFrame('barks', name);
    const used = rows.map((r) => r.search(/[^.]/));
    const right = Math.max(...rows.map((r) => r.search(/[^.]\.*$/) + 1));
    const h = rows.filter((r) => /[^.]/.test(r)).length;
    assert.equal(Math.min(...used.filter((n) => n >= 0)), 0, `${name} starts at the left`);
    assert.deepEqual([right, h], BARK_SIZE[name], name);
    assert.match(rows[0], /[^.]/, `${name} starts at the top`);
    // only the white letters and the blue-grey outline
    assert.ok(rows.join('').split('').every((ch) => '.wo'.includes(ch)), name);
  }
});

// The new model's eyes (rebuild, 2026-11-29): dark brown, one grey glint per open eye, no white in an eye, and
// eye amber nowhere but the eyes. Since batch 7 (the side dog) every frame is the new model, so the test reads every
// frame of the hub and side sheets. An eye is a cluster of eye-amber cells (two cells join within 2 of each other);
// its glints are the grey cells touching it, diagonals too. OPEN_EYES keys hub frames by name, side frames as 'side/<name>'.
const REBUILT = [...HUB.map((n) => ['hub', n]), ...SIDE.map((n) => ['side', n])];
const eyeKey = (sheet, name) => (sheet === 'hub' ? name : `${sheet}/${name}`);
const OPEN_EYES = {
  happy: 2, 'happy-talk': 2, 'happy-ear': 2, 'happy-wag': 2, 'happy-blink': 0, 'happy-yawn': 0, 'happy-shake1': 0, 'happy-shake2': 0, 'happy-tilt': 2,
  thrilled: 2, 'thrilled-talk': 2, 'thrilled-wag': 2, 'thrilled-blink': 0, 'thrilled-ear': 2,
  eager: 2, 'eager-talk': 2, 'eager-dip1': 2, 'eager-blink': 0, 'eager-ear': 2, 'eager-tail': 2,
  curious: 2, 'curious-talk': 2, 'curious-tilt': 2, 'curious-blink': 0, 'curious-ear': 2,
  worried: 2, 'worried-talk': 2, 'worried-low': 2, 'worried-glance': 2,
  asleep: 0, 'asleep-breathe': 0, 'asleep-ear': 0, 'asleep-paw': 0,
  'happy-sniff1': 2, 'happy-sniff2': 2, 'happy-look1': 2, 'happy-look2': 2, 'happy-scratch1': 2, 'happy-scratch2': 2,
  'happy-walk1': 2, 'happy-walk2': 2, 'happy-walk3': 2, 'happy-walk4': 2, 'happy-run1': 2, 'happy-run2': 2, 'happy-run3': 2,
  'happy-bow': 2, 'happy-pounce': 2, 'happy-pin': 2, 'happy-carry': 2, 'happy-nudge1': 2, 'happy-nudge2': 2,
  // batch 5: read off the rebuilt chew and tug frames
  'happy-chew1': 2, 'happy-chew2': 2, 'happy-hold': 2, 'happy-tug1': 2, 'happy-tug2': 2, 'happy-tug3': 2,
  // batch 6: read off the rebuilt rest frames (the naps, dreams and rolls sleep with their eyes shut)
  'happy-lie': 2, 'happy-lie-blink': 0, 'happy-nap1': 0, 'happy-nap2': 0, 'happy-dream1': 0, 'happy-dream2': 0,
  'happy-roll1': 0, 'happy-roll2': 0, 'happy-roll3': 0,
  'worried-pace1': 2, 'worried-pace2': 2, 'worried-pace3': 2, 'worried-pace4': 2,
  // v68: eager's deeper dip (the new stand, both eyes open)
  'eager-dip2': 2,
  // batch 7: the side dog, sitting by an empty list with both eyes open, napping with them shut
  'side/sit': 2, 'side/nap': 0,
};
const near = (rows, x, y, d, letters) => { for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if (letters.includes(rows[y + j]?.[x + i])) return true; return false; };
function eyesOf(rows) {
  const amber = []; rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'e') amber.push([x, y]); }));
  const eye = amber.map((_, i) => i), root = (i) => (eye[i] === i ? i : (eye[i] = root(eye[i])));
  amber.forEach(([x, y], i) => amber.forEach(([u, v], j) => { if (j > i && Math.max(Math.abs(x - u), Math.abs(y - v)) <= 2) eye[root(i)] = root(j); }));
  const eyes = new Map(); amber.forEach((c, i) => { const k = root(i); eyes.set(k, [...(eyes.get(k) ?? []), c]); });
  return [...eyes.values()].map((cells) => {
    const glints = new Set(); for (const [x, y] of cells) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (rows[y + j]?.[x + i] === 's') glints.add(`${x + i},${y + j}`);
    return { cells, glints: glints.size };
  });
}
test('rebuilt frames: one grey glint per open eye, no white in an eye, amber only by a pupil', () => {
  for (const [sheet, frame] of REBUILT) {
    const name = eyeKey(sheet, frame), rows = readFrame(sheet, frame), eyes = eyesOf(rows);
    assert.equal(eyes.length, OPEN_EYES[name], `${name}: ${eyes.length} eyes`);
    eyes.forEach((e, i) => assert.equal(e.glints, 1, `${name}: eye ${i + 1} has ${e.glints} glints`));
    let whiteInEye = 0, stray = 0;
    rows.forEach((r, y) => [...r].forEach((ch, x) => {
      if (ch === 'e' && !near(rows, x, y, 2, 'n')) stray++;
      if (ch === 'h' && near(rows, x, y, 1, 'e')) whiteInEye++;
    }));
    assert.equal(whiteInEye, 0, `${name}: white in an eye`);
    assert.equal(stray, 0, `${name}: ${stray} eye-amber cells away from a pupil`);
  }
});
test('eye amber is dark brown', () => {
  assert.equal(readPalette().find((c) => c.letter === 'e').hex, '#5C3318');
});
