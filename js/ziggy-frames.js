// Where each of Ziggy's frames sits in his sprite sheets. Pure: the build script and the page both read it.
// A frame's index is its place in `frames`: column i % cols, row floor(i / cols).

export const SHEETS = {
  hub: {
    cell: [112, 88], cols: 8,
    frames: [
      'happy', 'happy-talk', 'happy-wag', 'happy-blink', 'happy-ear', 'happy-yawn', 'happy-shake1', 'happy-shake2',
      'happy-tilt', 'thrilled', 'thrilled-talk', 'thrilled-wag', 'thrilled-blink', 'thrilled-ear', 'eager', 'eager-talk',
      'eager-dip1', 'eager-blink', 'eager-ear', 'eager-tail', 'curious', 'curious-talk', 'curious-tilt', 'curious-blink',
      'curious-ear', 'worried', 'worried-talk', 'worried-low', 'worried-glance', 'asleep', 'asleep-breathe', 'asleep-ear',
      'asleep-paw', 'happy-sniff1', 'happy-sniff2', 'happy-look1', 'happy-look2', 'happy-scratch1', 'happy-scratch2',
      'happy-walk1', 'happy-walk2', 'happy-walk3', 'happy-walk4', 'happy-run1', 'happy-run2', 'happy-run3', 'happy-bow',
      'happy-pounce', 'happy-pin', 'happy-carry', 'happy-nudge1', 'happy-nudge2', 'happy-chew1', 'happy-chew2',
      'happy-hold', 'happy-tug1', 'happy-tug2', 'happy-tug3',
      // v57, rest: the lie and its blink, the flat nap and its breath, the dreaming paws, the roll onto his back and
      // its wiggle, and the worried head-low walk.
      'happy-lie', 'happy-lie-blink', 'happy-nap1', 'happy-nap2', 'happy-dream1', 'happy-dream2', 'happy-roll1',
      'happy-roll2', 'happy-roll3', 'worried-pace1', 'worried-pace2', 'worried-pace3', 'worried-pace4',
      // v68, eager stands on four paws and springs (the owner's pick A): the dip took the retired trot's place, the
      // deeper dip goes here.
      'eager-dip2',
    ],
  },
  side: { cell: [48, 40], cols: 2, frames: ['sit', 'nap'] },
  // The things he plays with, in colours of their own (the dog's palette is full).
  props: {
    cell: [16, 16], cols: 6, palette: 'props-palette.txt',
    // v57: the z's over him while he sleeps, small, medium and large, each drawn from the cell's top left.
    frames: ['ball-roll1', 'ball-roll2', 'ball-roll3', 'ball-roll4', 'ball-squash', 'ball-air', 'toy-flat', 'toy-up', 'knot',
      'zee-s', 'zee-m', 'zee-l'],
  },
  // The bark stickers (v58): his barks as pixel letters in white with his blue-grey outline, each drawn from the cell's
  // top left (BARK_SIZE says how much of the cell it fills). v64, Big bark: the letters do the shouting (big, speed
  // lines, a hop, a rise, a droop, and the shake, whose second frame is BARK_SHAKE's).
  barks: {
    cell: [57, 15], cols: 4, palette: 'props-palette.txt',
    frames: ['woof', 'arf', 'zoom', 'yip', 'wuf', 'wuf-b', 'ruff', 'hmm', 'sniff', 'whine', 'mm', 'zzz'],
  },
  // The long rope (v55): from the knot in his mouth to past the end of the strip, one piece so it is never scaled
  // or turned. Its knot end is on the left.
  rope: { cell: [1024, 5], cols: 1, palette: 'props-palette.txt', frames: ['rope'] },
  // The short rope with a knot at each end, turned clockwise by the angle in its name about the cell's centre.
  ropes: {
    cell: [48, 48], cols: 6, palette: 'props-palette.txt',
    frames: ['short0', 'short30', 'short60', 'short90', 'short120', 'short150'],
  },
};

function sheetOf(sheet) {
  if (!Object.hasOwn(SHEETS, sheet)) throw new Error(`no sprite sheet called "${sheet}"`);
  return SHEETS[sheet];
}

// { x, y, w, h } in sheet pixels.
export function framePos(sheet, name) {
  const { cell: [w, h], cols, frames } = sheetOf(sheet);
  const i = frames.indexOf(name);
  if (i < 0) throw new Error(`no frame called "${name}" in the ${sheet} sheet`);
  return { x: (i % cols) * w, y: Math.floor(i / cols) * h, w, h };
}

