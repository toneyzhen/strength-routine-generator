// Run: node journey.test.js. No install required.
const assert = require('node:assert/strict');
const { GEAR, GROUPS, LEVELS, VERSIONS, routine, covered } = require('./routine.js');
const J = require('./journey.js');
const combos = Array.from({ length: 2 ** Object.keys(GEAR).length }, (_, mask) => Object.keys(GEAR).filter((_, i) => mask & (1 << i)));

// Practicing any step must preserve full-body coverage and equipment constraints.
for (const gear of combos) for (const level of Object.keys(LEVELS)) for (const older of [false, true])
  for (const focus of [false, true]) for (const path of J.paths) for (const version of VERSIONS) {
    const sessions = J.sessions(gear, level, older, focus, { path: path.id, version });
    for (const session of sessions) {
      assert.deepEqual(GROUPS.filter(g => !covered(session).has(g)), []);
      assert.equal(new Set(session.exercises.map(e => e.name)).size, session.exercises.length);
      for (const e of session.exercises) assert.ok(e.needs.every(n => [].concat(n).some(g => gear.includes(g))));
    }
    assert.deepEqual(sessions[1], routine(gear, level, older, focus)[1]);
    if (J.available(path, gear)) {
      const e = sessions[0].exercises[path.slot];
      assert.equal(e.name, path.exercise); assert.equal(e.plannedVersion, version);
      assert.ok(e.dose.startsWith(`${LEVELS[level].sets} set`));
    } else assert.deepEqual(sessions, routine(gear, level, older, focus));
  }

for (const bad of [null, 'null', 'bad', '[]', '{"path":"toString","version":"easier"}', '{"path":"push","version":"expert"}'])
  assert.equal(J.readPractice(bad), null);
assert.deepEqual(J.readPractice('{"path":"push","version":"easier"}'), { path: 'push', version: 'easier' });
let milestones = J.rememberPractice({}, 'Push-up', 'standard');
milestones = J.rememberPractice(milestones, 'Push-up', 'easier');
milestones = J.readProgress(JSON.stringify(milestones));
assert.equal(J.practiced(J.paths[0], 'standard', {}, [], milestones), true);
assert.equal(J.practiced(J.paths[0], 'easier', {}, [], milestones), true);
assert.equal(J.practiced(J.paths[0], 'harder', {}, [], milestones), false);
assert.equal(J.rememberPractice(milestones, 'Dumbbell floor press', 'standard'), milestones);
assert.deepEqual(J.readProgress('{"push":["standard","bad","standard"],"bad":["easier"]}'), { push: ['standard'] });
for (const bad of ['bad', 'null', '[]', '5']) assert.deepEqual(J.readProgress(bad), {});

const session = J.sessions([], 'some', true, false, { path: 'push', version: 'easier' })[0];
const previous = { 'Push-up': { value: 9, version: 'standard', t: 100 } };
let w = J.createWorkout(session, 2, previous, 1000);
assert.equal(w.phase, 'warmup'); assert.equal(w.versions[1], 'easier');
assert.equal(J.remaining(w.timer, 61000), 240);
assert.equal(J.remaining(w.timer, 9999999), 0);
const paused = J.transition(w, { type: 'pause' }, 31000);
assert.equal(J.remaining(paused.timer, 9000000), 270); assert.equal(J.elapsed(paused, 9000000), 30000);
const resumed = J.transition(paused, { type: 'resume' }, 100000);
assert.equal(J.remaining(resumed.timer, 110000), 260); assert.equal(J.elapsed(resumed, 110000), 40000);
assert.equal(J.transition(paused, { type: 'continue' }), paused);
assert.equal(J.readWorkout(JSON.stringify(paused), 999999).paused, true);
assert.equal(J.readWorkout(JSON.stringify(paused), 999999).elapsedMs, 30000);
w = J.transition(resumed, { type: 'continue' }, 110000);
assert.equal(w.phase, 'exercise'); assert.equal(w.timer, null);
for (const value of ['', '-1', 'nope']) assert.equal(J.transition(w, { type: 'log', value, version: 'standard' }), w);

