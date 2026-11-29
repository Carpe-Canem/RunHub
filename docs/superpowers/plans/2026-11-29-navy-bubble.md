# Navy bubble (v63) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ziggy's speech bubble turns from paper white to a darker navy (round 2's B, "darker fill") and ships as v63.

**Architecture:** CSS only: eight lines of `styles.css` change colour, plus their comments. The balloon's boxes, the stage script and every wording stay as they are. Plain triangles and stacked circles cannot take an edge, so the pointer, the curious cloud and the worried outline are inline SVG data URIs (the CSP's `img-src data:` already allows them).

**Tech Stack:** Plain CSS and ES modules, `node --test`, `scripts/stamp-version.mjs`.

**Spec:** `docs/superpowers/specs/2026-11-29-labels-placed-tag-bubble-and-lanky-ziggy-design.md`, "Phase 2".

**The owner's pick (2026-11-29):** "Go with B, the darker fill". Round 1 showed six colours and round 2 six variants of navy tint.

## Global Constraints

- Every mood keeps the comic balloon and its pointer: "Quieter must not mean plain".
- Fill `#1B2E52`, edge `#8FA8D8` 2px, text `#FFFFFF`, highlight `#6BF0BE`, drop `0 3px 0 #04070D`. Worried: fill `#222C42`, edge `#8D9EC0`.
- Unchanged: thrilled's amber burst, asleep's dashed bubble, eager's `4px 4px 0 #35A5EA`, the white bark stickers, the amber focus ring and its offsets (9px; 8px curious and asleep).
- No box metric changes: padding `9px 17px`, 2px border, every pointer takes 13px of height. Text box 370px, stage 157px, no scroll at 440 × 956.
- No new words, moods, activities or sprites. No change to Ziggy's colours.
- The repo is public: mock-ups stay in `.claude/mockups/` (ignored).
- Version 63, or the next unused one if 63 is taken by then (check `git log` and `CHANGES`).

## Known and accepted

The curious cloud's two side bulges touch the SVG's edges, so about half of their 2px stroke is clipped (a faint flat spot at each end). It is in the capture the owner picked from (`r2-4b.png`); leave it unless they raise it.

## Review Focus

1. **The pointer at the bubble's ends.** Only the flipped and unflipped `happy-roll1` to `happy-roll3` frames reach past the usual range, and only with Ziggy at an end of the strip: the pointer then comes within 11px of the bubble's left end or 6px of its right. Compared with v62 on 2026-11-29 (`.claude/mockups/bubble/ends.html?view=ends`): at the right end it joins in all shapes; at the happy left end the navy edge shows a very small spur where the rounded corner runs into the pointer, which v62's flat fill hid; a worried pointer forced to 15px floats below the wave, in v62 too (no worried frame was found to reach it). A reasonable person accepts a mark that small; anything larger than in those crops is a bug (Task 2, step 4).
2. **iPhone Safari drawing the stretched SVGs.** The cloud and wave stretch with `preserveAspectRatio="none"`. Expect even 2px edges and whole scallops. Only the owner's phone can show this (Task 2, step 6).
3. **The wide layout**: checked on the candidate on 2026-11-29 at 1200 wide (`ends.html?view=wide`). The bubble is 464px there, so the cloud and wave stretch only 1.14 times; the scallops stay round and the pointer joins. Check again on the real stylesheet (Task 2, step 4).
4. **A mood change on one node** (asleep or thrilled back to happy, worried to eager): nothing of the last mood's trim stays (Task 2, steps 3 and 4: the `extra` and `room` modes walk all six on one stage, and step 4 looks at them).
5. **A stale cached stylesheet** in the home-screen app: the new `?v=63` makes it load fresh (`tests/versions.test.js` holds the stamp).

---

### Task 1: the navy bubble

**Files:**
- Create: `tests/bubble.test.js`
- Modify: `styles.css` (the `.zs-say`, `.zs-tail`, curious and worried rules, about lines 229 to 289)
- Modify: the spec, "Phase 2" (record the pick)