// { w, h }: cols cells wide, and a whole number of rows high (one row even when the sheet is empty).
export function sheetSize(sheet) {
  const { cell: [w, h], cols, frames } = sheetOf(sheet);
  return { w: cols * w, h: Math.max(1, Math.ceil(frames.length / cols)) * h };
}

// The sheet's address, with the same ?v= as this module so a new sheet is never served stale.
export function sheetUrl(sheet, base = import.meta.url) {
  sheetOf(sheet);
  const url = new URL(`../sprites/ziggy-${sheet}.png`, base);
  url.search = new URL(base).search;
  return url.href;
}

// For each mood's still, the x in the cell (px from its left) of the top of his head, read off the grid.
// The bubble's pointer aims there. Asleep is curled up, so its point is the blaze, not the top of his back.
// Re-read on the rebuilt stills (rebuild batch 1, 2026-11-29). v68: eager's new stand is read off the head (its top
// row, columns 72-79, also holds his tail's tip), which gives 76 again; his dips and wag keep the head's columns.
export const HEAD = { happy: 72, thrilled: 73, eager: 76, curious: 71, worried: 33, asleep: 41 };

// Frames whose head sits more than 4 px from their mood's still: the middle of the topmost row of the grid, rounded up
// (the same rule that gives the stills above). Every other frame uses its mood's HEAD.
export const FRAME_HEAD = {
  'happy-look1': 65, 'happy-look2': 61,
  // The walk and the gallop, re-read on the rebuilt frames (rebuild batch 3, 2026-11-29). All seven are listed, as the
  // gait test asks, though the walk's 76 is only 4 from HEAD.happy.
  'happy-walk1': 76, 'happy-walk2': 78, 'happy-walk3': 76, 'happy-walk4': 76,
  'happy-run1': 79, 'happy-run2': 79, 'happy-run3': 78,
  // The ball poses, re-read on the rebuilt frames (rebuild batch 4, 2026-11-29). Their top row is his tail or back, so
  // these are read off the head itself: over the face's columns, the topmost row there, its middle rounded up. The bow
  // (78) and the pounce (80, the top of his raised ear) are new entries. The pin's skull top is the outline over his
  // eyes on row 56, columns 75-79 (the rows above it there are his back's bulge, which ends at column 72), so 77. The
  // carry (74) is within 4 of HEAD.happy but stays listed, as its grid's top row is his tail. nudge2 is nudge1 moved 1 px
  // left (registered on his nose), so its crown is nudge1's less one.
  'happy-bow': 78, 'happy-pounce': 80, 'happy-pin': 77, 'happy-carry': 74, 'happy-nudge1': 79, 'happy-nudge2': 78,
  // The chew and tug poses, re-read on the rebuilt frames (rebuild batch 5, 2026-11-29), off the head as the ball poses
  // were. The hold (75) is within 4 of HEAD.happy and its top row is his head, but stays listed with its activity. The
  // pull-back (26) has his head pulled far back; the shake's top row (76) is his flying ear over his head.
  'happy-chew1': 81, 'happy-chew2': 81, 'happy-hold': 75, 'happy-tug1': 78, 'happy-tug2': 26, 'happy-tug3': 76,
  // The rest poses, re-read on the rebuilt frames (rebuild batch 6, 2026-11-29), off the head as the ball poses were:
  // for the lying frames over the columns from the collar's right edge on (roll1's from column 79: its raised forepaw
  // stands over the collar), for the worried pace over the 15 columns from his nose. The lie's top row is his head. The
  // lie (72) and the pace (29-30) are within 4 of their stills' HEAD but stay listed with their activities.
  'happy-lie': 72, 'happy-lie-blink': 72, 'happy-nap1': 82, 'happy-nap2': 82, 'happy-dream1': 82, 'happy-dream2': 82,
  'happy-roll1': 80, 'happy-roll2': 81, 'happy-roll3': 81,
  'worried-pace1': 29, 'worried-pace2': 30, 'worried-pace3': 30, 'worried-pace4': 29,
};

