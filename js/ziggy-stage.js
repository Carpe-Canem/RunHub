// Ziggy's stage at the foot of the hub: the bubble he speaks from, the strip he walks on, and the one timer that
// drives him. The rules (which line, how much is typed, where he stands) are pure functions of a small state; the
// rest of this file turns that state into nodes. Nothing here is stored: a reload starts from the first line.
import { h, motionOK } from './dom.js';
import {
  SHEETS, FRAME_MOUTH, FRAME_KNOT, PROP_MID, SLEEP_TOP, ZEES, anchorOf, shortFrom, shortFrame, framePos, sheetUrl, headAt, facesLeft, liftOf, barkPlace, BARK_SIZE, BARK_SHAKE,
} from './ziggy-frames.js';
import { sprite, setFrame } from './ziggy.js';
import { wordsFor, pickBark } from './ziggy-says.js';
import {
  TYPE_MS, FIDGETS, steps, typedCount, carryTyped, splitParts, lengthOf, keepLine, canFidget,
} from './ziggy-moves.js';
import {
  ACTIVITIES, BALL_ROUTINES, CHEW_ROUTINES, TUG_ROUTINES, REST_ROUTINES, ROPE_FAR, ROPE_FAR_H, PLAY, PLAY_GAP, PLAY_FIRST, pickActivity, planActivity, propPath, ropeSteps,
} from './ziggy-play.js';

const CELL = SHEETS.hub.cell[0];   // his width on the strip
const BARK_MS = 1600;             // how long a bark sticker stays up
// How much of a bark's BARK_MS is left when its line started at `started` (ms on the clock) and it is now `now`.
export const barkLeft = (started, now) => Math.max(0, BARK_MS - (now - started));
const TICK = 40;                   // ms between looks at the clock while a line types
const GRACE = 34;                  // ms a trip is given past its slide
const ROUTINES = [...BALL_ROUTINES, ...CHEW_ROUTINES, ...TUG_ROUTINES, ...REST_ROUTINES];
const KNOT_AT = anchorOf('knot');  // the knot's centre in its cell
const LINE_W = SHEETS.rope.cell[0];

// key: the line showing. i: its place in the list. typed, len: characters shown, and in the whole line.
// phase: 'typing', 'moving' (the mood's own movement), 'play' (a pose of an activity), 'wander' (a trip of one)
// or 'still' (Reduce Motion). x: his left edge on the strip in px, null until the strip has been measured.
// to: where a trip is taking him. flip: drawn mirrored, after a trip against the way his frames face, until the
// next line. act: the activity he is playing. turns: how many times each line key has been shown afresh; seed: a
// number per page load that starts them apart, so the first wording is not always the first one. Together they
// pick the wording (wordsFor(line, seed + turns[key])); a redraw that keeps the line keeps its wording.
// bark: the sticker this line shows when it starts (a frame of the barks sheet, or null), chosen when the line is shown
// afresh and kept by a redraw, so a redraw never repeats it; the page shows it for BARK_MS.
export const START = { key: null, i: 0, typed: 0, len: 0, phase: 'still', x: null, to: null, flip: false, act: null, turns: {}, seed: 0, bark: null };

// The wording of raw line i that state s says.
const voice = (s, lines, i) => wordsFor(lines[i], s.seed + (s.turns[lines[i].key] ?? 0));

// Where he stands once a trip is cut short: at its end.
const landed = (s) => (s.phase === 'wander' ? s.to : s.x);

// Line i from its first character. motion false (reduced motion): the whole line at once, and no movement.
function show(s, lines, i, motion, rnd) {
  const key = lines[i].key;
  const turned = { ...s, turns: { ...s.turns, [key]: (s.turns[key] ?? 0) + 1 } };
  const len = lengthOf(voice(turned, lines, i));
  return {
    ...turned, key, i, len, typed: motion ? 0 : len, phase: motion ? 'typing' : 'still', x: landed(s), to: null,
    flip: false, act: null, bark: pickBark(lines[i].mood, key, s.bark, rnd),
  };
}

