// Strength routine data and logic. Rules come from the US Physical Activity Guidelines (2nd ed.),
// summarized on the Health Optimizer Exercise page: https://toneyzhen.github.io/health-optimizer/exercise.html
// - work all major muscle groups (below) on 2 or more days a week
// - 1 set of 8-12 reps is effective; 2 or 3 sets may be more effective
// - go to the point where another rep would be difficult
// - 65+: add balance training (examples: standing on one leg, walking backward)
const GROUPS = ['legs', 'hips', 'back', 'abdomen', 'chest', 'shoulders', 'arms'];

// Target range per set for each kind of exercise. Reps follow the guidelines; hold and step ranges are general guidance.
const RANGES = { reps: [8, 12], seconds: [20, 60], steps: [10, 20] };

// unit: a key of RANGES. side: 'leg' or 'side' when the range counts for each side.
const ex = (name, groups, how, { easier, harder, unit = 'reps', side = '' }) => ({ name, groups, how, easier, harder, unit, side });

// Used in more than one list; defined once so the cues stay the same everywhere.
const PUSHUP = ex('Push-up', ['chest', 'shoulders', 'arms'], 'Hands under your shoulders, body straight. Lower your chest toward the floor and push back up.',
  { easier: 'Hands on a kitchen counter or wall.', harder: 'Feet up on a step or low chair.' });
const PLANK = ex('Plank', ['abdomen', 'shoulders'], 'Forearms and toes on the floor, body in a straight line. Hold.',
  { easier: 'Knees on the floor.', harder: 'Lift one foot a few inches; switch feet halfway.', unit: 'seconds' });
const DEAD_BUG = ex('Dead bug', ['abdomen'], 'Lie on your back, arms up, knees bent over your hips. Lower the opposite arm and leg toward the floor, return, then switch.',
  { easier: 'Move only your legs; keep your arms still.', harder: 'Move slower: 3 seconds down, 3 seconds back.', side: 'side' });
const REVERSE_LUNGE = ex('Reverse lunge', ['legs', 'hips'], 'Step one foot back and bend both knees, then push back up. Alternate legs.',
  { easier: 'Hold a chair for balance.', harder: 'Hold a full backpack against your chest.', side: 'leg' });

