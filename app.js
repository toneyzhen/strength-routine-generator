(() => {
  "use strict";
  const $ = (id) => document.getElementById(id),
    M = Movements;
  const catalog = Object.fromEntries(EXERCISES.map((e) => [e.name, e]));
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"]/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
    );
  const read = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      $("storage-warning").hidden = false;
      return null;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      $("storage-warning").hidden = false;
    }
  };
  const time = (s) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const demo = (name) =>
    "https://www.youtube.com/results?search_query=" +
    encodeURIComponent(`how to do ${name} exercise`);
  let toastTimer;
  function toast(message) {
    $("toast").textContent = message;
    $("toast").hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ($("toast").hidden = true), 4000);
  }

  // Setup: experience and equipment, plus your own routine once you edit it.
  for (const [key, value] of Object.entries(LEVELS))
    $("level").add(new Option(key === "new" ? "Beginner" : value.label, key));
  $("gear").innerHTML = Object.entries(GEAR)
    .map(
      ([key, label]) =>
        `<label><input type="checkbox" value="${key}"><span>${esc(label)}</span></label>`,
    )
    .join("");
  const gearBoxes = [...$("gear").querySelectorAll("input")];
  let customNames = null; // your own routine, once you add or remove an exercise
  try {
    const s = JSON.parse(read("strength-routine"));
    if (s && Object.hasOwn(LEVELS, s.level)) {
      for (const box of gearBoxes)
        box.checked = (Array.isArray(s.gear) ? s.gear : [s.equipment]).includes(
          box.value,
        );
      $("level").value = s.level;
      if (Array.isArray(s.routine))
        customNames = s.routine.filter((n) => typeof n === "string");
    }
  } catch {}
  const settings = () => ({
    gear: gearBoxes.filter((b) => b.checked).map((b) => b.value),
    level: $("level").value,
    routine: customNames,
  });

  // Dialogs and the movement guide.
  const modalFocus = new Map();
  let guide = null;
  function openDialog(id) {
    const d = $(id);
    modalFocus.set(id, document.activeElement);
    if (!d.open) d.showModal();
    document.body.classList.add("modal-open");
    syncWorkoutViewport();
  }
  function syncWorkoutViewport() {
    const viewport = window.visualViewport;
    if (viewport && matchMedia("(max-width:540px)").matches) {
      document.documentElement.style.setProperty(
        "--workout-height",
        `${Math.round(viewport.height)}px`,
      );
      document.documentElement.style.setProperty(
        "--workout-top",
        `${Math.round(viewport.offsetTop)}px`,
      );
    } else {
      document.documentElement.style.removeProperty("--workout-height");
      document.documentElement.style.removeProperty("--workout-top");
    }
  }
  window.visualViewport?.addEventListener("resize", syncWorkoutViewport);
  window.visualViewport?.addEventListener("scroll", syncWorkoutViewport);
  window.addEventListener("resize", syncWorkoutViewport);
  function closeDialog(id) {
    $(id).close();
  }
  for (const d of document.querySelectorAll("dialog"))
    d.addEventListener("close", () => {
      document.body.classList.toggle(
        "modal-open",
        !!document.querySelector("dialog[open]"),
      );
      if (d.id === "help-dialog")
        document.querySelector("#movement-help svg")?.pauseAnimations?.();
      const previous = modalFocus.get(d.id);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    });
  function showGuideMotion(play) {
    const e = catalog[guide.exercise],
      media = $("guide-media");
    if (play) {
      if (!media.querySelector(".movement-motion"))
        media.innerHTML = M.motion(e, guide.version, guide.gear);
      media.querySelector("svg")?.unpauseAnimations?.();
    } else media.querySelector("svg")?.pauseAnimations?.();
    guide.playing = play;
    const button = $("motion-toggle");
    if (button) {
      button.textContent = play ? "Pause movement" : "Play movement";
      button.setAttribute("aria-pressed", String(play));
    }
  }
  function openMovement(exercise, version) {
    const e = catalog[exercise];
    if (!e || !VERSIONS.includes(version)) return;
    guide = { exercise, version, gear: settings().gear, playing: false };
    for (const section of $("help-dialog").querySelectorAll(
      ".rules,.help-links",
    ))
      section.hidden = true;
    $("help-title").textContent = M.variation(e, version).name;
    $("movement-help").hidden = false;
    $("movement-help").innerHTML =
      `<div id="guide-media" class="guide-media">${M.illustration(e, version, guide.gear)}</div>${M.hasMotion(e) ? '<button id="motion-toggle" type="button" class="secondary motion-toggle" data-action="motion-toggle" aria-pressed="false">Play movement</button>' : ""}<p class="guide-cue">${esc(M.variation(e, version).cue)}</p><a class="guide-video" href="${demo(M.variation(e, version).name)}" target="_blank" rel="noopener">Video examples ↗</a>`;
    $("help-dialog").classList.add("movement-guide");
    openDialog("help-dialog");
    if (
      M.hasMotion(e) &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      showGuideMotion(true);
  }
  function openAbout() {
    for (const section of $("help-dialog").querySelectorAll(
      ".rules,.help-links",
    ))
      section.hidden = false;
    $("help-title").textContent = "About this routine";
    $("movement-help").hidden = true;
    $("movement-help").innerHTML = "";
    $("help-dialog").classList.remove("movement-guide");
    guide = null;
    openDialog("help-dialog");
  }

  // Your one routine: your own list once you add or remove something, the suggestion for your equipment until then.
  let currentRoutine = null;
  const routineNames = () => {
    const s = settings();
    return customNames ?? suggested(s.gear, s.level, false);
  };
  const needsText = (e) =>
    e.needs
      .map((n) =>
        []
          .concat(n)
          .map((g) => GEAR[g])
          .join(" or "),
      )
      .join(" + ");

  function renderRoutine() {
    const setup = settings(),
      sets = LEVELS[setup.level].sets;
    currentRoutine = buildRoutine(
      routineNames(),
      setup.gear,
      setup.level,
      false,
    );
    const { exercises, missing } = currentRoutine;
    const fullBody = covered(currentRoutine).size === GROUPS.length;
    $("routine-meta").textContent = exercises.length
      ? `${fullBody ? "Full body · about" : "About"} ${currentRoutine.minutes} min`
      : "Your routine is empty";
    $("routine-list").innerHTML = exercises
      .map((e) => {
        const version = "standard";
        return `<li class="plan-row">${exerciseButton(e, version, dose(M.forVariation(e, version), sets))}</li>`;
      })
      .join("");
    $("routine-note").hidden = !missing.length;
    $("routine-note").textContent =
      `${missing.length} ${missing.length === 1 ? "exercise needs" : "exercises need"} equipment. See Edit routine.`;
    const start = document.querySelector(".start-workout");
    start.textContent = active() ? "Resume workout" : "Start workout";
    start.disabled = !active() && !exercises.length;
    $("setup-note").hidden = !active();
    $("equipment-summary").textContent = setup.gear.length
      ? setup.gear.length === 1
        ? GEAR[setup.gear[0]]
        : `${setup.gear.length} selected`
      : "Bodyweight only";
  }

  function exerciseButton(e, version, detail = "") {
    return `<button type="button" data-action="movement" data-exercise="${esc(e.name)}" data-version="${version}"><span class="plan-movement">${esc(M.variation(e, version).name)}</span>${detail ? `<span class="plan-dose">${esc(detail)}</span>` : ""}</button>`;
  }

  function renderRoutineEditor() {
    const { exercises, missing } = currentRoutine;
    const movable = exercises.filter((e) => e.main.length);
    $("edit-routine-list").innerHTML = [...exercises, ...missing]
      .map((e) => {
        const version = "standard";
        const name = M.variation(e, version).name;
        const index = movable.indexOf(e);
        const move = (dir, arrow, word) =>
          `<button type="button" class="row-action move" data-action="move" data-exercise="${esc(e.name)}" data-dir="${dir}" aria-label="Move ${esc(name)} ${word}"${movable[index + dir] ? "" : " disabled"}>${arrow}</button>`;
        const unavailable = missing.includes(e);
        const remove = e.main.length
          ? `<button type="button" class="row-action" data-action="toggle-exercise" data-exercise="${esc(e.name)}" aria-label="Remove ${esc(name)}">×</button>`
          : "";
        return `<li class="plan-row${unavailable ? " is-missing" : ""}">${exerciseButton(e, version, unavailable ? `Needs ${needsText(e)}` : "")}${index >= 0 ? move(-1, "↑", "up") + move(1, "↓", "down") : ""}${remove}</li>`;
      })
      .join("");
    $("reset-routine").hidden = customNames === null;
    const levels = muscleLevels(exercises);
    const muscles = Object.keys(MUSCLES);
    const direct = muscles.filter((m) => levels[m] === 2).length;
    $("coverage-summary").textContent =
      `Covers ${covered(currentRoutine).size} of ${GROUPS.length} major muscle groups. ${direct} of ${muscles.length} muscles trained directly.`;
    const gaps = muscles.filter((m) => !levels[m]);
    $("routine-gaps").textContent = gaps.length
      ? `No work for: ${gaps.map((m) => MUSCLES[m].label).join(", ")}.`
      : "All muscles on the map get some work.";
  }

  function renderPrint() {
    const sets = LEVELS[settings().level].sets;
    $("print-plan").innerHTML =
      `<h1>Your strength practice</h1><section><h2>Your routine · about ${currentRoutine.minutes} minutes</h2><p><strong>Warm-up, about 5 minutes:</strong> ${esc(WARMUP.how)}</p>` +
      currentRoutine.exercises
        .map((e) => {
          const version = "standard";
          const variation = M.variation(e, version);
          return `<article><h3>${esc(variation.name)}</h3><p>${esc(dose(M.forVariation(e, version), sets))}</p><p>${esc(variation.cue)}</p><p>Other variations: ${esc(M.variation(e, "easier").name)} — ${esc(e.easier)} / ${esc(M.variation(e, "harder").name)} — ${esc(e.harder)}</p></article>`;
        })
        .join("") +
      "</section>";
  }

  function toggleExercise(button) {
    const name = button.dataset.exercise;
    const from = button.closest("[id]").id;
    const names = routineNames(),
      removing = names.includes(name);
    const row = button.closest("li");
    const neighbor = row.nextElementSibling ?? row.previousElementSibling;
    const fallback = neighbor?.querySelector('[data-action="toggle-exercise"]')
      ?.dataset.exercise;
    customNames = removing ? names.filter((n) => n !== name) : [...names, name];
    write("strength-routine", settings());
    renderAll();
    const label = M.variation(catalog[name]).name;
    const count = currentRoutine.exercises.length;
    const message = `${label} ${removing ? "removed" : "added"}. ${count} ${count === 1 ? "exercise" : "exercises"} ready for your workout.`;
    if ($("routine-dialog").open) $("routine-change").textContent = message;
    else toast(message); // added from the body on the home page
    const action = (exercise) =>
      $(from).querySelector(
        `[data-action="toggle-exercise"][data-exercise="${CSS.escape(exercise)}"]`,
      );
    // Keep focus on the same button, else a neighbour's, else somewhere still visible (a list can vanish).
    const visible = (el) => (el?.getClientRects().length ? el : null);
    (
      visible(action(name)) ||
      visible(fallback && action(fallback)) ||
      ($("routine-dialog").open
        ? $("routine-editor-panel").querySelector(".add-exercises")
        : visible(
            $(from)
              .closest("article, section")
              .querySelector("[tabindex='-1'], h2, h3"),
          ) || document.querySelector(".start-workout"))
    ).focus({ preventScroll: true });
  }
  function moveExercise(name, dir) {
    const shown = currentRoutine.exercises
      .filter((e) => e.main.length)
      .map((e) => e.name);
    customNames = moveInRoutine(routineNames(), shown, name, dir);
    write("strength-routine", settings());
    renderAll();
    const position =
      currentRoutine.exercises.findIndex((e) => e.name === name) + 1;
    $("routine-change").textContent =
      `${M.variation(catalog[name]).name} is now ${position} of ${shown.length}.`;
    const button = (d) =>
      document.querySelector(
        `#edit-routine-list [data-action="move"][data-exercise="${CSS.escape(name)}"][data-dir="${d}"]`,
      );
    (button(dir).disabled ? button(-dir) : button(dir)).focus({
      preventScroll: true,
    });
  }
  function resetRoutine() {
    customNames = null;
    write("strength-routine", settings());
    renderAll();
    $("equipment-feedback").textContent = "";
    $("routine-change").textContent = "Suggested routine restored.";
    $("routine-editor-panel").querySelector(".add-exercises").focus();
  }

  // The body on the home page: turn it, tap a muscle, add or remove its exercises. Shading follows your routine.
  // homeMuscle is the muscle tapped on the body; pickedMuscle is the chip chosen in Add exercises.
  let pickedMuscle = null,
    homeMuscle = null,
    angle = 0;
  const wrapAngle = (a) => Math.round(((((a + 180) % 360) + 360) % 360) - 180);
  const angleName = (a) =>
    Math.abs(a) <= 20
      ? "Front"
      : Math.abs(a) >= 160
        ? "Back"
        : Math.abs(a) >= 70 && Math.abs(a) <= 110
          ? "Side"
          : `${Math.abs(a)}°`;
  function drawBody() {
    $("muscle-figure").innerHTML = BodyMap.figure(
      muscleLevels(currentRoutine.exercises),
      homeMuscle,
      angle,
    );
    $("turn").value = angle;
    $("turn-label").textContent = angleName(angle);
  }
  function renderMap() {
    const levels = muscleLevels(currentRoutine.exercises);
    $("muscle-chips").innerHTML = Object.keys(MUSCLES)
      .map(
        (m) =>
          `<button type="button" class="chip m-${levels[m] || 0}" data-muscle="${m}" aria-pressed="${m === pickedMuscle}">${MUSCLES[m].label}</button>`,
      )
      .join("");
  }

  const starterExercises = [
    "Wall push-up",
    "Step-up",
    "Split squat",
    "Kneeling push-up",
    "Bent-over dumbbell row",
    "Kettlebell deadlift",
    "Seated band row",
    "Lateral lunge",
    "Side plank",
  ];
  const searchText = (value) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();

  // Exercises your equipment allows (bodyweight first when preferred), as rows with Add / Remove.
  function usableExercises() {
    const setup = settings();
    const usable = EXERCISES.filter(
      (e) => e.main.length && owns(setup.gear, e.needs),
    );
    return usable;
  }
  function addRows(list) {
    const inRoutine = new Set(routineNames());
    return `<ol class="plan editor-plan">${list
      .map((e) => {
        const name = M.variation(e).name,
          added = inRoutine.has(e.name);
        return `<li class="plan-row">${exerciseButton(e, "standard")}<button type="button" class="row-action add-button${added ? " is-added" : ""}" data-action="toggle-exercise" data-exercise="${esc(e.name)}" aria-label="${added ? "Remove" : "Add"} ${esc(name)}">${added ? "Remove" : "Add"}</button></li>`;
      })
      .join("")}</ol>`;
  }
  function muscleResults(muscle) {
    const usable = usableExercises();
    const main = usable.filter((e) => e.main.includes(muscle));
    const helper = usable.filter((e) => e.helper.includes(muscle));
    return (
      (main.length
        ? addRows(main)
        : '<p class="small muted">No direct exercises with your equipment.</p>') +
      (helper.length ? `<h4>Also works this muscle</h4>${addRows(helper)}` : "")
    );
  }
  function renderMusclePanel() {
    $("muscle-panel").innerHTML = homeMuscle
      ? `<div class="picker-results-heading"><h3 id="muscle-panel-title" tabindex="-1">${MUSCLES[homeMuscle].label}</h3><button type="button" class="text-button" data-action="close-muscle">Close</button></div>${muscleResults(homeMuscle)}`
      : "";
  }

  function renderExerciseResults() {
    const usable = usableExercises();
    const rows = addRows;
    const query = searchText($("exercise-search").value);
    $("clear-muscle").hidden = !pickedMuscle;
    const title = $("exercise-results-title");
    const results = $("exercise-results");
    if (pickedMuscle) {
      title.textContent = `${MUSCLES[pickedMuscle].label} exercises`;
      results.innerHTML = muscleResults(pickedMuscle);
      return;
    }
    if (!query) {
      title.textContent = "Suggested exercises";
      results.innerHTML = rows(
        starterExercises
          .map((name) => usable.find((e) => e.name === name))
          .filter(Boolean)
          .slice(0, 6),
      );
      return;
    }
    title.textContent = "Search results";
    const terms = query.split(" ");
    const matches = usable.filter((e) => {
      const labels = [
        e.name,
        M.variation(e).name,
        ...e.groups,
        ...[...e.main, ...e.helper].map((m) => MUSCLES[m].label),
      ];
      const text = searchText(labels.join(" "));
      return terms.every((term) => text.includes(term));
    });
    results.innerHTML = matches.length
      ? rows(matches)
      : '<p class="small muted">No matches with your equipment.</p>';
  }

  function showRoutinePanel(picking) {
    $("routine-editor-panel").hidden = picking;
    $("exercise-picker").hidden = !picking;
    $("routine-editor-title").textContent = picking
      ? "Add exercises"
      : "Edit routine";
    $("routine-editor-exit").textContent = picking ? "Back" : "Done";
    if (picking) {
      $("exercise-search").value = "";
      pickedMuscle = null;
      renderMap();
      renderExerciseResults();
    } else {
      renderRoutineEditor();
    }
    $("routine-dialog").querySelector(".routine-editor-content").scrollTop = 0;
  }

  function openRoutineEditor() {
    $("routine-change").textContent = "";
    showRoutinePanel(false);
    openDialog("routine-dialog");
    $("routine-editor-title").focus();
  }

  function returnToRoutineEditor() {
    showRoutinePanel(false);
    $("routine-editor-panel").querySelector(".add-exercises").focus();
  }

  function chooseMuscle(muscle) {
    pickedMuscle = pickedMuscle === muscle ? null : muscle;
    $("exercise-search").value = "";
    renderMap();
    renderExerciseResults();
    const title = $("exercise-results-title");
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: "start" });
  }
  // Drag sideways on the body to turn it; a drag is not a tap. Vertical swipes still scroll the page.
  let drag = null,
    dragged = false;
  $("muscle-figure").addEventListener("pointerdown", (event) => {
    drag = { x: event.clientX, angle };
    dragged = false;
  });
  $("muscle-figure").addEventListener("pointermove", (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    if (!dragged && Math.abs(dx) < 6) return;
    if (!dragged) $("muscle-figure").setPointerCapture(event.pointerId);
    dragged = true;
    angle = wrapAngle(drag.angle + dx * 1.2);
    drawBody();
  });
  for (const type of ["pointerup", "pointercancel"])
    $("muscle-figure").addEventListener(type, () => (drag = null));
  $("turn").addEventListener("input", () => {
    angle = Number($("turn").value);
    drawBody();
  });
  $("muscle-figure").addEventListener("click", (event) => {
    if (dragged) return (dragged = false);
    const target = event.target.closest("[data-muscle]");
    if (!target) return;
    homeMuscle =
      homeMuscle === target.dataset.muscle ? null : target.dataset.muscle;
    drawBody();
    renderMusclePanel();
    $("muscle-panel-title")?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  });
  $("muscle-chips").addEventListener("click", (event) => {
    const target = event.target.closest("[data-muscle]");
    if (target) chooseMuscle(target.dataset.muscle);
  });
  $("exercise-search").addEventListener("input", () => {
    if (pickedMuscle) {
      pickedMuscle = null;
      renderMap();
    }
    renderExerciseResults();
  });
  $("routine-dialog").addEventListener("cancel", (event) => {
    if ($("exercise-picker").hidden) return;
    event.preventDefault();
    returnToRoutineEditor();
  });

  // A few exercises that cover what your routine misses; hidden once every muscle is trained.
  function renderSuggestions() {
    const picks = recommend(
      currentRoutine.exercises.filter((e) => e.main.length),
      settings().gear,
    );
    $("suggestions").hidden = !picks.length;
    $("suggestion-list").innerHTML = picks
      .map(({ exercise, covers }) => {
        const name = M.variation(exercise).name;
        return `<li class="plan-row">${exerciseButton(exercise, "standard", covers.map((m) => MUSCLES[m].label).join(", "))}<button type="button" class="row-action add-button" data-action="toggle-exercise" data-exercise="${esc(exercise.name)}" aria-label="Add ${esc(name)}">Add</button></li>`;
      })
      .join("");
  }

  function renderAll() {
    renderRoutine();
    renderSuggestions();
    renderPrint();
    drawBody();
    renderMusclePanel();
    if ($("routine-dialog").open) {
      if ($("exercise-picker").hidden) renderRoutineEditor();
      else {
        renderMap();
        renderExerciseResults();
      }
    }
  }

  // The workout: warm-up, then each set with a running timer, a rest countdown between sets. Nothing is saved.
  // run.phase: "warmup" | "work" | "rest" | "done"; run.until: when a countdown ends; run.since: when a set began.
  let run = null,
    tickTimer = null,
    wakeLock = null;
  const active = () => run && run.phase !== "done";
  const now = () => Date.now();
  const left = () => Math.max(0, Math.ceil((run.until - now()) / 1000));
  const plainDose = (e) => {
    const [lo, hi] = RANGES[e.unit];
    const each = e.side ? ` each ${e.side}` : "";
    return e.unit === "seconds"
      ? `Hold ${lo}–${hi} seconds${each}`
      : `${lo}–${hi} ${e.unit}${each}`;
  };

  function startRun() {
    const { exercises } = currentRoutine;
    if (!exercises.length) return;
    run = {
      list: exercises.map((e) => e.name),
      sets: LEVELS[settings().level].sets,
      i: 0,
      set: 1,
      phase: "warmup",
      until: now() + WARMUP.minutes * 60000,
      began: now(),
    };
  }
  function nextStep() {
    if (run.phase === "warmup" || run.phase === "rest") {
      run.phase = "work";
      run.since = now();
    } else if (run.phase === "work") {
      const last = run.set === run.sets && run.i === run.list.length - 1;
      if (last) run.phase = "done";
      else {
        if (run.set === run.sets) {
          run.i += 1;
          run.set = 1;
        } else run.set += 1;
        run.phase = "rest";
        run.until = now() + REST_SECONDS * 1000;
      }
    }
    renderWorkout();
  }
  function skipExercise() {
    run.set = run.sets; // finish this exercise, then move on as if the set was done
    nextStep();
  }

  function renderWorkout() {
    const total = run.list.length * run.sets,
      done = run.phase === "done" ? total : run.i * run.sets + run.set - 1, // sets finished so far
      e = catalog[run.list[run.i]];
    let position = "",
      content = "",
      actions = "";
    if (run.phase === "warmup") {
      position = "Warm-up";
      content = `<h2 id="workout-title" tabindex="-1">Warm up</h2><p class="workout-cue">${esc(WARMUP.how)}</p><div class="timer-face"><div class="timer-digits" id="run-timer" role="timer">${time(left())}</div><p>Warm-up time left</p></div>`;
      actions = `<button type="button" class="workout-primary" data-action="run-next">Start exercises <span aria-hidden="true">→</span></button>`;
    } else if (run.phase === "work") {
      const name = M.variation(e).name;
      position = `Exercise ${run.i + 1} of ${run.list.length} · Set ${run.set} of ${run.sets}`;
      content = `<h2 id="workout-title" tabindex="-1">${esc(name)}</h2><p class="workout-target">${esc(plainDose(e))}</p><button type="button" class="movement-preview" data-action="movement" data-exercise="${esc(e.name)}" data-version="standard" aria-label="How to do ${esc(name)}"><span aria-hidden="true">${M.illustration(e, "standard", settings().gear, true)}</span><span class="movement-caption" aria-hidden="true">View movement</span></button><p class="workout-cue">${esc(M.variation(e).cue)}</p><div class="timer-face"><div class="timer-digits" id="run-timer" role="timer">0:00</div><p>Set time</p></div>`;
      const last = run.set === run.sets && run.i === run.list.length - 1;
      actions = `<button type="button" class="workout-primary" data-action="run-next">${last ? "Finish workout" : "Done · rest"} <span aria-hidden="true">→</span></button>${run.set === 1 && !last ? '<button type="button" class="text-button" data-action="run-skip">Skip this exercise</button>' : ""}`;
    } else if (run.phase === "rest") {
      position = `Rest · ${done} of ${total} sets done`;
      content = `<h2 id="workout-title" tabindex="-1">Rest</h2><div class="timer-face"><div class="timer-digits" id="run-timer" role="timer">${time(left())}</div><p>Next set starts automatically</p></div><p class="up-next"><span>Next</span> ${esc(M.variation(e).name)} · Set ${run.set} of ${run.sets}</p>`;
      actions = `<button type="button" class="workout-primary" data-action="run-next">Skip rest <span aria-hidden="true">→</span></button><button type="button" class="text-button" data-action="run-more-rest">+30 seconds</button>`;
    } else {
      position = "Done";
      content = `<h2 id="workout-title" tabindex="-1">Workout complete</h2><p class="recap-summary">${total} sets · ${Math.max(1, Math.round((now() - run.began) / 60000))} min</p><p class="workout-cue">Nice work. Do it again on another day this week.</p>`;
      actions = `<button type="button" class="workout-primary" data-action="run-close">Done</button>`;
    }
    $("workout-content").innerHTML =
      `<header class="workout-header"><div>${position}</div><button type="button" class="text-button" data-action="run-close">${run.phase === "done" ? "Close" : "End"}</button></header><progress class="workout-progress" max="${total}" value="${Math.min(done, total)}" aria-label="Sets done"></progress><div class="workout-body">${content}</div><div class="workout-actions">${actions}</div>`;
    tick();
    $("workout-title").focus({ preventScroll: true });
  }
  // Update only the timer text, so taps on the buttons are never lost to a re-render.
  function tick() {
    if (!run || !$("run-timer")) return;
    if (run.phase === "work")
      $("run-timer").textContent = time(Math.floor((now() - run.since) / 1000));
    else if (run.phase === "warmup" || run.phase === "rest") {
      $("run-timer").textContent = time(left());
      if (run.phase === "rest" && !left()) {
        navigator.vibrate?.(200);
        nextStep();
      }
    }
  }
  async function openWorkout() {
    if (!active()) startRun();
    if (!run) return;
    renderWorkout();
    openDialog("workout-dialog");
    clearInterval(tickTimer);
    tickTimer = setInterval(tick, 250);
    try {
      wakeLock = await navigator.wakeLock?.request("screen"); // keep the phone awake while training
    } catch {}
  }
  function closeWorkout() {
    clearInterval(tickTimer);
    wakeLock?.release?.().catch(() => {});
    wakeLock = null;
    if (run?.phase === "done") run = null;
    closeDialog("workout-dialog");
    renderRoutine();
  }

  document.addEventListener("click", (event) => {
    const close = event.target.closest("[data-close]");
    if (close) return closeDialog(close.dataset.close);
    const b = event.target.closest("[data-action]");
    if (!b) return;
    const a = b.dataset.action;
    if (a === "help") return openAbout();
    if (a === "movement")
      return openMovement(b.dataset.exercise, b.dataset.version);
    if (a === "motion-toggle" && guide) return showGuideMotion(!guide.playing);
    if (a === "start") return openWorkout();
    if (a === "run-next") return nextStep();
    if (a === "run-skip") return skipExercise();
    if (a === "run-more-rest") {
      run.until += 30000;
      return tick();
    }
    if (a === "run-close") {
      if (run.phase !== "done") {
        if (b.dataset.confirm !== "yes") {
          b.dataset.confirm = "yes"; // one stray tap shouldn't end the workout
          b.textContent = "End workout?";
          return;
        }
        run = null; // nothing to save
      }
      return closeWorkout();
    }
    if (a === "open-routine-editor") return openRoutineEditor();
    if (a === "exit-routine-editor")
      return $("exercise-picker").hidden
        ? closeDialog("routine-dialog")
        : returnToRoutineEditor();
    if (a === "add-exercises") {
      showRoutinePanel(true);
      $("routine-editor-title").focus();
      return;
    }
    if (a === "clear-muscle") return chooseMuscle(null);
    if (a === "close-muscle") {
      homeMuscle = null;
      drawBody();
      renderMusclePanel();
      return;
    }
    if (a === "toggle-exercise") return toggleExercise(b);
    if (a === "reset-routine") return resetRoutine();
    if (a === "move")
      return moveExercise(b.dataset.exercise, Number(b.dataset.dir));
  });
  $("form").addEventListener("change", (event) => {
    const previous = currentRoutine.exercises;
    write("strength-routine", settings());
    renderAll();
    const feedback = $("equipment-feedback");
    if (!gearBoxes.includes(event.target)) {
      feedback.textContent = "";
    } else if (customNames !== null) {
      const waiting = currentRoutine.missing.length;
      feedback.textContent = event.target.checked
        ? `Your custom routine is saved. Exercises using ${/s$/.test(GEAR[event.target.value]) ? "" : "a "}${GEAR[event.target.value].toLowerCase()} are now in Edit routine → Add exercises.`
        : `Your custom routine is saved.${waiting ? ` ${waiting} ${waiting === 1 ? "exercise is" : "exercises are"} skipped until you have the equipment again.` : ""}`;
    } else {
      const exercises = currentRoutine.exercises;
      const changed =
        exercises.length !== previous.length ||
        exercises.some((e, index) => e.name !== previous[index].name);
      feedback.textContent = changed
        ? "Suggested routine updated."
        : "Your routine still fits this equipment selection.";
    }
  });
  document.addEventListener("submit", (event) => event.preventDefault());
  $("workout-dialog").addEventListener("cancel", (event) => {
    event.preventDefault(); // Escape closes the workout; Resume workout picks up where you were
    closeWorkout();
  });
  $("print").addEventListener("click", () => {
    renderPrint();
    window.print();
  });
  renderAll();
})();
