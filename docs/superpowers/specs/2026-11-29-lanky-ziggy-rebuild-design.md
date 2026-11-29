# Ziggy's new model, the rebuild: design

Date: 2026-11-29. Status: approved by the owner on 2026-11-29.

Parent spec: `docs/superpowers/specs/2026-11-29-labels-placed-tag-bubble-and-lanky-ziggy-design.md`, Phase 3. That spec holds the picks made in rounds 1 and 2. This doc says how every Ziggy frame is rebuilt to them.

## Intent

The owner asked for Ziggy "more lanky", with "a longer tail", and said "His colorations are good." Rounds 1 and 2 settled the look:

- **The gangly teen**, a fresh Leonardo base, in **B's milder build** (legs and neck shorter than round 1's teen).
- **Traced at 4.7 source px per cell.** His sit is 77 rows tall, against today's 80.
- **The colour pattern**, signed off:
  - the v52 muzzle, speckled grey-white in front of the edge;
  - front socks two rows higher than short (`up2`), with a thin tan band at the wrist;
  - hind socks toward the hock;
  - tan brow dots, and a low cheek streak about level with the mouth corner;
  - the white bib up the throat, and a white tail tip;
  - **dark-brown eyes (#5C3318), each open eye with one grey glint** (`s`) at the top of the pupil.

What is left is the rebuild itself: all 71 hub frames and the side dog's 2, redrawn to that look, with every behaviour unchanged.

The owner has not said why they want it. My reading, from the parent spec: the sprite still reads stockier than the real dog, who has a narrow frame, long thin legs and a long tail.

## Decided by the owner

- **Scale 4.7** (2026-11-29, from 5.0, 4.8, 4.7, and 4.6 with the lie trimmed).
- **Hub cell 112 × 88** (2026-11-29). At 4.7 his full gallop stretch is 107 columns wide, and the old cell was 96. The strip stays 88 px high, so the Hub still does not scroll at 440 × 956. Rejected: keeping 96 and tracing the gallop about 11% smaller, which would make him shrink as he breaks into a run.
- **Delivery: a branch, one release** (2026-11-29). Each batch is reviewed as a mock-up page on this computer, and the new Ziggy goes live all at once at the end. The live app never mixes old and new frames. Rejected: a `?teen` preview on the live site, which would have needed a second sheet and anchor set, removed again at the end.
- **Leonardo gets text plus sprite art only.** No photos without a new yes.
- **His happy face keeps the tongue out** (2026-11-29), as v64's does. The teen sit's shut mouth is opened, with the tongue, by the batch 1 build. `happy-talk` shuts it, so the opposite-mouth and tongue tests stand as they are.

## Goals

- Every hub frame (71) and both side frames are rebuilt in the new model, in the signed-off colours.
- Every activity, mood, line, bark, z, prop and pointer works as in v64.
- The sprite tests hold for every frame (palette, one-colour outline, bottom row, tan under 1.5%), plus the new eye tests below.
- The Hub fits 440 × 956 with no scroll, as today.

## Non-goals

- No new poses, activities, moods or props. A frame is replaced by its own new version.
- No change to his lines, barks, bubble or z's, beyond the anchors that place them.
- No drawn tail layer (round 2's E was not picked). His tail is the one Leonardo draws, cut and marked like the rest of him.

## Anti-goals

- **A recoloured Ziggy.** Any frame where the muzzle, socks, tan or eyes drift from the signed-off pattern fails, however good the pose.
- **A dog that changes size between frames.** If he grows or shrinks as he moves from sit to walk to lie, he reads as several dogs, even if each frame is right on its own.
- **A model that only works sitting.** Each batch is checked on the Hub in motion, not as still crops alone.

## Constraints

- The repo is public. No photos and no personal data are committed. Mock-ups and tools live in `.claude/mockups/` (ignored); only grids, sheets, code and docs are committed.
- `SHEETS.hub.frames` keeps its order (append-only today). Every frame name stays as it is.
- Pushes to `main` deploy. The rebuild is on its own branch until the release.
- Leonardo credits are the owner's.

## Approaches

| | |
|---|---|
| **The cell** | **112 × 88** was picked. Keeping 96 × 88 was rejected: the gallop would have to be drawn smaller. |
| **Delivery** | **A branch, then one release** was picked. Two alternatives were rejected: a `?teen` preview on main (a second sheet and anchors to remove later), and batch by batch live (old and new dog mixed on the Hub). |
| **Leg and neck length** | **B as a target to hit** is my call. That means B + F's sit proportions, with each sheet cut by whatever matches them. The rejected alternative was B as a fixed cut (legs −6, neck −2 rows). See "Build check" for why. |
| **Source art** | **A fresh Leonardo sheet per batch**, each with a calibration sit, is my call. Derived frames are made by script as today. |

## The cell: 112 × 88

- `SHEETS.hub.cell` becomes `[112, 88]`. The sheet is 896 × 792, still 8 to a row.
- `.zg-hub` (`styles.css`) is 112 px wide.
- The strip stays 88 px high.
- Code that reads `SHEETS.hub.cell` follows on its own: `headAt`'s mirror, `barkPlace`, and the play and stage `CELL`.
- `MIN_ROOM` in `js/ziggy-moves.js` is travel room, not the cell, so it stays at 96. The builder confirms this in the browser on a narrow strip.

**Batch 0 widens the cell before any art changes.**
- Every v64 grid is padded 8 columns each side.
- Every x anchor moves by +8: `HEAD`, `FRAME_HEAD`, `FRAME_MOUTH`, `FRAME_KNOT`, `FRAME_BALL`, `FRAME_TOY`, and `TOY_REST` (105, `js/ziggy-play.js`), which is in cell px too.
- The tests that hard-code the 96 cell move with it:
  - in `tests/ziggy-frames.test.js`: the sheet size, frame positions, head mirroring, the `FRAME_BALL` cap of 100 (the bow becomes 104), the chew and z checks and the bark places;
  - in `tests/sprites.test.js`: the `NOSE` x-boxes.
- With those, the tests are green, and the Hub looks exactly as v64 with 16 px less travel room. Each art batch after it replaces its own frames on that footing.

## Batches and sources

Each batch is listed with its frames, where they come from, and how they were made in v64. "Sheet" means a new Leonardo sheet for this rebuild. "Derived" means made by script from another new frame, as today. The v64 scripts named are in `.claude/mockups/`.

| Batch | Frames | Source |
|---|---|---|
| 0. Cell | none redrawn | padding and anchors, as above |
| 1. Stills | `happy`, `thrilled`, `eager`, `curious`, `worried`, `asleep` (6) | `happy` is the teen sheet's sit (`model/leo/teen.jpg`). `asleep` is its curl, traced at 0.76 of the scale as in round 2. The other four come from a new moods sheet. |
| 1. Mood moves | `happy-talk` and `happy-ear`, hand-tuned as `frames-build.mjs` made them, approved by the owner on the batch 1 page and then pinned by the box test; the 25 derived frames of `moods-build.mjs`:<br>happy `wag blink yawn shake1 shake2 tilt`;<br>thrilled `talk wag blink ear`;<br>eager `talk trot blink ear tail`;<br>curious `talk tilt blink ear`;<br>worried `talk low glance`;<br>asleep `breathe ear paw` | Derived from the new stills by a teen version of `moods-build.mjs` (move, turn, ear flick, blink blocks). A frame the script can't make read well goes on the moods sheet instead (builder's call). |
| 2. Fidgets | `happy-sniff1 sniff2 look1 look2 scratch1 scratch2` (6) | Derived from the new `happy`, as `fidgets-build.mjs` did. |
| 3. Walk and run | `happy-walk1–4`, `happy-run1–3` (7) | Two sheets (walk cycle, gallop), as in v64's walk phase. The teen sheet's walk is the walk's key frame. |
| 4. Ball | `happy-bow pounce pin carry nudge1 nudge2` (6) | Two sheets (play, nudge), as v64. The consistency sheet's bow may serve. |
| 5. Chew and tug | `happy-chew1 chew2 hold tug1 tug2 tug3` (6) | Two sheets (chew, tug). `chew2` is derived from `chew1` by turning the head, as today. |
| 6. Rest | `happy-lie lie-blink nap1 nap2 dream1 dream2 roll1 roll2 roll3`, `worried-pace1–4` (13) | Three sheets (rest, dream, pace). `happy-lie` is the teen sheet's lie. The derived partners are as v64: `lie-blink` (`lieblink.mjs`); the breaths and the roll's wiggle (`rest/derive.mjs`). |
| 7. Side dog | `side/sit`, `side/nap` (48 × 40) | As `side-build.mjs` did: the sit is its own trace, from the moods sheet's calibration sit at the side scale (about 9.3 source px per cell, so his 77 rows become about 39), plus hand patches, and still fills its cell top to bottom. The nap is the new `asleep` at the same ratio, traced from Leonardo's curl rather than downsampled from the grid (my call). |

**About 10 Leonardo sheets in all**: moods 1, walk and run 2, ball 2, chew and tug 2, rest 3.

**Budget (my call):** one generation per sheet, and at most one regenerate when a sheet fails its build check. Anything beyond that needs the owner's OK, since the credits are theirs.

## Per Leonardo sheet

### The prompt and reference

Each prompt describes the look in text, with no name:
- 16-bit pixel art, crisp square pixels, a one-pixel blue-grey outline, a navy background;
- a narrow frame with long thin legs, a slim neck and a long thin tail with a small white tip;
- the signed-off markings in words: short white front socks with a tan wrist band, hind socks toward the hock, a mostly black muzzle with a grey-white speckled front, tan brow dots and a low cheek streak, the white bib, and the bright blue collar with a light-blue bone tag;
- the batch's poses, each separate on one row.

**Pose 1 of every sheet is the calibration sit:** the same sitting pose, side on, facing right.

**The reference image** is sprite art only: B + F's sit, walk and lie at 4.7, rendered from the grids at a whole-number scale. This is my call. It is closer to the target build and markings than round 1's `teen.jpg`, which is A's build.

The prompt alone does not hold his markings (round 2), so the marking script runs on every frame regardless.

### Collar-matched scale

The sheet's scale is 4.7 × √(collar area on this sheet's calibration sit ÷ collar area on the teen sit), both in source px (`model/r2/measure.mjs`): a smaller dog gets fewer source px per cell. On round 2's second sheet this gave 4.7 × √(300 ÷ 393) = 4.11.

