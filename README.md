# Strength practice

A strength routine generator focused on starting and finishing a workout. Part of [Health Optimizer](https://toneyzhen.github.io/health-optimizer/).

Open `index.html` in a browser. Choose your experience and open **Equipment** to select your gear. **Training preferences** contains bodyweight preference, balance practice, and weight units.

**Your routine** is one list you do twice a week. It starts as a suggested full-body routine for your equipment, with sets and reps such as `2×8–12/leg`. Change the order with **↑** and **↓** (the workout follows it) and remove an exercise with **×**. Once you add or remove anything the routine is yours: equipment changes no longer replace it, exercises needing gear you turned off show **Needs …** and are left out of the workout, and **Reset to suggested routine** brings the suggestion back. The card shows the time, how many of the 7 guideline muscle groups it covers, and which muscles aren't worked yet.

**Build it by muscle** shows one body you can turn all the way around: drag sideways on it or use the **Turn** slider. Muscles your routine works directly are solid, helper work is faint, and untouched muscles are outlined. Tap a muscle (or its chip below the body) to list the exercises your equipment allows for it, main work first, each with **Add** or **Remove**. With bodyweight preferred, bodyweight exercises are listed first. Every muscle has at least one main exercise even with no equipment. The body is drawn from simple shapes turned in code; it is schematic, not anatomical.

## During a workout

- A sequenced warm-up, then one named movement at a time with original SVG illustrations and full setup cues. Tap the illustration for a larger movement guide with play/pause and video examples. Reduced motion keeps the guide still until Play is requested. Opening the guide pauses the workout and any hold; closing it keeps the hold stopped until resumed explicitly. The illustrations are schematic.
- A clearly labeled completed result with large adjustment controls and one saving action that names the result, such as **Log 10 reps & rest**. On mobile the workout fills the screen and follows visual viewport changes to keep the action above the keyboard.
- Holds follow **Start → Stop → Save**. Stop fills the result without logging automatically. For two sides, the right-side prompt appears after stopping the left. Unequal results are retained; comparisons use the lower result. Manual time entry and restarting are available in More.
- Rest confirms the saved result above a 90-second timer and one Next action. Improvements appear only against a matching previous set. Pause and extra time are in More. Timers never advance the workout automatically.
- The consistent **More** menu groups exercise/timer controls, last-set corrections, and session actions. Undo appears briefly after logging and remains available in More, including after a reload. Reloading pauses the session and any hold.

Weighted movements record **total added weight**, adding both dumbbells together when using two. Blank is unknown; 0 explicitly means no added weight. Bands can have a resistance/setup label. Progress comparisons require matching named movements, set numbers, and recorded load (kg/lb converted) or band labels. Feedback reports results rather than automatically prescribing a harder variation.

**Start workout** walks through your routine set by set. Edit the last saved set from **More**, or review and correct sets in the workout recap. **About this routine** contains training notes, sources, and printing.

## Saved data

Setup, your routine, an unfinished workout, and past results stay in this browser. Prior results are used to prefill guided workout entries and compare matching sets. An unfinished workout resumes with its original plan, even if the home exercise list has changed. Clearing browser data removes these saves.

## Where the rules come from

The [Health Optimizer Exercise page](https://toneyzhen.github.io/health-optimizer/exercise.html) summarizes the _Physical Activity Guidelines for Americans, 2nd edition_ (2018):

| Rule                                                                | In the tool                                                                                                    |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Strength work on 2 or more days a week, all major muscle groups     | A suggested full-body routine (tested for every equipment and skill combination); yours shows its group coverage |
| 1 set of 8–12 reps is effective; 2 or 3 sets may be more effective  | New: 1 set; some experience: 2; train regularly: 3                                                             |
| Work to the point where another rep would be difficult              | Effort explained in training notes; user chooses a controlled variation and load                               |
| Increase gradually; beginners can start once weekly at light effort | Beginner note, named variations, load-aware logs, and factual comparisons; no automatic difficulty advancement |
| 65+: add balance practice                                           | Two balance movements are added                                                                                |

Exercise choices, the muscles each exercise works, variation cues, schematic illustrations, hold and step ranges (20–60 seconds and 10–20 steps), 1–2 minute rests, the approximate 5-minute warm-up, and session-length estimates are general guidance written for this tool, not prescriptions from the guidelines.

## Development

- `routine.js`: canonical exercise catalog, the suggested routine, your own routine (`buildRoutine`), sets, doses, and muscle coverage.
- `journey.js`: shared skill-path substitutions, original workout state, timers, and legacy save validation.
- `training.js`: current workout behavior, sequenced warm-up, holds, undo checkpoints, load-aware comparisons, recommendations, and skill statistics. Migrates the previous workout format.
- `bodymap.js`: the turnable body: cylinders with 14 kinds of muscle patches, projected for any angle.
- `movements.js`: named variations, complete cues, load/per-side metadata, and original vector movement illustrations and motion guides.
- `index.html`, `app.css`, `app.js`: the routine page, guided workout, movement help, and current workout editor. Escape closes an open session menu first, then pauses the workout. Reduced motion and printing are supported.

Run all checks with Node, without installing dependencies:

```sh
node test.js
node journey.test.js
node training.test.js
```

The suites cover every equipment, experience, age, focus, and skill-step combination; full-body coverage; named variations and illustrations; unit conversion and band matching; hold timing and two-sided results; undo recovery; corrected recaps; comparison eligibility; session rotation; skill self-assessments; and malformed data.

The visual system uses moss, lime, clay, Manrope typography, and an illustrated movement vocabulary. Google Fonts is optional; system fonts work offline.

General information, not medical advice.