// The z's while he sleeps (v57, the owner's pick Z3): the top row of his head in the frames he sleeps in, so the z's
// start just over it whichever way he lies. The asleep frames all share the curl's (re-read on the rebuilt curl,
// batch 1: its top over his head, columns 22-50, is row 45, as before). The naps, dreams and rolls are re-read on the
// rebuilt frames (rebuild batch 6): the top row over the same head columns as FRAME_HEAD; he lies lower and flatter
// than v64, so the z's start lower. roll1's is its raised forepaw's top (the grid's top row), which stands over his
// head: from his skull's top (71) the small z sat on the paw.
export const SLEEP_TOP = {
  asleep: 45, 'asleep-breathe': 45, 'asleep-paw': 45, 'asleep-ear': 45,
  'happy-nap1': 62, 'happy-nap2': 62, 'happy-dream1': 61, 'happy-dream2': 61,
  'happy-roll1': 58, 'happy-roll2': 67, 'happy-roll3': 67,
};
// Each z: its frame, its width, and where its top left sits from his head's top: px away from his face, px up.
export const ZEES = [['zee-s', 5, 8, 12], ['zee-m', 7, 14, 22], ['zee-l', 9, 21, 34]];

// The ball (props sheet): its centre sits at this point of its 16 × 16 cell, and its bottom on the cell's last row.
// Rebuild batch 4 (the owner, 2026-11-29): the ball is 9 across (it was 13), the size Leonardo drew it at the teen's
// scale, so its rolling frames span columns 4-12 and rows 7-15.
export const BALL_CENTRE = [8, 11];
// The ball's diameter, px: a rolling frame is this many columns across (the sprite test measures it), and the roll's
// speed follows from it (js/ziggy-play.js ROLL_PX).
export const BALL_D = 9;

// Where the ball's centre is when it is in his mouth, in cell px: the carry pose's own ball, and for the walk and the
// gallop the same place under each frame's nose (rebuild batch 3: each frame's snout tip plus one offset per cycle,
// the gallop's carried from v64's, the walk's read by eye with the ball drawn under the teen's smaller jaw). Rebuild
// batch 4: the carry is the rebuilt frame's, Leonardo's ball with its top held under his upper jaw (row 36); with the
// 9-across ball every point is re-read so the ball hangs from the same top row as before (the walk and the gallop: 2
// px higher than the 13-across ball's centre). Only these frames may show him holding it.
export const FRAME_MOUTH = {
  'happy-carry': [84, 41],
  'happy-walk1': [84, 44], 'happy-walk2': [84, 45], 'happy-walk3': [84, 45], 'happy-walk4': [84, 44],
  'happy-run1': [83, 49], 'happy-run2': [83, 61], 'happy-run3': [83, 59],
  'happy-hold': [84, 49],   // lying with the toy across his mouth: the middle of Leonardo's bone (rebuild batch 5)
};

// The point of a held prop's frame that goes at his mouth (FRAME_MOUTH): the ball's middle, the toy's.
export const PROP_MID = { 'ball-air': BALL_CENTRE, 'toy-flat': [8, 12] };

// Where a prop's frame is anchored, in its own cell: the point put at a place on the strip (x, and h px above the
// ground) or at a point of his cell. The ball and the toy: their middle and their bottom row (so h 0 is on the
// ground); the knot and the short rope: their centre. Every ball frame is anchored as BALL_CENTRE's x.
const PROP_ANCHOR = { 'toy-flat': [8, 15], 'toy-up': [7, 15], knot: [8, 9] };
export const anchorOf = (frame) => PROP_ANCHOR[frame] ?? (frame.startsWith('short') ? [24, 24] : [BALL_CENTRE[0], 15]);

// Where the toy stands between his paws as he chews, as the x of its middle in cell px (v55). Rebuild batch 5: the
// toy is drawn under him, so it stands where its shaft clears his chest (Leonardo's bone middle is 90, his chest's front
// 89), and it is lifted onto his paws (js/ziggy-play.js TOY_LIFT).
export const FRAME_TOY = { 'happy-chew1': 92, 'happy-chew2': 92 };

