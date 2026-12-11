// Run: node movements.test.js. Movement names, cues, illustrations and timing for every exercise.
const assert = require("node:assert/strict");
const M = require("./movements.js");
const { EXERCISES, VERSIONS } = require("./routine.js");
const catalog = Object.fromEntries(EXERCISES.map((e) => [e.name, e]));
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
  M.timing(catalog.Squat, "harder").seconds > M.timing(catalog.Squat).seconds,
);
assert.equal(M.timing(catalog["Pull-up"], "easier").seconds, 5);
assert.ok(
  M.timing(catalog["Prone Y-raise"], "harder").seconds >
    M.timing(catalog["Prone Y-raise"]).seconds,
);
assert.equal(M.variation("Overhead press").loadKind, "weight");
assert.equal(M.variation("Goblet squat", "easier").loadKind, "none");
assert.equal(M.variation("Band row").loadKind, "band");
assert.equal(M.variation("Glute bridge", "harder").side, "leg");
assert.equal(
  M.variation(
    M.forVariation(catalog["Single-leg glute bridge"], "easier"),
    "standard",
  ).side,
  "leg",
);
console.log("all movement tests passed");
