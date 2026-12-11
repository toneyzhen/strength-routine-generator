// Strength routine data and logic. Rules come from the US Physical Activity Guidelines (2nd ed.),
// summarized on the Health Optimizer Exercise page: https://toneyzhen.github.io/health-optimizer/exercise.html
// - work all major muscle groups (below) on 2 or more days a week
// - 1 set of 8-12 reps is effective; 2 or 3 sets may be more effective
// - go to the point where another rep would be difficult
// - 65+: add balance training (examples: standing on one leg, walking backward)
const GROUPS = ['legs', 'hips', 'back', 'abdomen', 'chest', 'shoulders', 'arms'];

// Target range per set for each kind of exercise. Reps follow the guidelines; hold and step ranges are general guidance.
const RANGES = { reps: [8, 12], seconds: [20, 60], steps: [10, 20] };

// Gear the person can toggle on. Bodyweight moves need nothing; a chair, counter and doorway are assumed.
const GEAR = {
  bands: 'Resistance bands', dumbbells: 'Dumbbells', kettlebell: 'Kettlebell',
  bench: 'Bench', bar: 'Pull-up bar', dip: 'Dip bars or rings',
};

// unit: a key of RANGES. side: 'leg' or 'side' when the range counts for each side.
// needs: gear keys that must all be owned; an inner array means any one of them, e.g. [['dumbbells', 'kettlebell']].
const ex = (name, groups, how, { easier, harder, unit = 'reps', side = '', needs = [] }) => ({ name, groups, how, easier, harder, unit, side, needs });
const WEIGHT = ['dumbbells', 'kettlebell'];

const PUSHUP = ex('Push-up', ['chest', 'shoulders', 'arms'], 'Hands under your shoulders, body straight. Lower your chest toward the floor and push back up.',
  { easier: 'Hands on a kitchen counter or wall.', harder: 'Feet up on a step or low chair.' });
const PLANK = ex('Plank', ['abdomen', 'shoulders'], 'Forearms and toes on the floor, body in a straight line. Hold.',
  { easier: 'Knees on the floor.', harder: 'Lift one foot a few inches; switch feet halfway.', unit: 'seconds' });
const DEAD_BUG = ex('Dead bug', ['abdomen'], 'Lie on your back, arms up, knees bent over your hips. Lower the opposite arm and leg toward the floor, return, then switch.',
  { easier: 'Move only your legs; keep your arms still.', harder: 'Move slower: 3 seconds down, 3 seconds back.', side: 'side' });
const REVERSE_LUNGE = ex('Reverse lunge', ['legs', 'hips'], 'Step one foot back and bend both knees, then push back up. Alternate legs.',
  { easier: 'Hold a chair for balance.', harder: 'Hold a full backpack against your chest.', side: 'leg' });
const SL_BRIDGE = ex('Single-leg glute bridge', ['hips', 'legs'], 'Lie on your back, knees bent, one foot lifted. Push through the other heel to lift your hips, then lower. Do all reps, then switch legs.',
  { easier: 'Two-leg glute bridge.', harder: 'Rest your shoulders on a sofa edge for a bigger range.', side: 'leg' });
const CLOSE_PUSHUP = ex('Close-grip push-up', ['chest', 'arms', 'shoulders'], 'Push-up with your hands a little narrower than your shoulders, elbows close to your sides.',
  { easier: 'Hands on a counter or wall.', harder: 'Feet up on a step or low chair.' });
const Y_RAISE = ex('Prone Y-raise', ['back', 'shoulders'], 'Lie face down, arms overhead in a Y. Lift your arms a few inches, hold for 2 seconds, then lower.',
  { easier: 'Lift one arm at a time.', harder: 'Hold each lift for 5 seconds.' });
const DOORFRAME_ROW = ex('Doorframe row', ['back', 'arms'], 'Stand in a solid doorway and grip both sides of the frame at chest height. Lean back with straight arms, then pull your chest to the frame.',
  { easier: 'Lean back less, so you stand more upright.', harder: 'Lean back further, or pull with one arm at a time.' });
