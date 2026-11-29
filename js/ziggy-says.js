// What Ziggy says: every rule that holds gives one line {key, mood, ways}, in the order he says them. ways: one to
// three wordings of the line, each a list of parts; the stage picks which one is said (see wordsFor).
// Pure: no DOM. A part is {text} or {text, tone: 'go'}.
import { DAY, dayOf, fmt0, fmt1, plural } from './core.js';
import { fmtTime } from './races-model.js';
import { isoDay } from './upcoming.js';
import { overBy, yearDiff, timeText } from './hub-model.js';
import { graphemes } from './ziggy-moves.js';

const NAME_MAX = 28;
// The most graphemes any wording may take with the worst inputs: one row of the bubble (tested, with the stage's look).
export const WORDINGS_CAP = 52;

const t = (text, tone) => (tone ? { text, tone } : { text });
// Each way is a list of parts (strings or t(text, tone)).
const line = (key, mood, ...ways) => ({ key, mood, ways: ways.map((way) => way.map((p) => (typeof p === 'string' ? t(p) : p))) });

// The wording turn n says: the line in the shape lengthOf and splitParts take.
export const wordsFor = (l, n) => ({ key: l.key, mood: l.mood, parts: l.ways[n % l.ways.length] });
// One decimal, without a trailing ".0": "5 miles", "22.4 miles".
const dist = (x) => fmt1(x).replace(/\.0$/, '');
// Cut by whole character, so the cut never splits one in two.
const shortName = (n) => {
  const chars = graphemes(n);
  return chars.length > NAME_MAX ? `${chars.slice(0, NAME_MAX).join('').trimEnd()}…` : n;
};
// The "!" that ends a line after a name; none when the name already ends in . ! ? or the cut ellipsis.
const bang = (text) => (/[.!?…]$/.test(text) ? '' : '!');

// Whole days from one YYYY-MM-DD to another.
const daysFrom = (from, to) => dayOf(to) - dayOf(from);