Leonardo also varies size by about 6% from pose to pose within a sheet. So every traced pose is checked against the calibration sit:
- **Collar visible and side on:** its collar width in cells is within ±8% of the sit's.
- **Collar hidden or foreshortened** (head-down or turned poses such as sniff, nudge, pin, chew and the bow): its head length (nose tip to the back of the skull) in cells is within ±8% of the sit's.

A pose outside the band is retraced at its own corrected scale, as the curl and the run were before. The ±8% tolerance is my call.

### Build check against the sit

Measured on the calibration sit after tracing at the matched scale, in rows:
- **head and neck:** crown to the collar's top row;
- **legs:** the collar's top row to the bottom;
- **sit height.**

These are compared with B + F at 4.7: head and neck 23, legs 53, sit 77.

The collar match has already set his size, so the two gaps are build, and each is closed by its own band (my calls; corrected 2026-11-29 while planning):
- **Neck gap** = head and neck − 23, closed in the neck band.
- **Legs gap** = legs − 53, closed in the shank band.

For each gap:
- −1 to +1: no cut.
- Over +1: cut the gap, as below.
- −2 or less (stocky): regenerate once (the budget above). If it is still short, insert rows by the same band op. Inserted rows repeat pixels, so the owner sees it in that batch's mock-up.