const BAR_PULL = { easier: 'Jump to the top, then lower yourself slowly for 3–5 seconds.', harder: 'Pause for 2 seconds at the top, or wear a loaded backpack.', needs: ['bar'] };
const PULLUP = ex('Pull-up', ['back', 'arms', 'shoulders'], 'Hang from the bar, palms facing away. Pull until your chin is over the bar, then lower slowly.', BAR_PULL);
const CHINUP = ex('Chin-up', ['back', 'arms'], 'Hang from the bar, palms facing you. Pull until your chin is over the bar, then lower slowly.', BAR_PULL);
const DIP = ex('Dip', ['chest', 'arms', 'shoulders'], 'Hold yourself up on the bars with straight arms. Bend your elbows until your upper arms are level with the bars, then press up. Rings are much harder than bars.',
  { easier: 'Keep your feet on a box or the floor to take some weight.', harder: 'Pause for 2 seconds at the bottom.', needs: ['dip'] });

// Each session is a list of slots. A slot takes the first move whose gear you own:
// from `normal` (heaviest first, bodyweight last), or with Calisthenics focus from `cal` first, then `normal`.
// A slot with nothing you can do is left out; the tests check every gear combination still covers all 7 groups.
// Every gear toggle leads at least one slot (kettlebell: A hinge, bench: B hip, bar: B pull, bands: B core),
// so turning it on always changes the routine without Calisthenics focus; the tests check this too.
const slot = (normal, cal = []) => ({ normal, cal });
const SESSIONS = {
  A: [
    slot([
      ex('Goblet squat', ['legs', 'hips'], 'Hold a dumbbell or kettlebell at your chest. Squat down and stand up.',
        { easier: 'Squat without weight.', harder: 'Use a heavier weight.', needs: [WEIGHT] }),
      ex('Band squat', ['legs', 'hips'], 'Stand on the band, handles at your shoulders. Squat down and stand up.',
        { easier: 'Squat without the band.', harder: 'Use a stronger band.', needs: ['bands'] }),
      ex('Squat', ['legs', 'hips'], 'Feet shoulder-width apart. Sit back and down as if into a chair, then stand up.',
        { easier: 'Sit down onto a chair and stand back up.', harder: 'Pause for 3 seconds at the bottom of each rep.' }),
    ], [
      ex('Bulgarian split squat', ['legs', 'hips'], 'Stand a stride in front of a chair, rear foot resting on the seat. Lower straight down, then stand up.',
        { easier: 'Keep your back foot on the floor.', harder: 'Pause for 2 seconds at the bottom.', side: 'leg' }),
    ]),
    slot([
      ex('Dumbbell bench press', ['chest', 'shoulders', 'arms'], 'Lie on the bench, dumbbells over your chest. Lower them to the sides of your chest, then press up.',
        { easier: 'Use lighter dumbbells.', harder: 'Use heavier dumbbells.', needs: ['dumbbells', 'bench'] }),
      ex('Dumbbell floor press', ['chest', 'shoulders', 'arms'], 'Lie on your back, dumbbells over your chest. Lower until your elbows touch the floor, then press up.',
        { easier: 'Use lighter dumbbells.', harder: 'Use heavier dumbbells.', needs: ['dumbbells'] }),
      ex('Band chest press', ['chest', 'shoulders', 'arms'], 'Anchor the band behind you at chest height. Press the handles straight forward, then return slowly.',
        { easier: 'Step closer to the anchor.', harder: 'Step further from the anchor, or use a stronger band.', needs: ['bands'] }),
      PUSHUP,
    ], [PUSHUP]),
    slot([
      ex('One-arm row', ['back', 'arms'], 'One hand and knee on a bench or chair. Pull the weight to your hip, then lower. Switch sides.',
        { easier: 'Use a lighter weight.', harder: 'Use a heavier weight.', side: 'side', needs: [WEIGHT] }),
      ex('Band row', ['back', 'arms'], 'Anchor the band in front of you at chest height. Pull the handles to your ribs, squeezing your shoulder blades.',
        { easier: 'Step closer to the anchor.', harder: 'Step further from the anchor, or use a stronger band.', needs: ['bands'] }),
      PULLUP, // after the rows: most beginners cannot do a pull-up yet; Calisthenics focus puts it first
      DOORFRAME_ROW,
    ], [PULLUP, DOORFRAME_ROW]),
    slot([
      ex('Kettlebell swing', ['hips', 'back', 'legs'], 'Feet wider than your shoulders, kettlebell on the floor in front. Hike it back between your legs, then drive your hips forward to swing it to chest height. Let it fall back and repeat.',
        { easier: 'Kettlebell deadlift: lift it from between your feet and stand tall.', harder: 'Use a heavier kettlebell.', needs: ['kettlebell'] }),
      ex('Romanian deadlift', ['hips', 'back', 'legs'], 'Knees slightly bent, weights in front of your thighs. Hinge at your hips with a flat back, sliding the weights down your legs, then stand tall.',
        { easier: 'Use less weight and stop at your knees.', harder: 'Use a heavier weight.', needs: [WEIGHT] }),
      ex('Band deadlift', ['hips', 'back', 'legs'], 'Stand on the band. Hinge at your hips with a flat back, then stand tall.',
        { easier: 'Use a lighter band.', harder: 'Use a stronger band.', needs: ['bands'] }),
      ex('Glute bridge', ['hips', 'legs'], 'Lie on your back, knees bent. Push through your heels to lift your hips, then lower slowly.',
        { easier: 'Lift your hips only halfway.', harder: 'Single-leg glute bridge.' }),
    ], [
      ex('Single-leg Romanian deadlift', ['hips', 'back', 'legs'], 'Stand on one leg, a hand on a chair if needed. Hinge forward with a flat back as the other leg reaches behind you, then stand tall.',
        { easier: 'Keep the toes of your back foot on the floor.', harder: 'Hold a full backpack in the opposite hand.', side: 'leg' }),
    ]),
    slot([PLANK], [
      ex('Hanging knee raise', ['abdomen'], 'Hang from the bar, or hold yourself up on the dip bars. Lift your knees toward your chest, then lower slowly.',
        { easier: 'Lift your knees only to hip height.', harder: 'Lift straight legs.', needs: [['bar', 'dip']] }),
    ]),
  ],
  B: [
    slot([
      ex('Weighted reverse lunge', ['legs', 'hips'], 'Hold a dumbbell in each hand, or a kettlebell at your chest. Step one foot back and bend both knees, then push back up. Alternate legs.',
        { easier: 'No weight, holding a chair.', harder: 'Use a heavier weight.', side: 'leg', needs: [WEIGHT] }),
      REVERSE_LUNGE,
    ], [
      ex('Pistol squat to a chair', ['legs', 'hips'], 'Stand on one leg in front of a chair, the other leg out in front. Lower until you sit, then stand back up on the same leg.',
        { easier: 'Sit down on one leg, stand up on two.', harder: 'Use a lower seat, like a step.', side: 'leg' }),
    ]),
    slot([
      ex('Weighted hip thrust', ['hips', 'legs'], 'Upper back against the bench, a weight resting on your hips. Push through your heels to lift your hips level, then lower.',
        { easier: 'Do it with no weight.', harder: 'Use a heavier weight.', needs: [WEIGHT, 'bench'] }),
      ex('Hip thrust', ['hips', 'legs'], 'Upper back against the bench, feet flat. Push through your heels to lift your hips level, then lower.',
        { easier: 'Do it as a glute bridge on the floor.', harder: 'Pause for 2 seconds at the top.', needs: ['bench'] }),
      SL_BRIDGE,
    ], [SL_BRIDGE]),
    slot([DIP, CLOSE_PUSHUP]),
    slot([
      ex('Overhead press', ['shoulders', 'arms'], 'Weights at your shoulders. Press overhead, then lower slowly.',
        { easier: 'Do it seated, with less weight.', harder: 'Use a heavier weight.', needs: [WEIGHT] }),
      ex('Band overhead press', ['shoulders', 'arms'], 'Stand on the band, handles at your shoulders. Press overhead, then lower slowly.',
        { easier: 'Do it seated, with a lighter band.', harder: 'Use a stronger band.', needs: ['bands'] }),
    ], [
      ex('Pike push-up', ['shoulders', 'arms'], 'Hands and feet on the floor, hips high in an upside-down V. Bend your elbows to bring your head toward the floor, then push back up.',
        { easier: 'Hands on a sturdy step or low chair.', harder: 'Feet up on a chair.' }),
    ]),
    slot([
      CHINUP, // Session A keeps a row for beginners; B uses the bar if you have one
      ex('Reverse fly', ['back', 'shoulders'], 'Hinge forward with a flat back, light dumbbells hanging. Lift your arms out to the sides, then lower.',
        { easier: 'Do it with no weight.', harder: 'Use heavier dumbbells and pause 2 seconds at the top.', needs: ['dumbbells'] }),
      ex('Band pull-apart', ['back', 'shoulders'], 'Hold the band in front of your chest with straight arms. Pull it apart until it touches your chest.',
        { easier: 'Hold the band with your hands further apart.', harder: 'Hold your hands closer together, or use a stronger band.', needs: ['bands'] }),
      Y_RAISE,
    ], [CHINUP, Y_RAISE]),
    slot([
      ex('Pallof press', ['abdomen'], 'Anchor the band at chest height beside you. Hold the handle at your chest, press it straight out, hold for 2 seconds without turning, then bring it back.',
        { easier: 'Stand closer to the anchor.', harder: 'Step further from the anchor, or use a stronger band.', side: 'side', needs: ['bands'] }),
      DEAD_BUG,
    ], [
      ex('Hollow body hold', ['abdomen'], 'Lie on your back, low back pressed into the floor. Lift your shoulders and legs a few inches, arms by your ears. Hold.',
        { easier: 'Bend your knees and keep your arms by your sides.', harder: 'Lower your legs closer to the floor.', unit: 'seconds' }),
    ]),
  ],
};