// Complete a multi-set session, including per-side work and balance. The last set goes directly to a recap.
let now = 120000;
while (w.phase !== 'recap') {
  if (w.phase === 'rest') {
    const held = J.transition(w, { type: 'timer-toggle' }, now);
    assert.equal(held.timer.deadline, null);
    const extended = J.transition(held, { type: 'timer-add' }, now + 10000);
    assert.equal(extended.timer.remaining, held.timer.remaining + 30);
    w = J.transition(extended, { type: 'continue' }, now + 11000);
    continue;
  }
  const i = w.exerciseIndex, set = w.setIndex;
  w = J.transition(w, { type: 'log', value: '8', version: w.versions[i] }, now);
  assert.equal(w.entries.at(-1).set, set + 1);
  assert.equal(w.entries.at(-1).exercise, session.exercises[i].name);
  now += 1000;
}
assert.equal(w.entries.length, session.exercises.length * 2);
assert.equal(w.timer, null); assert.equal(w.activeSince, null);
assert.deepEqual(w.previous, previous); // "Last visit" stays separate from this workout's sets.
assert.equal(J.transition(w, { type: 'log', value: '8', version: 'standard' }), w);
assert.ok(J.readWorkout(JSON.stringify(w)));
const history = J.readHistory(JSON.stringify([J.summary(w)]));
assert.equal(history.length, 1);
assert.equal(J.practiced(J.paths[0], 'easier', {}, history), true);
assert.equal(J.practiced(J.paths[0], 'standard', {}, history), false); // No inferred mastery.
assert.equal(J.practiced(J.paths[0], 'harder', { 'Push-up': { version: 'harder' } }, []), true);
assert.equal(J.practiced(J.paths[0], 'standard', { 'Close-grip push-up': { version: 'standard' } }, []), false);

// Skipping or ending early must never invent logged sets or mark a full session complete.
let partial = J.transition(J.createWorkout(session, 2, {}, 1000), { type: 'continue' }, 2000);
partial = J.transition(partial, { type: 'log', value: '0', version: 'standard' }, 3000);
partial = J.transition(partial, { type: 'continue' }, 4000);
partial = J.transition(partial, { type: 'skip' }, 5000);
assert.equal(partial.entries.length, 1); assert.deepEqual(partial.skipped, [{ exercise: session.exercises[0].name, sets: 1 }]);
assert.equal(partial.exerciseIndex, 1); assert.equal(partial.setIndex, 0);
partial = J.transition(partial, { type: 'finish' }, 6000);
assert.equal(partial.phase, 'recap'); assert.equal(partial.entries.length, 1);
assert.equal(J.readHistory(JSON.stringify([J.summary(partial)])).length, 1);
let skipped = J.transition(J.createWorkout(session, 2), { type: 'continue' });
while (skipped.phase !== 'recap') skipped = J.transition(skipped, { type: 'skip' });
assert.equal(skipped.entries.length, 0); assert.equal(skipped.skipped.length, session.exercises.length);

// Corrupted storage is ignored without crashing the page.
for (const bad of ['bad', '[]', 'null', '5', '{}']) {
  assert.equal(J.readWorkout(bad), null); assert.deepEqual(J.readHistory(bad), []);
}
for (const patch of [
  { exerciseNames: ['<script>'] }, { sets: 99 }, { exerciseIndex: -1 }, { setIndex: 99 },
  { versions: [] }, { entries: [{ exercise: 'Squat', value: -1 }] }, { phase: 'mystery' },
  { skipped: [null] }, { elapsedMs: -1 }, { phase: 'rest', exerciseIndex: 0, timer: null },
  { entries: w.entries.concat(w.entries[0]) }, { phase: 'exercise', exerciseIndex: 0, timer: { remaining: 5, deadline: 'bad' } },
]) assert.equal(J.readWorkout(JSON.stringify({ ...w, ...patch })), null);
assert.equal(J.readHistory(JSON.stringify(Array.from({ length: 105 }, () => J.summary(w)))).length, 100);
console.log('all journey tests passed');