// The hub redrew with these lines. The line he is on is kept wherever it now is in the list, and new words for
// it are swapped in under the typing; only a line that is gone sends him back to the first.
export function onLines(s, lines, motion, rnd = Math.random) {
  const { i, fresh } = keepLine(lines, s.key);
  if (fresh) return show(s, lines, i, motion, rnd);
  const len = lengthOf(voice(s, lines, i));
  if (!motion) return { ...s, i, len, typed: len, phase: 'still', x: landed(s), to: null, flip: false, act: null };
  return { ...s, i, len, typed: carryTyped(s.typed, s.phase !== 'typing', len) };
}

// Auto-advance (2026-11-29, the owner's ask): a line stays up LINE_MS, then he moves on to the next by himself, as a
// press would. It is checked between activities, so he never breaks off a play to talk. Not with one line, and not
// while the bubble has focus (someone may be reading it, or about to press it). Reduce Motion and a hidden tab run no
// activities, so they never auto-advance either.
export const LINE_MS = 45000;
export const lineDue = (shownAt, now, count, focused) => count > 1 && !focused && now - shownAt >= LINE_MS;

// A press on the bubble or the dog: the next line, the first after the last. With one line there is no next.
export function onPress(s, lines, motion, rnd = Math.random) {
  return lines.length > 1 ? show(s, lines, (s.i + 1) % lines.length, motion, rnd) : s;
}

let el = null;      // the stage: made on the first call, the same node ever after
let say; let on; let off; let tail; let strip; let dog; let pic; let layer; let ball; let knot; let line; let hang; let short;
let barkPic; let barkTimer = null;   // the bark sticker, and the timer that takes it down
let barkAt = null;   // when the line started whose bark is due (null: none due)
let taut; let ropePic; let zees; let trip = null; // the held rope, drawn on a canvas; the rope's picture; the trip under way
let lines = [];
let only = null;    // a fidget to make every beat (the checks' hook)
let activity = null; // an activity to play every time (the checks' hook)
let played = null;  // the last activity, so the next is another
let lineAt = 0;     // when the line showing appeared (a press or an auto-advance restarts it)
// When his last play ended, on the clock. He starts as if PLAY_GAP - PLAY_FIRST ms past one, so the first play comes
// no sooner than PLAY_FIRST after the hub opens (calmer pacing, 2026-11-29).
const calmStart = () => performance.now() - (PLAY_GAP - PLAY_FIRST);
let playEnd = calmStart();
let aim = null;     // the pointer's offset from his left edge: the head of the frame showing, fixed for a trip
let s = { ...START, seed: Math.floor(Math.random() * 6) };   // 6 covers both 2 and 3 wordings; once per load
let timer = null;   // the one timer
let t0 = 0;         // when the line would have started typing, to have got as far as it has
let shown = null;   // the frame he is showing
let playing = null; // the plaything out: 'ball', 'toy', 'rope-long' or 'rope-short' (on the strip or in his mouth)
let holding = null; // the same while it is in his mouth (inside his sprite, so it flips and lifts with him)
let heldFrame = 'ball-air';
let wide = null;    // the strip's width when last measured

const mood = () => lines[s.i].mood;   // a mood belongs to the line, not to a wording
const after = (ms, fn) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
const stop = () => { clearTimeout(timer); timer = null; };
const part = (p) => (p.tone ? h('b', { class: p.tone }, p.text) : p.text);
const room = () => Math.max(0, strip.clientWidth - CELL);

// The bubble: a button while there is another line to ask for, a plain box when there is one.
function bubble(pressable) {
  return pressable
    ? h('button', { type: 'button', class: 'zs-say', 'data-focus': 'hub-ziggy', onclick: press }, on, off, h('span', { class: 'vh' }, ' Next line'))
    : h('div', { class: 'zs-say' }, on, off);
}

