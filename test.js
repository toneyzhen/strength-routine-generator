// Run: node test.js
const assert = require('assert');
const { GROUPS, MUSCLES, EXERCISES, GEAR, LEVELS, routine, swapOptions, nextStep, readLog, logEntry, covered, owns: ownsGear } = require('./routine.js');

const UNIT_TEXT = { reps: /of 8–12 reps/, seconds: /hold 20–60 seconds/, steps: /of 10–20 steps/ };
const KEYS = Object.keys(GEAR);
// every combination of gear: 2^6 = 64
const COMBOS = Array.from({ length: 2 ** KEYS.length }, (_, m) => KEYS.filter((_, i) => m & (1 << i)));
const owns = (gear, needs) => needs.every(n => [].concat(n).some(g => gear.includes(g)));

for (const gear of COMBOS) {
  for (const focus of [false, true]) {
    for (const level of Object.keys(LEVELS)) {
      for (const older of [false, true]) {
        const sessions = routine(gear, level, older, focus), label = `${gear.join('+') || 'no gear'}${focus ? ' (focus)' : ''}`;
        assert.strictEqual(sessions.length, 2);
        // each week has a row: one exercise that works back and arms together
        assert.ok(sessions.some(s => s.exercises.some(e => e.groups.includes('back') && e.groups.includes('arms'))), `${label} has no row`);
        for (const s of sessions) {
          // every session works all 7 major muscle groups from the guidelines
          const missing = GROUPS.filter(g => !covered(s).has(g));
          assert.deepStrictEqual(missing, [], `${label}/${s.name} misses ${missing}`);
          // no exercise twice in one session; only known group names
          const names = s.exercises.map(e => e.name);
          assert.strictEqual(new Set(names).size, names.length, `${label}/${s.name} repeats an exercise`);
          for (const e of s.exercises) {
            // never a move that needs gear you did not pick
            assert.ok(owns(gear, e.needs), `${label}/${s.name}: ${e.name} needs ${e.needs}`);
            for (const g of e.groups) assert.ok(GROUPS.includes(g), `unknown group ${g}`);
            // every exercise has a way down and a way up, so the advice always has somewhere to point
            assert.ok(e.easier && e.harder && e.easier !== e.harder, `${e.name} needs distinct easier and harder versions`);
            // sets follow the level; the range matches the unit; per-side work says so
            assert.ok(e.dose.startsWith(LEVELS[level].sets === 1 ? '1 set' : `${LEVELS[level].sets} sets`), e.dose);
            assert.ok(UNIT_TEXT[e.unit].test(e.dose), e.dose);
            assert.strictEqual(e.dose.endsWith(` each ${e.side}`), !!e.side, e.dose);
          }
          // balance work appears only for 65+
          assert.strictEqual(names.includes('Stand on one leg'), older);
          assert.strictEqual(names.includes('Walk backward'), older);
        }
      }
    }
  }
}

// with no gear, no text mentions gear you might not have
for (const focus of [false, true])
  for (const s of routine([], 'new', false, focus))
    for (const e of s.exercises) assert.ok(!/dumbbell|band|kettlebell|bench|bar\b|dip bar/i.test(e.name + e.how + e.easier + e.harder), e.name);

// which move fills a slot
const names = (gear, i, focus) => routine(gear, 'new', false, focus)[i].exercises.map(e => e.name);
assert.deepStrictEqual(names([], 0), ['Squat', 'Push-up', 'Doorframe row', 'Glute bridge', 'Plank']);
assert.deepStrictEqual(names([], 1), ['Reverse lunge', 'Single-leg glute bridge', 'Close-grip push-up', 'Prone Y-raise', 'Dead bug']);
assert.ok(names(['dumbbells'], 0).includes('Dumbbell floor press'));
assert.ok(names(['dumbbells', 'bench'], 0).includes('Dumbbell bench press'));            // bench unlocks the bench press
assert.ok(names(['kettlebell'], 0).includes('Goblet squat'));                            // either weight works
assert.ok(names(['bar'], 0).includes('Pull-up') && names(['bar'], 1).includes('Chin-up'));
assert.ok(names(['dumbbells', 'bar'], 0).includes('One-arm row'));                      // rows before pull-ups for beginners
assert.ok(names(['dumbbells', 'bar'], 0, true).includes('Pull-up'));                     // focus puts the pull-up first
assert.ok(names(['dumbbells', 'bar'], 1).includes('Chin-up'));                          // B pull uses the bar you own
assert.ok(names(['dumbbells'], 1).includes('Reverse fly'));
assert.ok(names(['dumbbells', 'kettlebell'], 0).includes('Kettlebell swing'));          // kettlebell leads the hinge
assert.ok(names(['bench'], 1).includes('Hip thrust'));                                   // bench alone still counts
assert.ok(names(['dumbbells', 'bands'], 1).includes('Pallof press'));                    // bands lead B core

