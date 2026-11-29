# Ziggy's exclamations, set 55 "Big bark" (v64): plan

Spec: `docs/superpowers/specs/2026-11-29-labels-placed-tag-bubble-and-lanky-ziggy-design.md`, Phase 4. The owner's pick
(2026-11-29): set 55 in `.claude/mockups/exclaim/sets.mjs`, which is set 5 "Big bark" with WUF WUF! for BORK, and the
asleep line gets its rising ZZZ sticker (the v58 ruling "no barks for single lines" is lifted for the quiet line).

## What changes

1. **Wordings** (`js/ziggy-says.js`). Only the added words change; every fact is as it was.
   - quiet: "All quiet. Nap. Zzz." / "All quiet… ZZZ." / "All quiet. Wake me for a run." (unchanged)
   - fetching: "FETCH! Getting your runs from Strava!" / "Fetching your runs from Strava! WOOF!" /
     "WUF WUF! Fetching your runs from Strava!"
   - raceday: 1 and 2 unchanged; 3 "YIP! Today! …"
   - record: AWOO! / ZOOM! / WOOF!
   - soon: YIP! / WUF WUF!
   - weekover: WOOF! / (none) / WUF WUF!
   - latest: WOOF! / ZOOM! / AWOO!
   - weeklow: WOOF? / Mrr? / WUF WUF!
   - yearbehind: WOOF! / Hmm? / Whine…
   - norun: "No run yet today! WOOF? WOOF?" / "No run yet today. WUF WUF! Leash!" / "No run yet today! Shoes? WUF WUF!"
   - after: way 2 ends "HMM?"
   - totals: way 2 "WOOF!", way 3 (no podiums) "WUF WUF!"
   The strings come from `applySet(55, …)` run over today's lines, so the shipped text is exactly what the probe passed.
2. **Barks** (`BARKS`): happy woof (big), arf (hop); thrilled zoom (speed), yip (big); eager wuf (shake), ruff (speed);
   curious hmm (hop), sniff (rise); worried whine (droop), mm (droop); asleep zzz (rise). `pickBark` needs no change:
   a lone line already barks (the stage test "one" line), and asleep was silent only because its list was empty.
3. **Sheet** (`js/ziggy-frames.js`): barks cell 57 × 15, 4 columns, 12 frames (the eleven barks plus `wuf-b`, the
   shake's second frame), sheet 228 × 45. `BARK_SIZE` from the grids. A new `BARK_SHAKE = { wuf: 'wuf-b' }` names the
   second frame. Gone: awoo, bark, ooh, huff (and the old one-size woof, yip, zoom, ruff, hmm, sniff, mm grids).
4. **Grids** (`sprites/src/barks/*.txt`): written from `stickers.mjs`' `stickerGrid` for set 55, padded to the cell.
   Then `node scripts/build-sprites.mjs`.
5. **Stage and CSS**: `.zg-barks` 57 × 15. The shake: `showBark` sets `--bark-a`/`--bark-b` (the two frames'
   background positions) and the class `shake`; CSS swaps them on a loop only under `prefers-reduced-motion:
   no-preference`. With Reduce Motion the first frame stands still.
6. **Tests**: wordings, `BARKS` (asleep has zzz; every sheet frame is a bark or a shake's second frame), sheet size
   (228 × 45, 12 frames), `BARK_SIZE` per grid, the stage's asleep bark, `BARK_SHAKE` frames exist.
7. **Checks**: `voice/look.sh` mode fit (mi and km) and mode room at 440 × 956; `bark-sweep.mjs` with asleep and its
   z's; the real hub in the browser at 440 × 956 (each mood's sticker, the shake, Reduce Motion).
8. **Ship**: `node --test`, stamp v64 (`scripts/stamp-version.mjs`), changelog entry, push run-board and main.