const LIBRARY = {
  none: {
    A: [
      ex('Squat', ['legs', 'hips'], 'Feet shoulder-width apart. Sit back and down as if into a chair, then stand up.',
        { easier: 'Sit down onto a chair and stand back up.', harder: 'Pause for 3 seconds at the bottom of each rep.' }),
      ex('Glute bridge', ['hips', 'legs'], 'Lie on your back, knees bent. Push through your heels to lift your hips, then lower slowly.',
        { easier: 'Lift your hips only halfway.', harder: 'Single-leg glute bridge.' }),
      PUSHUP,
      ex('Doorframe row', ['back', 'arms'], 'Stand in a solid doorway and grip both sides of the frame at chest height. Lean back with straight arms, then pull your chest to the frame.',
        { easier: 'Lean back less, so you stand more upright.', harder: 'Lean back further, or pull with one arm at a time.' }),
      PLANK,
    ],
    B: [
      REVERSE_LUNGE,
      ex('Single-leg glute bridge', ['hips', 'legs'], 'Like a glute bridge with one foot lifted. Do all reps, then switch legs.',
        { easier: 'Two-leg glute bridge.', harder: 'Rest your shoulders on a sofa edge for a bigger range.', side: 'leg' }),
      ex('Close-grip push-up', ['chest', 'arms', 'shoulders'], 'Push-up with your hands a little narrower than your shoulders, elbows close to your sides.',
        { easier: 'Hands on a counter or wall.', harder: 'Feet up on a step or low chair.' }),
      ex('Prone Y-raise', ['back', 'shoulders'], 'Lie face down, arms overhead in a Y. Lift your arms a few inches, hold for 2 seconds, then lower.',
        { easier: 'Lift one arm at a time.', harder: 'Hold each lift for 5 seconds.' }),
      DEAD_BUG,
    ],
  },
  bands: {
    A: [
      ex('Band squat', ['legs', 'hips'], 'Stand on the band, handles at your shoulders. Squat down and stand up.',
        { easier: 'Squat without the band.', harder: 'Use a stronger band.' }),
      ex('Band chest press', ['chest', 'shoulders', 'arms'], 'Anchor the band behind you at chest height. Press the handles straight forward, then return slowly.',
        { easier: 'Step closer to the anchor.', harder: 'Step further from the anchor, or use a stronger band.' }),
      ex('Band row', ['back', 'arms'], 'Anchor the band in front of you at chest height. Pull the handles to your ribs, squeezing your shoulder blades.',
        { easier: 'Step closer to the anchor.', harder: 'Step further from the anchor, or use a stronger band.' }),
      ex('Band deadlift', ['hips', 'back', 'legs'], 'Stand on the band. Hinge at your hips with a flat back, then stand tall.',
        { easier: 'Use a lighter band.', harder: 'Use a stronger band.' }),
      PLANK,
    ],
    B: [
      REVERSE_LUNGE,
      ex('Band overhead press', ['shoulders', 'arms'], 'Stand on the band, handles at your shoulders. Press overhead, then lower slowly.',
        { easier: 'Do it seated, with a lighter band.', harder: 'Use a stronger band.' }),
      ex('Band pull-apart', ['back', 'shoulders'], 'Hold the band in front of your chest with straight arms. Pull it apart until it touches your chest.',
        { easier: 'Hold the band with your hands further apart.', harder: 'Hold your hands closer together, or use a stronger band.' }),
      PUSHUP,
      ex('Band biceps curl', ['arms'], 'Stand on the band, palms forward. Curl the handles to your shoulders, then lower slowly.',
        { easier: 'Use a lighter band.', harder: 'Use a stronger band, and lower for 3 seconds.' }),
      DEAD_BUG,
    ],
  },
  dumbbells: {
    A: [
      ex('Goblet squat', ['legs', 'hips'], 'Hold one dumbbell at your chest. Squat down and stand up.',
        { easier: 'Squat without weight.', harder: 'Use a heavier dumbbell.' }),
      ex('Dumbbell floor press', ['chest', 'shoulders', 'arms'], 'Lie on your back, dumbbells over your chest. Lower until your elbows touch the floor, then press up.',
        { easier: 'Use lighter dumbbells.', harder: 'Use heavier dumbbells.' }),
      ex('One-arm row', ['back', 'arms'], 'One hand and knee on a bench or chair. Pull the dumbbell to your hip, then lower. Switch sides.',
        { easier: 'Use a lighter dumbbell.', harder: 'Use a heavier dumbbell.', side: 'side' }),
      ex('Romanian deadlift', ['hips', 'back', 'legs'], 'Knees slightly bent. Hinge at your hips with a flat back, sliding the dumbbells down your legs, then stand tall.',
        { easier: 'Use lighter dumbbells and stop at your knees.', harder: 'Use heavier dumbbells.' }),
      PLANK,
    ],
    B: [
      ex('Dumbbell reverse lunge', ['legs', 'hips'], 'Hold a dumbbell in each hand. Step one foot back and bend both knees, then push back up. Alternate legs.',
        { easier: 'No weight, holding a chair.', harder: 'Use heavier dumbbells.', side: 'leg' }),
      ex('Overhead press', ['shoulders', 'arms'], 'Dumbbells at your shoulders. Press overhead, then lower slowly.',
        { easier: 'Do it seated, with lighter dumbbells.', harder: 'Use heavier dumbbells.' }),
      ex('Reverse fly', ['back', 'shoulders'], 'Hinge forward with a flat back, light dumbbells hanging. Lift your arms out to the sides, then lower.',
        { easier: 'Do it with no weight.', harder: 'Use heavier dumbbells and pause 2 seconds at the top.' }),
      PUSHUP,
      ex('Biceps curl', ['arms'], 'Palms forward. Curl the dumbbells to your shoulders, then lower slowly.',
        { easier: 'Use lighter dumbbells.', harder: 'Use heavier dumbbells.' }),
      DEAD_BUG,
    ],
  },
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
    : `You reached ${hi} ${e.unit} on the harder version. Next time add weight, a set or another day.`;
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

function routine(equipment, level, older) {
  const lib = LIBRARY[equipment], lvl = LEVELS[level];
  if (!lib || !lvl) throw new Error(`unknown choice: ${equipment}, ${level}`);
  return ['A', 'B'].map(name => {
    const exercises = lib[name].concat(older ? BALANCE : []);
    return { name, minutes: minutes(exercises, lvl.sets), exercises: exercises.map(e => ({ ...e, dose: dose(e, lvl.sets) })) };
  });
}

const covered = session => new Set(session.exercises.flatMap(e => e.groups));

if (typeof module !== 'undefined') module.exports = { GROUPS, LIBRARY, LEVELS, routine, nextStep, readLog, logEntry, covered };
