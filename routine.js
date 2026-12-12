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

// The 14 muscles the body map shows, each inside one of the guideline's 7 groups.
const MUSCLES = {
  chest: { label: 'Chest', group: 'chest' }, shoulders: { label: 'Shoulders', group: 'shoulders' },
  biceps: { label: 'Biceps', group: 'arms' }, triceps: { label: 'Triceps', group: 'arms' }, forearms: { label: 'Forearms', group: 'arms' },
  abs: { label: 'Abs', group: 'abdomen' }, obliques: { label: 'Obliques', group: 'abdomen' },
  'upper-back': { label: 'Upper back', group: 'back' }, lats: { label: 'Lats', group: 'back' }, 'lower-back': { label: 'Lower back', group: 'back' },
  glutes: { label: 'Glutes', group: 'hips' },
  quads: { label: 'Quads', group: 'legs' }, hamstrings: { label: 'Hamstrings', group: 'legs' }, calves: { label: 'Calves', group: 'legs' },
};

// Muscles each exercise works: "main | helper". General guidance written for this tool.
const TARGETS = {
  'Squat': 'quads glutes | hamstrings', 'Goblet squat': 'quads glutes | abs upper-back', 'Band squat': 'quads glutes | hamstrings',
  'Bulgarian split squat': 'quads glutes | hamstrings', 'Weighted reverse lunge': 'quads glutes | hamstrings forearms',
  'Reverse lunge': 'quads glutes | hamstrings', 'Pistol squat to a chair': 'quads glutes | abs',
  'Push-up': 'chest triceps | shoulders abs', 'Close-grip push-up': 'triceps chest | shoulders abs',
  'Dumbbell bench press': 'chest triceps | shoulders', 'Dumbbell floor press': 'chest triceps | shoulders',
  'Band chest press': 'chest | shoulders triceps', 'Dip': 'chest triceps | shoulders',
  'Pike push-up': 'shoulders triceps | upper-back', 'Overhead press': 'shoulders triceps | abs', 'Band overhead press': 'shoulders triceps',
  'One-arm row': 'lats upper-back | biceps forearms', 'Band row': 'upper-back lats | biceps', 'Doorframe row': 'upper-back lats | biceps forearms',
  'Pull-up': 'lats upper-back | biceps forearms shoulders', 'Chin-up': 'lats biceps | upper-back forearms',
  'Reverse fly': 'upper-back shoulders', 'Band pull-apart': 'upper-back shoulders', 'Prone Y-raise': 'upper-back shoulders | lower-back',
  'Romanian deadlift': 'hamstrings glutes | lower-back forearms', 'Band deadlift': 'glutes hamstrings | lower-back',
  'Kettlebell swing': 'glutes hamstrings | lower-back forearms', 'Single-leg Romanian deadlift': 'hamstrings glutes | lower-back',
  'Glute bridge': 'glutes | hamstrings', 'Single-leg glute bridge': 'glutes | hamstrings', 'Hip thrust': 'glutes | hamstrings',
  'Weighted hip thrust': 'glutes | hamstrings',
  'Plank': 'abs | shoulders obliques', 'Dead bug': 'abs | obliques', 'Hollow body hold': 'abs', 'Hanging knee raise': 'abs | forearms',
  'Pallof press': 'obliques abs', 'Side plank': 'obliques | abs shoulders', 'Superman': 'lower-back glutes | upper-back',
  'Calf raise': 'calves', 'Biceps curl': 'biceps | forearms', 'Band curl': 'biceps | forearms', 'Backpack curl': 'biceps | forearms',
  'Triceps extension': 'triceps', 'Farmer carry': 'forearms | upper-back abs', 'Dead hang': 'forearms lats | shoulders',
  'Wall push-up': 'chest triceps | shoulders abs', 'Kneeling push-up': 'chest triceps | shoulders abs',
  'Split squat': 'quads glutes | hamstrings abs', 'Step-up': 'quads glutes | hamstrings calves',
  'Lateral lunge': 'quads glutes | hamstrings',
  'Kettlebell deadlift': 'glutes hamstrings | quads lower-back forearms',
  'Bent-over dumbbell row': 'lats upper-back | biceps forearms lower-back',
  'Seated band row': 'lats upper-back | biceps forearms',
  'Single-arm overhead press': 'shoulders triceps | abs obliques',
  'Stand on one leg': '', 'Walk backward': '', // balance practice, not muscle work
};