// Balance examples named in the guidelines; done next to something sturdy to hold.
const BALANCE = [
  ex('Stand on one leg', [], 'Stand next to a counter or chair. Lift one foot and hold, then switch sides.',
    { easier: 'Keep a fingertip on the counter.', harder: 'Keep your hand just above the counter, not touching it.', unit: 'seconds', side: 'leg' }),
  ex('Walk backward', [], 'Walk slowly backward along a counter or wall.',
    { easier: 'Keep one hand on the counter.', harder: 'Take slower, longer steps, hand just above the counter.', unit: 'steps' }),
];

const LEVELS = {
  new: { sets: 1, label: 'New to strength training' },
  some: { sets: 2, label: 'Some experience' },
  regular: { sets: 3, label: 'Train regularly' },
};

function dose(e, sets) {
  const count = sets === 1 ? '1 set' : `${sets} sets`;
  const [lo, hi] = RANGES[e.unit], each = e.side ? ` each ${e.side}` : '';
  return e.unit === 'seconds' ? `${count}, hold ${lo}–${hi} seconds${each}` : `${count} of ${lo}–${hi} ${e.unit}${each}`;
}

const VERSIONS = ['easier', 'standard', 'harder'];
const versionText = (e, v) => v === 'standard' ? 'the standard version.' : e[v];

