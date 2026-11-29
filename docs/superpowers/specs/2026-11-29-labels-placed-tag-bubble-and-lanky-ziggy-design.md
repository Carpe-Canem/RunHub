# Labels, the placed tag, a quieter bubble and a lankier Ziggy: design

Date: 2026-11-29. Status: approved by the owner on 2026-11-29.

## Intent

Seven changes the owner asked for on 2026-11-29, in their words (the seventh added later that day):

1. Hub page: change "NEXT START" to "NEXT RACE".
2. Hub page: change bottom switcher "HUB" to "HOME".
3. Hub page: Ziggy's text box background colour "needs to be more subtle. Offer ideas."
4. Races page: for finished races that were placed (award), "add tag similar to how 'record' appears".
5. Races: "Remove the racing ziggy animation".
6. Ziggy's appearance: "His colorations are good." The model changes: "He needs to be more lanky and have a longer tail. Offer ideas. Think outside the box. Be creative."
7. Ziggy's exclamations: "Revisit the exclamations that Ziggy makes. The added words should be more dog-centric, almost cartoony in nature."

The owner has not said why for each. My reading, not theirs: 1 and 2 are plainer words; 3 is the paper-white bubble shouting on a dark page; 6 is the sprite still reading stockier than the real dog, whose frame is narrow with long thin legs and a long tail.

## Goals

- Items 1, 2, 4 and 5 ship together as one small release.
- Items 3 and 6 are look decisions: the owner picks from about six rendered options at 440 × 956 (their iPhone 16 Pro Max), then asks for variants, before anything ships.
- Ziggy's colours, markings, palette and pixel style stay exactly as they are.

## Non-goals

- No change to the `#hub` address, the app's name "Run Hub", or the changelog's past entries.
- No new source of race placings: the tag uses the age-group place already read from the Strava description (`agePlace` in `js/race-rules.js`). Overall places and other awards are not parsed.
- No change to his moods or his activities, or to the facts his lines carry. Phase 4 changes only his exclamations (added 2026-11-29).

## Anti-goals

- **A plain bubble.** The owner chose the comic balloon on 2026-11-28 because the bubble "feels plain". Quieter must not mean plain: every option keeps the balloon shape and its pointer.
- **A recoloured Ziggy.** A new model that shifts his markings (more tan, more white on the muzzle) fails even if it is lankier.
- **A model that only works sitting.** He has 71 hub frames in very different shapes. An option is only real if it holds up sitting, walking, lying and curled.

## Constraints

- The repo is public: no photos, no personal data, mock-ups stay in `.claude/mockups/` (ignored).
- The connected Hub does not scroll at 440 × 956 today (stage 157 px, strip 88 px). Anything that makes Ziggy taller must be re-checked for this.
- The hub cell is 96 × 88. `happy` (the sit) fills rows 8 to 87 and columns 15 to 79. `happy-lie` and `worried-pace1` fill columns 0 to 95; `happy-run2` 8 to 94. So there is no spare height for the sit and no spare width for a longer tail on the low, long frames.
- Every frame's anchors live in `js/ziggy-frames.js` (head, mouth, lift, facing) and are tested; the sprite tests hold the outline to one colour and tan under 1.5%.
- Uploading the owner's photos to Leonardo was approved for one round on 2026-11-27. A new upload needs a new yes.

## Approaches

How to deliver the six:

- **One release.** Everything in v62. Rejected: the two look decisions need rounds of mock-ups, and the model rebuild is weeks of frames; the quick fixes would wait on them.
- **Three phases (my pick; shown to the owner on 2026-11-29, who raised no objection).** Quick fixes first, then the bubble, then the model. Each ships on its own. On 2026-11-29 the owner added a fourth, his exclamations (Phase 4); it does not depend on the model, and the owner chose on 2026-11-29 to run it before phase 3.
- **Model first.** Rejected: it is the longest and the riskiest, and nothing else depends on it.

## Phase 1: quick fixes (v62)

- **Next race.** `js/hub.js`: the section's label and `aria-label` read "Next race". Comments and test titles that say "Next start" follow.
- **Home.** `index.html`: the nav link reads "Home" (CSS upper-cases it on phones). The view's `aria-label` and the hidden heading in `js/hub.js` read "Home" too. My call: the names a screen reader hears should match the tab.
- **Placed tag.** A race with an age-group place of 1, 2 or 3 (the owner's answer, 2026-11-29: "Top 3 age group"; the same rule as the Hub's podium count) shows " · 2nd AG" after the date:
  - on Races rows, next to " · Record" (`row` in `js/races-view.js`);
  - on route tiles (`routeCard`), which today show no Record either. My call: tiles get the placed tag only if the line still fits; otherwise tiles stay as they are and that is said in the release note.
  - on "Same race, other years" rows (`others` in `js/race-view.js`).
  - Colour: `--led` amber, weight 700, so it reads apart from the green Record. My call.
  - A race with both shows " · Record · 1st AG". The meta line must still fit one row at 440 px, checked in the browser.
  - `ordinal()` moves from `js/race-view.js` to a shared module. The race page's own tag, "2nd in age group", stays as it is, for any place.