// unit: a key of RANGES. side: 'leg' or 'side' when the range counts for each side.
// needs: gear keys that must all be owned; an inner array means any one of them, e.g. [['dumbbells', 'kettlebell']].
// main/helper: muscles from TARGETS; groups: the guideline groups those muscles belong to.
function ex(name, how, { easier, harder, unit = 'reps', side = '', needs = [] }) {
  if (!Object.hasOwn(TARGETS, name)) throw new Error(`no TARGETS entry for ${name}`);
  const [main, helper = []] = TARGETS[name].split('|').map(part => part.split(' ').filter(Boolean));
  for (const m of [...main, ...helper]) if (!Object.hasOwn(MUSCLES, m)) throw new Error(`unknown muscle ${m} in ${name}`);
  const groups = [...new Set([...main, ...helper].map(m => MUSCLES[m].group))];
  return { name, groups, main, helper, how, easier, harder, unit, side, needs };
}
const WEIGHT = ['dumbbells', 'kettlebell'];

const PUSHUP = ex('Push-up', 'Hands under your shoulders, body straight. Lower your chest toward the floor and push back up.',
  { easier: 'Hands on a kitchen counter or wall.', harder: 'Feet up on a step or low chair.' });
const PLANK = ex('Plank', 'Forearms and toes on the floor, body in a straight line. Hold.',
  { easier: 'Knees on the floor.', harder: 'Lift one foot a few inches; switch feet halfway.', unit: 'seconds' });
const DEAD_BUG = ex('Dead bug', 'Lie on your back, arms up, knees bent over your hips. Lower the opposite arm and leg toward the floor, return, then switch.',
  { easier: 'Move only your legs; keep your arms still.', harder: 'Move slower: 3 seconds down, 3 seconds back.', side: 'side' });
const REVERSE_LUNGE = ex('Reverse lunge', 'Step one foot back and bend both knees, then push back up. Alternate legs.',
  { easier: 'Hold a chair for balance.', harder: 'Hold a full backpack against your chest.', side: 'leg' });
const SL_BRIDGE = ex('Single-leg glute bridge', 'Lie on your back, knees bent, one foot lifted. Push through the other heel to lift your hips, then lower. Do all reps, then switch legs.',
  { easier: 'Two-leg glute bridge.', harder: 'Rest your shoulders on a sofa edge for a bigger range.', side: 'leg' });
const CLOSE_PUSHUP = ex('Close-grip push-up', 'Push-up with your hands a little narrower than your shoulders, elbows close to your sides.',
  { easier: 'Hands on a counter or wall.', harder: 'Feet up on a step or low chair.' });
const Y_RAISE = ex('Prone Y-raise', 'Lie face down, arms overhead in a Y. Lift your arms a few inches, hold for 2 seconds, then lower.',
  { easier: 'Lift one arm at a time.', harder: 'Hold each lift for 5 seconds.' });
const DOORFRAME_ROW = ex('Doorframe row', 'Stand in a solid doorway and grip both sides of the frame at chest height. Lean back with straight arms, then pull your chest to the frame.',
  { easier: 'Lean back less, so you stand more upright.', harder: 'Lean back further, or pull with one arm at a time.' });