function build() {
  on = h('span', { class: 'zs-on' });
  off = h('span', { class: 'zs-off' });
  say = bubble(false);
  tail = h('span', { class: 'zs-tail', 'aria-hidden': 'true' });
  pic = sprite('hub');
  dog = h('span', { class: 'zs-dog', onclick: press }, pic,
    [1, 2, 3].map(() => h('i', { class: 'zs-spark' })));
  // The z's over him while he sleeps (v57): pixel z's from the props sheet, placed by sleepZs().
  zees = ZEES.map(([name]) => { const z = sprite('props'); z.classList.add('zs-z'); setFrame(z, 'props', name); return z; });
  dog.append(...zees);
  // The ball plays in a layer of its own that clips at the strip's ends, so it can roll in and out of sight.
  ball = sprite('props');
  ball.classList.add('zs-ball');
  // The rope: a knot, the long line that runs off the strip, and the short rope (hung from a point in his mouth).
  knot = sprite('props');
  knot.classList.add('zs-ball');
  line = sprite('rope');
  line.classList.add('zs-line');
  short = sprite('ropes');
  short.classList.add('zs-ball');
  hang = h('span', { class: 'zs-hang' });
  // The bark sticker lies on the strip, not in his sprite, so it never turns or lifts with him.
  barkPic = sprite('barks');
  barkPic.classList.add('zs-bark');
  // The held long rope is drawn column by column from the rope's own picture, stepped to a far end that stays put.
  taut = h('canvas', { class: 'zs-taut', height: SHEETS.hub.cell[1] });
  ropePic = new Image();
  ropePic.src = sheetUrl('rope');
  layer = h('span', { class: 'zs-props' });
  strip = h('div', { class: 'zs-strip', 'aria-hidden': 'true' }, layer, dog, barkPic);
  el = h('div', { id: 'ziggyStage', class: 'zs', 'data-bark': '' }, say, tail, strip);
  // The strip is measured when it is first laid out, and again whenever its width changes.
  new ResizeObserver(fit).observe(strip);
  document.addEventListener('visibilitychange', seen);
}

// Everything the state decides, written to the page. The frame is not: whatever is moving him sets that.
function draw() {
  const line = voice(s, lines, s.i);
  Object.assign(el.dataset, { mood: line.mood, state: s.phase, line: s.key, typed: s.typed, activity: s.act || '', prop: holding ? 'held' : playing || '' });
  const { on: shown, off: hid } = splitParts(line.parts, s.typed);
  on.replaceChildren(...shown.map(part));
  off.replaceChildren(...hid.map(part));
  if (s.x === null) return;
  // The pointer is placed by the same number as the dog, in the same frame, so it is over him the whole way.
  const x = s.phase === 'wander' ? s.to : s.x;
  dog.style.left = `${x}px`;
  tail.style.left = `${x + (aim ?? headAt(line.mood, s.flip))}px`;
}

// Every frame he shows goes through here. Outside a trip the pointer follows his head at once; on a trip its
// offset was fixed when the trip began, so its slide is never started again.
// up: px more off the ground than the frame's own lift (a pounce's arc).
function frame(name, up = 0) {
  shown = name;
  setFrame(pic, 'hub', name);
  const lift = liftOf(name) + up;
  pic.style.transform = [s.flip ? 'scaleX(-1)' : '', lift ? `translateY(-${lift}px)` : ''].filter(Boolean).join(' ');
  if (holding) mouthProp(name);
  sleepZs(name);
  if (s.phase === 'wander') return;
  aim = headAt(name, s.flip);
  if (s.x !== null) tail.style.left = `${s.x + aim}px`;
}

const hold = () => frame(mood());

// The z's: shown while he sleeps (the asleep mood, or a nap or a dream in an awake one), over his head and away from
// his face, so they follow him as he lies down, rolls over and turns.
function sleepZs(name) {
  const on = (mood() === 'asleep' || /^happy-(nap|dream)/.test(name)) && Object.hasOwn(SLEEP_TOP, name);
  el.dataset.zz = on ? 'on' : '';
  if (!on) return;
  const away = facesLeft(name) !== s.flip ? 1 : -1;
  const x = headAt(name, s.flip);
  const top = SLEEP_TOP[name] - liftOf(name);
  // A z's picture starts a pixel into its cell (its outline): that pixel goes at the point.
  ZEES.forEach(([, w, dx, up], i) => Object.assign(zees[i].style, { left: `${x + away * dx - (away < 0 ? w : 0) - 1}px`, top: `${top - up - 1}px` }));
}