- **Racing Ziggy goes.** The strip under the race clock is removed: `finishStrip`, `dogFor`, `.finish`, `.fin-dog`, `.fin-post`, `zg-hop`. My call: the clock still counts up and a record still flashes green, timed as today (the `hop` phase stays as the flash's 600 ms, renamed if that reads better). `trot1` and `trot2` leave the side sheet, `SIDE.trot` leaves `js/ziggy.js`, and their tests go, so phase 3 never redraws them. The side dog's sit and nap stay.
- Done when: the tests pass, the four changes are seen in the browser at 440 × 956 and on the wide layout, and v62 is stamped with its changelog entry.

## Phase 2: the bubble's colour

Six options rendered on a real Hub capture, with a recommendation:

1. Night card: the Hub's panel colour, light text, thin edge.
2. Dimmed paper: the same cream, several steps darker.
3. Outline only: no fill, cream edge, light text.
4. Navy tint: deep blue-grey fill, white text.
5. Board: dark fill with amber text, like the clocks.
6. Bright, then quiet: paper while he types, fading to a quiet look after.

Carried by whichever is picked: the pointer (`.zs-tail` shares the fill), the highlight colour (`.zs-say .go`), the white bark stickers, the focus ring, and each mood's own shape. Thrilled keeps its amber burst unless the owner says otherwise. The contrast and one-row fit probes (`.claude/mockups/voice/look.sh`) are re-run on the pick.

Picked 2026-11-29: round 2's B, darker navy (fill #1B2E52, edge #8FA8D8), after round 1's navy tint. Thrilled keeps its amber burst. Ships as v63.

## Phase 3: Ziggy's model

Round 1 shows six directions, each on four shapes (sit, walk, lie, curled), each card saying what it costs:

1. Stretch in place: smaller head, thinner body, longer legs, same cell. Cheapest; least tail gain.
2. Bigger cell: truly longer legs and tail; the strip grows, so the no-scroll fit is re-checked.
3. Tail as its own layer: drawn by code like the rope, so it can be very long, sway, curl when curious and droop when worried. Each frame needs a tail anchor and its drawn tail removed.
4. Gangly teenager: a fresh Leonardo base (long neck, big paws, knobbly knees); all frames retraced.
5. Stands by default: sitting hides his legs, so standing becomes his resting pose. Combines with any other.
6. Jointed Ziggy: head, body, legs and tail as pieces put together by code, proportions tuned live.

Picked 2026-11-29: round 1's direction 4, the gangly teenager (a fresh Leonardo base: long neck, small head, slim chest, long thin legs, big paws, long whip tail). The round 1 trace sat in a 112 × 100 cell at 4.4 source px per cell. The cell size, his face (the v52 muzzle) and whether Leonardo can keep his build the same across sheets are for the variants round.

Colour patterns get their own review with the owner (asked 2026-11-29), and the owner signs them off before any rebuild batch starts. Their notes on round 1's teen:
- "too much white in the muzzle": the v52 rule stands (white only in front of the slanted edge from the foot of the stripe to the mouth corner, with a black cheek and lip line);
- "The whites of the paws come up a bit too high on the legs": the socks stay short, with a black leg, a thin tan band, then white low on the paw.

Each round shows the forehead stripe, brow dots, muzzle, bib, sock height, tan bands and tail tip beside today's v64 frames.

The owner shared two more photos on 2026-11-29 for this review. They are kept local only and never committed. Points to confirm with the owner:
- The muzzle's front reads grey-white and speckled rather than pure white.
- The front socks are shorter than the hind ones: white on the paw only, with a tan band at the wrist. The hind socks reach up toward the hock.
- The paws are speckled.
- The tail is long and thin, carried in a hook.

Round 2 was shown on 2026-11-29. It had a colour review, six variants of the teen (A as round 1, B milder, C more extreme, D bigger head, E hook tail, F today's cell) and a consistency test with a second Leonardo sheet.

The owner's colour notes from it, all fixed in the mock-up:
- the sitting tail needed a white tip;
- the sleeping pose's brow dots belong beside the stripe, over the closed eyes;
- the cheek streak sits low, about level with the mouth, as on v64.

Picked 2026-11-29: **B + F**, the milder build (legs and neck shorter than round 1's teen) in today's 96 × 88 cell. At 5.0 source px per cell the strip does not grow, so no fit re-check is needed. At that scale his sit is 73 cells tall against today's 80. Colours picked 2026-11-29:
- **Muzzle:** speckled, grey-white with dark flecks in front of the v52 edge.
- **Front socks:** "need to come up just a little bit" from short. Picked: two rows higher at 5.0 px per cell (`up2` in the mock-up's marking script), still with the thin tan band at the wrist.
- **Hind socks:** unchanged, reaching toward the hock.
- **Eyes:** "too brown", so darker. Picked: dark brown (#5C3318 for eye amber `e`) with a glint after today's, one cell at the top of each open pupil, in grey (`s`) rather than white so it reads small (the owner asked for a smaller glint, tried cream, then chose grey). The colour is a one-line palette change, so it reaches today's frames too; the new frames get the glint from the marking script.
- **Everything else:** as on the round 2 colour card, with the owner's three fixes (white tail tip, sleeping brows over the eyes, a low cheek streak).

The colour pattern is signed off.

Scale picked 2026-11-29: **4.7 source px per cell**, traced finer than 5.0 to bring his height back. His sit is 77 rows tall (today's is 80, and 5.0 gave 73). With B's cuts the lie is 95 wide in the 96 × 88 cell, the walk 92. 4.6 and coarser need an extra cut to fit the lie (4.6 reaches 79 rows), so 4.7 is the finest scale where B's own cuts still fit. Shown in the round 2 page's "Height" section.

The consistency test found that each Leonardo sheet drifts in size and build (the new sit came out about 13–15% smaller and 7–8% less leggy), and that the prompt alone does not hold his markings. So each sheet gets:
- a collar-matched scale;
- a build check against the sit;
- the landmark marking fix.

Then a variants round on the pick, then the rebuild in the batches the frames were first made in (stills, fidgets, walk and run, ball, chew and tug, rest, the side dog's sit and nap), then anchors, sprite tests and the fit check. Phase 3 gets its own design doc once the direction is picked.

## Phase 4: Ziggy's exclamations

The owner's words: "Revisit the exclamations that Ziggy makes. The added words should be more dog-centric, almost cartoony in nature."

What counts as an exclamation (my reading, to confirm with round 1): both places he exclaims.
- **The bark stickers** (v58): the pixel words at his mouth, by mood, in `BARKS` (`js/ziggy-says.js`) and the barks sheet (`js/ziggy-frames.js`). Today: happy woof, arf; thrilled yip, awoo, zoom; eager ruff, woof, bark; curious hmm, sniff, ooh; worried huff, mm; asleep none.
- **The added words in his lines**: the bits tacked on after the fact, such as "Wow!", "Good boy!", "Good human!", "Tail wags!", "Please?", "Hmm?" and "zzz". The facts themselves (distances, times, race names) do not change.

Cartoony and dog-centric means comic sound effects a dog would make, not people words: BORK, AROOO, BOOF, SNRF, BLEP, wag-wag, zoomies, sniff-sniff, grr (playful), hrmph, and the like. Round 1 shows about six sets, each mapped to every mood (asleep included), as the stickers and as full lines in the bubble, at 440 × 956. Sets might range from short punchy barks to stretched cartoon sounds (AROOOO!) to action words (*wag wag*, *zoomies!*) to lettering effects on the sticker itself (bigger letters, a shake, speed lines). Then a variants round on the pick.

Constraints:
- Every line still fits on one row of the 370 px text box with the longest name (`NAME_MAX` 28). `raceday` 1 has 16.3 px to spare today, so tags there must be short or none.
- The facts still read at a glance: an exclamation is never longer than the fact it follows.
- Stickers are pixel sprites in his style. A new word is a new frame on the barks sheet, with its width in `js/ziggy-frames.js`, and it must fit the strip in front of his mouth or behind his head at the strip's ends.
- No new moods. The sticker shows only with lines, as now.

Ships as its own version once picked, with the fit probe (`voice/look.sh` mode fit) and the bark sweep (`bark-sweep.mjs`) re-run.

## Left to the builder

- Where `ordinal()` lives, and the exact class name of the placed tag.
- Whether the `hop` phase keeps its name once nothing hops.
- The wording of the v62 changelog entry.
