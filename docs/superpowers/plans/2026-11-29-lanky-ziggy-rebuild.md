# Ziggy's New Model, the Rebuild: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every Ziggy frame redrawn as the lanky teen: B + F at 4.7 source px per cell, in a 112 × 88 hub cell, in the signed-off colours. It is built on a branch, batch by batch, with the owner approving each batch, and it ships as one release.

**Architecture:**
- Committed: the grids (`sprites/src/hub/*.txt`, `sprites/src/side/*.txt`), the sheets they build, the palette, the anchors in `js/ziggy-frames.js` (plus `TOY_REST` in `js/ziggy-play.js`), `.zg-hub` in `styles.css`, and the tests.
- Local and ignored: everything that makes the art. Leonardo sheets, tracing, marking, cuts, registration and the mock-up pages live in `.claude/mockups/model/rebuild/` and reuse the round 2 harness (`model/r2/`).
- Batch 0 widens the cell on today's art. Batches 1–7 replace frames, each ending with `node --test` green and a commit on the branch.

**Tech Stack:** Plain ES modules, no dependencies, `node --test`. Local Node scripts. PowerShell `System.Drawing` for JPEG decoding (`walk/decode.ps1`). Leonardo through `.claude/mockups/leo_run.py`, run with `C:\Users\rossi\leonardo-mcp\.venv\Scripts\python.exe`.

**Spec:** `docs/superpowers/specs/2026-11-29-lanky-ziggy-rebuild-design.md`, with its parent `docs/superpowers/specs/2026-11-29-labels-placed-tag-bubble-and-lanky-ziggy-design.md` (Phase 3).

## Global Constraints

- **Branch:** `lanky-ziggy`, cut from `run-board`. Push it to `origin lanky-ziggy` only. Nothing goes to `run-board` or `main` until Task 10.
- **The repo is public.** No photos and no personal data are committed. Tools and mock-ups stay in `.claude/mockups/` (ignored).
- **Leonardo:**
  - text plus sprite art only; no photos without a new yes from the owner;
  - one generation per sheet, and at most one regenerate when a sheet fails its build check;
  - anything more needs the owner's OK. Log every generation in `.claude/mockups/model/rebuild/credits.md`.
- **Scale:** 4.7 source px per cell on the teen sheet. Other sheets: 4.7 × √(this sheet's calibration-sit collar area ÷ the teen sit's 393 px), from `model/r2/measure.mjs`'s method.
- **Hub cell:** 112 × 88, 8 to a row, sheet 896 × 792. The strip stays 88 px high.
- **Frames:** `SHEETS.hub.frames` keeps its order and names. The side cell stays 48 × 40.
- **Colours (marker options `speckle.up2` with glints):**
  - the v52 muzzle, speckled;
  - front socks `up2`, hind 10 (at 4.4), tan bands;
  - brow dots, and the cheek streak low, level with the mouth corner;
  - the bib up the throat, and the white tail tip;
  - eye amber `e` = `#5C3318`, and one grey `s` glint per open eye at the top of the pupil, with no `h` in any eye.