// Advice from what the person did on their last set, one step from the version they did.
function nextStep(e, value, version = 'standard') {
  const [lo, hi] = RANGES[e.unit], i = VERSIONS.indexOf(version);
  if (value < lo) return i > 0
    ? `Under ${lo} ${e.unit}. Next time try: ${versionText(e, VERSIONS[i - 1])}`
    : `Under ${lo} ${e.unit}. Stay with the easier version and do as many as you can.`;
  if (value >= hi) return i < 2
    ? `You reached ${hi} ${e.unit}. Next time try: ${versionText(e, VERSIONS[i + 1])}`
    : `You reached ${hi} ${e.unit} on the harder version. Next time add ${e.groups.length ? 'weight, a set' : 'a set'} or another day.`; // balance moves have no groups and take no weight
  return `Next time aim for ${Math.min(hi, value + (e.unit === 'seconds' ? 5 : 1))} ${e.unit}.`;
}

// The log saved in the browser: { [exercise name]: { value, version, t } }. Drops anything malformed.
function readLog(text) {
  let log;
  try { log = JSON.parse(text || '{}'); } catch (err) { return {}; }
  if (!log || typeof log !== 'object' || Array.isArray(log)) return {};
  for (const k of Object.keys(log)) {
    const x = log[k];
    if (!x || !Number.isFinite(x.value) || !Number.isFinite(x.t)) delete log[k];
    else if (!VERSIONS.includes(x.version)) x.version = 'standard'; // entries saved before versions existed
  }
  return log;
}

