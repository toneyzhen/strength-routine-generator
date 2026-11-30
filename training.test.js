// Run: node training.test.js. No browser or dependencies required.
const assert = require("node:assert/strict");
const T = require("./training.js"),
  M = require("./movements.js");
const { EXERCISES, VERSIONS } = require("./routine.js");
for (const e of EXERCISES)
  for (const version of VERSIONS) {
    const v = M.variation(e, version);
    assert.ok(v.name && v.cue, e.name + "/" + version);
    assert.ok(["weight", "band", "none"].includes(v.loadKind));
    const svg = M.illustration(e, version);
    assert.ok(svg.includes('role="img"'));
    assert.ok(!/undefined|NaN/.test(svg), e.name);
    const motion = M.motion(e, version);
    assert.ok(!/undefined|NaN/.test(motion), `${e.name}/${version} motion`);
    assert.ok(motion.includes('role="img"'));
    assert.equal(motion.includes("<animate "), e.unit !== "seconds");
    const compact = M.illustration(e, version, [], true);
    assert.ok(!compact.includes("<text"));
    const times = M.timing(e, version).keyTimes.split(";").map(Number);
    assert.equal(times[0], 0);
    assert.equal(times.at(-1), 1);
    assert.ok(
      times.every((v, i) => Number.isFinite(v) && (!i || v > times[i - 1])),
    );
  }
assert.ok(
  M.timing(T.catalog.Squat, "harder").seconds >
    M.timing(T.catalog.Squat).seconds,
);
assert.equal(M.timing(T.catalog["Pull-up"], "easier").seconds, 5);
assert.ok(
  M.timing(T.catalog["Prone Y-raise"], "harder").seconds >
    M.timing(T.catalog["Prone Y-raise"]).seconds,
);
assert.equal(M.variation("Overhead press").loadKind, "weight");
assert.equal(M.variation("Goblet squat", "easier").loadKind, "none");
assert.equal(M.variation("Band row").loadKind, "band");
assert.equal(M.variation("Glute bridge", "harder").side, "leg");
assert.equal(
  M.variation(
    M.forVariation(T.catalog["Single-leg glute bridge"], "easier"),
    "standard",
  ).side,
  "leg",
);
assert.equal(T.entry("", "standard", 1), null);
assert.equal(T.entry("1.5", "standard", 1), null);
assert.equal(T.entry("8", "standard", 1, { sides: "bad" }), null);
assert.equal(T.entry("8", "standard", 1, { band: { bad: true } }), null);
assert.equal(
  T.entry("8", "standard", 1, { load: { value: -1, unit: "kg" } }),
  null,
);
assert.equal(
  T.entry("8", "standard", 1, { load: { value: 10, unit: "bad" } }),
  null,
);
assert.deepEqual(
  T.entry("8", "standard", 1, {
    sides: [8, 6],
    load: { value: 12, unit: "kg" },
  }),
  {
    value: 6,
    version: "standard",
    t: 1,
    sides: [8, 6],
    load: { value: 12, unit: "kg" },
  },
);
const a = {
  exercise: "One-arm row",
  version: "standard",
  value: 8,
  set: 1,
  t: 1,
  load: { value: 10, unit: "kg" },
};
assert.equal(
  T.comparable(a, { ...a, load: { value: 22.046226, unit: "lb" } }),
  true,
);
assert.equal(T.comparable(a, { ...a, load: { value: 12, unit: "kg" } }), false);
assert.equal(T.comparable(a, { ...a, load: undefined }), false);
assert.equal(
  T.comparable({ ...a, load: undefined }, { ...a, load: undefined }),
  false,
);
assert.equal(
  T.comparable(
    { ...a, load: { value: 0, unit: "kg" } },
    { ...a, load: { value: 0, unit: "lb" } },
  ),
  true,
);
const band = { ...a, exercise: "Band row", load: undefined, band: "blue" };
assert.equal(T.comparable(band, { ...band, band: "red" }), false);
assert.equal(T.comparable(band, { ...band }), true);
assert.equal(
  T.comparable({ ...band, band: undefined }, { ...band, band: undefined }),
  false,
);
assert.equal(
  T.comparable(
    { exercise: "Goblet squat", version: "easier" },
    { exercise: "Squat", version: "standard" },
  ),
  true,
);

