# Strength practice

A strength routine generator focused on starting and finishing a workout. Part of [Health Optimizer](https://toneyzhen.github.io/health-optimizer/).

**Use it:** open `index.html` in a browser. No install, server, or build. **Today** shows one workout card with equipment, sets, and Start/Resume, a collapsed exercise preview, and a short previous-session note. **Your setup** is directly on Today: open **Equipment** to choose your gear, or **Training preferences** for experience, bodyweight preference, balance practice for age 65+, and kg/lb. Both sections start collapsed and save changes immediately. Skills and History are separate views, with browser Back support. Two full-body sessions cover legs, hips, back, abdomen, chest, shoulders, and arms. The next session follows the last session with all planned sets recorded. Partial sessions don't advance the rotation; a different session can be chosen inside the exercise preview.

## During a workout

- A sequenced warm-up, then one named movement at a time with original SVG illustrations and full setup cues. Tap the illustration for a larger movement guide with play/pause and video examples. Reduced motion keeps the guide still until Play is requested. Opening the guide pauses the workout and any hold; closing it keeps the hold stopped until resumed explicitly. The illustrations are schematic.
- A clearly labeled completed result with large adjustment controls and one saving action that names the result, such as **Log 10 reps & rest**. On mobile the workout fills the screen and follows visual viewport changes to keep the action above the keyboard.
- Holds follow **Start → Stop → Save**. Stop fills the result without logging automatically. For two sides, the right-side prompt appears after stopping the left. Unequal results are retained; comparisons use the lower result. Manual time entry and restarting are available in More.
- Rest confirms the saved result above a 90-second timer and one Next action. Improvements appear only against a matching previous set. Pause and extra time are in More. Timers never advance the workout automatically.
- The consistent **More** menu groups exercise/timer controls, last-set corrections, and session actions. Undo appears briefly after logging and remains available in More, including after a reload. Reloading pauses the session and any hold.

Weighted movements record **total added weight**, adding both dumbbells together when using two. Blank is unknown; 0 explicitly means no added weight. Bands can have a resistance/setup label. Progress comparisons require matching named movements, set numbers, and recorded load (kg/lb converted) or band labels. Feedback reports results rather than automatically prescribing a harder variation.

## Skills and history

The dedicated **Skills** view has push-up, squat, plank, and pull-up paths, each with three named variations. An outline marks the step being viewed; a filled circle and **Practicing** label identify the planned step. **Practice [movement]** replaces the matching movement in Session A while preserving full-body coverage and returns to Today. Pull-up practice requires a bar. The chosen step takes priority over the bodyweight preference in that slot. Today shows only a compact line for the selected goal.

Practice notes are collapsed until requested. They contain recent results and dates, the reversible **Comfortable** self-assessment, and any earlier practice marker. Zero results stay in the log without marking a skill practiced. Comfort is never an automatic unlock. Detailed statistics use the retained training records.

**History** opens full and partial sessions, individual sets, and migrated last-set notes. Edit a result, variation, weight, band, or side-specific values, or delete an incorrect saved set with confirmation. Corrections update the latest log, skill history, comparisons, and next-session recommendation. Active sets can be edited; use **Undo last set** to remove the latest one and return to it.

Recaps show a short summary and one specific highlight; set details open on request. The weekly activity display lives in History and is omitted when there are no session records. Individual sets are also collapsed until requested. **About this routine** holds training notes, sources, and printing with full warm-up and variation cues.

## Saved data

Settings, skill choices, comfort notes, an unfinished workout, up to 100 session records, and up to 500 individual sets stay in this browser. Older equipment choices, logs, recaps, and unfinished workouts migrate. An active workout keeps its original plan when setup changes. If storage is unavailable, the page works in memory and shows a notice. Clearing browser data removes saved progress.

## Where the rules come from

The [Health Optimizer Exercise page](https://toneyzhen.github.io/health-optimizer/exercise.html) summarizes the _Physical Activity Guidelines for Americans, 2nd edition_ (2018):

| Rule                                                                | In the tool                                                                                                    |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Strength work on 2 or more days a week, all major muscle groups     | Two full-body sessions; every equipment and skill combination is tested for coverage                           |
| 1 set of 8–12 reps is effective; 2 or 3 sets may be more effective  | New: 1 set; some experience: 2; train regularly: 3                                                             |
| Work to the point where another rep would be difficult              | Effort explained in training notes; user chooses a controlled variation and load                               |
| Increase gradually; beginners can start once weekly at light effort | Beginner note, named variations, load-aware logs, and factual comparisons; no automatic difficulty advancement |
| 65+: add balance practice                                           | Two balance movements are added                                                                                |

Exercise choices, variation cues, schematic illustrations, hold and step ranges (20–60 seconds and 10–20 steps), 1–2 minute rests, the approximate 5-minute warm-up, and session-length estimates are general guidance written for this tool, not prescriptions from the guidelines.

## Development

- `routine.js`: canonical exercise catalog, equipment selection, sets, doses, and muscle coverage.
- `journey.js`: shared skill-path substitutions, original workout state, timers, and legacy save validation.
- `training.js`: current workout behavior, sequenced warm-up, holds, undo checkpoints, load-aware comparisons, recommendations, and skill statistics. Migrates the previous workout format.
- `movements.js`: named variations, complete cues, load/per-side metadata, and original vector movement illustrations and motion guides.
- `index.html`, `app.css`, `app.js`: separate Today, Skills, and History views, a focused workout, settings, help, and a record editor. Native dialogs support keyboard use; Escape closes an open session menu first, then pauses the workout. Reduced motion and printing are supported.

Run all checks with Node, without installing dependencies:

```sh
node test.js
node journey.test.js
node training.test.js
```

The suites cover every equipment, experience, age, focus, and skill-step combination; full-body coverage; named variations and illustrations; unit conversion and band matching; hold timing and two-sided results; undo recovery; corrected recaps; comparison eligibility; session rotation; skill self-assessments; and malformed data.

The visual system uses moss, lime, clay, Manrope typography, and an illustrated movement vocabulary. Google Fonts is optional; system fonts work offline.

General information, not medical advice.
