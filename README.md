# Strength practice

A strength routine generator focused on starting and finishing a workout. Part of [Health Optimizer](https://toneyzhen.github.io/health-optimizer/).

Open `index.html` in a browser. Choose your experience and open **Equipment** to select your gear.

The homepage shows your workout time and the sets and reps for each exercise. **Edit routine** lets you change the order with **↑** and **↓**, remove exercises with **×**, and check muscle coverage. Equipment changes preserve your custom exercise list. Exercises that require unavailable gear are marked in the editor and skipped during the workout. **Reset to suggested routine** rebuilds the full-body suggestion for your setup.

**Suggested next** lists up to three exercises your equipment allows that cover muscles your routine misses: first muscles it doesn't work at all, then ones it only helps. Each shows the muscles it adds and an **Add** button; the card disappears once every muscle is trained.

**Your muscles** on the homepage is a body you can turn all the way around: drag sideways on it or use the **Turn** slider. Lime muscles are trained directly by your routine, peach ones only help, and dashed outlines aren't worked yet. Tap a muscle to list the exercises your equipment allows for it, with **Add** or **Remove**; the routine and shading update right away.

In **Edit routine → Add exercises**, search by exercise name or muscle, or choose a muscle from the list to see exercises available with your equipment.

## During a workout

**Start workout** is a simple timer. Nothing is logged or saved.

- A 5-minute warm-up countdown; **Start exercises** skips ahead.
- Each set shows the exercise, its target (such as 8–12 reps), a picture and how to do it, and a running set timer. Tap the picture for the full movement guide. **Done · rest** ends the set; **Skip this exercise** moves on.
- A 90-second rest countdown between sets, with **+30 seconds** and **Skip rest**. When it reaches zero the next set starts on its own (the phone vibrates where supported).
- **Workout complete** shows the sets and minutes. **End** (tap twice) stops early. Closing with Escape keeps your place; **Resume workout** picks it up until the page is reloaded.
- The screen stays awake during the workout where the browser allows it.

**About this routine** contains training notes, sources, and printing.

## Saved data

Your equipment, experience, and routine stay in this browser. Workouts are not recorded. Clearing browser data removes the saved setup.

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
- `bodymap.js`: the turnable body: cylinders with 14 kinds of muscle patches, projected for any angle.
- `movements.js`: named variations, complete cues, and original vector movement illustrations and motion guides.
- `index.html`, `app.css`, `app.js`: the routine page, routine editor, movement guide, and workout timer. Reduced motion and printing are supported.

Run all checks with Node, without installing dependencies:

```sh
node test.js
node movements.test.js
```

The suites cover every equipment, experience and focus combination; full-body coverage; building and reordering your routine; muscle shading; the body at every angle; and named variations, illustrations and timing for every exercise.

The visual system uses moss, lime, clay, Manrope typography, and an illustrated movement vocabulary. Google Fonts is optional; system fonts work offline.

General information, not medical advice.