const session = T.sessions([], "some", false, false, {
  path: "core",
  version: "standard",
})[0];
let w = T.createWorkout(session, 2, {}, 1000);
assert.equal(w.timer.remaining, 60);
for (let i = 0; i < 4; i++) {
  assert.equal(w.warmupIndex, i);
  w = T.transition(w, { type: "warmup-next" }, 2000 + i * 1000);
}
assert.equal(w.phase, "exercise");
w = T.transition(w, { type: "log", value: 8, version: "standard" }, 10000);
assert.equal(w.entries.length, 1);
assert.equal(w.phase, "rest");
let restored = T.readWorkout(
  JSON.stringify(T.transition(w, { type: "pause" }, 12000)),
  90000,
);
assert.ok(restored);
assert.ok(restored.undo);
assert.equal(restored.timer.remaining, 88);
restored = T.transition(restored, { type: "undo" }, 100000);
assert.equal(restored.entries.length, 0);
assert.equal(restored.exerciseIndex, 0);
assert.equal(restored.setIndex, 0);
assert.equal(restored.draft.value, "8");
w = T.transition(w, { type: "undo" }, 13000);
assert.equal(w.phase, "exercise");
assert.equal(w.entries.length, 0);
while (w.phase !== "recap") {
  if (w.phase === "rest") w = T.transition(w, { type: "continue" }, 14000);
  else
    w = T.transition(
      w,
      { type: "log", value: 8, version: w.versions[w.exerciseIndex] },
      15000,
    );
}
assert.equal(w.entries.length, session.exercises.length * 2);
assert.ok(T.readWorkout(JSON.stringify(w)));
const undone = T.transition(w, { type: "undo" }, 20000);
assert.equal(undone.phase, "exercise");
assert.equal(undone.entries.length, w.entries.length - 1);
assert.equal(undone.exerciseIndex, session.exercises.length - 1);
const correctedRecap = { ...w, entries: w.entries.slice(1), undo: null };
assert.ok(T.readWorkout(JSON.stringify(correctedRecap))); // Finished records can be corrected/deleted.

// A hold is a stopwatch, never a silently logged set. Two sides retain their own result.
let hold = T.createWorkout(
  { name: "A", exercises: [T.catalog["Stand on one leg"]] },
  1,
  {},
  0,
);
hold = T.transition(hold, { type: "continue" }, 1000);
hold = T.transition(hold, { type: "hold-start" }, 2000);
assert.equal(T.holdSeconds(hold.hold, 17000), 15);
hold = T.transition(hold, { type: "pause" }, 17000);
assert.equal(T.holdSeconds(hold.hold, 999999), 15);
hold = T.readWorkout(JSON.stringify(hold), 999999);
assert.ok(hold);
hold = T.transition(hold, { type: "resume" }, 20000);
assert.equal(T.holdSeconds(hold.hold, 21000), 15); // Resuming a session doesn't start a hold automatically.
hold = T.transition(hold, { type: "hold-switch" }, 22000);
assert.equal(hold.hold.side, 1);
hold = T.transition(hold, { type: "hold-start" }, 23000);
hold = T.transition(hold, { type: "hold-use" }, 35000);
assert.deepEqual(hold.draft.sides, [15, 12]);
assert.equal(hold.draft.value, "12");
assert.equal(hold.entries.length, 0);
hold = T.transition(
  hold,
  {
    type: "log",
    value: hold.draft.value,
    version: "standard",
    sides: hold.draft.sides,
  },
  36000,
);
assert.deepEqual(hold.entries[0].sides, [15, 12]);