// The plaything in his mouth: placed in his cell, so his flip and lift carry it. The ball and the toy by their
// middle at FRAME_MOUTH; the rope by its knot at FRAME_KNOT (the long rope itself is on the strip: drawTaut).
function mouthProp(name) {
  if (holding === 'rope-long') {
    const [kx, ky] = FRAME_KNOT[name] ?? FRAME_KNOT['happy-tug1'];
    Object.assign(knot.style, { left: `${kx - KNOT_AT[0]}px`, top: `${ky - KNOT_AT[1]}px`, bottom: 'auto' });
    drawTaut(name);
    return;
  }
  if (holding === 'rope-short') {
    const [kx, ky] = FRAME_KNOT[name] ?? FRAME_KNOT['happy-carry'];
    Object.assign(hang.style, { left: `${kx}px`, top: `${ky}px` });
    return;
  }
  const [mx, my] = FRAME_MOUTH[name] ?? FRAME_MOUTH['happy-carry'];
  const [cx, cy] = PROP_MID[heldFrame];
  Object.assign(ball.style, { left: `${mx - cx}px`, top: `${my - cy}px`, bottom: 'auto' });
  setFrame(ball, 'props', heldFrame);
}

// The long rope in his mouth runs from the knot to a far end past the end of the strip he faces, in whole-pixel
// steps (ropeSteps), redrawn whenever his frame changes; on a trip, every 40 ms from where he is by then. It lies in
// the props layer, which clips at the strip's ends.
function drawTaut(name) {
  const [kx, ky] = FRAME_KNOT[name] ?? FRAME_KNOT['happy-tug1'];
  const k = trip ? Math.min(1, (performance.now() - trip.t0) / trip.ms) : 1;
  const x = trip ? trip.from + (trip.to - trip.from) * k : s.x;
  const w = strip.clientWidth;
  if (taut.width !== w) taut.width = w;
  const g = taut.getContext('2d');
  g.clearRect(0, 0, w, taut.height);
  if (!ropePic.complete || !ropePic.naturalWidth) { ropePic.onload = () => { if (holding === 'rope-long') drawTaut(shown); }; return; }
  const knotAt = [x + (s.flip ? CELL - 1 - kx : kx), ky - liftOf(name)];
  const far = [s.flip ? -ROPE_FAR : w + ROPE_FAR, SHEETS.hub.cell[1] - 1 - ROPE_FAR_H];
  ropeSteps(knotAt, far).forEach(([cx, cy], i) => {
    if (cx >= 0 && cx < w) g.drawImage(ropePic, 1 + (i % (LINE_W - 2)), 0, 1, 5, cx, cy - 2, 1, 5);
  });
}

// Where a prop frame's cell goes for its anchor to be at x, h px above the ground.
function anchored({ x, h: up, frame: f }) {
  const sheet = f.startsWith('short') ? 'ropes' : 'props';
  const [ax, ay] = anchorOf(f);
  const { x: fx, y: fy, h: ch } = framePos(sheet, f);
  return { left: `${x - ax}px`, bottom: `${up - (ch - 1 - ay)}px`, backgroundPosition: `${-fx}px ${-fy}px` };
}