const BAR_PULL = { easier: 'Jump to the top, then lower yourself slowly for 3–5 seconds.', harder: 'Pause for 2 seconds at the top, or wear a loaded backpack.', needs: ['bar'] };
const PULLUP = ex('Pull-up', 'Hang from the bar, palms facing away. Pull until your chin is over the bar, then lower slowly.', BAR_PULL);
const CHINUP = ex('Chin-up', 'Hang from the bar, palms facing you. Pull until your chin is over the bar, then lower slowly.', BAR_PULL);
const DIP = ex('Dip', 'Hold yourself up on the bars with straight arms. Bend your elbows until your upper arms are level with the bars, then press up. Rings are much harder than bars.',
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
      ex('Goblet squat', 'Hold a dumbbell or kettlebell at your chest. Squat down and stand up.',
        { easier: 'Squat without weight.', harder: 'Use a heavier weight.', needs: [WEIGHT] }),
      ex('Band squat', 'Stand on the band, handles at your shoulders. Squat down and stand up.',
        { easier: 'Squat without the band.', harder: 'Use a stronger band.', needs: ['bands'] }),
      ex('Squat', 'Feet shoulder-width apart. Sit back and down as if into a chair, then stand up.',
        { easier: 'Sit down onto a chair and stand back up.', harder: 'Pause for 3 seconds at the bottom of each rep.' }),
    ], [
      ex('Bulgarian split squat', 'Stand a stride in front of a chair, rear foot resting on the seat. Lower straight down, then stand up.',
        { easier: 'Keep your back foot on the floor.', harder: 'Pause for 2 seconds at the bottom.', side: 'leg' }),
    ]),
    slot([
      ex('Dumbbell bench press', 'Lie on the bench, dumbbells over your chest. Lower them to the sides of your chest, then press up.',
        { easier: 'Use lighter dumbbells.', harder: 'Use heavier dumbbells.', needs: ['dumbbells', 'bench'] }),
      ex('Dumbbell floor press', 'Lie on your back, dumbbells over your chest. Lower until your elbows touch the floor, then press up.',
        { easier: 'Use lighter dumbbells.', harder: 'Use heavier dumbbells.', needs: ['dumbbells'] }),
      ex('Band chest press', 'Anchor the band behind you at chest height. Press the handles straight forward, then return slowly.',
        { easier: 'Step closer to the anchor.', harder: 'Step further from the anchor, or use a stronger band.', needs: ['bands'] }),
      PUSHUP,
    ], [PUSHUP]),
    slot([
      ex('One-arm row', 'One hand and knee on a bench or chair. Pull the weight to your hip, then lower. Switch sides.',
        { easier: 'Use a lighter weight.', harder: 'Use a heavier weight.', side: 'side', needs: [WEIGHT] }),
      ex('Band row', 'Anchor the band in front of you at chest height. Pull the handles to your ribs, squeezing your shoulder blades.',
        { easier: 'Step closer to the anchor.', harder: 'Step further from the anchor, or use a stronger band.', needs: ['bands'] }),
      PULLUP, // after the rows: most beginners cannot do a pull-up yet; Calisthenics focus puts it first
      DOORFRAME_ROW,
    ], [PULLUP, DOORFRAME_ROW]),
    slot([
      ex('Kettlebell swing', 'Feet wider than your shoulders, kettlebell on the floor in front. Hike it back between your legs, then drive your hips forward to swing it to chest height. Let it fall back and repeat.',
        { easier: 'Kettlebell deadlift: lift it from between your feet and stand tall.', harder: 'Use a heavier kettlebell.', needs: ['kettlebell'] }),
      ex('Romanian deadlift', 'Knees slightly bent, weights in front of your thighs. Hinge at your hips with a flat back, sliding the weights down your legs, then stand tall.',
        { easier: 'Use less weight and stop at your knees.', harder: 'Use a heavier weight.', needs: [WEIGHT] }),
      ex('Band deadlift', 'Stand on the band. Hinge at your hips with a flat back, then stand tall.',
        { easier: 'Use a lighter band.', harder: 'Use a stronger band.', needs: ['bands'] }),
      ex('Glute bridge', 'Lie on your back, knees bent. Push through your heels to lift your hips, then lower slowly.',
        { easier: 'Lift your hips only halfway.', harder: 'Single-leg glute bridge.' }),
    ], [
      ex('Single-leg Romanian deadlift', 'Stand on one leg, a hand on a chair if needed. Hinge forward with a flat back as the other leg reaches behind you, then stand tall.',
        { easier: 'Keep the toes of your back foot on the floor.', harder: 'Hold a full backpack in the opposite hand.', side: 'leg' }),
    ]),
    slot([PLANK], [
      ex('Hanging knee raise', 'Hang from the bar, or hold yourself up on the dip bars. Lift your knees toward your chest, then lower slowly.',
        { easier: 'Lift your knees only to hip height.', harder: 'Lift straight legs.', needs: [['bar', 'dip']] }),
    ]),
  ],
  B: [
    slot([
      ex('Weighted reverse lunge', 'Hold a dumbbell in each hand, or a kettlebell at your chest. Step one foot back and bend both knees, then push back up. Alternate legs.',
        { easier: 'No weight, holding a chair.', harder: 'Use a heavier weight.', side: 'leg', needs: [WEIGHT] }),
      REVERSE_LUNGE,
    ], [
      ex('Pistol squat to a chair', 'Stand on one leg in front of a chair, the other leg out in front. Lower until you sit, then stand back up on the same leg.',
        { easier: 'Sit down on one leg, stand up on two.', harder: 'Use a lower seat, like a step.', side: 'leg' }),
    ]),
    slot([
      ex('Weighted hip thrust', 'Upper back against the bench, a weight resting on your hips. Push through your heels to lift your hips level, then lower.',
        { easier: 'Do it with no weight.', harder: 'Use a heavier weight.', needs: [WEIGHT, 'bench'] }),
      ex('Hip thrust', 'Upper back against the bench, feet flat. Push through your heels to lift your hips level, then lower.',
        { easier: 'Do it as a glute bridge on the floor.', harder: 'Pause for 2 seconds at the top.', needs: ['bench'] }),
      SL_BRIDGE,
    ], [SL_BRIDGE]),
    slot([DIP, CLOSE_PUSHUP]),
    slot([
      ex('Overhead press', 'Weights at your shoulders. Press overhead, then lower slowly.',
        { easier: 'Do it seated, with less weight.', harder: 'Use a heavier weight.', needs: [WEIGHT] }),
      ex('Band overhead press', 'Stand on the band, handles at your shoulders. Press overhead, then lower slowly.',
        { easier: 'Do it seated, with a lighter band.', harder: 'Use a stronger band.', needs: ['bands'] }),
    ], [
      ex('Pike push-up', 'Hands and feet on the floor, hips high in an upside-down V. Bend your elbows to bring your head toward the floor, then push back up.',
        { easier: 'Hands on a sturdy step or low chair.', harder: 'Feet up on a chair.' }),
    ]),
    slot([
      CHINUP, // Session A keeps a row for beginners; B uses the bar if you have one
      ex('Reverse fly', 'Hinge forward with a flat back, light dumbbells hanging. Lift your arms out to the sides, then lower.',
        { easier: 'Do it with no weight.', harder: 'Use heavier dumbbells and pause 2 seconds at the top.', needs: ['dumbbells'] }),
      ex('Band pull-apart', 'Hold the band in front of your chest with straight arms. Pull it apart until it touches your chest.',
        { easier: 'Hold the band with your hands further apart.', harder: 'Hold your hands closer together, or use a stronger band.', needs: ['bands'] }),
      Y_RAISE,
    ], [CHINUP, Y_RAISE]),
    slot([
      ex('Pallof press', 'Anchor the band at chest height beside you. Hold the handle at your chest, press it straight out, hold for 2 seconds without turning, then bring it back.',
        { easier: 'Stand closer to the anchor.', harder: 'Step further from the anchor, or use a stronger band.', side: 'side', needs: ['bands'] }),
      DEAD_BUG,
    ], [
      ex('Hollow body hold', 'Lie on your back, low back pressed into the floor. Lift your shoulders and legs a few inches, arms by your ears. Hold.',
        { easier: 'Bend your knees and keep your arms by your sides.', harder: 'Lower your legs closer to the floor.', unit: 'seconds' }),
    ]),
  ],
};