// without Calisthenics focus, turning on any toggle changes the routine, whatever else you own
const picks = (gear, focus) => JSON.stringify(routine(gear, 'new', false, focus).map(s => s.exercises.map(e => e.name)));
for (const key of KEYS)
  for (const gear of COMBOS.filter(c => !c.includes(key)))
    assert.notStrictEqual(picks([...gear, key]), picks(gear), `${key} does nothing with ${gear.join('+') || 'no gear'}`);
// with focus, the bar and dip bars still always count
for (const key of ['bar', 'dip'])
  for (const gear of COMBOS.filter(c => !c.includes(key)))
    assert.notStrictEqual(picks([...gear, key], true), picks(gear, true), `${key} does nothing with focus`);
assert.ok(names(['dumbbells'], 0, true).includes('Bulgarian split squat'));
assert.ok(names(['dip'], 1).includes('Dip'));
assert.ok(!names([], 1).includes('Pike push-up') && names([], 1, true).includes('Pike push-up'));
assert.throws(() => routine(['jetpack'], 'new', false));
assert.throws(() => routine(['toString'], 'new', false));
assert.throws(() => routine([], 'expert', false));

const find = (gear, name) => routine(gear, 'some', true).flatMap(s => s.exercises).find(e => e.name === name);
assert.strictEqual(routine(['dumbbells'], 'new', false)[0].exercises[0].dose, '1 set of 8–12 reps');
assert.strictEqual(routine([], 'regular', false)[0].exercises.find(e => e.name === 'Plank').dose, '3 sets, hold 20–60 seconds');
assert.strictEqual(find([], 'Reverse lunge').dose, '2 sets of 8–12 reps each leg');
assert.strictEqual(find([], 'Walk backward').dose, '2 sets of 10–20 steps');

// session length: 5 min warm-up plus work and 90 s rest per set, rounded to 5 minutes
// no gear/A: four 30 s rep exercises + a 45 s plank, each plus 90 s rest = 615 s per set
assert.strictEqual(routine([], 'new', false)[0].minutes, 15); // 5 + 10.25
assert.strictEqual(routine([], 'regular', false)[0].minutes, 35); // 5 + 30.75
// dumbbells/B with balance: lunge, bridge, dead bug and stand on one leg count each side = 1110 s per set
assert.strictEqual(routine(['dumbbells'], 'regular', true)[1].minutes, 60); // 5 + 55.5
for (const gear of COMBOS)
  for (const focus of [false, true])
    for (const i of [0, 1]) {
      const [n, s, r] = ['new', 'some', 'regular'].map(l => routine(gear, l, false, focus)[i].minutes);
      assert.ok(n < s && s < r, `${gear}: more sets must take longer (${n}, ${s}, ${r})`);
    }

// next-step advice at the edges of each range
const squat = find([], 'Squat'), plank = find([], 'Plank');
assert.strictEqual(nextStep(squat, 7), `Under 8 reps. Next time try: ${squat.easier}`);
assert.strictEqual(nextStep(squat, 8), 'Next time aim for 9 reps.');
assert.strictEqual(nextStep(squat, 11), 'Next time aim for 12 reps.');
assert.strictEqual(nextStep(squat, 12), `You reached 12 reps. Next time try: ${squat.harder}`);
assert.strictEqual(nextStep(plank, 19), `Under 20 seconds. Next time try: ${plank.easier}`);
assert.strictEqual(nextStep(plank, 20), 'Next time aim for 25 seconds.');
assert.strictEqual(nextStep(plank, 58), 'Next time aim for 60 seconds.');
assert.strictEqual(nextStep(plank, 60), `You reached 60 seconds. Next time try: ${plank.harder}`);

// advice moves one step from the version actually done
const pushup = find([], 'Push-up');
assert.strictEqual(nextStep(pushup, 6, 'harder'), 'Under 8 reps. Next time try: the standard version.');
assert.strictEqual(nextStep(pushup, 12, 'easier'), 'You reached 12 reps. Next time try: the standard version.');
assert.strictEqual(nextStep(pushup, 6, 'easier'), 'Under 8 reps. Stay with the easier version and do as many as you can.');
assert.strictEqual(nextStep(pushup, 12, 'harder'), 'You reached 12 reps on the harder version. Next time add weight, a set or another day.');
// balance moves never get "add weight"
assert.strictEqual(nextStep(find([], 'Stand on one leg'), 60, 'harder'), 'You reached 60 seconds on the harder version. Next time add a set or another day.');
assert.strictEqual(nextStep(pushup, 10, 'harder'), 'Next time aim for 11 reps.');

