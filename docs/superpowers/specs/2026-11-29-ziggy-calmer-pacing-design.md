# Ziggy's calmer pacing: design

Date: 2026-11-29. Status: approved by the owner on 2026-11-29. A small change after v65.

## Intent

The owner's words: "give him longer downtimes between activities like toys, balls, etc. Sleeping or sitting should be his fallback, but be sure he's got the fidget animations going so he's not still. A play interaction should appear once in a while. Right now they occur too rapidly and it loses its charm."

Today every awake mood draws its next activity straight after the last, weighted so that play (ball, chew, tug) wins about 7 draws in 15.

## Decided

- **Two tiers for the awake moods (happy, thrilled, eager, curious).**
  - Calm: `settle` (new), `rest`, `potter` and `stroll`.
  - Play: `ball`, `chew`, `tug`, and `dash` (the gallop). Counting the dash as play is my call: it is the other high-energy one.
- **Play gap, picked by the owner ("about every 90 s"):**
  - After a play ends, there are at least 60 s of calm (`PLAY_GAP`).
  - Past that, each draw is play with a 1-in-3 chance (`PLAY_CHANCE`).
  - When the Hub opens he starts calm, and play is allowed after 30 s (`PLAY_FIRST`).
- **Calm weights:** settle 4, rest 3, potter 2, stroll 1, so sitting and lying are his fallback.
- **Play weights:** as today (ball 3, chew 2, tug 2), plus dash 1.
- **`settle`:** he stays where he is, on his mood's still, and fidgets.
  - The fidgets are his mood's beats, without wander.
  - It opens and ends on a beat. Between beats he holds still for 0.3 to 0.7 s, so, with a beat's own still ends, he is never still for over 1.5 s (the v57 rule).
  - It lasts about 8 to 11 s, within the usual 4 to 12 s.
- **Unchanged:**
  - Worried (mope, fret, pace) and asleep (doze).
  - An activity's 4 to 12 s length, and never the same activity twice running.
  - The checks' `activity` hook, which forces an activity.
  - His lines, the press, and Reduce Motion.

## How

**`js/ziggy-play.js`:**
- `PLAY` is the play names. `PLAY_GAP`, `PLAY_FIRST` and `PLAY_CHANCE` are as above.
- `pickActivity(mood, last, rnd, sincePlay = Infinity)` draws from the calm tier unless `sincePlay ≥ PLAY_GAP` and the chance comes up. A mood with no play draws as before.
- `planActivity` plans `settle`.

**`js/ziggy-stage.js`:**
- Remembers when the last play ended, as a clock time.
- On load, he counts as `PLAY_GAP − PLAY_FIRST` past a play.
- Passes `sincePlay` to the picker.

## Checks

- **Tests:**
  - no play while `sincePlay < PLAY_GAP`;
  - about 1 draw in 3 is play once past it;
  - every calm and play name is still reachable;
  - `settle` has poses only and no still over 1.5 s, and lasts 4 to 12 s.
- **Browser:** a probe run of several minutes, under virtual time, reports each play's start time and the gaps between them.

## Addendum, v67: his remarks move on by themselves

The owner asked on 2026-11-29 ("Does his remarks ever change on their own...?", then "Yes, auto-advance").
- **When:** a line stays up for `LINE_MS` (45 s, my call within the 30–60 s I offered). Then, at the end of the activity under way, he moves to the next line exactly as a press would, wrapping to the first.
- **Timer:** a press, an auto-advance or a fresh line restarts the 45 s.
- **When it doesn't happen:**
  - with only one line;
  - while the bubble has keyboard focus;
  - under Reduce Motion or in a hidden tab, where no activities run.
- **Measured:** over 5 virtual minutes the line changed every 48–56 s.