// One animation along a prop path, ending where the path does (the place is also written to its style, so it stays
// there once the animation is over).
// dx, dy: px added to every place (the long rope's line, from its knot), keeping its own picture when bg is false.
function along(node, path, { dx = 0, dy = 0, bg = true } = {}) {
  const ms = Math.max(1, path.at(-1).t);
  const at = (pt) => {
    const { backgroundPosition, ...a } = anchored(pt);
    return { left: `${parseFloat(a.left) + dx}px`, bottom: `${parseFloat(a.bottom) + dy}px`, ...(bg ? { backgroundPosition } : {}) };
  };
  Object.assign(node.style, { top: 'auto', ...at(path.at(-1)) });
  if (path.length > 1) node.animate(path.map((pt) => ({ ...at(pt), offset: pt.t / ms, easing: 'steps(1, end)' })), { duration: ms });
}

// What the plaything does from the start of a step: into his mouth, or along a path on the strip.
function prop(p) {
  for (const n of [ball, knot, line, hang, short]) for (const a of n.getAnimations()) a.cancel();
  const kind = p.rope ? `rope-${p.rope}` : p.frame ? 'toy' : 'ball';
  if (kind !== 'ball' && kind !== 'toy') ball.remove();
  if (kind !== 'rope-long' || !p.held) taut.remove();
  if (kind !== 'rope-long') knot.remove();
  // Held, the long rope is drawn stepped (drawTaut), so its level line on the ground goes.
  if (kind !== 'rope-long' || p.held) line.remove();
  if (kind !== 'rope-short') { hang.remove(); short.remove(); }
  playing = kind;
  if (p.held) {
    holding = kind;
    heldFrame = p.frame ?? 'ball-air';
    if (kind === 'rope-long') { pic.append(knot); layer.append(taut); setFrame(knot, 'props', 'knot'); }
    else if (kind === 'rope-short') { hang.append(short); pic.append(hang); swingRope(p.swing ?? [[90, 1]]); }
    else pic.append(ball);
    mouthProp(shown);
    return;
  }
  holding = null;
  const path = propPath(p);
  if (kind === 'rope-long') {
    // The knot leads and the line trails off the strip behind it, the way he faces.
    layer.append(line, knot);
    setFrame(knot, 'props', 'knot');
    along(knot, path.map((pt) => ({ ...pt, frame: 'knot' })));
    const cellH = SHEETS.props.cell[1];
    along(line, path.map((pt) => ({ ...pt, frame: 'knot' })), { dx: p.faces < 0 ? KNOT_AT[0] - LINE_W + 1 : KNOT_AT[0], dy: cellH - 1 - KNOT_AT[1] - 2, bg: false });
    return;
  }
  const node = kind === 'rope-short' ? short : ball;
  Object.assign(node.style, { transform: '' });
  layer.append(node);
  along(node, path);
}

// The short rope in his mouth turns through its angles, [[deg, ms], ...], as one animation; its back knot stays
// on the point it hangs from.
function swingRope(swing) {
  const at = (deg) => {
    const [dx, dy] = shortFrom(deg);
    const { x: fx, y: fy } = framePos('ropes', shortFrame(deg));
    return { left: `${dx}px`, top: `${dy}px`, bottom: 'auto', backgroundPosition: `${-fx}px ${-fy}px` };
  };
  Object.assign(short.style, at(swing.at(-1)[0]));
  const ms = swing.reduce((n, [, t]) => n + t, 0);
  if (swing.length < 2) { Object.assign(short.style, at(swing[0][0])); return; }
  let t = 0;
  const frames = swing.map(([deg, d]) => { const k = { ...at(deg), offset: t / ms, easing: 'steps(1, end)' }; t += d; return k; });
  short.animate([...frames, { ...at(swing.at(-1)[0]), offset: 1 }], { duration: ms });
}

// The plaything goes: put away mid-play (he is interrupted) or between activities.
function putAway() {
  for (const n of [ball, knot, line, hang, short]) { for (const a of n.getAnimations()) a.cancel(); n.remove(); }
  taut.remove();
  holding = null;
  playing = null;
}

// May he play now? Not while the tab or the hub is out of sight, a line is typing, or motion is reduced.
const may = () => s.x !== null
  && canFidget({ hidden: document.hidden, onScreen: strip.clientWidth > 0, typing: s.phase === 'typing', motion: motionOK() });

