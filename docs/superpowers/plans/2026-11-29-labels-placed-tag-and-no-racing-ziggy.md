# Labels, the placed tag and no racing Ziggy (v62) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Phase 1 of the spec as v62: "Next race", the "Home" tab, a top-three age-group tag on finished races, and the race page without Ziggy's finish strip.

**Architecture:** Run Hub is a static page of ES modules with no build step and no dependencies. The copy changes are text edits; the tag is one pure rule in `js/race-rules.js` used by three renderers; the strip's removal deletes code, CSS and two sprite frames.

**Tech Stack:** Plain ES modules, `node --test` (run as `npm test`), `scripts/build-sprites.mjs` for the sprite sheets, `scripts/stamp-version.mjs` for the version.

**Spec:** `docs/superpowers/specs/2026-11-29-labels-placed-tag-bubble-and-lanky-ziggy-design.md` (Phase 1 only; phases 2 and 3 are mock-up rounds with plans of their own).

## Global Constraints

- The repo is public: no photos, no personal data. Mock-ups and probes stay in `.claude/mockups/` (ignored).
- No dependencies and no build step.
- The `#hub` address, the app's name "Run Hub", the ids `nextStart` and `view-hub`, the class `next-start` and the changelog's past entries do not change.
- "Placed" means an age-group place of 1, 2 or 3. The tag reads `1st AG`, `2nd AG` or `3rd AG`.
- The tag's colour is `var(--led)`, weight 700.
- The race page's own tag, "2nd in age group", stays for any place.
- The race clock still counts up over `RUN_MS` and a record still flashes green for 600 ms.
- Commit after each task, but push only in Task 4, after the stamp. The owner's rule is that every push also goes to `main`, which is the live site: tasks 1 to 3 pushed at `?v=61` would mix cached old modules with new files and a narrower side sheet.
- Every commit message ends with `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.

## Review Focus

1. A race with both a record and a place at 440 px wide: the row's meta line stays on one row (Task 4, step 3).
2. A place that is not 1, 2 or 3 (`null`, 0, 4, 11, 2.5, the text `'2'`): no tag (Task 2, step 1).
3. A redraw while a record's flash is playing (a sync landing): the flash carries on and is not replayed (Task 3, step 1 pins `since`; Task 4, step 4 looks at it).
4. Reduce Motion on a race page: the time shows at once and nothing is left where the strip was (Task 4, step 4).
5. A phone holding the old 192 px side sheet: the sheet's URL carries `?v=`, so v62 fetches the new 96 px one. No task needed; do not remove the `?v=` from `sheetUrl`.

---

### Task 1: "Next race" and "Home"

**Files:**
- Create: `tests/labels.test.js`
- Modify: `index.html:26` (nav link), `index.html:44` (the lede), `index.html:102` (view name)
- Modify: `js/hub.js:43-44` (label and `aria-label`), `js/hub.js:188` (hidden heading), and every comment that says "next start" in `js/hub.js`, `js/hub-model.js`, `js/main.js`, `js/upcoming-sync.js`, `js/upcoming.js`
- Modify: `README.md:3` ("the countdown to your next start" becomes "your next race"; the README's "the hub" for the page stays)
- Modify: test titles and messages that say "Next start" in `tests/hub-model.test.js:125`, `tests/upcoming.test.js:175,180`

- [ ] **Step 1: Write the failing test** in `tests/labels.test.js`

```js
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
```

- [ ] **Step 2: Run it.** `node --test tests/labels.test.js`. Expected: both tests fail.
- [ ] **Step 3: Make the edits.** The nav link, the view's `aria-label` and the hidden `h2` read `Home`. The section's label and `aria-label` read `Next race`. The lede's "a countdown to the next start" becomes "a countdown to your next race". Comments and test titles say "Next race" / "the next race".
- [ ] **Step 4: Run `npm test`.** Expected: all pass.
- [ ] **Step 5: Commit.** `git commit -m "Hub: Next race, and the first tab is Home"`

### Task 2: The placed tag

**Files:**
- Modify: `js/race-rules.js` (two new exports), `tests/race-rules.test.js`
- Modify: `js/races-model.js:105` (the podium count uses the same rule)
- Modify: `js/races-view.js:48` (`row`), `js/races-view.js:57` (`routeCard`)
- Modify: `js/race-view.js:104-107` (`ordinal` moves out), `js/race-view.js:194` (`others`)
- Modify: `styles.css:359` (next to `.rr-pr`)

**Interfaces:**
- Produces: `ordinal(n: number): string` in `js/race-rules.js`, moved unchanged from `js/race-view.js`.
- Produces: `podiumTag(ag: number | null): string` in `js/race-rules.js`: `'1st AG'`, `'2nd AG'`, `'3rd AG'`, or `''`.

- [ ] **Step 1: Write the failing test** in `tests/race-rules.test.js`

```js
test('podiumTag: top three in the age group, as "2nd AG"; anything else is no tag', async () => {
  const { podiumTag, ordinal } = await import('../js/race-rules.js');
  assert.deepEqual([1, 2, 3].map(podiumTag), ['1st AG', '2nd AG', '3rd AG']);
  for (const ag of [null, undefined, 0, 4, 11, -1, 2.5, '2']) assert.equal(podiumTag(ag), '', String(ag));
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 101, 111].map(ordinal),
    ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '101st', '111th']);
});
```

- [ ] **Step 2: Run it.** `node --test tests/race-rules.test.js`. Expected: fails, `podiumTag` is not a function.
- [ ] **Step 3: Add `ordinal` and `podiumTag` to `js/race-rules.js`.** `race-rules.js` imports nothing, and stays that way. `js/race-view.js` imports `ordinal` from it and drops its own copy. `hubStats` counts `podiums` with `podiumTag(r.ag)`, so the Hub's count and the tag never disagree.
- [ ] **Step 4: Draw the tag.** In `row`, `routeCard` and `others`, after the Record span (in `routeCard`, after the date): when `podiumTag(r.ag)` is not empty, `h('span', { class: 'rr-ag' }, ` · ${podiumTag(r.ag)}`)`. A race with both reads " · Record · 2nd AG". In `styles.css`: `.rr-ag { color: var(--led); font-weight: 700; }`.
- [ ] **Step 5: Run `npm test`.** Expected: all pass, including `hubStats counts races, podiums…` unchanged.
- [ ] **Step 6: Commit.** `git commit -m "Races: a top-three age-group place shows in the list"`

### Task 3: Ziggy's finish strip goes

**Files:**
- Modify: `js/race-view.js:1-102,252-253` and `tests/race-view.test.js:39-49`
- Modify: `styles.css:412-417` (the strip), `styles.css:463-465` (the trot)
- Modify: `js/ziggy.js` (`SIDE`, `poseFrames`, `ziggy`), `tests/ziggy.test.js`
- Modify: `js/ziggy-frames.js:22`, `tests/ziggy-frames.test.js:26-36`, `tests/sprites.test.js:145-150`
- Modify: `README.md:8` (drop "He also runs the finish line on a race's page.")
- Delete: `sprites/src/side/trot1.txt`, `sprites/src/side/trot2.txt`
- Rebuild: `sprites/ziggy-side.png`

**Interfaces:**
- Produces: `finishPhase(ms, record)` returns `{ phase: 'run', p }`, `{ phase: 'flash', p: 1, since }` (a record only) or `{ phase: 'done', p: 1 }`. `FLASH_MS = 600` replaces `HOP_MS`.
- Produces: `SHEETS.side = { cell: [48, 40], cols: 2, frames: ['sit', 'nap'] }`, so `sheetSize('side')` is `{ w: 96, h: 40 }`.
- Produces: `poseFrames('nap')` is `['nap']`; every other pose is `['sit']`.

- [ ] **Step 1: Change the tests first.**

In `tests/race-view.test.js`, replace the `finishPhase` test:

```js
test('finishPhase: the run-up, then a record\'s 600 ms flash, then done', async () => {
  const { finishPhase, RUN_MS, FLASH_MS } = await import('../js/race-view.js');
  assert.equal(FLASH_MS, 600);
  assert.deepEqual(finishPhase(0, false), { phase: 'run', p: 0 });
  assert.deepEqual(finishPhase(RUN_MS / 2, true), { phase: 'run', p: 0.5 });
  assert.deepEqual(finishPhase(RUN_MS, false), { phase: 'done', p: 1 });
  // since: ms into the flash, so a redraw picks it up where it was
  assert.deepEqual(finishPhase(RUN_MS, true), { phase: 'flash', p: 1, since: 0 });
  assert.deepEqual(finishPhase(RUN_MS + FLASH_MS - 1, true), { phase: 'flash', p: 1, since: FLASH_MS - 1 });
  assert.deepEqual(finishPhase(RUN_MS + FLASH_MS, true), { phase: 'done', p: 1 });
  assert.ok(RUN_MS >= 1000 && RUN_MS <= 1400);
});