// Where the rope's knot is when it is in his mouth (or, nudge1, at his nose on the ground): its centre in cell px.
// Only these frames may show him holding the rope (v55). The knot is unchanged by the smaller ball, so the walk's stay
// where the 13-across ball's centre was; rebuild batch 4 re-read the carry's the same way (the 13-across ball's centre
// with its top under his jaw) and nudge1's one past his nose's front, as v64's. Rebuild batch 5: the tugs' are the
// middle of Leonardo's rope where it is in his mouth (the knot he grips, under his muzzle).
export const FRAME_KNOT = {
  'happy-tug1': [86, 61], 'happy-tug2': [34, 44], 'happy-tug3': [83, 38], 'happy-carry': [84, 43], 'happy-nudge1': [93, 82],
  'happy-walk1': [84, 46], 'happy-walk2': [84, 47], 'happy-walk3': [84, 47], 'happy-walk4': [84, 46],   // the walk's 13-across ball point
};

// The short rope's knots are this far apart, centre to centre.
export const SHORT_LEN = 30;
// The short rope frame for an angle (0 to 150 in 30s, turned clockwise), and where its cell's top-left goes for its
// back knot to sit at a point: the rope then runs forward (0), down (90) or back under him (150).
export const shortFrame = (deg) => `short${deg}`;
export function shortFrom(deg) {
  const a = (deg * Math.PI) / 180;
  return [-Math.round(24 - (SHORT_LEN / 2) * Math.cos(a)), -Math.round(24 - (SHORT_LEN / 2) * Math.sin(a))];
}

// Where the ball lies on the ground in front of him, as the x of its centre in cell px: before his paws in the
// bow, under them in the pin, at his nose in the nudge. Rebuild batch 4: read off Leonardo's ball on each rebuilt frame,
// for the 9-across ball: its back edge where Leonardo's touched him (the bow: before his paws; the nudge: at his nose),
// the pin's centred between his paws; nudge2 one on from nudge1, as before.
export const FRAME_BALL = { 'happy-bow': 110, 'happy-pin': 81, 'happy-nudge1': 94, 'happy-nudge2': 95 };

// Frames drawn this many px above the ground (the grids all stand on the bottom row): in the gallop he leaves the
// ground as he gathers, tucks and (since rebuild batch 3) stretches, and his walk bobs on the passing steps. The owner's pick C, 2026-11-28. Rebuild batch 3
// (the owner, 2026-11-29): the tuck 8 and the full stretch 6, so his head stays near level through the new gallop.
export const FRAME_LIFT = { 'happy-walk2': 1, 'happy-walk4': 1, 'happy-run1': 2, 'happy-run2': 8, 'happy-run3': 6 };

export const liftOf = (frame) => FRAME_LIFT[frame] ?? 0;

// The x of the top of his head in a frame (px from the cell's left); mirrored when he is drawn flipped.
export function headAt(frame, flipped) {
  const x = FRAME_HEAD[frame] ?? HEAD[frame.split('-')[0]];
  return flipped ? SHEETS.hub.cell[0] - 1 - x : x;
}

// The worried and asleep frames are drawn facing left, the rest facing right.
export function facesLeft(frame) {
  return /^(worried|asleep)/.test(frame);
}

// Each bark's own size [w, h] in px (the rest of its cell is clear), so a sticker can be put against a place by its edge.
export const BARK_SIZE = {
  woof: [50, 14], arf: [25, 13], zoom: [45, 10], yip: [31, 14], wuf: [57, 11], 'wuf-b': [57, 11], ruff: [43, 10],
  hmm: [33, 13], sniff: [40, 15], whine: [35, 14], mm: [28, 14], zzz: [22, 14],
};

// A bark that shakes (v64): its second frame, the same size, swapped with the first on a loop by CSS (never with
// Reduce Motion, which keeps the first). Only a bark's first frame is ever picked.
export const BARK_SHAKE = { wuf: 'wuf-b' };

// A bark sticker's top left on the strip (v58): in front of his face, 22 px past his head point on the side he faces
// (the frame's own way, turned when he is drawn flipped), 4 px below the strip's top. Where that would leave the strip
// (width wide) it goes behind his head instead, 4 px clear of his edge. With room on neither side it is held on the strip.
// dogLeft: his left edge on the strip.
export function barkPlace(bark, frame, flipped, dogLeft, wide) {
  const [w] = BARK_SIZE[bark];
  const left = facesLeft(frame) !== flipped;
  const head = dogLeft + headAt(frame, flipped);
  let x = left ? head - 22 - w : head + 22;
  if (x < 0 || x + w > wide) x = left ? dogLeft + SHEETS.hub.cell[0] + 4 : dogLeft - w - 4;
  return { left: Math.max(0, Math.min(x, wide - w)), top: 4 };
}