// The strip's width is known, or has changed: he starts in the middle, and is never left off its end. When it
// has width again after being out of sight, and nothing is running, he picks up with a fresh activity.
function fit() {
  const was = wide;
  wide = strip.clientWidth;
  if (!wide || !lines.length) return;   // the hub is not the view on screen, or he has just been reset
  const r = room();
  s = { ...s, x: s.x === null ? Math.round(r / 2) : Math.min(s.x, r), to: s.to === null ? null : Math.min(s.to, r) };
  draw();
  // The line started before the strip had a width (the first call, or a reset while the hub was out of sight): its bark goes
  // up now, for what is left of its time.
  if (barkAt !== null && barkTimer === null) showBark();
  // The strip changed width under a plaything in play: its path was planned for the old one, so he starts afresh.
  if (playing && was !== null && was !== wide && timer !== null && s.phase !== 'typing') {
    stop(); land(true); next();
  } else if (timer === null && motionOK() && !document.hidden && s.phase !== 'typing') { land(true); next(); }
  // A sticker that is up moves with him, once he has been placed afresh.
  if (was !== wide && barkTimer !== null) placeBark();
}

// The line's bark goes up beside his face for BARK_MS, then comes down. A redraw never calls this: only a line shown afresh.
function showBark() {
  clearTimeout(barkTimer);
  barkTimer = null;
  if (!s.bark || barkAt === null) return;
  const left_ = barkLeft(barkAt, performance.now());
  if (!left_) { hideBark(); return; }
  // Not measured yet: barkAt stays, and fit() calls this again once the strip has a width.
  if (s.x === null || !strip.clientWidth) return;
  setFrame(barkPic, 'barks', s.bark);
  // A shaking bark (v64): its two frames, for the CSS to swap (only without Reduce Motion).
  const shake = BARK_SHAKE[s.bark];
  barkPic.classList.toggle('shake', !!shake);
  if (shake) {
    for (const [v, name] of [['--bark-a', s.bark], ['--bark-b', shake]]) {
      const { x, y } = framePos('barks', name);
      barkPic.style.setProperty(v, `-${x}px -${y}px`);
    }
  }
  placeBark();
  el.dataset.bark = s.bark;
  barkPic.classList.remove('pop');
  void barkPic.offsetWidth;
  barkPic.classList.add('pop');   // the pop is CSS, and only without Reduce Motion
  barkTimer = setTimeout(hideBark, left_);
}

// The sticker's place by where he is now: when it goes up, and again if the strip changes width while it is up.
function placeBark() {
  const { left, top } = barkPlace(s.bark, shown, s.flip, s.x, strip.clientWidth);
  Object.assign(barkPic.style, { left: `${left}px`, top: `${top}px`, width: `${BARK_SIZE[s.bark][0]}px` });
}

function hideBark() {
  clearTimeout(barkTimer);
  barkTimer = null;
  barkAt = null;
  if (el) el.dataset.bark = '';
  barkPic?.classList.remove('shake');
}

// He is interrupted (a new line, a press, a reset, Reduce Motion, the tab shown again): nothing slides, he stands
// where a trip would have taken him, and he faces the way he was drawn.
function land(keepBark = false) {
  trip = null;
  for (const moved of [dog, tail]) {
    moved.style.transition = '';
    // Taking the transition away does not stop a slide that is under way; cancelling it does.
    for (const a of moved.getAnimations()) a.cancel();
  }
  pic.style.transform = '';
  aim = null;
  if (!keepBark) hideBark();
  putAway();
  s = { ...s, flip: false, x: landed(s), to: null, phase: s.phase === 'wander' ? 'play' : s.phase };
}

// Reduce Motion: the mood's still, and nothing runs.
function still(keepBark = false) {
  stop();
  land(keepBark);
  s = { ...s, phase: 'still', act: null };
  hold();
  draw();
}

// The frame of a repeating sequence, ms into it.
function frameAt(seq, ms) {
  let left = ms % seq.reduce((n, [, t]) => n + t, 0);
  for (const [name, t] of seq) { if (left < t) return name; left -= t; }
  return seq[0][0];
}