// the saved log: bad data is dropped, never crashes the page
for (const bad of [null, '', 'not json', '5', '[1]', 'null']) assert.deepStrictEqual(readLog(bad), {}, String(bad));
assert.deepStrictEqual(readLog(JSON.stringify({
  Squat: { value: 10, t: 1 },                       // saved before versions existed
  Plank: { value: 30, t: 2, version: 'harder' },
  'Push-up': { value: '"><b>', t: 3 },              // not a number
  'Dead bug': { value: 8 },                         // no time
  'Glute bridge': null,
})), { Squat: { value: 10, t: 1, version: 'standard' }, Plank: { value: 30, t: 2, version: 'harder' } });

// one logged set from the page: empty or invalid clears it, decimals round
for (const bad of ['', '  ', 'abc', '-1']) assert.strictEqual(logEntry(bad, 'standard', 1), null, bad);
assert.deepStrictEqual(logEntry('10.6', 'easier', 5), { value: 11, version: 'easier', t: 5 });
assert.deepStrictEqual(logEntry('8', 'bogus', 5), { value: 8, version: 'standard', t: 5 });

// muscle map: every muscle maps to a guideline group and has a main exercise, even with no gear
for (const m of Object.values(MUSCLES)) assert.ok(GROUPS.includes(m.group), m.label);
for (const e of EXERCISES) {
  assert.strictEqual(e.main.length > 0, e.groups.length > 0, `${e.name}: muscle work needs a main muscle`);
  assert.ok(!e.main.some(m => e.helper.includes(m)), `${e.name} lists a muscle twice`);
}
for (const gear of [[], ...KEYS.map(k => [k])])
  for (const [key, m] of Object.entries(MUSCLES))
    assert.ok(EXERCISES.some(e => e.main.includes(key) && ownsGear(gear, e.needs)), `${m.label}: no main exercise with ${gear[0] || 'no gear'}`);

// the body figure draws every muscle, and nothing else
const figure = require('./bodymap.js').figure({}, null);
const drawn = new Set([...figure.matchAll(/data-muscle="([^"]+)"/g)].map(m => m[1]));
assert.deepStrictEqual([...drawn].sort(), Object.keys(MUSCLES).sort());

// swaps: applied in place, only when owned, not a duplicate, and the session stays full-body
const swapped = (gear, swaps) => routine(gear, 'new', false, false, swaps)[0].exercises.map(e => e.name + (e.swapped ? '*' : ''));
assert.deepStrictEqual(swapped([], { A0: 'Bulgarian split squat' }), ['Bulgarian split squat*', 'Push-up', 'Doorframe row', 'Glute bridge', 'Plank']);
assert.deepStrictEqual(swapped([], { A2: 'Calf raise' }), swapped([], {}));                  // would drop the back
assert.deepStrictEqual(swapped([], { A2: 'Pull-up' }), swapped([], {}));                     // needs a bar you don't own
assert.ok(swapped(['bar', 'dumbbells'], { A2: 'Pull-up' }).includes('Pull-up*'));        // replaces the default row
assert.deepStrictEqual(swapped([], { A0: 'Push-up' }), swapped([], {}));                     // already in the session
for (const bad of ['Stand on one leg', 'nope', 'toString']) assert.deepStrictEqual(swapped([], { A0: bad }), swapped([], {}));
assert.deepStrictEqual(swapped([], { toString: 'Squat', A9: 'Squat' }), swapped([], {}));
// every offered option, once chosen, is applied and keeps the session full-body
for (const gear of [[], ['dumbbells'], ['bands', 'bar'], KEYS])
  for (const session of routine(gear, 'some', true, false))
    for (const { slot } of session.exercises.filter(e => e.slot)) {
      const { closest, other } = swapOptions(session, slot, gear);
      assert.ok(closest.length, `${slot} has no close swap with ${gear}`);
      for (const option of [...closest, ...other]) {
        const after = routine(gear, 'some', true, false, { [slot]: option.name }).find(s => s.name === session.name);
        assert.ok(after.exercises.some(e => e.slot === slot && e.name === option.name && e.swapped), `${option.name} in ${slot}`);
        assert.deepStrictEqual(GROUPS.filter(g => !covered(after).has(g)), []);
      }
    }

console.log('all tests passed');