test('nothing of the finish strip is left', async () => {
  const { readFileSync } = await import('node:fs');
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  // 'hop' is tested in four places today, one of them the flash class on a redraw (line 252): none may be left
  assert.doesNotMatch(read('js/race-view.js'), /finishStrip|finishDog|dogFor|ziggy|\bhop|HOP_MS/i);
  assert.doesNotMatch(read('styles.css'), /\.finish\s*[.{]|\.fin-|zg-hop|zg-trot/);
});
```

In `tests/ziggy.test.js`, the first test becomes the one below, and "the trot is two different frames" is deleted:

```js
test('every pose maps to side frames that exist', () => {
  assert.deepEqual(poseFrames('sit'), ['sit']);
  assert.deepEqual(poseFrames('nap'), ['nap']);
  for (const pose of ['trot', 'moonwalk', 'toString']) assert.deepEqual(poseFrames(pose), ['sit'], pose);
  for (const pose of ['sit', 'nap']) assert.ok(SHEETS.side.frames.includes(poseFrames(pose)[0]), pose);
});
```

In `tests/ziggy-frames.test.js`, the sheet-size test's title says "the side sheet 96 × 40 with two" and asserts `['sit', 'nap']` and `{ w: 96, h: 40 }`. In `tests/sprites.test.js`, delete "the second trot frame is the first with the legs moved".

- [ ] **Step 2: Run `npm test`.** Expected: the changed tests fail; nothing else does.
- [ ] **Step 3: Remove the strip from `js/race-view.js`.** `finishStrip`, `dogFor`, the `ziggy` import and the `finishStrip(ph)` child of the clock card go. `step()` no longer reads `#finish` or `#finishDog`: it rewrites the digits while running, lands once (final digits, `role` and `aria-label` removed, class `flash` for a record), keeps asking for frames until the phase is `done`, then sets `run.over`. `carryOn` stays, keyed on `flash`, and so does the `flash` class the clock is drawn with on a redraw mid-flash (`renderRace`, line 252). The file's opening comment and the comments on `run`, `phaseFor` and `step` say what is true now.
- [ ] **Step 4: Remove the CSS.** `.finish`, `.fin-dog`, `.fin-post`, `.finish.hop .fin-dog`, `@keyframes zg-hop`, `.zg-trot` and `@keyframes zg-trot`, with their comments. `.race-led.flash` and `@keyframes led-go` stay.
- [ ] **Step 5: Remove the trot from the side dog.** `SHEETS.side` as in Interfaces. Delete the two grids. In `js/ziggy.js`, `ziggy(pose, scale)` shows one frame and sets no `--f2`; its comment says 'sit' or 'nap'. Nothing else in `js/` calls `ziggy('trot')` (checked on 2026-11-29: the only other callers are `withZiggy('nap')` and `withZiggy('sit')` in `js/races-view.js`). The README loses its finish-line sentence.
- [ ] **Step 6: Rebuild the sheets.** Run `node scripts/build-sprites.mjs`, then `git status --short sprites/`. Expected: `sprites/ziggy-side.png` modified and the two grids deleted; no other sheet changed.
- [ ] **Step 7: Run `npm test`.** Expected: all pass.
- [ ] **Step 8: Commit.** `git commit -m "Race page: the clock runs up on its own; the side dog loses his trot"`

### Task 4: v62, the browser checks and the push

**Files:**
- Modify: `js/version.js` (a new first entry in `CHANGES`), `index.html` (stamped)

- [ ] **Step 1: Add the changelog entry**, first in `CHANGES`, dated the day it ships:

```js
{ v: '62', date: '<YYYY-MM-DD>', items: ['"Next start" is now "Next race", and the Hub tab is "Home".', 'Races where you placed in the top three of your age group say so in the list.', 'The race page no longer has Ziggy running under the clock.'] },
```

- [ ] **Step 2: Stamp.** `node scripts/stamp-version.mjs 62`, then `npm test`. Expected: all pass.
- [ ] **Step 3: Check the lists in the browser.** Start launch config `dashboard-nostore-8098` (if the port is held by another chat it already serves this repo) and open `http://localhost:8098/index.html?demo` at 440 × 956.
  - Hub: the label reads NEXT RACE, the tab reads HOME, and `document.documentElement.scrollHeight <= innerHeight`.
  - Races, rows: the newest "Riverbend 10K" shows "3rd AG" and the newest "Frostbite 5 Miler" "2nd AG", in amber. Both are the fastest of their series in `js/races-demo.js`, so they should read " · Record · 3rd AG" and " · Record · 2nd AG".
  - A row with both tags: its `.rr-meta` is the same height as an untagged row's. If neither demo race turns out to be a record, make one from the pane (`await import('./js/core.js')`, set a record race's `ag`, emit `data`).
  - Races, tiles: a placed race's `.rc-meta` is the same height as an unplaced one's, at 440 px and at 1280 px. If it is taller, take the tag out of `routeCard` and say "in the list's rows" in the changelog entry.
- [ ] **Step 4: Check the race page.** Open a record race and a slower one: the time counts up, the record flashes green once, and nothing sits between the time and the context line. Emit `data` during the flash: it does not start again. With Reduce Motion (headless Edge, `--force-prefers-reduced-motion --dump-dom`): the final time is in the DOM at once. "Same race, other years" rows carry the tag.
- [ ] **Step 5: Check wide and the console.** At 1280 × 800 the nav reads "Home" and the race opens beside the list. No console errors in either size.
- [ ] **Step 6: Commit and push.** `git commit -m "v62"`, then `git push origin run-board`, then `git push origin run-board:main`. The owner's standing rule is that every push also goes to `main`; if that push is not a fast-forward, stop and ask.