// A line types by the clock, not by counting ticks, so a slow tab or a redraw cannot stall it or start it again.
function type() {
  const ms = performance.now() - t0;
  s = { ...s, typed: Math.min(s.len, Math.max(s.typed, typedCount(ms, s.len))) };
  if (s.typed >= s.len) {
    s = { ...s, phase: 'moving' };
    draw();
    pose(steps(mood(), 'mood'), next);
    return;
  }
  frame(frameAt(steps(mood(), 'talk'), ms));
  draw();
  after(TICK, type);
}

// The typing carries on from s.typed characters.
const typeOn = () => { t0 = performance.now() - ((s.typed + 0.5) / Math.max(1, s.len)) * TYPE_MS; };

// One run through a list of [frame, ms, up?], then done.
function pose(seq, done) {
  const at = (k) => {
    if (k >= seq.length) { done(); return; }
    frame(seq[k][0], seq[k][2] ?? 0);
    after(seq[k][1], () => at(k + 1));
  };
  at(0);
}

// The next activity, straight after the last. When he may not play (the tab or the hub is out of sight), the
// timer stops and nothing waits: seen(), fit() or the next ziggyStage() starts him again.
function next() {
  if (!may()) {
    if (motionOK()) stop();
    else still();
    return;
  }
  if (lineDue(lineAt, performance.now(), lines.length, document.activeElement === say)) {
    s = onPress(s, lines, true);
    begin();
    return;
  }
  const m = mood();
  const set = ACTIVITIES[m];
  const asked = activity ?? (only === 'wander' ? 'stroll' : null);
  if (PLAY.includes(played)) playEnd = performance.now();   // the play just ended: the calm gap starts now
  const name = asked !== null && Object.hasOwn(set, asked) ? asked : pickActivity(m, played, Math.random, performance.now() - playEnd);
  const beat = FIDGETS[m].includes(only) ? only : null;
  const routine = ROUTINES.includes(only) ? only : null;
  putAway();
  const plan = planActivity(m, name, { x: s.x, room: room(), beat, flip: s.flip, routine });
  played = name;
  s = { ...s, phase: 'play', act: name };
  draw();
  run(plan, 0);
}

// Step k of an activity's plan, then the rest of it, then the next activity.
function run(plan, k) {
  // At its end, or when he may no longer play, next() starts another or stops.
  if (k >= plan.length || !may()) { next(); return; }
  const step = plan[k];
  if (step.flip !== undefined) s = { ...s, flip: step.flip };
  if (step.prop) { prop(step.prop); draw(); }
  if (step.pose) pose(step.pose, () => run(plan, k + 1));
  else travel(step.travel, () => run(plan, k + 1));
}

// He trots to another spot. The dog and the pointer slide by one transition; the timer swaps his legs and ends
// the trip by the clock (a transition's own end is never heard if the view is hidden part-way).
function travel({ to: planned, ms, frames, frameMs, arc = 0, keep = false }, done) {
  const to = Math.round(Math.max(0, Math.min(planned, room())));
  const dx = to - s.x;
  // A trip of nothing: done at once, but a tug's shove (one frame) still takes its time, so the tug keeps its length.
  if (!dx) { if (keep) pose([[frames[0], ms]], done); else done(); return; }
  // keep: he goes without turning round (backing up in a tug).
  const flip = keep ? s.flip : (dx < 0) !== facesLeft(frames[0]);
  s = { ...s, flip, phase: 'wander', to };
  frame(frames[0]);
  // The pointer jumps to his head as it now faces, and only then slides with him.
  aim = headAt(frames[0], flip);
  tail.style.left = `${s.x + aim}px`;
  void tail.offsetWidth;
  const slide = `left ${ms}ms linear`;
  dog.style.transition = slide;
  tail.style.transition = slide;
  // Where he is along it, for a held rope's end (drawTaut).
  trip = { from: s.x, to, t0: performance.now(), ms };
  draw();
  const from = performance.now();
  const trot = () => {
    const t = performance.now() - from;
    // Two frames' grace, so the slide has drawn its last step before it is switched off.
    if (t >= ms + GRACE) {
      // Between steps only the slide goes: he keeps facing the way he went.
      dog.style.transition = '';
      tail.style.transition = '';
      trip = null;
      s = { ...s, phase: 'play', x: s.to, to: null };
      draw();
      done();
      return;
    }
    // A pounce goes up and comes down on the way.
    const k = Math.min(1, t / ms);
    frame(frames[Math.floor(t / frameMs) % frames.length], Math.round(4 * arc * k * (1 - k)));
    after(Math.min(frameMs - (t % frameMs), ms + GRACE - t), trot);
  };
  trot();
}