// Only like-for-like, same-set, earlier-session results can generate improvement claims.
const prior = {
  id: "prior",
  session: "A",
  endedAt: 1000,
  elapsedMs: 500,
  plannedSets: 1,
  entries: [{ ...a, t: 100 }],
};
const current = { id: "current", entries: [{ ...a, t: 200, value: 10 }] };
let records = T.records([prior], current);
assert.match(T.highlights(current, records)[0].text, /2 more reps/);
assert.equal(
  T.previousFor(
    { ...current.entries[0], set: 2, sessionId: "current" },
    records,
  ),
  undefined,
);
assert.equal(
  T.highlights(
    {
      ...current,
      entries: [{ ...current.entries[0], load: { value: 20, unit: "kg" } }],
    },
    records,
  ).length,
  0,
);
assert.equal(T.nextSession([]), "A");
assert.equal(T.nextSession([prior]), "B");
assert.equal(T.nextSession([{ ...prior, plannedSets: 2 }]), "A");
assert.equal(
  T.nextSession([
    prior,
    { ...prior, id: "new", session: "B", endedAt: 2000, plannedSets: 2 },
  ]),
  "B",
);
const path = T.pathFor("push");
records = T.records([], null, {}, [
  {
    id: "one",
    exercise: "Push-up",
    version: "easier",
    value: 0,
    t: 10,
    set: 1,
  },
]);
assert.equal(T.skillStats(path, "easier", records).attempts.length, 0);
records = T.records([], null, {}, [
  {
    id: "one",
    exercise: "Push-up",
    version: "easier",
    value: 8,
    t: 10,
    set: 1,
  },
]);
assert.equal(T.skillStats(path, "easier", records).sessions, 1);
assert.equal(T.skillStats(path, "easier", records).comfortable, false);
assert.equal(
  T.skillStats(path, "easier", records, { "push:easier": true }).comfortable,
  true,
);
assert.equal(
  T.skillStats(path, "easier", [], { "push:easier": true }).attempts.length,
  0,
); // Self-assessment doesn't invent results.
assert.equal(
  T.skillStats(T.pathFor("squat"), "standard", [
    {
      exercise: "Goblet squat",
      version: "easier",
      value: 8,
      t: 1,
      sessionId: "one",
    },
  ]).attempts.length,
  1,
);
assert.deepEqual(
  T.readConfidence('{"push:easier":true,"bad":true,"core:harder":"yes"}'),
  { "push:easier": true },
);
assert.equal(
  T.readIndividual(
    JSON.stringify([
      {
        id: "x",
        exercise: "Squat",
        value: 8,
        version: "standard",
        t: 1,
        set: 1,
      },
    ]),
  ).length,
  1,
);
for (const bad of ["bad", "null", "[]", "{}"]) {
  assert.deepEqual(T.readIndividual(bad), []);
  assert.equal(T.readWorkout(bad), null);
}
const monday = new Date(2026, 10, 23, 12).getTime(),
  sunday = new Date(2026, 10, 29, 12).getTime();
assert.equal(
  T.week(
    [
      { ...prior, endedAt: monday },
      { ...prior, endedAt: sunday },
    ],
    sunday,
  ).reduce((n, d) => n + d.count, 0),
  2,
);
// The streamlined hold flow fills a draft on Stop and prompts for the next side only then.
let timed = T.createWorkout(
  { name: "A", exercises: [T.catalog["Stand on one leg"]] },
  1,
  {},
  0,
);
timed = T.transition(timed, { type: "continue" }, 1000);
timed.draft = { value: "20", version: "standard", holdStage: "running" };
timed = T.transition(timed, { type: "hold-start" }, 2000);
timed = T.transition(timed, { type: "hold-stop" }, 17000);
assert.equal(timed.draft.holdStage, "between");
assert.equal(timed.draft.value, "15");
assert.equal(timed.entries.length, 0);
timed = T.transition(timed, { type: "hold-next-side" }, 20000);
assert.equal(timed.hold.side, 1);
assert.equal(timed.draft.holdStage, "running");
timed = T.transition(timed, { type: "hold-stop" }, 32000);
assert.equal(timed.draft.holdStage, "ready");
assert.deepEqual(timed.draft.sides, [15, 12]);
assert.equal(timed.entries.length, 0);
timed = T.transition(timed, { type: "log", ...timed.draft }, 33000);
assert.deepEqual(timed.entries[0].sides, [15, 12]);
timed = T.transition(timed, { type: "undo" }, 34000);
assert.equal(timed.draft.separate, true);
assert.equal(timed.draft.holdStage, "ready");
assert.deepEqual(timed.draft.sides, [15, 12]);
assert.ok(
  T.readWorkout(
    JSON.stringify(T.transition(timed, { type: "pause" }, 35000)),
    40000,
  ),
);
let single = T.createWorkout(
  { name: "A", exercises: [T.catalog.Plank] },
  1,
  {},
  0,
);
single = T.transition(single, { type: "continue" }, 1000);
single = T.transition(single, { type: "hold-start" }, 2000);
single = T.transition(single, { type: "hold-stop" }, 22000);
assert.equal(single.draft.holdStage, "ready");
assert.equal(single.draft.value, "20");
assert.equal(single.entries.length, 0);
// A zero-second attempt remains recordable without blocking the second side.
single = T.createWorkout(
  { name: "A", exercises: [T.catalog["Stand on one leg"]] },
  1,
  {},
  0,
);
single = T.transition(single, { type: "continue" }, 1000);
single = T.transition(single, { type: "hold-start" }, 2000);
single = T.transition(single, { type: "hold-stop" }, 2000);
single = T.transition(single, { type: "hold-next-side" }, 3000);
single = T.transition(single, { type: "hold-stop" }, 8000);
assert.deepEqual(single.draft.sides, [0, 5]);
console.log("all training tests passed");