// One logged set from the page's inputs, or null when the box is empty or not a number (which clears the entry).
function logEntry(text, version, t) {
  const value = Math.round(Number(text));
  if (text.trim() === '' || !Number.isFinite(value) || value < 0) return null;
  return { value, version: VERSIONS.includes(version) ? version : 'standard', t };
}

// General guidance, not from the guidelines.
const WARMUP = { minutes: 5, how: 'March in place for 1 minute, 10 arm circles each way, 10 slow squats, then 1 light set of your first exercise.' };

// Session length estimate: seconds of work per set (doubled for each-side work) plus 90 s rest, the middle of 1-2 minutes.
const WORK_SECONDS = { reps: 30, seconds: 45, steps: 30 }, REST_SECONDS = 90;
function minutes(exercises, sets) {
  const perRound = exercises.reduce((sum, e) => sum + WORK_SECONDS[e.unit] * (e.side ? 2 : 1) + REST_SECONDS, 0);
  return Math.round((WARMUP.minutes + perRound * sets / 60) / 5) * 5;
}

const owns = (gear, needs) => needs.every(n => [].concat(n).some(g => gear.includes(g)));

// gear: array of GEAR keys owned. focus: Calisthenics focus, which tries each slot's bodyweight moves first.
function routine(gear, level, older, focus = false) {
  const lvl = LEVELS[level], unknown = gear.filter(g => !Object.hasOwn(GEAR, g));
  if (!lvl || unknown.length) throw new Error(`unknown choice: ${level}, ${unknown}`);
  return Object.entries(SESSIONS).map(([name, slots]) => {
    const picked = slots.map(s => (focus ? s.cal.concat(s.normal) : s.normal).find(e => owns(gear, e.needs))).filter(Boolean);
    const exercises = picked.concat(older ? BALANCE : []);
    return { name, minutes: minutes(exercises, lvl.sets), exercises: exercises.map(e => ({ ...e, dose: dose(e, lvl.sets) })) };
  });
}

const covered = session => new Set(session.exercises.flatMap(e => e.groups));

// One canonical exercise catalog for the routine, skill paths and guided workouts.
const EXERCISES = [...new Set(Object.values(SESSIONS).flat().flatMap(s => s.normal.concat(s.cal)).concat(BALANCE))];

if (typeof module !== 'undefined') module.exports = {
  GROUPS, GEAR, LEVELS, RANGES, VERSIONS, WARMUP, REST_SECONDS, EXERCISES,
  routine, nextStep, readLog, logEntry, covered, dose, minutes, owns,
};
