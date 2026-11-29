// Strength routine data and logic. Rules come from the US Physical Activity Guidelines (2nd ed.),
// summarized on the Health Optimizer Exercise page: https://toneyzhen.github.io/health-optimizer/exercise.html
// - work all major muscle groups (below) on 2 or more days a week
// - 1 set of 8-12 reps is effective; 2 or 3 sets may be more effective
// - go to the point where another rep would be difficult
// - 65+: add balance training (examples: standing on one leg, walking backward)
const GROUPS = ['legs', 'hips', 'back', 'abdomen', 'chest', 'shoulders', 'arms'];

const ex = (name, groups, how, easier = '', hold = false) => ({ name, groups, how, easier, hold });

const LIBRARY = {
  none: {
    A: [
      ex('Squat', ['legs', 'hips'], 'Feet shoulder-width apart. Sit back and down as if into a chair, then stand up.', 'Sit down onto a chair and stand back up.'),
      ex('Glute bridge', ['hips', 'legs'], 'Lie on your back, knees bent. Push through your heels to lift your hips, then lower slowly.'),
      ex('Push-up', ['chest', 'shoulders', 'arms'], 'Hands under your shoulders, body straight. Lower your chest toward the floor and push back up.', 'Hands on a kitchen counter or wall.'),
      ex('Superman', ['back', 'shoulders'], 'Lie face down. Lift your arms, chest and legs a few inches, hold for 2 seconds, then lower.'),
      ex('Plank', ['abdomen', 'shoulders'], 'Forearms and toes on the floor, body in a straight line. Hold.', 'Knees on the floor.', true),
    ],
    B: [
      ex('Reverse lunge', ['legs', 'hips'], 'Step one foot back and bend both knees, then push back up. Alternate legs.', 'Hold a chair for balance.'),
      ex('Single-leg glute bridge', ['hips', 'legs'], 'Like a glute bridge with one foot lifted. Do all reps, then switch legs.', 'Two-leg glute bridge.'),
      ex('Close-grip push-up', ['chest', 'arms', 'shoulders'], 'Push-up with your hands a little narrower than your shoulders, elbows close to your sides.', 'Hands on a counter or wall.'),
      ex('Prone Y-raise', ['back', 'shoulders'], 'Lie face down, arms overhead in a Y. Lift your arms a few inches, hold for 2 seconds, then lower.'),
      ex('Dead bug', ['abdomen'], 'Lie on your back, arms up, knees bent over your hips. Lower the opposite arm and leg toward the floor, return, then switch.'),
    ],
  },
  bands: {
    A: [
      ex('Band squat', ['legs', 'hips'], 'Stand on the band, handles at your shoulders. Squat down and stand up.', 'Squat without the band.'),
      ex('Band chest press', ['chest', 'shoulders', 'arms'], 'Anchor the band behind you at chest height. Press the handles straight forward, then return slowly.'),
      ex('Band row', ['back', 'arms'], 'Anchor the band in front of you at chest height. Pull the handles to your ribs, squeezing your shoulder blades.'),
      ex('Band deadlift', ['hips', 'back', 'legs'], 'Stand on the band. Hinge at your hips with a flat back, then stand tall.'),
      ex('Plank', ['abdomen', 'shoulders'], 'Forearms and toes on the floor, body in a straight line. Hold.', 'Knees on the floor.', true),
    ],
    B: [
      ex('Reverse lunge', ['legs', 'hips'], 'Step one foot back and bend both knees, then push back up. Alternate legs.', 'Hold a chair for balance.'),
      ex('Band overhead press', ['shoulders', 'arms'], 'Stand on the band, handles at your shoulders. Press overhead, then lower slowly.'),
      ex('Band pull-apart', ['back', 'shoulders'], 'Hold the band in front of your chest with straight arms. Pull it apart until it touches your chest.'),
      ex('Push-up', ['chest', 'shoulders', 'arms'], 'Hands under your shoulders, body straight. Lower your chest toward the floor and push back up.', 'Hands on a kitchen counter or wall.'),
      ex('Band biceps curl', ['arms'], 'Stand on the band, palms forward. Curl the handles to your shoulders, then lower slowly.'),
      ex('Dead bug', ['abdomen'], 'Lie on your back, arms up, knees bent over your hips. Lower the opposite arm and leg toward the floor, return, then switch.'),
    ],
  },
  dumbbells: {
    A: [
      ex('Goblet squat', ['legs', 'hips'], 'Hold one dumbbell at your chest. Squat down and stand up.', 'Squat without weight.'),
      ex('Dumbbell floor press', ['chest', 'shoulders', 'arms'], 'Lie on your back, dumbbells over your chest. Lower until your elbows touch the floor, then press up.'),
      ex('One-arm row', ['back', 'arms'], 'One hand and knee on a bench or chair. Pull the dumbbell to your hip, then lower. Switch sides.'),
      ex('Romanian deadlift', ['hips', 'back', 'legs'], 'Knees slightly bent. Hinge at your hips with a flat back, sliding the dumbbells down your legs, then stand tall.'),
      ex('Plank', ['abdomen', 'shoulders'], 'Forearms and toes on the floor, body in a straight line. Hold.', 'Knees on the floor.', true),
    ],
    B: [
      ex('Dumbbell reverse lunge', ['legs', 'hips'], 'Hold a dumbbell in each hand. Step one foot back and bend both knees, then push back up. Alternate legs.', 'No weight, holding a chair.'),
      ex('Overhead press', ['shoulders', 'arms'], 'Dumbbells at your shoulders. Press overhead, then lower slowly.', 'Do it seated.'),
      ex('Reverse fly', ['back', 'shoulders'], 'Hinge forward with a flat back, light dumbbells hanging. Lift your arms out to the sides, then lower.'),
      ex('Push-up', ['chest', 'shoulders', 'arms'], 'Hands under your shoulders, body straight. Lower your chest toward the floor and push back up.', 'Hands on a kitchen counter or wall.'),
      ex('Biceps curl', ['arms'], 'Palms forward. Curl the dumbbells to your shoulders, then lower slowly.'),
      ex('Dead bug', ['abdomen'], 'Lie on your back, arms up, knees bent over your hips. Lower the opposite arm and leg toward the floor, return, then switch.'),
    ],
  },
};

// Balance examples named in the guidelines; done next to something sturdy to hold.
const BALANCE = [
  ex('Stand on one leg', [], 'Stand next to a counter or chair. Lift one foot and hold, then switch sides.', 'Keep a fingertip on the counter.', true),
  ex('Walk backward', [], 'Walk slowly backward along a counter or wall. Each step counts as one rep.', 'Keep one hand on the counter.'),
];

const LEVELS = {
  new: { sets: 1, label: 'New to strength training' },
  some: { sets: 2, label: 'Some experience' },
  regular: { sets: 3, label: 'Train regularly' },
};

function dose(e, sets) {
  const count = sets === 1 ? '1 set' : `${sets} sets`;
  return e.hold ? `${count}, hold until good form gets hard` : `${count} of 8–12 reps`;
}

function routine(equipment, level, older) {
  const lib = LIBRARY[equipment], lvl = LEVELS[level];
  if (!lib || !lvl) throw new Error(`unknown choice: ${equipment}, ${level}`);
  return ['A', 'B'].map(name => ({
    name,
    exercises: lib[name].concat(older ? BALANCE : []).map(e => ({ ...e, dose: dose(e, lvl.sets) })),
  }));
}

const covered = session => new Set(session.exercises.flatMap(e => e.groups));

if (typeof module !== 'undefined') module.exports = { GROUPS, LIBRARY, LEVELS, routine, covered };