The sit's height follows from the two gaps. It is reported, not ruled on.

The rule reproduces both sheets seen so far:
- Round 1's teen sheet at 4.7 measures 25 and 59, so it gets B's own cuts (neck −2, legs −6).
- Round 2's second sheet at 4.11 measures 23 and 53, so it gets none. A fixed −6 would have over-shortened him, which is why B is a target.

An earlier draft of this doc compared legs with head and neck as a ratio. That counts the neck as size, and the teen sheet would have come out at 1 row over and no cut, so it was dropped.

**One size cross-check:** the calibration sit's skull length (nose tip to the back of the skull) should be within ±8% of B + F's. If it is not, the collar and the head disagree about his size, and the sheet comes to the owner before anything is cut. **Owner's ruling, 2026-11-29 (batch 1's moods sheet, head +13% at the collar scale): the head wins.** Such a sheet is traced at the scale where its calibration sit's skull matches B + F's (5.25 for that sheet), and the build check then runs at that scale.

### B's leg and neck band cuts

A sheet's cuts are its two gaps from the calibration sit. They are applied per pose by family:

| Family | Poses | Cut |
|---|---|---|
| Upright | sits, stands, the walk and pace, the trot, scratch, the moods' stills | Rows in the shank band, above the tan bands, as `variants.mjs` reads them. The ground is kept and what is above moves. Neck: rows between the head and the collar, only where the neck is near vertical. |
| Forelegs forward | the lie, chew, hold, nap, the bow's front | Columns of forearm behind the paws (the lie rule), as many columns as the legs gap is rows (ruled 2026-11-29 in the build: that is the lie round 2 showed and the owner picked; a leg-to-forearm ratio gave half of it). |
| Diagonal or tucked | the gallop, the pounce, the tug's pulls, the roll, the curl, the dream | No cut. A band cut on a slanted leg breaks it. The calibration sit already sets their size, and the build check catches a stocky sheet. |