**Interfaces:**
- Consumes: nothing.
- Produces: the final `styles.css` that Task 2 stamps and probes.

- [ ] **Step 1: Write the failing test**, `tests/bubble.test.js`:

```js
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
const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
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
```

- [ ] **Step 2: Run it.** `node --test tests/bubble.test.js`. Expected: both tests fail on the paper colours.

- [ ] **Step 3: Replace these eight lines of `styles.css`.** Each replaces the one line that starts with the same selector. They are the lines that were probed (on this machine they are also in `.claude/mockups/bubble/ship-lines.css`; `node .claude/mockups/bubble/ship.mjs` rebuilds them from the unchanged v62 file).

```css
.zs-say { position: relative; isolation: isolate; display: block; width: 100%; min-height: 44px; margin: 0; padding: 9px 17px; font: 500 14px/1.4 var(--f); text-align: left; overflow-wrap: anywhere; color: #FFFFFF; background: #1B2E52; border: 2px solid #8FA8D8; border-radius: 22px; box-shadow: 0 3px 0 #04070D; }
.zs-say .go { color: #6BF0BE; }
.zs-tail { position: relative; z-index: 1; display: block; width: 14px; height: 10px; margin: -2px 0 5px -4px; background: url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2014%2010%22%3E%3Cpath%20d%3D%22M0%200H14L2.1%2010Z%22%20fill%3D%22%231B2E52%22%2F%3E%3Cpath%20d%3D%22M.9%200L2.4%208.8L13%200%22%20fill%3D%22none%22%20stroke%3D%22%238FA8D8%22%20stroke-width%3D%222%22%2F%3E%3C%2Fsvg%3E") 0 0 / 100% 100% no-repeat; }
.zs[data-mood="curious"] .zs-say { background: none; border-color: transparent; box-shadow: none; }
.zs[data-mood="curious"] .zs-say::before { content: ""; position: absolute; inset: -5px 4px; z-index: -1; background: url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20396%2048%22%20preserveAspectRatio%3D%22none%22%3E%3Cpath%20d%3D%22M6%2010%20A9.14%208.5%200%200%201%2024.29%2010%20A9.14%208.5%200%200%201%2042.57%2010%20A9.14%208.5%200%200%201%2060.86%2010%20A9.14%208.5%200%200%201%2079.14%2010%20A9.14%208.5%200%200%201%2097.43%2010%20A9.14%208.5%200%200%201%20115.71%2010%20A9.14%208.5%200%200%201%20134.00%2010%20A9.14%208.5%200%200%201%20152.29%2010%20A9.14%208.5%200%200%201%20170.57%2010%20A9.14%208.5%200%200%201%20188.86%2010%20A9.14%208.5%200%200%201%20207.14%2010%20A9.14%208.5%200%200%201%20225.43%2010%20A9.14%208.5%200%200%201%20243.71%2010%20A9.14%208.5%200%200%201%20262.00%2010%20A9.14%208.5%200%200%201%20280.29%2010%20A9.14%208.5%200%200%201%20298.57%2010%20A9.14%208.5%200%200%201%20316.86%2010%20A9.14%208.5%200%200%201%20335.14%2010%20A9.14%208.5%200%200%201%20353.43%2010%20A9.14%208.5%200%200%201%20371.71%2010%20A9.14%208.5%200%200%201%20390.00%2010%20C398%2014%20398%2034%20390%2038%20A9.14%208.5%200%200%201%20371.71%2038%20A9.14%208.5%200%200%201%20353.43%2038%20A9.14%208.5%200%200%201%20335.14%2038%20A9.14%208.5%200%200%201%20316.86%2038%20A9.14%208.5%200%200%201%20298.57%2038%20A9.14%208.5%200%200%201%20280.29%2038%20A9.14%208.5%200%200%201%20262.00%2038%20A9.14%208.5%200%200%201%20243.71%2038%20A9.14%208.5%200%200%201%20225.43%2038%20A9.14%208.5%200%200%201%20207.14%2038%20A9.14%208.5%200%200%201%20188.86%2038%20A9.14%208.5%200%200%201%20170.57%2038%20A9.14%208.5%200%200%201%20152.29%2038%20A9.14%208.5%200%200%201%20134.00%2038%20A9.14%208.5%200%200%201%20115.71%2038%20A9.14%208.5%200%200%201%2097.43%2038%20A9.14%208.5%200%200%201%2079.14%2038%20A9.14%208.5%200%200%201%2060.86%2038%20A9.14%208.5%200%200%201%2042.57%2038%20A9.14%208.5%200%200%201%2024.29%2038%20A9.14%208.5%200%200%201%206.00%2038%20C-2%2034%20-2%2014%206%2010%20Z%22%20fill%3D%22%231B2E52%22%20stroke%3D%22%238FA8D8%22%20stroke-width%3D%222%22%20stroke-linejoin%3D%22round%22%20vector-effect%3D%22non-scaling-stroke%22%2F%3E%3C%2Fsvg%3E") 0 0 / 100% 100% no-repeat; }
.zs[data-mood="curious"] .zs-tail { margin: 2px 0 -1px -6px; width: 12px; height: 12px; background: radial-gradient(circle at 4px 3px, #1B2E52 .9px, #8FA8D8 1.3px 2.4px, transparent 2.8px), radial-gradient(circle at 9px 10px, #8FA8D8 1.3px, transparent 1.8px); }
.zs[data-mood="worried"] .zs-say { background: url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20408%2044%22%20preserveAspectRatio%3D%22none%22%3E%3Cpath%20d%3D%22M6%203%20Q%2040%200%2074%203%20T%20142%203%20T%20210%203%20T%20278%203%20T%20346%203%20T%20402%204%20Q%20406%2012%20404%2022%20T%20403%2040%20Q%20370%2044%20336%2041%20T%20268%2041%20T%20200%2041%20T%20132%2041%20T%2064%2041%20T%205%2040%20Q%202%2030%204%2022%20T%206%203%20Z%22%20fill%3D%22%23222C42%22%20stroke%3D%22%238D9EC0%22%20stroke-width%3D%222%22%20vector-effect%3D%22non-scaling-stroke%22%2F%3E%3C%2Fsvg%3E") 0 0 / 100% 100% no-repeat; border: 0; border-radius: 0; box-shadow: none; }
.zs[data-mood="worried"] .zs-tail { background: url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2014%2010%22%3E%3Cpath%20d%3D%22M0%200H14L2.1%2010Z%22%20fill%3D%22%23222C42%22%2F%3E%3Cpath%20d%3D%22M.9%200L2.4%208.8L13%200%22%20fill%3D%22none%22%20stroke%3D%22%238D9EC0%22%20stroke-width%3D%222%22%2F%3E%3C%2Fsvg%3E") 0 0 / 100% 100% no-repeat; }
```