// Exercises you can add from the muscle map, outside the suggested sessions.
const EXTRAS = [
  ex('Wall push-up', 'Place your hands on a wall at chest height. Step your feet back, keep your body straight, and bend your elbows to bring your chest toward the wall. Press away.',
    { easier: 'Stand closer to the wall.', harder: 'Step a little farther from the wall.' }),
  ex('Kneeling push-up', 'Start with hands under your shoulders and knees on the floor. Keep a straight line from shoulders to knees. Lower your chest, then press up.',
    { easier: 'Lower partway.', harder: 'Pause for 2 seconds near the floor.' }),
  ex('Split squat', 'Stand with one foot forward and your back heel lifted. Keep both feet in place as you bend both knees and lower straight down. Stand back up, then switch legs after your set.',
    { easier: 'Lower partway.', harder: 'Pause for 2 seconds at the bottom.', side: 'leg' }),
  ex('Step-up', 'Place your whole foot on a low, sturdy stair. Press through that foot to step up, then lower the trailing foot back to the floor with control. Switch legs after your set.',
    { easier: 'Use a lower step and hold a railing.', harder: 'Pause for 2 seconds at the top.', side: 'leg' }),
  ex('Lateral lunge', 'Start with feet wide and toes pointing forward. Bend one knee and sit your hips back over that foot while keeping the other leg straight. Return to the middle and switch sides.',
    { easier: 'Bend your knee less.', harder: 'Pause for 2 seconds at the bottom.', side: 'leg' }),
  ex('Kettlebell deadlift', 'Stand with the kettlebell between your feet. Bend at your hips and knees to grip it with both hands. Stand tall, then lower it back to the floor under control.',
    { easier: 'Start with a lighter kettlebell.', harder: 'Use a heavier kettlebell.', needs: ['kettlebell'] }),
  ex('Bent-over dumbbell row', 'Hold a dumbbell in each hand. Hinge forward with soft knees and a flat back. Pull both elbows back toward your hips, then slowly straighten your arms.',
    { easier: 'Use lighter dumbbells.', harder: 'Pause for 2 seconds with your elbows back.', needs: ['dumbbells'] }),
  ex('Seated band row', 'Sit facing a securely anchored band with your legs out in front and knees slightly bent. Pull your elbows toward your ribs, then reach forward without leaning.',
    { easier: 'Use a lighter band.', harder: 'Pause for 2 seconds with your elbows back.', needs: ['bands'] }),
  ex('Single-arm overhead press', 'Hold a dumbbell or kettlebell at one shoulder. Press it overhead without leaning, then lower it to your shoulder. Switch arms after your set.',
    { easier: 'Sit down and use a lighter weight.', harder: 'Use a heavier weight.', side: 'side', needs: [WEIGHT] }),
  ex('Calf raise', 'Stand with the balls of your feet on a step, holding a counter or rail. Rise onto your toes, then lower your heels below the step.',
    { easier: 'Do it on the flat floor.', harder: 'Pause for 2 seconds at the top, or hold a backpack.' }),
  ex('Side plank', 'Lie on your side, forearm under your shoulder, feet stacked. Lift your hips so your body is straight. Hold, then switch sides.',
    { easier: 'Bend your knees and keep them on the floor.', harder: 'Lift your top leg a few inches.', unit: 'seconds', side: 'side' }),
  ex('Superman', 'Lie face down, arms overhead. Lift your arms, chest and legs a few inches, hold for 2 seconds, then lower.',
    { easier: 'Lift only your arms and chest.', harder: 'Hold each lift for 5 seconds.' }),
  ex('Biceps curl', 'Hold dumbbells or a kettlebell at your sides, palms forward. Curl them to your shoulders, then lower slowly.',
    { easier: 'Use a lighter weight.', harder: 'Use a heavier weight.', needs: [WEIGHT] }),
  ex('Band curl', 'Stand on the band, palms forward. Curl the handles to your shoulders, then lower slowly.',
    { easier: 'Use a lighter band.', harder: 'Use a stronger band, and lower for 3 seconds.', needs: ['bands'] }),
  ex('Backpack curl', 'Put some weight in a backpack, like books. Hold it by the straps, palms up, curl it to your chest, then lower slowly.',
    { easier: 'Take some books out.', harder: 'Add more books.' }),
  ex('Triceps extension', 'Hold one dumbbell or a kettlebell overhead with both hands. Bend your elbows to lower it behind your head, then straighten your arms.',
    { easier: 'Use a lighter weight, and sit down.', harder: 'Use a heavier weight.', needs: [WEIGHT] }),
  ex('Farmer carry', 'Hold something heavy in each hand: dumbbells, a kettlebell, or full shopping bags. Stand tall and walk slowly.',
    { easier: 'Use a lighter weight.', harder: 'Use a heavier weight, or carry in one hand and switch halfway.', unit: 'seconds' }),
  ex('Dead hang', 'Hang from the bar with straight arms, shoulders pulled slightly down. Hold.',
    { easier: 'Keep your feet on a chair to take some weight.', harder: 'Grip towels looped over the bar.', unit: 'seconds', needs: ['bar'] }),
];

