# Strength practice

A strength routine generator focused on starting and finishing a workout. Part of [Health Optimizer](https://toneyzhen.github.io/health-optimizer/).

Open `index.html` in a browser. Choose your experience and open **Equipment** to select your gear. On a wide screen, setup and the body sit on the left and your routine on the right.

The routine card shows how long the workout takes, **Start workout** and **Edit routine**, and each exercise with its sets and reps. Tap an exercise for its movement guide, which also says which muscles it works. Exercises that need gear you've turned off are skipped in the workout and marked in the editor.

**Edit routine** opens your routine. Each exercise has one **Change** button:

- **Easier / Standard / Harder** picks the version you do (for example Counter push-up instead of Floor push-up). It carries into the home list, the workout and the printout.
- **Replace with…** lists similar moves your equipment allows (sharing a main muscle) and puts your choice in the same spot.
- **Remove** takes it out.

**Reorder** switches the list to ↑ / ↓ arrows; **Add exercises** searches by exercise or muscle name (try *quads*). **Muscle coverage** shows which muscles your routine works and a few optional ideas for ones it doesn't touch, such as *To also work your calves, you could add Calf raise. About 2 min more.* Ideas stop once every muscle gets some work. Equipment changes keep a custom routine; **Reset to suggested routine** rebuilds the full-body suggestion.

**Your muscles** is a body you can turn all the way around: drag sideways on it or use the **Turn** slider. Lime muscles are trained directly, peach ones only help, and grey ones with a dashed outline aren't worked yet. Small muscles also respond to taps just outside their edge. Tap a muscle to list exercises your equipment allows for it, with **Add** or **Remove**; the routine and shading update right away. Above the body, muscles your routine doesn't train are listed as **Not trained yet**, or as **Optional** once all seven major groups are covered; tapping one turns the body to face it and opens its exercises beside the body (under the routine on a wide screen).

## During a workout

**Start workout** is a simple timer. No results are logged; only your place in the workout is kept.

- A 5-minute warm-up countdown; **Start exercises** skips ahead.
- Each set shows the exercise, a picture and how to do it. Rep exercises show the target large (*8–12 reps*) with a small set clock. Holds count up and buzz at the minimum (20 s) and the top of the range (60 s), saying where you are. Tap the picture for the full movement guide. **Done · rest** ends the set. **Skip this exercise** goes straight to the next exercise with no rest.
- A 90-second rest countdown between sets with **+30 seconds** and **Start set now**. When it reaches zero the phone buzzes (where supported) and shows **Ready for next set**; the set timer starts only when you tap **Start set**.
- Done and skipped sets are counted separately (*6 of 10 sets done · 4 skipped*). **Workout complete** also offers a one-tap switch to the next version of each exercise you finished every set of, for next time (*Bodyweight squat → Paused squat*).
- **Pause & exit** (or Escape) closes the workout with the clock stopped; **Resume workout** continues where you were, even after a reload. **End** (tap twice) stops and forgets the workout.
- The screen stays awake during the workout where the browser allows it.

**About this routine** contains training notes, sources, and printing.

## Saved data

Your equipment, experience, routine (including the version you do of each exercise), and your place in an unfinished workout stay in this browser. Workout results are not recorded. Clearing browser data removes the saved setup.

## Where the rules come from

The [Health Optimizer Exercise page](https://toneyzhen.github.io/health-optimizer/exercise.html) summarizes the _Physical Activity Guidelines for Americans, 2nd edition_ (2018):

| Rule                                                                | In the tool                                                                                                      |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Strength work on 2 or more days a week, all major muscle groups     | A suggested full-body routine (tested for every equipment combination); yours shows its group coverage           |
| 1 set of 8–12 reps is effective; 2 or 3 sets may be more effective  | New: 1 set; some experience: 2; train regularly: 3                                                               |
| Work to the point where another rep would be difficult              | Effort explained in training notes; you choose a variation and weight you can control                            |
| Increase gradually; beginners can start once weekly at light effort | Beginner note and easier/harder variations in each movement guide                                                |
| 65+: add balance practice                                           | Training notes suggest it, such as standing on one leg                                                           |

Exercise choices, the muscles each exercise works, variation cues, schematic illustrations, hold ranges (20–60 seconds), 1–2 minute rests, the 5-minute warm-up, and session-length estimates are general guidance written for this tool, not prescriptions from the guidelines.

## Development

- `routine.js`: canonical exercise catalog, the suggested routine, your own routine (`buildRoutine`), sets, doses, and muscle coverage.
- `bodymap.js`: the turnable body: shaped, shaded parts with 14 kinds of muscles drawn on their surfaces, plus a face, ears and hair, projected for any angle.
- `movements.js`: named variations, complete cues, and original vector movement illustrations and motion guides.
- `index.html`, `app.css`, `app.js`: the routine page, routine editor, movement guide, and workout timer. Reduced motion and printing are supported.

Run all checks with Node, without installing dependencies (GitHub runs them on every push, `.github/workflows/test.yml`):

```sh
node test.js
node movements.test.js
```

The suites cover every equipment, experience and focus combination; full-body coverage; building and reordering your routine; muscle shading; the body at every angle; and named variations, illustrations and timing for every exercise.

The visual system uses moss, lime, clay, Manrope typography, and an illustrated movement vocabulary. Google Fonts is optional; system fonts work offline.

General information, not medical advice.