// mi: from miles(), null while the runs load, false when working it out threw. stats: from hubStats(), null
// while the race history loads, false when it failed. up: the upcoming rows, or null when reading them threw.
// sync: {running, runsLoaded}.
export function ziggyLines({ mi, stats, up, sync, now, locale }) {
  const quiet = [line('quiet', 'asleep', ['All quiet. Nap. Zzz.'], ['All quiet… ZZZ.'], ['All quiet. Wake me for a run.'])];
  if (mi === false && stats === false) return quiet;
  const out = [];
  const add = (...args) => out.push(line(...args));
  const today = isoDay(now);
  const unit = mi && mi.unit === 'km' ? 'km' : 'miles';
  const [next, second] = up || [];
  const away = next ? daysFrom(today, next.date) : NaN;
  const last = stats && stats.latest ? stats.latest[0] : null;
  const age = last ? daysFrom(last.date, today) : NaN;
  // A race with no name is called what the hub calls it.
  const nextName = next ? shortName(next.n || 'Your next race') : '';
  const lastName = last ? shortName(last.n || 'A race') : '';
  const isRecord = !!(last && last.record && last.t > 0 && age >= 0 && age <= 14);
  const over = mi ? overBy(mi) : 0;
  const diff = mi ? yearDiff(mi) : null;
  // The last two days of the week with under 60% of the usual run.
  const weekLow = !!mi && mi.dow >= 5 && mi.weekAvg > 0 && mi.week < 0.6 * mi.weekAvg;

  if (sync.running && !sync.runsLoaded && mi !== false) {
    add('fetching', 'eager', ['FETCH! Getting your runs from Strava!'], ['Fetching your runs from Strava! WOOF!'],
      ['WUF WUF! Fetching your runs from Strava!']);
  }
  if (away === 0) {
    const time = timeText(next, locale);
    const end = time ? '' : bang(nextName);
    const at = time ? `${nextName} at ${time}!` : `${nextName}${end}`;
    const comma = time ? `${nextName}, ${time}!` : `${nextName}${end}`;
    add('raceday', 'thrilled', [`Race day! ${at}`], [`Race day!! ${comma}`], [`YIP! Today! ${comma}`]);
  }
  if (isRecord) {
    const rt = t(`${fmtTime(last.t)}!`, 'go');
    add('record', 'thrilled', [rt, ` New ${last.cls} record! AWOO!`], [rt, ` Your best ${last.cls} ever! ZOOM!`],
      [rt, ` A ${last.cls} record! WOOF!`]);
  }
  if (away >= 1 && away <= 7) {
    const weekday = new Date(dayOf(next.date) * DAY).toLocaleDateString(locale, { weekday: 'long', timeZone: 'UTC' });
    add('soon', 'eager', [`${nextName} is on ${weekday}! YIP!`], [`${nextName}: ${weekday}! WUF WUF!`]);
  }
  if (over > 0) {
    const wk = `${dist(mi.week)} ${unit}`;
    const o = () => t(`${dist(over)} over`, 'go');
    add('weekover', 'happy', [`${wk} this week, `, o(), ' your usual! WOOF!'], [o(), ` your usual this week! ${wk}!`],
      [`${wk} this week! `, o(), ' usual. WUF WUF!']);
  }
  if (!isRecord && age >= 0 && age <= 30) {
    const rt = last.t > 0 ? fmtTime(last.t) : '';
    const e = rt ? '!' : bang(lastName);
    add('latest', 'happy', [rt ? `${lastName} in ${rt}! WOOF!` : `${lastName}${e} WOOF!`],
      [rt ? `${lastName}, ${rt}! ZOOM!` : `${lastName}${e} ZOOM!`], [rt ? `${lastName}: ${rt}! AWOO!` : `${lastName}${e} AWOO!`]);
  }
  if (diff > 0) {
    const ytd = `${fmt0(mi.ytd)} ${unit}`;
    const a = () => t(`${fmt0(diff)} ahead`, 'go');
    add('yearahead', 'happy', [`${ytd} this year! `, a(), ' of last year!'], [a(), ` of last year! ${ytd} so far!`],
      ["We're ", a(), ` of last year! ${ytd}!`]);
  }
  if (weekLow) {
    const wk = `${dist(mi.week)} ${unit}`;
    const usual = dist(mi.weekAvg);
    add('weeklow', 'worried', [`${wk} so far this week. Usually ${usual}. WOOF?`], [`${wk} this week. We usually do ${usual}. Mrr?`],
      [`${wk} this week, ${usual} usually. WUF WUF!`]);
  }
  if (diff < 0) {
    const behind = `${fmt0(-diff)} ${unit} behind this date last year.`;
    add('yearbehind', 'worried', [`${behind} WOOF!`], [`${behind} Hmm?`], [`${behind} Whine…`]);
  }
  if (mi && !weekLow && mi.runsToday === 0 && +fmt1(mi.week - mi.weekAvg) < 0) {
    add('norun', 'eager', ['No run yet today! WOOF? WOOF?'], ['No run yet today. WUF WUF! Leash!'], ['No run yet today! Shoes? WUF WUF!']);
  }
  if (second) {
    const day = new Date(dayOf(second.date) * DAY).toLocaleDateString(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' });
    const name = shortName(second.n || 'A race');
    add('after', 'curious', [`And then? ${name}, ${day}!`], [`Then: ${name}, ${day}! HMM?`], [`After that? ${name}, ${day}!`]);
  }
  if (stats && stats.count > 0) {
    const races = (word) => plural(stats.count, word);
    const pod = stats.podiums;
    if (pod > 0) {
      add('totals', 'curious', [`${races('race')} finished! ${pod} on an age-group podium!`],
        [`${races('race')} done, ${plural(pod, 'age-group podium')}! WOOF!`], [`${races('race')} finished! ${plural(pod, 'age-group podium')}, too!`]);
    } else {
      add('totals', 'curious', [`${races('race')} finished!`], [`${races('race')} done! WOOF!`], [`${races('race')} finished! WUF WUF!`]);
    }
  }
  return out.length ? out : quiet;
}

const MOODS = ['happy', 'thrilled', 'eager', 'curious', 'worried', 'asleep'];

// The two lines of the check hook, for looking at one mood; null for a mood he does not have.
export function moodCheck(mood) {
  if (!MOODS.includes(mood)) return null;
  return [line('check-1', mood, [`Mood check: ${mood}.`]), line('check-2', mood, ['And a second line.'])];
}

// His barks (v58): frames of the barks sheet, by mood, and by line key where a line has its own (none yet). v64, Big
// bark: asleep has its rising ZZZ too, so the quiet line, which is always alone, has a sticker.
export const BARKS = {
  happy: ['woof', 'arf'], thrilled: ['zoom', 'yip'], eager: ['wuf', 'ruff'],
  curious: ['hmm', 'sniff'], worried: ['whine', 'mm'], asleep: ['zzz'],
};
export const BARK_FOR = {};

// The bark for a line shown afresh: the line's own if it has some, else its mood's; never the last one unless it is the
// only one; null when there are none.
export function pickBark(mood, key, last, rnd = Math.random) {
  const set = Object.hasOwn(BARK_FOR, key) ? BARK_FOR[key] : BARKS[mood] ?? [];
  if (!set.length) return null;
  const others = set.length > 1 ? set.filter((b) => b !== last) : set;
  return others[Math.min(others.length - 1, Math.floor(rnd() * others.length))];
}