// A look's entrance (eager's bounce) is CSS, which runs again only once its selector has stopped matching; a line that
// cuts another's typing never stops matching, so the animation is taken off and put back. The bubble and the pointer
// are taken off and put back together, so they move as one.
function replayEntrance() {
  const parts = [say, tail];
  for (const n of parts) n.style.animation = 'none';
  void say.offsetWidth;
  for (const n of parts) n.style.animation = '';
}

// A line has just appeared: it types from its first character, or with reduced motion is simply there.
function begin() {
  stop();
  land();
  hold();
  draw();
  replayEntrance();
  barkAt = performance.now();
  lineAt = barkAt;
  showBark();
  if (s.phase !== 'typing') return;
  t0 = performance.now();
  type();
}

function press() {
  const next = onPress(s, lines, motionOK());
  if (next === s) return;
  s = next;
  begin();
}

// The tab was hidden or shown. Hidden: nothing runs. Shown again: a line still typing catches up; anything else
// lands where it was going and picks up with a fresh activity.
function seen() {
  if (document.hidden) { stop(); return; }
  if (!lines.length) return;
  if (!motionOK()) { still(); return; }
  if (s.phase === 'typing') type();
  else { land(); next(); }
}

// The demo was left, or this browser connected or disconnected: he starts again from the first line, in the middle.
export function resetZiggy() {
  if (!el) return;
  stop();
  land();
  s = { ...START, seed: s.seed, turns: s.turns, bark: s.bark };   // in memory only: his wording slots and last bark carry on
  lines = [];
  played = null;
  playEnd = calmStart();
  aim = null;
}

// lines: from ziggyLines(), never empty. opts.only: a fidget of the mood's set for every beat. opts.activity: an
// activity of the mood's set to play every time.
export function ziggyStage(newLines, opts) {
  if (!el) build();
  if (!newLines.length) return el;
  const motion = motionOK();
  const was = s;
  lines = newLines;
  only = (opts && opts.only) || null;
  activity = (opts && opts.activity) || null;
  s = onLines(s, lines, motion);
  const pressable = lines.length > 1;
  if (pressable !== (say.tagName === 'BUTTON')) {
    const focused = document.activeElement === say;
    const next = bubble(pressable);
    say.replaceWith(next);
    say = next;
    replayEntrance();   // a new bubble starts its entrance afresh, so the pointer must too
    if (focused) {
      // A plain box takes focus only when told it may; -1 adds no Tab stop.
      if (!pressable) say.setAttribute('tabindex', '-1');
      say.focus({ preventScroll: true });
    }
  }
  el.classList.toggle('zs-more', pressable);
  // After a reset the strip may not change width, so nothing else would place him.
  if (s.x === null) fit();
  if (s.key !== was.key) begin();
  else if (!motion) still(true);   // a redraw of the line he is on: its sticker stays for its time
  else {
    if (s.phase === 'typing' && (s.len !== was.len || s.typed !== was.typed)) typeOn();
    draw();
    // Motion came back, or the tab was hidden when he last stopped: activities start again.
    if (timer === null && !document.hidden) { if (s.phase === 'typing') type(); else { land(); next(); } }
  }
  return el;
}