- [ ] **Step 4: Rewrite the comments that now say paper.** Keep their other sentences.
  - Above `.zs-say`: `The bubble (v63, the owner's pick: round 2's darker navy): a comic balloon with white text, a 2 px blue edge and a mint highlight, its own shape per mood (below). The default is happy's round pill with a near-black drop shadow. Trims are on ::before behind the words, so the focus ring is never cut off.`
  - Above `.zs-tail`, add: `It is drawn as a picture so it can have the edge: its fill covers the bubble's own edge, and the balloon stays one shape.`
  - Curious: add `One outlined path, since stacked circles cannot take an edge.`
  - Worried: `Worried: a hand-drawn wavy edge, on a greyer navy.`
  - Asleep: change `With no paper behind it` to `With no fill behind it`.

- [ ] **Step 5: Run `npm test`.** Expected: all pass (452 before this task, 454 after).

- [ ] **Step 6: Record the pick** at the end of the spec's "Phase 2" section: `Picked 2026-11-29: round 2's B, darker navy (fill #1B2E52, edge #8FA8D8), after round 1's navy tint. Thrilled keeps its amber burst. Ships as v63.`

- [ ] **Step 7: Commit** `styles.css`, the test, the spec and this plan: `git commit -m "Ziggy's bubble turns a quieter navy"`. Do not push yet: a push at `?v=62` would leave cached styles on the live site.

### Task 2: v63, the checks and the push

**Files:**
- Modify: `js/version.js` (new top entry in `CHANGES`), `index.html` (by the stamp script)

**Interfaces:**
- Consumes: Task 1's `styles.css`.
- Produces: v63 on `run-board` and `main`.

- [ ] **Step 1: Add the changelog entry**, with the day's date:
  `{ v: '63', date: '<YYYY-MM-DD>', items: ['Ziggy\'s bubble is now a dark navy, so it sits back into the page.'] },`

- [ ] **Step 2: Stamp.** `node scripts/stamp-version.mjs 63`, then `npm test`. Expected: all pass.

- [ ] **Step 3: Probe the real stylesheet.** Start launch config `dashboard-nostore-8098` and keep it running. Delete any old `.claude/mockups/reports/v63-*.json`. From `.claude/mockups/voice`, in Bash:

```bash
for m in fit room extra; do HOST=127.0.0.1 sh look.sh v63-$m "u=mock.html&mode=$m" "" >/dev/null; done
HOST=127.0.0.1 sh look.sh v63-rm "u=mock.html&mode=rm" "" --force-prefers-reduced-motion >/dev/null
```

Read `.claude/mockups/reports/v63-*.json` (a missing one means the server was not running). Expected, as measured on the candidate on 2026-11-29:
  - fit: 50 ways, every `rows` 1, every `h` 44, least `slack` 16.3 (`raceday` 1), `sw` 440, `sh` 956, stage height 157, Manrope loaded.
  - contrast (text / highlight): happy, eager, curious 13.47 / 9.51; worried 13.94 / 9.84; thrilled 10.53 / 10.53; asleep 6.82 / 9.85.
  - room: `ringToDogBox` 2 (curious, asleep 3), `ringAboveStage` 1 (2), `stageH` 157; every eager bounce with both parts has `apart` 0.
  - extra: each mood's `button` text top 12.2.
  - rm: every look has `state` still and no animations.

`voice/look-probe.html` and `voice/look-drive.js` already hold the `&css=` option and the reader for an SVG cloud (added 2026-11-29).

- [ ] **Step 4: Look at it.** In the shown Browser pane, `http://127.0.0.1:8098/mock.html` at 440 × 956 (never `index.html` on 127.0.0.1: that origin holds a fake token). `mock.html`'s own markup still says "Hub" in the nav; that is not a bug in v63. Check:
  - Drive each mood with `(await import('./js/ziggy-stage.js')).ziggyStage([...])`, as `.claude/mockups/bubble/frame.js` does, and compare with `.claude/mockups/bubble/r2-4b.png`.
  - Pointer ends: shoot `.claude/mockups/bubble/ends.html?view=ends` in headless Edge at 1100 × 1160, scale 2. It compares v62 with `styles-v63.css`; after Task 1 `styles.css` is itself navy, so every "v62" tile is the shipped file. Pass: no worse than Review Focus 1 describes, and the same as `.claude/mockups/bubble/v63-ends.png`. If it looks worse, stop and show the owner a crop before changing anything.
  - The wide layout (1200 wide): every mood's shape reads, and the pointer joins. Reset with `resize_window` preset desktop afterwards.
  - `index.html?demo` on `localhost:8098` loads with no console errors.

- [ ] **Step 5: Commit and push.** `git commit -m "v63"`, then `git push origin run-board`, then `git push origin run-board:main` (the owner's standing rule; if it is not a fast-forward, stop and ask). Check that `https://carpe-canem.github.io/RunHub/` shows v63.

- [ ] **Step 6: Report and record.** Ask the owner to look on the iPhone: the scallops, the wavy edge, the 2px edges, and the pointer when he is at the screen's edge. Update the memories `bubble-colour-round-1` (shipped, commit) and `ziggy-bubble-voice` (look C's colours are now navy), and their lines in `MEMORY.md`.
