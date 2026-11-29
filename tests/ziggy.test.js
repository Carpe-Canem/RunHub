import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHEETS } from '../js/ziggy-frames.js';
import { poseFrames } from '../js/ziggy.js';

test('every pose maps to side frames that exist', () => {
  assert.deepEqual(poseFrames('sit'), ['sit']);
  assert.deepEqual(poseFrames('nap'), ['nap']);
  for (const pose of ['trot', 'moonwalk', 'toString']) assert.deepEqual(poseFrames(pose), ['sit'], pose);
  for (const pose of ['sit', 'nap']) assert.ok(SHEETS.side.frames.includes(poseFrames(pose)[0]), pose);
});

test('every mood has a still, and a talking frame unless it is asleep', () => {
  const { frames } = SHEETS.hub;
  for (const mood of ['happy', 'thrilled', 'eager', 'curious', 'worried']) {
    assert.ok(frames.includes(mood), `${mood} still`);
    assert.ok(frames.includes(`${mood}-talk`), `${mood} talking`);
  }
  assert.ok(frames.includes('asleep'));
  assert.ok(frames.includes('asleep-breathe'));
  assert.ok(!frames.includes('asleep-talk'));
});