// Balance examples named in the guidelines; done next to something sturdy to hold.
const BALANCE = [
  ex('Stand on one leg', 'Stand next to a counter or chair. Lift one foot and hold, then switch sides.',
    { easier: 'Keep a fingertip on the counter.', harder: 'Keep your hand just above the counter, not touching it.', unit: 'seconds', side: 'leg' }),
  ex('Walk backward', 'Walk slowly backward along a counter or wall.',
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

// The starting point for your own routine: the first generated session (full-body, about 5 exercises).
const suggested = (gear, level, focus) => routine(gear, level, false, focus)[0].exercises.map(e => e.name);

// Your own routine from exercise names, in order. Unknown, balance-only and repeated names are dropped.
// Moves needing gear you don't own go to `missing` and stay out of the workout; 65+ adds the balance moves.
// Named 'A' because saved workout history accepts sessions 'A' and 'B'.
function buildRoutine(names, gear, level, older) {
  const lvl = LEVELS[level];
  if (!lvl) throw new Error(`unknown level: ${level}`);
  const picked = [...new Set(names)].map(n => EXERCISES.find(e => e.name === n && e.main.length)).filter(Boolean);
  const exercises = picked.filter(e => owns(gear, e.needs)).concat(older ? BALANCE : []);
  return {
    name: 'A', minutes: minutes(exercises, lvl.sets),
    exercises: exercises.map(e => ({ ...e, dose: dose(e, lvl.sets) })),
    missing: picked.filter(e => !owns(gear, e.needs)),
  };
}

// Move `name` one place up (dir -1) or down (+1) among the exercises shown in order (`shown`), by swapping it
// with its neighbour there. Other names in the list (such as ones waiting for gear) keep their places.
function moveInRoutine(names, shown, name, dir) {
  const other = shown[shown.indexOf(name) + dir];
  if (!shown.includes(name) || !other) return names;
  const result = [...names], a = result.indexOf(name), b = result.indexOf(other);
  [result[a], result[b]] = [result[b], result[a]];
  return result;
}

// Ways to train muscles the routine doesn't work at all, swaps first. A swap replaces one exercise in place and
// is offered only if the new move shares a main muscle with the old one and no muscle you already train
// loses work (main stays main). An add is offered only for gaps
// no swap covers. Only untouched muscles count, so suggestions stop once every muscle gets some work.
// Returns up to `count` of { type: 'swap' | 'add', out (swap only), exercise, covers: [muscle keys] }.
function improvements(exercises, gear, count = 2) {
  const levels = muscleLevels(exercises), names = new Set(exercises.map(e => e.name));
  const gaps = new Set(Object.keys(MUSCLES).filter(m => !levels[m]));
  const pool = EXERCISES.filter(e => e.main.length && owns(gear, e.needs) && !names.has(e.name));
  const keeps = trial => {
    const after = muscleLevels(trial);
    return Object.keys(levels).every(m => (after[m] || 0) >= levels[m]);
  };
  const options = [];
  for (const out of exercises.filter(e => e.main.length))
    for (const e of pool)
      if (e.main.some(m => out.main.includes(m)) && keeps(exercises.map(x => (x === out ? e : x))))
        options.push({ type: 'swap', out, exercise: e });
  for (const e of pool) options.push({ type: 'add', exercise: e });
  const picks = [];
  while (gaps.size && picks.length < count) {
    const covering = o => o.exercise.main.filter(m => gaps.has(m));
    const best = options
      .filter(o => covering(o).length && !picks.some(p => p.exercise === o.exercise || (o.out && p.out === o.out)))
      .sort((a, b) => (a.type === 'swap' ? 0 : 1) - (b.type === 'swap' ? 0 : 1)
        || covering(b).length - covering(a).length || a.exercise.needs.length - b.exercise.needs.length)[0];
    if (!best) break;
    const covers = covering(best);
    covers.forEach(m => gaps.delete(m));
    picks.push({ ...best, covers });
  }
  return picks;
}

// About how many minutes one exercise adds at a given number of sets (work plus rest per set).
const addedMinutes = (e, sets) => Math.max(1, Math.round((WORK_SECONDS[e.unit] * (e.side ? 2 : 1) + REST_SECONDS) * sets / 60));

// How a list of exercises works each muscle: 2 = main work, 1 = helper only, missing = not at all.
function muscleLevels(exercises) {
  const levels = {};
  for (const e of exercises) {
    for (const m of e.helper) levels[m] = Math.max(levels[m] || 0, 1);
    for (const m of e.main) levels[m] = 2;
  }
  return levels;
}

const covered = session => new Set(session.exercises.flatMap(e => e.groups));

// One canonical exercise catalog for the routine, skill paths and guided workouts.
const EXERCISES = [...new Set(Object.values(SESSIONS).flat().flatMap(s => s.normal.concat(s.cal)).concat(BALANCE, EXTRAS))];

if (typeof module !== 'undefined') module.exports = {
  GROUPS, MUSCLES, GEAR, LEVELS, RANGES, VERSIONS, WARMUP, REST_SECONDS, EXERCISES,
  routine, suggested, buildRoutine, moveInRoutine, muscleLevels, improvements, addedMinutes, nextStep, readLog, logEntry, covered, dose, minutes, owns,
};
