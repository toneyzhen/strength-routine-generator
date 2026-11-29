# Strength Routine Generator

Toggle the gear you have (any mix of resistance bands, dumbbells, kettlebell, bench, pull-up bar, dip bars or rings), your experience, and whether you're 65 or older. A Calisthenics focus switch picks bodyweight moves first, such as pull-ups, dips and split squats. You get two full-body sessions, A and B, that work every major muscle group the US Physical Activity Guidelines name: legs, hips, back, abdomen, chest, shoulders and arms. Each session starts with a 5-minute warm-up and shows about how long it takes. Each exercise has an easier and a harder version and a link to a demo video search. After a set, type what you did and which version (easier, standard, harder), and the page tells you what to aim for next time. A print button gives you a paper copy.

Part of [Health Optimizer](https://toneyzhen.github.io/health-optimizer/), the tool for the Exercise pillar.

**Use it:** open `index.html` in a browser. No install, no server, no build. Your choices and your log are saved in this browser only. The log keeps only the latest set for each exercise.

## Where the rules come from

From the *Physical Activity Guidelines for Americans, 2nd edition* (2018), summarized on the [Health Optimizer Exercise page](https://toneyzhen.github.io/health-optimizer/exercise.html):

| Rule | In the tool |
|------|-------------|
| Muscle-strengthening on 2 or more days a week, all major muscle groups | Two sessions; a test checks each one covers all 7 groups |
| 1 set of 8–12 reps is effective; 2 or 3 sets may be more effective | New: 1 set. Some experience: 2. Train regularly: 3 |
| Work to the point where another rep would be difficult | "How hard" note |
| Increase weight, sets, reps or days gradually; beginners can start at 1 day a week, light effort | Log your last set and the version: under 8 reps → one version easier, 12 reps → one version harder (or more weight, sets or days at the top), in between → one more rep. Plus the beginner note |
| 65+: add balance training (examples: standing on one leg, walking backward) | Two balance moves added to both sessions |

The exercise list itself (names, cues, easier and harder versions), the hold and step ranges (20–60 seconds, 10–20 steps) the rest time (1–2 minutes), the 5-minute warm-up and the session-length estimate are general guidance written for this tool, not taken from the guidelines.

## Files

- `routine.js`: the exercise list and the rules. Each session is a list of slots (squat, push, pull, hinge, core and so on); each slot takes the first move whose gear you have. Edit exercises here.
- `index.html`: the page.
- `test.js`: run `node test.js` after changing `routine.js`. It runs all 64 gear combinations, with and without Calisthenics focus. It fails if a session misses a muscle group, uses gear you did not pick, repeats an exercise, gets the sets or range wrong, or an exercise lacks an easier or harder version. It also fails if a week has no row, and it checks the next-step advice at the edges of each range.

## Design

Same palette and fonts as Health Optimizer. The colors are copied into `index.html`, not linked, so a change to the hub can't break this tool.

General information, not medical advice.
