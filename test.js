// Run: node test.js
const assert = require('assert');
const { GROUPS, LIBRARY, LEVELS, routine, covered } = require('./routine.js');

for (const equipment of Object.keys(LIBRARY)) {
  for (const level of Object.keys(LEVELS)) {
    for (const older of [false, true]) {
      const sessions = routine(equipment, level, older);
      assert.strictEqual(sessions.length, 2);
      for (const s of sessions) {
        // every session works all 7 major muscle groups from the guidelines
        const missing = GROUPS.filter(g => !covered(s).has(g));
        assert.deepStrictEqual(missing, [], `${equipment}/${s.name} misses ${missing}`);
        // no exercise twice in one session; only known group names
        const names = s.exercises.map(e => e.name);
        assert.strictEqual(new Set(names).size, names.length, `${equipment}/${s.name} repeats an exercise`);
        for (const e of s.exercises) for (const g of e.groups) assert.ok(GROUPS.includes(g), `unknown group ${g}`);
        // sets follow the level; reps are 8-12 unless it is a hold
        for (const e of s.exercises) {
          assert.ok(e.dose.startsWith(LEVELS[level].sets === 1 ? '1 set' : `${LEVELS[level].sets} sets`), e.dose);
          assert.ok(e.hold ? /hold/.test(e.dose) : /8–12 reps/.test(e.dose), e.dose);
        }
        // balance work appears only for 65+
        assert.strictEqual(names.includes('Stand on one leg'), older);
        assert.strictEqual(names.includes('Walk backward'), older);
      }
    }
  }
}

// equipment choice is respected: bodyweight sessions never mention dumbbells or bands
for (const s of routine('none', 'new', false))
  for (const e of s.exercises) assert.ok(!/dumbbell|band/i.test(e.name + e.how), e.name);

assert.strictEqual(routine('dumbbells', 'new', false)[0].exercises[0].dose, '1 set of 8–12 reps');
assert.strictEqual(routine('none', 'regular', false)[0].exercises.find(e => e.name === 'Plank').dose, '3 sets, hold until good form gets hard');
assert.throws(() => routine('kettlebell', 'new', false));

console.log('all tests passed');