- **His happy still keeps the tongue out.** `happy-talk` shuts it.
- **Build target (B + F at 4.7, calibration sit):** head and neck (crown to the collar's top row) 23 rows, legs (the collar's top row to the bottom) 53 rows, sit 77. A gap of ±1 row means no cut. Over +1 is cut. −2 or less means regenerate once.
- **Sprite rules on every frame:** palette letters only, a one-colour outline (`o`) on the edge only, one piece, standing on the bottom row, tan (`t`, `u`) under 1.5%, and "face tan ≥ 3" on every frame with an open face.
- **Every batch's mock-up page waits for the owner's yes** before its grids go into `sprites/src`.
- **Commits:** messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Release:** `node scripts/stamp-version.mjs <next>`, a plain-words entry at the top of `CHANGES` in `js/version.js`, then push `run-board` and `run-board:main` (a fast-forward; if it isn't one, stop and ask).

## Review Focus

1. **A frame that differs in size from its neighbours** (a sheet whose collar scale is right but whose pose came out about 6% off). He should look like the same dog sit → walk → lie. Pinned by the per-pose ±8% check in Task 2's `calib.mjs`, and by the flipbook and the ghost outlines on every batch page.
2. **Switching activity between frames from different sheets** (sit → walk1, lie → nap1, a still → its activity's first frame). He should not jump sideways. Pinned by `register.mjs`'s collar-column rule and its report in Task 2, and checked in every batch's flipbook.
3. **The branch's mixed state** (old frames and new in one sheet between batches). The app must still run with no broken anchors. Pinned by `node --test` at the end of every batch, plus a load of `index.html?demo` on localhost:8098 with the console free of errors (each batch's last step).
4. **A strip narrower than the new cell** (a phone in landscape with a split view, or the wide layout's narrow column). He stays put and stays inside the strip. Pinned by `tests/ziggy-play.test.js`'s room cases, rewritten against `SHEETS.hub.cell[0]` in Task 1, and checked in the browser in Task 10.
5. **The stray eye amber of v64's frames** showing up dark-brown in the coat of any frame that is not rebuilt. Pinned by the eye tests (Task 3), which cover every frame by Task 9.

---

## File Structure

**Committed:**
- `sprites/src/palette.txt`: `e` changes (Task 3).
- `sprites/src/hub/*.txt` (71) and `sprites/src/side/{sit,nap}.txt`: the new grids.
- `sprites/ziggy-hub.png` and `sprites/ziggy-side.png`: built by `node scripts/build-sprites.mjs`.
- `js/ziggy-frames.js`: `SHEETS.hub.cell`, `HEAD`, `FRAME_HEAD`, `SLEEP_TOP`, `FRAME_MOUTH`, `FRAME_KNOT`, `FRAME_BALL`, `FRAME_TOY`, `FRAME_LIFT`.
- `js/ziggy-play.js`: `TOY_REST`.
- `styles.css`: `.zg-hub`.
- `tests/sprites.test.js` and `tests/ziggy-frames.test.js`, plus the `96`s in `tests/ziggy-play.test.js` that mean the cell.
- `js/version.js`, and the stamp (Task 10 only).

**Local** (`.claude/mockups/model/rebuild/`, ignored):

| File | What it does |
|---|---|
| `pad.mjs` | Batch 0: pads grids 8 columns each side. |
| `ref.mjs` | Renders B + F at 4.7 as Leonardo's reference picture `ref/bf47.png`. |
| `calib.mjs` | Collar scale, the per-pose size check, the build check, the cuts. |
| `cut.mjs` | Band cuts by pose family, from `model/r2/variants.mjs`'s `shapeOne`. |
| `three.mjs` | The three-up landmark picture per pose. |
| `specs/batch-N.mjs` | Each pose's landmark spec, in `model/r2/mark.mjs`'s `SPECS` shape. |
| `register.mjs` | Collar-column registration, the per-activity rules, fitting into 112 × 88. |
| `rules.mjs` | The sprite rules and eye checks, from `model/build-round2.mjs`'s `check()`. |
| `page.mjs` | A batch's mock-up page, written to `batch-N.html`. |
| `ship.mjs` | Copies a batch's approved grids into `sprites/src`. |
| `batch-N/` | A batch's jobs, sheets, traces, marked, cut and final grids. |
| `credits.md` | The Leonardo ledger. |

---

### Task 1: The branch, and the 112 × 88 cell on today's art (batch 0)

**Files:**
- Create: `.claude/mockups/model/rebuild/pad.mjs`
- Modify:
  - `sprites/src/hub/*.txt` (all 71);
  - `js/ziggy-frames.js:6` (cell) and every x in `HEAD`, `FRAME_HEAD`, `FRAME_MOUTH`, `FRAME_KNOT`, `FRAME_BALL`, `FRAME_TOY`;
  - `js/ziggy-play.js:273` (`TOY_REST`);
  - `styles.css:460`;
  - `sprites/ziggy-hub.png`.
- Test: `tests/ziggy-frames.test.js`, `tests/sprites.test.js`, `tests/ziggy-play.test.js`

**Interfaces:**
- Produces:
  - `SHEETS.hub.cell === [112, 88]`. Later tasks read the cell only through `SHEETS.hub.cell`.
  - `pad(rows: string[], left: number, right: number) => string[]` in `pad.mjs`. `node model/rebuild/pad.mjs` pads every hub grid in place, 8 and 8.

- [ ] **Step 1: Branch.** Run `git switch -c lanky-ziggy run-board`. Expected: `Switched to a new branch 'lanky-ziggy'`.
- [ ] **Step 2: Write the failing tests.** Every literal 96 that means the cell, and every pinned x, moves.
  - `tests/ziggy-frames.test.js`:
    - lines 19–21: `w: 112`; `happy-wag` at `x: 224`.
    - line 25: the title reads "896 × 792".
    - line 27: `{ w: 896, h: 792 }`.
    - lines 83, 91, 131, 146, 147: `< SHEETS.hub.cell[0]` in place of `< 96`.
    - line 136: the `FRAME_BALL` cap, 100 → 116.
    - lines 177–178: `const CELL = SHEETS.hub.cell[0]`, with `x <= wide - CELL` (and `wide` starting at `CELL`).
    - line 200: `left: 112 + 4`.
    - line 203: `408 - CELL`.
  - `tests/sprites.test.js:245`, the `NOSE` boxes: every x + 8, so `worried: [29, 34, 41, 45]`, `'worried-low': [29, 34, 43, 47]`, `asleep: [31, 36, 77, 82]`.
  - `tests/ziggy-play.test.js:180,270`: `const W = room + SHEETS.hub.cell[0]` (import `SHEETS`).
  - Leave as they are: the `96`s that are travel room (`MIN_ROOM`): play test lines 13, 38, 152, 174, 264, 369, and the `ziggy-moves` tests.
- [ ] **Step 3: Run the tests.** `node --test`. Expected: FAIL on the sheet size, `framePos` and the `NOSE` boxes.
- [ ] **Step 4: Write `pad.mjs` and pad every hub grid.** Then:
  - set `cell: [112, 88]`;
  - add 8 to every x anchor listed under Files, and to `TOY_REST` (→ 113);
  - set `.zg-hub { width: 112px; }`;
  - run `node scripts/build-sprites.mjs`.

  `headAt`'s mirror (`cell[0] - 1 - x`) stays right with no change, because the padding is symmetric.
- [ ] **Step 5: Run the tests.** `node --test`. Expected: all pass.
- [ ] **Step 6: Check in the browser.**
  - `preview_start dashboard-nostore-8098`, then `http://localhost:8098/index.html?demo` at 440 × 956.
  - Expected: no console errors, and no scroll (`document.scrollingElement.scrollHeight <= 956`).
  - Each mood's pointer sits over his head.
  - In the ball, chew and tug activities, the prop sits at his mouth or paws as in v64. Freeze them with `.claude/mockups/rest/probe.sh` (`when=<frame>&do=freeze`) and take a screenshot.
- [ ] **Step 7: Commit, then push the branch.**
  - `git commit -am "Hub cell 112 x 88: today's frames padded, anchors +8"`
  - `git push -u origin lanky-ziggy`

### Task 2: The rebuild toolkit, proved on the teen sheet

**Files:**
- Create: `ref.mjs`, `calib.mjs`, `cut.mjs`, `three.mjs`, `register.mjs`, `rules.mjs`, `page.mjs`, `ship.mjs`, `credits.md`, all in `.claude/mockups/model/rebuild/`
- Reuse: `.claude/mockups/trace2.mjs`, `chew/unstrand.mjs`, `model/r2/mark.mjs` (`mark`, `mover`, `SOCKS`), `model/ops.js`, `lib.mjs`, `paint.mjs`, `walk/decode.ps1`, `walk/register.mjs`

**Interfaces:**
- Produces:
  - **`calib(sheet: { bgra, w, boxes: { [pose]: [x0,y0,x1,y1] }, calib: 'sit' }) => { s, poses: { [pose]: { s, collarW, skull, ok, note } }, build: { neckHead, legs, neckGap, legsGap, verdict: 'ok'|'cut'|'regenerate' }, skullOk }`**
    - `s` = 4.7 × √(this sheet's calibration-sit collar area ÷ 393);
    - each pose has collar width (or skull length where the collar is hidden) within ±8% of the sit's, or gets its own corrected `s`;
    - the gaps are against 23 and 53.
  - **`cutPose(rows, family: 'upright'|'forward'|'none', bands: { legs?: {rows}|{cols,y}, neck?: {rows,x} }, gaps: { neck, legs }) => rows`**
    - `upright`: row cuts in the shank and neck bands;
    - `forward`: column cuts of `legsGap` columns (ruled in the build, matching round 2's lie);
    - `none`: unchanged.

    It uses `model/ops.js`'s `rowsCut`, `colsCut` and `spread`, top down, as `shapeOne` does.
  - **`threeUp(pose, { trace, srcBox, s, v64Frame }) => png path`**: the trace with a ruler, Leonardo's crop resampled to cells, and the v64 frame, side by side at 6×.
  - **`register(frames: { [name]: rows }, rules) => { frames, report }`**
    - a collar centre column equal to `happy`'s ±2 for upright frames and each activity's first frame;
    - a lying frame's collar within ±4 of it;
    - left-facing frames mirrored;
    - cycles keep their nose column;
    - every frame cropped and placed into 112 × 88 on its bottom row.

    `report` lists every shift and every frame that had to be moved back inside.
  - **`check(rows, { face: boolean, eyes: number }) => { ok, bad: string[] }`**: the sprite rules plus the eye checks of Task 3.
  - **`page(batch, { frames, today, activities }) => writes batch-N.html`**, in round 2's page style:
    - the colour check at 6× heads and 4× legs;
    - flipbooks at 3× with ghost outlines of the neighbouring frames;
    - phones on `model/hub-0.png`, with the new dog beside v64's.
  - **`ship(batch)`**: copies `batch-N/final/*.txt` into `sprites/src/hub` (or `side`) and prints what changed.

- [ ] **Step 1: Render the reference.** `node model/rebuild/ref.mjs` renders B + F at 4.7 (sit, walk, lie, via `variants.mjs` `build('speckle.up2', FINE).BF47` and `#5C3318` eyes) at 6× on navy `#0C1424` to `rebuild/ref/bf47.png`. Expected: one PNG, three poses, no photo pixels.
- [ ] **Step 2: Prove `calib` on the teen sheet.** Run `node model/rebuild/calib.mjs teen`, with the calibration sit set to the teen sit. Expected: `s 4.7`, neck and head 25, legs 59, `neckGap 2`, `legsGap 6`, verdict `cut`.
- [ ] **Step 3: Prove it on the consistency sheet.** Run `node model/rebuild/calib.mjs more`. Expected: `s 4.11`, 23, 53, gaps 0 and 0, verdict `ok`, `skullOk true`.
- [ ] **Step 4: Prove `cut` + `mark` + `register` against round 2.** The teen sit, walk and lie are cut by Step 2's gaps and fitted to 112 × 88. The bodies must equal `variants.mjs` BF47's (sit 58 × 77, walk 92 × 67, lie 95 × 56) within 1 cell, and `check` must pass all three.
- [ ] **Step 5: Prove `three` and `page`.** Run `three` for the teen sit, then `page` for a "batch 0 proof" of those three frames. Open the page on `http://localhost:8098/.claude/mockups/model/rebuild/batch-proof.html`. Expected: the head crops show the brows, cheek, speckled muzzle, dark eyes and grey glints, and the console is clean.
- [ ] **Step 6: Start the ledger.** Create `credits.md` with a header and no rows. No commit: these files are local.

### Task 3: Batch 1, the stills and mood moves (33 frames) and the eyes

**Frames:** the stills `happy`, `thrilled`, `eager`, `curious`, `worried`, `asleep`; `happy-talk` and `happy-ear`; and the 25 frames of `moods-build.mjs` (happy `wag blink yawn shake1 shake2 tilt`; thrilled `talk wag blink ear`; eager `talk trot blink ear tail`; curious `talk tilt blink ear`; worried `talk low glance`; asleep `breathe ear paw`).

**Files:**
- Create:
  - `rebuild/batch-1/jobs.json`: one sheet, "moods", poses 1 calibration sit, 2 thrilled, 3 eager, 4 curious, 5 worried (facing left);
  - `rebuild/specs/batch-1.mjs`;
  - `rebuild/batch-1/moves.mjs`: a teen copy of `moods-build.mjs`, plus `frames-build.mjs`'s `happy-talk`/`happy-ear`.
- Modify:
  - `sprites/src/palette.txt` (`e #5C3318 eye amber`);
  - the 33 grids;
  - `js/ziggy-frames.js` (`HEAD`, `SLEEP_TOP` for `asleep*`, and any `FRAME_HEAD` entry these frames need);
  - `tests/sprites.test.js`.
- Test: `tests/sprites.test.js`

**Interfaces:**
- Consumes: Task 2's `calib`, `cutPose`, `threeUp`, `register`, `check`, `page`, `ship`.
- Produces: in `tests/sprites.test.js`, `const OPEN_EYES = { [frame]: 0|1|2 }` and `const REBUILT = [...]`. Every later batch adds its frames to both.

- [ ] **Step 1: Write the failing eye tests** in `tests/sprites.test.js`:

```js
// The new model's eyes (rebuild, 2026-11-29): dark brown, one grey glint per open eye, no white in an eye, and
// eye amber nowhere but the eyes. REBUILT grows batch by batch until it is every frame. An eye is a cluster of
// eye-amber cells (two cells join within 2 of each other); its glints are the grey cells touching it, diagonals too.
const REBUILT = ['happy', 'happy-talk', /* … this batch's 33 */];
const OPEN_EYES = { happy: 2, /* … read off each new frame */ };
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
  for (const name of REBUILT) {
    const rows = readFrame('hub', name), eyes = eyesOf(rows);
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
```

  `readPalette` is already imported, and returns `{ letter, hex }` entries.
- [ ] **Step 2: Run them.** `node --test tests/sprites.test.js`. Expected: FAIL. The v64 `happy` has `h` in its eyes and the old amber.
- [ ] **Step 3: The moods sheet.**
  - Write the prompt from the spec's "The prompt and reference" (text only), with `rebuild/ref/bf47.png` as the one reference.
  - Run `leo_run.py`, decode with `walk/decode.ps1`, and log it in `credits.md`.
  - Then `node model/rebuild/calib.mjs batch-1`. Expected: the verdict and the gaps printed.
  - On `regenerate`: one retry, logged. If it fails twice, stop and show the owner.
- [ ] **Step 4: Trace the stills.**
  - `happy`: the teen sit at 4.7, cut by the teen gaps (neck −2, legs −6).
  - `asleep`: the teen curl at 4.7 × 0.76, with no cut.
  - thrilled, eager, curious and worried: from the moods sheet at its `s`, each cut by family with the sheet's gaps.
- [ ] **Step 5: Mark them.**
  - For each still, run `three.mjs`, read its landmarks with all three pictures in view, and write them in `specs/batch-1.mjs`. Each landmark gets a comment naming the picture it was read from.
  - Run `mark` with `{ muzzle: 'speckle', socks: 'up2' }` and glints.
  - Open `happy`'s mouth with its tongue (`p`, `m`), after v64's `happy` mouth box.
- [ ] **Step 6: Derive the moves.** `node model/rebuild/batch-1/moves.mjs` writes the 27 moves: `happy-talk` (mouth shut) and `happy-ear`, hand-tuned, plus the 25. A turned head gets its clean eye block, glint included, laid back down.
- [ ] **Step 7: Register and check.**
  - `register` for the 33 frames, then `check` each.
  - Expected: all pass, with "face tan ≥ 3" on every awake frame.
  - Fix by hand patch (`paint.mjs`) until they pass.
- [ ] **Step 8: The owner's review.**
  - `page(1)` writes `batch-1.html`: the six stills, the moves in flipbooks, each mood's pointer and bark on the Hub.
  - Show it to the owner, recommend, and **wait for the owner's yes** (and any notes, fixed and re-shown).
- [ ] **Step 9: Ship and re-pin.**
  - Change `e` in the palette, then `ship(1)`.
  - Read the anchors off the new grids: `HEAD` (the top row's middle, rounded up, with asleep at the blaze); `SLEEP_TOP` for `asleep`, `asleep-breathe`, `asleep-paw` and `asleep-ear`; and any `FRAME_HEAD` needed (more than 4 px from its still).
  - In `tests/sprites.test.js`, re-measure:
    - the `LIMIT` boxes (talk, blink, ear, `curious-blink`);
    - the approved-happy boxes from the new `happy-talk`/`happy-ear`. Their comment says "approved 2026-11-29 (rebuild batch 1)";
    - the `NOSE` boxes for `worried`, `worried-low` and `asleep`.
  - Fill `REBUILT` and `OPEN_EYES`, then `node scripts/build-sprites.mjs`.
- [ ] **Step 10: Run the tests.** `node --test`. Expected: all pass. Then `index.html?demo` on localhost:8098 at 440 × 956: no console errors and no scroll.
- [ ] **Step 11: Commit, then push.** `git add -A sprites js tests && git commit -m "Rebuild batch 1: the teen's stills and mood moves, dark-brown eyes with grey glints"`, then `git push`.

### Tasks 4–9: Batches 2 to 7

Each batch runs Task 3's steps 3 to 11 with its own sheets, frames, rules and anchors, as listed below. Its eye-test step adds the batch's frames to `REBUILT` and `OPEN_EYES`, and the test must fail before the ship step (the old frames still have the `h` glint).

Each batch's page shows its activities on the Hub with `rest/probe.sh`-frozen frames, and **waits for the owner's yes** before `ship`.

#### Task 4: Batch 2, fidgets (6), derived, no Leonardo

- **Frames:** `happy-sniff1 sniff2 look1 look2 scratch1 scratch2`, from the new `happy` by a teen copy of `fidgets-build.mjs` (`rebuild/batch-2/fidgets.mjs`).
- **Rules:** the sniffs have the mouth shut (an existing test). The look-back's mirrored head re-lays the eye blocks with their glints.
- **Anchors:** `FRAME_HEAD` for `happy-look1` and `happy-look2`, and any frame more than 4 px off.
- **Tests:** in "his scratching paw is white", re-read the rows `38–52` on the new scratch: the band where the raised paw is and the still's paws are not.

#### Task 5: Batch 3, walk and run (7), two sheets

- **Sheets:** "walk" (calibration sit, then a four-frame walk cycle, side on, facing right) and "gallop" (calibration sit, then gather, tuck in the air, full stretch). The teen sheet's walk is the walk's key frame.
- **Rules:**
  - the nose in one column through each cycle (`walk/register.mjs`; an existing test, ≤ 3);
  - the walk's first frame to the still's collar column (`register`);
  - the gallop placed so its widest frame (about 107 wide) sits inside 112.
- **Anchors:**
  - `FRAME_HEAD` for walk1–4 and run1–3;
  - `FRAME_MOUTH` for walk1–4 and run1–3: the ball centre under each nose, read as `ball/pipe.mjs` did;
  - `FRAME_KNOT` for walk1–4;
  - `FRAME_LIFT` re-checked against each frame's top row (the lift tests).

#### Task 6: Batch 4, ball (6), two sheets

- **Sheets:** "play" (calibration sit, bow, pounce at the top of the leap, pin with the paws down, carry standing with a ball in the mouth) and "nudge" (calibration sit, nose to a ball on the ground, two frames). The ball is painted out before tracing, as in `ball/trace-all.mjs` with `holes`. The consistency sheet's bow may stand in if it passes `calib`.
- **Rules:**
  - the nudge pair registered on the nose;
  - the pounce's top row clears `POUNCE_ARC` (an existing test);
  - the bow and pin take the "forward" cut.
- **Anchors:** `FRAME_HEAD` (pin, carry, nudge1–2), `FRAME_MOUTH['happy-carry']`, `FRAME_BALL` (bow, pin, nudge1–2), `FRAME_KNOT` (carry, nudge1).
- **The owner's call on this page:** whether the 16 px ball reads too big at the teen's mouth. If they say smaller, redraw it with `ball/balldraw.mjs`, and update `BALL_CENTRE` and the ball tests in this task.

#### Task 7: Batch 5, chew and tug (6), two sheets

- **Sheets:** "chew" (calibration sit, lying with the toy between the forepaws, chewing; lying with the toy across the mouth) and "tug" (calibration sit, crouch pulling, pull-back, head shake), with the props masked by colour per pose as `chew/trace-all.mjs` did.
- **Derived:** `chew2` from `chew1` by turning the head, as `chew/derive.mjs` did.
- **Fixes:** the hold pose's eye and chin, as `chew/hold-fix.mjs` did.
- **Rules:** chew and hold take the "forward" cut. The tugs take none.
- **Anchors:** `FRAME_HEAD` (chew1–2, hold, tug1–3), `FRAME_TOY` (chew1–2), `TOY_REST` re-read past the new lie's paws, `FRAME_MOUTH['happy-hold']`, `FRAME_KNOT` (tug1–3).
- **The owner's call on this page:** the toy's size, as with the ball.

#### Task 8: Batch 6, rest (13), three sheets

- **Sheets:**
  - "rest": calibration sit, lie (the teen sheet's lie is the key), flat nap, roll onto the back;
  - "dream": calibration sit, two dreaming-paws frames;
  - "pace": calibration sit, a four-frame head-low walk facing left.
- **Derived:**
  - `happy-lie-blink`, by a teen `lieblink.mjs`;
  - `happy-nap2` (a breath: the back's top four pixels lifted one);
  - `happy-roll2` and `roll3` (the wiggle: the top 11 rows of legs a pixel over), as `rest/derive.mjs` did.
- **Rules:**
  - lying frames: the front paws' tip at one x;
  - the dream's head where the nap's is;
  - the roll centred on the lie's body;
  - the pace: the nose at one x, mirrored muzzle with the white ring (`rest/muzzle.mjs` `whiten`);
  - the lie, nap and dream take the "forward" cut. The roll takes none.
- **Anchors:** `FRAME_HEAD` (lie, lie-blink, nap1–2, dream1–2, roll1–3, pace1–4), and `SLEEP_TOP` (nap1–2, dream1–2, roll1–3).
- **Tests:** "the z's have a start in every frame he sleeps in, and the highest stays inside the strip" passes with the new tops.

#### Task 9: Batch 7, the side dog (2), no new sheet

- **Frames:**
  - `side/sit`: traced from the moods sheet's calibration sit at about 9.3 source px per cell (so his 77 rows become about 39), then hand patched;
  - `side/nap`: traced from the curl's source at the same ratio, as `side-build.mjs` did with its own trace.
- **Rules:** the side sit fills its 40 rows top to bottom. Both stand on the bottom row with the collar in. `check` holds with `eyes` 2 for the sit and 0 for the nap.
- **Tests:** the eye test also reads the side sheet: `REBUILT` takes `side/sit` and `side/nap` (read with `readFrame('side', …)`). With this batch `REBUILT` covers every frame, so replace it with `[...HUB.map((n) => ['hub', n]), ...SIDE.map((n) => ['side', n])]` and drop the list.
- **Check:** the side dog on the empty Races list and on a "not available" note in the browser.

### Task 10: Release

**Files:**
- Modify: `js/version.js` (the stamp and `CHANGES`), and the version stamps `scripts/stamp-version.mjs` writes.

- [ ] **Step 1: The whole suite.** `node --test`. Expected: all pass.
- [ ] **Step 2: The browser at 440 × 956** (`index.html?demo`, localhost:8098):
  - no scroll;
  - every mood's still, pointer and bark;
  - every activity, frozen in turn with `rest/probe.sh "when=<frame>&do=freeze"` for each of the 71 frames. Expected: his frame is drawn, the props sit at his mouth and paws, and the z's are over his head;
  - landing and holds under virtual time (`rest/probe.sh`, its 40 s hold check);
  - the bark sweep (`.claude/mockups/bark-sweep.mjs`) with the z's;
  - Reduce Motion (`--force-prefers-reduced-motion`, per `phase6/shot.sh`): he is on his mood's still;
  - a narrow strip (window 360 wide): he stays put inside it;
  - the wide layout (1280 × 800).
- [ ] **Step 3: Merge.**
  - `git switch run-board`, then `git merge --ff-only lanky-ziggy`.
  - If `run-board` moved, use `git merge lanky-ziggy`, then `node --test` again.
- [ ] **Step 4: Stamp.**
  - `node scripts/stamp-version.mjs <next>` (one past the current `VERSION` in `js/version.js`).
  - Add a `CHANGES` entry in plain words, for example: "Ziggy has grown up: a lankier, longer-legged Ziggy in every pose, with darker eyes."
  - `node --test` again.
- [ ] **Step 5: Commit, then push.**
  - `git commit -am "v<next>"`
  - `git push origin run-board`
  - `git push origin run-board:main`. It must be a fast-forward; if it isn't, stop and ask.
- [ ] **Step 6: Hand over.** Tell the owner it is live, and ask them to check it on their iPhone: the sit, a walk, a nap, and a bark. Their iPhone has never shown this model. Delete the `lanky-ziggy` branch on origin only after their check.