The bands are hand-read once per pose on its trace, and recorded with the pose's marking spec.

## The landmark marking script

`model/r2/mark.mjs` becomes the rebuild's marker, kept local as today.

**Per pose it does these ops, in this order (as `mark.mjs` runs them):**
1. remaps (for example, an open mouth's `u` becomes `p`);
2. a tan wipe, where amber in the eye boxes becomes `e`;
3. the v52 muzzle, speckled, from the stripe foot F to the mouth corner M, with a black lip box. Facing left, it is mirrored, with the white ring round the nose as in v57;
4. socks `up2`, counted back from each paw, with tan bands;
5. keep-circles for the curl, then the speckled paws;
6. the white tail tip;
7. brow dots and the cheek streak, then any hand `put`s;
8. **glints;**
9. the edge-to-outline pass.

**How marks are placed** (the owner's lesson from round 2):
- Landmarks are read with three pictures side by side at the same cell size:
  - the trace's grid with a ruler;
  - Leonardo's own crop of the pose, resampled to that scale;
  - the nearest v64 frame of the same pose family.
- The marks are not read off the trace alone. The trace's own tan and white are not landmarks, and on a tilted or curled head the ear and the eye are easy to confuse.
- Each landmark in the spec carries a short comment saying which picture it was read from.
- The tool for this is a teen version of `look.mjs` / `crops.mjs` that writes the three-up picture per pose. It is the builder's to shape.

**Every batch's mock-up page shows the colour check before anything else:**
- 6× head crops for the stripe, brows, cheek, muzzle, eyes and glints;
- 4× leg crops for the socks and tan bands;
- the tail tip.

Each is shown beside the v64 frame of the same family. The owner signs off the batch on that page.

## Eyes: the palette and the glints

**Palette.** In `sprites/src/palette.txt`, `e` changes from #A8652A to #5C3318.
- Every hub and side frame is replaced, so the change reaches only new art.
- v64's grids have stray `e` cells outside the eyes (`happy-bow`, `happy-tug1–3`, `happy-pounce` and others), so it would not be a clean one-liner on today's frames.
- It lands in batch 1. Frames not yet rebuilt show darker strays on the branch, which nobody sees.

**Glints.**
- **Placement:** one `s` cell per open eye, on the pupil's top row, written by `mark.mjs` from a landmark per eye.
- **Frames with no glint:** closed eyes (blinks, the curl, naps, dreams).
- **Derived frames:** they carry their still's glint where the eye did not move. Where it did move, the derive script re-lays the eye block with its glint, as `moods-build.mjs` already lays clean eye blocks after a turn.

**The grey glint replaces v64's white `h` eye highlight.** No `h` stays in an eye.

**New tests**, covering each batch's frames as it lands and every frame by the end (my calls). An eye's amber splits into several groups on these small faces, and `s` is also coat shade, so the tests count rather than group:
- The test holds a list of each frame's open eyes (0, 1 or 2).
- The number of `s` cells touching an `e` cell equals that count.
- No `h` cell touches an `e` cell.
- A frame with no open eyes has no `e`.
- Eye amber is only in eyes: every `e` cell is within 2 cells of an `n` cell and above the collar's top row. This catches v64's strays in the coat.

## Registration: no jumps between frames

**Within an activity**, each v64 phase's rule carries over, re-pinned to the new frames:
- the walk, gallop and pace: the nose in one column through each cycle (an existing test);
- lying frames: the front paws' tip at one x, so lie ↔ nap does not slide him;
- the dream: the head where the nap's is;
- the roll: centred on the lie's body;
- breaths and wiggles: one pixel off their partner.

**Across activities (new, my call):** every upright frame, and the first frame of each activity, puts the collar's centre column at the `happy` still's collar column, ±2.
- Left-facing frames mirror it.
- Lying frames take the lie's rule, and the lie's collar is held to the still's ±4. Lying down moves him a little forward, which reads right.
- A frame that would leave the cell is moved back inside, and the builder notes it.
- This replaces "centre each body", which the round 2 mock-ups used. v64's frames were never centred.

**The check:** a flipbook per activity at 3× in the batch's mock-up page, each frame against its neighbours with a ghost outline, plus the Hub in motion.

## Anchors

Every value in `js/ziggy-frames.js` that describes a frame's geometry is re-read on the new frames:

| Anchor | How it is read |
|---|---|
| `HEAD` and `FRAME_HEAD` | The middle of the topmost row, rounded up, or by eye where the top row is the tail or an ear, as the comments there say. `FRAME_HEAD` holds every frame more than 4 px from its mood's still. |
| `SLEEP_TOP` | The top row of his head in each sleeping frame. |
| `FRAME_MOUTH` and `FRAME_KNOT` | The ball's or knot's centre at his mouth, read off each frame's mouth. |
| `FRAME_BALL`, `FRAME_TOY` and `TOY_REST` | Where the prop stands before, under or past his paws. The test's cap on `FRAME_BALL` (100 in v64) moves with the cell. |
| `FRAME_LIFT` | Kept per frame, re-checked against each new frame's top row (the lift tests). |

These follow from `HEAD` and the cell width with no change: the bubble's pointer, the bark stickers (`barkPlace`) and the z's (`ZEES` offsets from `SLEEP_TOP`).

## Props

The props sheet, ropes, rope, barks and z's are unchanged: same grids, same palette.

**Size against his smaller head (my reading, not measured).** The teen's head is smaller for his body than v64's, so the 16 px ball and the toy may read large at his mouth. Each prop batch's mock-up shows them at the mouth.

**If the owner wants them smaller:**
- the ball and toy are redrawn by `ball/balldraw.mjs` and `chew/propdraw.mjs` at a smaller size;
- `BALL_CENTRE`, `PROP_ANCHOR` and the sprite tests for props follow.

That is the owner's call in that batch, not part of this design.

## Tests that change on purpose

- **Sheet size:** 896 × 792 with 71 frames (`tests/ziggy-frames.test.js`). The side, props and barks sizes are unchanged.
- **The cell-size tests** of batch 0 (above).
- **"The approved happy frames keep their boxes"** (`tests/sprites.test.js`): the boxes are re-pinned to the new `happy`, `happy-talk` and `happy-ear`, once the owner approves batch 1.
- **"He sniffs with his mouth shut, and his scratching paw is white":** its rows 38–52 are v64's. They are re-read on the new frames.
- **"The side frames stand on the bottom row, and the sit fills the cell top to bottom":** kept, so the new side sit must fill 40 rows.
- **"He talks with the opposite mouth" and "the happy still has his tongue out":** kept (the owner's ruling above).
- **"Facing left, his nose is ringed in white":** kept. It is met by the mirrored muzzle op.
- **The anchor tests** (head points under him, z's inside the strip, ball and knot frames listed): kept, with new values.
- **New:** the eye tests above.

## Shipping

**The branch.** Work happens on `lanky-ziggy`, cut from `run-board`.
- Batch 0 lands first, then batches 1–7, each as its own commit or commits.
- After each batch: `node --test` passes, `node scripts/build-sprites.mjs` has rebuilt the sheets, and the owner has approved that batch's mock-up page.
- The branch is pushed to `origin` for safety, never to `main`, until the release.

**Each batch's mock-up page** (`.claude/mockups/model/rebuild/batch-N.html`, self-contained) has:
- the colour check;
- flipbooks of the batch's frames;
- its activities on a v64 Hub capture at 440 × 956 (`model/cap.html`), with the new dog beside today's.

**The release:**
- **Checks:**
  - `node --test`;
  - the Hub at 440 × 956 with no scroll;
  - every activity seen in the browser, using `rest/probe.sh` under virtual time for landing and holds;
  - the bark sweep (`bark-sweep.mjs`) and the z's;
  - Reduce Motion;
  - a narrow strip;
  - the wide layout;
  - the side dog on the empty Races list.
- **Then:**
  - merge to `run-board` (fast-forward if possible);
  - stamp the next version (`scripts/stamp-version.mjs`) with a changelog entry;
  - push `run-board`, then `run-board:main`.
- **After it is live:** the owner checks it on their iPhone. That check is theirs and has never been done for this model.

## Risks

- **Leonardo drifts per sheet.** Handled by the collar scale, the build check and the regenerate budget. A sheet that fails twice comes to the owner before any more credits are spent.
- **Derived frames on a smaller face.** The brow dots and cheek streak are a cell or two each. The "face tan ≥ 3" guard from round 2 runs on every frame with an open face, so a move that drops them fails.
- **The +8 padding of batch 0 is invisible**, but it moves every anchor. Its tests are the v64 anchor tests with +8, so a missed anchor fails.
- **Eye glints on 3-cell eyes** may read as a different gaze. Every batch shows 6× crops, and the owner can drop the far eye's glint (round 2's option) at any batch.

## Left to the builder

- The exact form of the three-up landmark tool, and where each batch's tools live under `.claude/mockups/model/rebuild/`.
- The `moods-build.mjs` moves for each mood on the teen, and which derived frames, if any, go on the moods sheet instead.
- The wording of each Leonardo prompt within the description above.
- Commit granularity within a batch, and the release's changelog wording.
