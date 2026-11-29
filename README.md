# Strength Routine Generator

Explore a visual skill map, then follow a focused workout built around your equipment. Toggle any mix of resistance bands, dumbbells, kettlebell, bench, pull-up bar, dip bars or rings, your experience, and whether you're 65 or older. A Calisthenics focus switch picks bodyweight moves first. You get two full-body sessions, A and B, that work every major muscle group the US Physical Activity Guidelines name: legs, hips, back, abdomen, chest, shoulders and arms.

The skill map has push-up, squat, plank, and pull-up paths. Each has three selectable practice steps using the exercise's existing easier, standard, and harder variations. Choose **Practice in Session A** to replace its matching movement while keeping full-body coverage. Pull-up practice requires a bar. Steps are always open, and “practiced” records an actual logged variation; it does not claim mastery or automatically advance you.

**Start Session A/B** opens guided mode: a 5-minute warm-up, one exercise at a time, logging for every set, a 90-second rest timer with pause and extra time, and a session recap. Previous results stay visible, and side-specific exercises ask for each side. Rest timers never advance the workout automatically. You can skip an exercise, end early, or pause and close, then resume even after a reload. A partial recap shows exactly how many planned sets you logged. The full routine, manual last-set logging, variation cues, demo searches, and printing remain available.

Part of [Health Optimizer](https://toneyzhen.github.io/health-optimizer/), the tool for the Exercise pillar.

**Use it:** open `index.html` in a browser. No install, no server, no build. Settings, the selected skill practice, practiced skill steps, the latest set per exercise, an unfinished workout, and up to 100 session recaps are saved in this browser only. Practiced steps remain marked as the latest set changes or old recaps roll off. Reloading pauses the workout. Older equipment choices and last-set logs still load. If browser storage is unavailable, the page works in memory and shows a notice. Clearing browser data removes saved progress.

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
- `journey.js`: skill paths, routine substitutions, the guided workout state machine, timers, and saved-state validation. Shares the canonical exercise catalog from `routine.js`.
- `index.html`, `app.css`, `app.js`: the responsive page, skill map, and accessible workout dialog. The dialog supports keyboard navigation and Escape to pause; the timer announces completion without reading out each second.
- `test.js`: run `node test.js` after changing `routine.js`. It runs all 64 gear combinations, with and without Calisthenics focus. It fails if a session misses a muscle group, uses gear you did not pick, repeats an exercise, gets the sets or range wrong, or an exercise lacks an easier or harder version. It also fails if a week has no row, and it checks the next-step advice at the edges of each range.
- `journey.test.js`: run `node journey.test.js` after changes to the skill paths or guided flow. Checks all gear, experience, age, and focus combinations with every practice step, plus multi-set sessions, timer pause/resume, skipping, partial recaps, progress tracking, and corrupt storage. Both test files run with Node alone.

## Design

The dark palette, gold accents, and Inter / JetBrains Mono fonts carry through from Health Optimizer. A connected route motif links the skill map and circular workout timers. Styles live in `app.css`, so a change to the hub can't break this tool. The layout adapts to mobile and supports reduced motion and a printable routine.

General information, not medical advice.
