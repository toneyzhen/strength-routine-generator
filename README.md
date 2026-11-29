# Strength Routine Generator

Pick your equipment (none, resistance bands or dumbbells), your experience, and whether you're 65 or older. You get two full-body sessions, A and B, that work every major muscle group the US Physical Activity Guidelines name: legs, hips, back, abdomen, chest, shoulders and arms. A print button gives you a copy for the gym.

Part of [Health Optimizer](https://toneyzhen.github.io/health-optimizer/), the tool for the Exercise pillar.

**Use it:** open `index.html` in a browser. No install, no server, no build. Your choices are remembered in this browser only.

## Where the rules come from

From the *Physical Activity Guidelines for Americans, 2nd edition* (2018), summarized on the [Health Optimizer Exercise page](https://toneyzhen.github.io/health-optimizer/exercise.html):

| Rule | In the tool |
|------|-------------|
| Muscle-strengthening on 2 or more days a week, all major muscle groups | Two sessions; a test checks each one covers all 7 groups |
| 1 set of 8–12 reps is effective; 2 or 3 sets may be more effective | New: 1 set. Some experience: 2. Train regularly: 3 |
| Work to the point where another rep would be difficult | "How hard" note |
| Increase weight, sets, reps or days gradually; beginners can start at 1 day a week, light effort | "How to progress" and the beginner note |
| 65+: add balance training (examples: standing on one leg, walking backward) | Two balance moves added to both sessions |

The exercise list itself (names, cues, easier versions) is general guidance written for this tool, not taken from the guidelines.

## Files

- `routine.js`: the exercise list and the rules. Edit exercises here.
- `index.html`: the page.
- `test.js`: run `node test.js` after changing `routine.js`. It fails if a session misses a muscle group, repeats an exercise, or gets the sets wrong.

## Design

Same palette and fonts as Health Optimizer. The colors are copied into `index.html`, not linked, so a change to the hub can't break this tool.

General information, not medical advice.
