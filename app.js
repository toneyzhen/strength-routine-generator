(() => {
  "use strict";
  const $ = (id) => document.getElementById(id),
    T = Training,
    M = Movements;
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
  const date = (t) =>
    new Date(t).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  const time = (s) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const range = (e) =>
    `${RANGES[e.unit].join("–")} ${e.unit}${e.side ? ` each ${e.side}` : ""}`;
  const variantOptions = (e, picked) =>
    VERSIONS.map(
      (v) =>
        `<option value="${v}"${v === picked ? " selected" : ""}>${esc(M.variation(e, v).name)}</option>`,
    ).join("");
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
  function cleanLog(text) {
    const result = {};
    for (const [name, e] of Object.entries(readLog(text))) {
      if (!Object.hasOwn(T.catalog, name)) continue;
      const item = T.entry(e.value, e.version, e.t, e);
      if (item) result[name] = item;
    }
    return result;
  }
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
      $("focus").checked = !!s.focus;
      if (Array.isArray(s.routine))
        customNames = s.routine.filter((n) => typeof n === "string");
      $("older").checked = !!s.older;
      $("load-unit").value = ["kg", "lb"].includes(s.loadUnit)
        ? s.loadUnit
        : "kg";
    }
  } catch {}
  let history = T.readHistory(read("strength-history")),
    workout = T.readWorkout(read("strength-workout"));
  const individual = T.readIndividual(read("strength-individual-sets"));
  const baselineText = read("strength-log-baseline");
  const baseline = cleanLog(
    baselineText === null ? read("strength-log") : baselineText,
  );
  let log = {};
  if (baselineText === null) {
    const saved = T.records(history, workout);
    for (const [name, e] of Object.entries(baseline))
      if (
        saved.some(
          (r) =>
            r.exercise === name &&
            r.t === e.t &&
            r.version === e.version &&
            r.value === e.value,
        )
      )
        delete baseline[name];
    write("strength-log-baseline", baseline);
  }
  let timerTick = null,
    endPrompt = false,
    editor = null,
    resumeAfterEdit = false,
    adjustmentsOpen = false,
    undoUntil = 0,
    resumeAfterGuide = false,
    guide = null;
  const modalFocus = new Map();
  const settings = () => ({
    gear: gearBoxes.filter((b) => b.checked).map((b) => b.value),
    level: $("level").value,
    older: $("older").checked,
    focus: $("focus").checked,
    loadUnit: $("load-unit").value,
    routine: customNames,
  });
  const allRecords = () => T.records(history, workout, baseline, individual);
  const active = () => workout && workout.phase !== "recap";
  const exerciseNow = () => {
    const e = workout
      ? T.catalog[workout.exerciseNames[workout.exerciseIndex]]
      : null;
    return e
      ? M.forVariation(
          e,
          workout.draft?.version || workout.versions[workout.exerciseIndex],
        )
      : null;
  };
  function resultText(e, exercise) {
    exercise = M.forVariation(exercise, e.version);
    const unit = exercise.unit;
    return `${e.sides ? e.sides.join(" / ") : e.value} ${unit}${exercise.side ? (e.sides ? " (left / right)" : ` each ${exercise.side}`) : ""}${e.load ? ` · ${e.load.value} ${e.load.unit} total` : ""}${e.band ? ` · ${e.band}` : ""}`;
  }
  function rebuildLog() {
    log = {};
    for (const e of allRecords())
      log[e.exercise] = {
        value: e.value,
        version: e.version,
        t: e.t,
        ...(e.load ? { load: e.load } : {}),
        ...(e.band ? { band: e.band } : {}),
        ...(e.sides ? { sides: e.sides } : {}),
      };
    write("strength-log", log);
  }
  function persistWorkout() {
    write(
      "strength-workout",
      workout ? T.transition(workout, { type: "pause" }) : null,
    );
  }
  function saveRecap() {
    if (workout?.phase !== "recap") return;
    const old = history.findIndex((w) => w.id === workout.id);
    if (workout.entries.length) {
      const record = T.summary(workout);
      if (old < 0) history.push(record);
      else history[old] = record;
    } else if (old >= 0) history.splice(old, 1);
    history = history.sort((a, b) => a.endedAt - b.endedAt).slice(-100);
    write("strength-history", history);
  }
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
      if (d.id === "help-dialog") {
        document.querySelector("#movement-help svg")?.pauseAnimations?.();
        if (resumeAfterGuide && active()) {
          resumeAfterGuide = false;
          workout = T.transition(workout, { type: "resume" });
          persistWorkout();
          renderWorkout(false);
          document
            .querySelector('.workout-body [data-action="movement"]')
            ?.focus({ preventScroll: true });
          if (!document.activeElement.closest("#workout-dialog"))
            $("workout-title")?.focus({ preventScroll: true });
          return;
        }
        resumeAfterGuide = false;
      }
      if (d.id === "edit-dialog" && resumeAfterEdit && active()) {
        resumeAfterEdit = false;
        workout = T.transition(workout, { type: "resume" });
        persistWorkout();
        renderWorkout();
        $("workout-title")?.focus({ preventScroll: true });
      } else {
        const previous = modalFocus.get(d.id);
        if (previous?.isConnected) previous.focus({ preventScroll: true });
      }
    });
  function movementPreview(e, version, gear = settings().gear) {
    return `<button type="button" class="movement-preview" data-action="movement" data-exercise="${esc(e.name)}" data-version="${version}" aria-label="How to do ${esc(M.variation(e, version).name)}"><span aria-hidden="true">${M.illustration(e, version, gear, true)}</span><span class="movement-caption" aria-hidden="true">View movement</span></button>`;
  }
  function showGuideMotion(play) {
    const e = T.catalog[guide.exercise],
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
    const e = T.catalog[exercise];
    if (!e || !VERSIONS.includes(version)) return;
    resumeAfterGuide = !!(
      active() &&
      $("workout-dialog").open &&
      !workout.paused
    );
    if (resumeAfterGuide) {
      captureDraft();
      workout = T.transition(workout, { type: "pause" });
      persistWorkout();
    }
    guide = {
      exercise,
      version,
      gear: $("workout-dialog").open
        ? workout.gear || settings().gear
        : settings().gear,
      playing: false,
    };
    for (const section of $("help-dialog").querySelectorAll(
      ".rules,.help-links",
    ))
      section.hidden = true;
    $("help-title").textContent = M.variation(e, version).name;
    const media = M.illustration(e, version, guide.gear);
    $("movement-help").hidden = false;
    $("movement-help").innerHTML =
      `<div id="guide-media" class="guide-media">${media}</div>${M.hasMotion(e) ? '<button id="motion-toggle" type="button" class="secondary motion-toggle" data-action="motion-toggle" aria-pressed="false">Play movement</button>' : ""}<p class="guide-cue">${esc(M.variation(e, version).cue)}</p><a class="guide-video" href="${demo(M.variation(e, version).name)}" target="_blank" rel="noopener">Video examples ↗</a>`;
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
  function savedResult() {
    const item = workout?.entries.at(-1);
    if (!item) return "";
    const e = T.catalog[item.exercise],
      previous = T.previousFor(
        { ...item, sessionId: workout.id },
        allRecords(),
      );
    const gain =
      previous && item.value > previous.value && !item.sides && !previous.sides
        ? item.value - previous.value
        : 0;
    const delta = gain
      ? `<span>${gain} more ${gain === 1 ? e.unit.slice(0, -1) : e.unit} than your last matching set</span>`
      : "";
    return `<p class="saved-result" role="status">${esc(resultText(item, e))} saved${delta}</p>`;
  }

  // Your one routine: your own list once you add or remove something, the suggestion for your equipment until then.
  let currentRoutine = null;
  const routineNames = () => {
    const s = settings();
    return customNames ?? suggested(s.gear, s.level, s.focus);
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
      setup.older,
    );
    const { exercises, missing } = currentRoutine;
    const fullBody = covered(currentRoutine).size === GROUPS.length;
    $("routine-meta").textContent = exercises.length
      ? `${fullBody ? "Full body · about" : "About"} ${currentRoutine.minutes} min`
      : "Your routine is empty";
    $("routine-list").innerHTML = exercises
      .map((e) => {
        const version = log[e.name]?.version || "standard";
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
        const version = log[e.name]?.version || "standard";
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
          const version = log[e.name]?.version || "standard";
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
    const label = M.variation(T.catalog[name]).name;
    const count = currentRoutine.exercises.length;
    const message = `${label} ${removing ? "removed" : "added"}. ${count} ${count === 1 ? "exercise" : "exercises"} ready for your workout.`;
    if ($("routine-dialog").open) $("routine-change").textContent = message;
    else toast(message); // added from the body on the home page
    const action = (exercise) =>
      $(from).querySelector(
        `[data-action="toggle-exercise"][data-exercise="${CSS.escape(exercise)}"]`,
      );
    (
      action(name) ||
      (fallback && action(fallback)) ||
      $("routine-editor-panel").querySelector(".add-exercises")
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
      `${M.variation(T.catalog[name]).name} is now ${position} of ${shown.length}.`;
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
    if (setup.focus) usable.sort((a, b) => a.needs.length - b.needs.length);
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

  function renderAll() {
    renderRoutine();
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

  function getDraft() {
    const e = exerciseNow();
    if (!e) return null;
    if (!workout.draft) {
      const version = workout.versions[workout.exerciseIndex],
        previous =
          [...workout.entries]
            .reverse()
            .find((x) => x.exercise === e.name && x.version === version) ||
          workout.previous[e.name];
      const same = previous?.version === version;
      workout.draft = {
        value: String(same ? previous.value : RANGES[e.unit][0]),
        version,
        ...(e.unit === "seconds" ? { holdStage: "idle" } : {}),
        ...(same && previous.load ? { load: previous.load } : {}),
        ...(same && previous.band ? { band: previous.band } : {}),
        ...(same && previous.sides
          ? { sides: previous.sides, separate: true }
          : {}),
      };
    }
    if (e.unit === "seconds" && !workout.draft.holdStage) {
      const h = workout.hold,
        seconds = T.holdSeconds(h);
      workout.draft.holdStage = h
        ? (workout.draft.sides && h.side === 1) ||
          (seconds > 0 && Number(workout.draft.value) === seconds)
          ? "ready"
          : "running"
        : "idle";
      if (!h) workout.draft.holdManual = true;
    }
    if (e.side && workout.draft.sides && workout.draft.separate === undefined)
      workout.draft.separate = true;
    return workout.draft;
  }
  function loadFields(prefix, e, version, draft) {
    const kind = M.variation(e, version).loadKind;
    if (kind === "weight")
      return `<div class="load-fields"><label for="${prefix}load">Total added weight<input id="${prefix}load" type="number" min="0" step="any" inputmode="decimal" placeholder="Not recorded" value="${draft.load?.value ?? ""}"></label><label for="${prefix}unit">Unit<select id="${prefix}unit"><option value="kg" ${(draft.load?.unit || settings().loadUnit) === "kg" ? "selected" : ""}>kg</option><option value="lb" ${(draft.load?.unit || settings().loadUnit) === "lb" ? "selected" : ""}>lb</option></select></label></div><p class="load-help">Add both dumbbells if holding two. Leave blank if unknown; enter 0 for no added weight.</p>`;
    if (kind === "band")
      return `<label class="field-label" for="${prefix}band">Band / resistance label<input id="${prefix}band" type="text" maxlength="80" placeholder="e.g. blue, light tension" value="${esc(draft.band || "")}"></label><p class="load-help">Use the same label and setup for a meaningful comparison.</p>`;
    return "";
  }
  function extrasFrom(prefix, e, version) {
    const kind = M.variation(e, version).loadKind,
      result = {};
    if (kind === "weight" && $(prefix + "load")?.value.trim())
      result.load = {
        value: Number($(prefix + "load").value),
        unit: $(prefix + "unit").value,
      };
    if (kind === "band") result.band = $(prefix + "band")?.value || "";
    return result;
  }
  function captureDraft() {
    if (workout?.phase !== "exercise" || !$("set-form")) return;
    const version = $("set-version").value,
      e = M.forVariation(
        T.catalog[workout.exerciseNames[workout.exerciseIndex]],
        version,
      );
    workout.draft = {
      holdStage: workout.draft?.holdStage,
      holdManual: workout.draft?.holdManual,
      loadUnit: $("set-unit")?.value,
      value: $("set-value").value,
      version,
      ...extrasFrom("set-", e, version),
      ...(e.side && $("different-sides")?.checked
        ? {
            separate: true,
            sides: [
              Number($("set-value").value),
              Number($("side-value")?.value ?? $("set-value").value),
            ],
          }
        : {}),
    };
  }
  function persistDraft() {
    captureDraft();
    persistWorkout();
    updateLogButton();
  }

  function updateLogButton() {
    const b = $("log-button");
    if (!b || !workout) return;
    const e = exerciseNow(),
      left = $("set-value").value,
      right = $("side-value")?.value,
      separate = $("different-sides")?.checked;
    const value = separate ? `${left}/${right}` : left,
      unit = e.unit === "seconds" ? "sec" : e.unit;
    const result =
      left !== "" && (!separate || right !== "")
        ? `${esc(value)} ${unit}${e.side ? " / side" : ""}`
        : "result";
    b.innerHTML = `Log ${result} & ${workout.exerciseIndex === workout.exerciseNames.length - 1 && workout.setIndex === workout.sets - 1 ? "finish" : "rest"} <span aria-hidden="true">→</span>`;
  }

  function timedMarkup() {
    return `<div class="timer-face"><div class="timer-digits" id="timer-remaining" role="timer" aria-live="off">${time(T.remaining(workout.timer))}</div><p id="timer-caption">${workout.timer?.deadline === null ? "Paused" : ""}</p></div><p id="timer-status" class="timer-message" role="status"></p>`;
  }
  function workoutLoadFields(e, d) {
    const kind = M.variation(e, d.version).loadKind,
      unit = d.loadUnit || d.load?.unit || settings().loadUnit;
    if (kind === "weight")
      return `<label class="compact-load" for="set-load">Total weight (${unit})<input id="set-load" type="number" min="0" step="any" inputmode="decimal" placeholder="Optional" value="${d.load?.value ?? ""}"></label><input type="hidden" id="set-unit" value="${unit}">`;
    if (kind === "band")
      return `<label class="compact-load" for="set-band">Band<input id="set-band" type="text" maxlength="80" placeholder="Optional label" value="${esc(d.band || "")}"></label>`;
    return "";
  }
  function sessionMenu() {
    const w = workout,
      e = exerciseNow(),
      phase = w.phase,
      exercise = [],
      lastSet = [],
      session = [];
    if (phase !== "recap") session.push(["close-workout", "Pause & close"]);
    if (phase === "exercise") {
      exercise.push(
        ["movement-current", "Movement guide"],
        ["exercise-options", "Change variation / units"],
      );
      if (e.unit === "seconds") {
        exercise.push([
          getDraft().holdManual ? "timed-hold" : "manual-time",
          getDraft().holdManual ? "Use hold timer" : "Enter time manually",
        ]);
        if (w.hold) exercise.push(["hold-reset", "Restart hold"]);
        if (
          w.hold &&
          w.hold.startedAt === null &&
          getDraft().holdStage === "running"
        )
          exercise.push(["hold-stop", "Finish timing"]);
      }
      session.push(["skip", "Skip this exercise"]);
    }
    if (phase === "warmup") session.push(["continue", "Skip warm-up"]);
    if (w.timer && !endPrompt) {
      exercise.push(
        [
          "timer-toggle",
          w.timer.deadline === null ? "Resume timer" : "Pause timer",
        ],
        ["timer-add", "Add 30 seconds"],
      );
    }
    if (w.undo) lastSet.push(["undo", "Undo last set"]);
    if (w.entries.length) lastSet.push(["correct-last", "Edit last set"]);
    if (phase !== "recap" && !endPrompt)
      session.push(["end", "Finish session"]);
    const groups = (
      endPrompt
        ? [
            [
              "Session",
              session.filter(([action]) => action === "close-workout"),
            ],
          ]
        : [
            [w.timer ? "Timer" : "Exercise", exercise],
            ["Last set", lastSet],
            ["Session", session],
          ]
    ).filter(([, items]) => items.length);
    if (!groups.length) return "";
    return `<details class="session-menu" id="session-menu"><summary aria-label="Session options">More</summary><div class="session-options">${groups
      .map(
        ([title, items]) =>
          `<section class="session-option-group"><p>${title}</p>${items.map(([action, label]) => `<button type="button" data-action="${action}">${label}</button>`).join("")}</section>`,
      )
      .join("")}</div></details>`;
  }

  function tick() {
    if (!$("workout-dialog").open || !workout) return;
    if ($("timer-remaining") && workout.timer) {
      const left = T.remaining(workout.timer);
      $("timer-remaining").textContent = time(left);
      $("timer-caption").textContent = left
        ? workout.timer.deadline === null
          ? "Timer paused"
          : "Time remaining"
        : "Ready when you are";
      const message = left ? "" : "Time is up. Continue when you feel ready.";
      if ($("timer-status").textContent !== message)
        $("timer-status").textContent = message;
    }
    const notice = $("undo-notice");
    if (
      notice &&
      Date.now() >= undoUntil &&
      !notice.contains(document.activeElement)
    )
      notice.hidden = true;
    if ($("hold-time"))
      $("hold-time").textContent = time(T.holdSeconds(workout.hold));
  }
  function entryRows(entries) {
    return `<ul class="recap-list">${entries
      .map((item, i) => {
        const e = T.catalog[item.exercise];
        return `<li><div>${esc(M.variation(e, item.version).name)}<span class="set-description">Set ${item.set} · ${esc(resultText(item, e))}</span></div><button type="button" class="secondary" data-action="edit" data-index="${i}">Edit</button></li>`;
      })
      .join("")}</ul>`;
  }

  function renderWorkout(focus = true) {
    clearInterval(timerTick);
    timerTick = null;
    if (!workout) return;
    const w = workout,
      total = T.plannedSets(w),
      e = exerciseNow(),
      recapOpen = document.querySelector(".recap-details")?.open;
    let content = "",
      actions = "",
      position = "";
    if (endPrompt) {
      position = "Session paused";
      content = `<h2 id="workout-title" tabindex="-1">Finish for today?</h2><p>${w.entries.length} sets will stay saved.</p>`;
      actions =
        '<button type="button" class="workout-primary" data-action="confirm-end">Save & finish →</button><button type="button" class="text-button cancel-finish" data-action="cancel-end">Keep training</button>';
    } else if (w.phase === "warmup") {
      const index = w.warmupIndex || 0,
        step = T.warmup[index];
      position = `Warm-up ${index + 1} of ${T.warmup.length}`;
      content = `<h2 id="workout-title" tabindex="-1">${step.title}</h2><p class="workout-cue">${step.detail}</p>${index === 3 ? `${movementPreview(T.catalog[w.exerciseNames[0]], w.versions[0], w.gear || settings().gear)}<p class="workout-cue">${esc(M.variation(T.catalog[w.exerciseNames[0]], w.versions[0]).cue)}</p>` : ""}${w.timer ? timedMarkup() : ""}`;
      actions = `<button type="button" class="workout-primary" data-action="warmup-next">${index === 3 ? "Start workout" : "Next"} <span aria-hidden="true">→</span></button>`;
    } else if (w.phase === "rest") {
      const next = M.variation(e, w.versions[w.exerciseIndex]);
      position = `${w.entries.length} of ${total} sets saved`;
      content = `<h2 id="workout-title" tabindex="-1">Rest</h2>${savedResult()}${timedMarkup()}<p class="up-next"><span>Next</span> ${esc(next.name)} · Set ${w.setIndex + 1}</p>`;
      actions =
        '<button type="button" class="workout-primary" data-action="continue">Next set <span aria-hidden="true">→</span></button>';
    } else if (w.phase === "exercise") {
      const d = getDraft(),
        v = M.variation(e, d.version),
        kind = v.loadKind,
        previous =
          [...w.entries]
            .reverse()
            .find((x) => x.exercise === e.name && x.version === d.version) ||
          w.previous[e.name];
      const timed = e.unit === "seconds" && !d.holdManual,
        h = w.hold,
        stage = d.holdStage || "idle",
        running = h?.startedAt !== null && h?.startedAt !== undefined,
        showResult = !timed || stage === "ready";
      position = `Exercise ${w.exerciseIndex + 1} of ${w.exerciseNames.length} · Set ${w.setIndex + 1} of ${w.sets}`;
      const showInstruction = !timed || stage === "idle";
      content = `<h2 id="workout-title" tabindex="-1">${esc(v.name)}</h2><p class="workout-target">${range(e)}</p>${showInstruction ? `<div class="exercise-visual">${movementPreview(e, d.version, w.gear || settings().gear)}<p class="workout-cue">${esc(v.cue)}</p></div>` : ""}
        ${previous?.version === d.version && !timed ? `<p class="last-result">Last: ${esc(resultText(previous, e))}</p>` : ""}
        ${timed && stage !== "ready" ? `<div class="hold-display"><div class="timer-digits" id="hold-time" role="timer" aria-live="off">${time(T.holdSeconds(h))}</div><p>${e.side ? `${h?.side === 1 ? "Right" : "Left"} ${e.side}${stage === "between" || stage === "ready" ? " saved" : ""}` : stage === "ready" ? "Hold saved" : ""}</p>${h?.side === 1 ? `<p class="small muted">Left: ${h.values[0]} seconds</p>` : ""}</div>` : ""}
        <form id="set-form" class="result-form"><div ${showResult ? "" : "hidden"}><label class="value-label" for="set-value">${e.unit === "reps" ? "Reps completed" : e.unit === "seconds" ? "Seconds held" : "Steps taken"}${e.side ? (d.separate ? " · left side" : ` each ${e.side}`) : ""}</label><div class="stepper"><button type="button" class="secondary" data-action="decrement" aria-label="Decrease ${e.unit}">−</button><input id="set-value" type="number" required min="0" step="1" inputmode="numeric" value="${esc(e.side && d.separate ? (d.sides?.[0] ?? d.value) : d.value)}"><button type="button" class="secondary" data-action="increment" aria-label="Increase ${e.unit}">+</button></div>
        ${e.side && d.separate ? `<label class="right-result" for="side-value">${e.unit === "seconds" ? "Seconds held" : e.unit === "reps" ? "Reps completed" : "Steps taken"} · right side<input id="side-value" type="number" required min="0" step="1" inputmode="numeric" value="${d.sides?.[1] ?? d.value}"></label>` : ""}
        ${workoutLoadFields(e, d)}</div>
        <details class="exercise-adjustments" id="exercise-adjustments" ${adjustmentsOpen ? "open" : "hidden"}><summary>Exercise options</summary><label class="field-label" for="set-version">Variation<select id="set-version">${variantOptions(e, d.version)}</select></label>
        ${kind === "weight" ? `<label class="field-label" for="workout-unit">Weight unit<select id="workout-unit"><option value="kg" ${(d.loadUnit || d.load?.unit || settings().loadUnit) === "kg" ? "selected" : ""}>kg</option><option value="lb" ${(d.loadUnit || d.load?.unit || settings().loadUnit) === "lb" ? "selected" : ""}>lb</option></select></label><p class="small muted">Total added weight: add both dumbbells when holding two. Blank means unknown.</p>` : ""}
        ${e.side ? `<label class="check"><input type="checkbox" id="different-sides" ${d.separate ? "checked" : ""}>Different result on each side</label>` : ""}</details></form>`;
      if (timed && stage !== "ready") {
        const action =
            stage === "between"
              ? "hold-next-side"
              : running
                ? "hold-stop"
                : "hold-start",
          label =
            stage === "between"
              ? "Start right side"
              : running
                ? "Stop"
                : stage === "running"
                  ? "Resume hold"
                  : "Start hold";
        actions = `<button type="button" class="workout-primary" data-action="${action}">${label}<span aria-hidden="true">→</span></button>`;
      } else
        actions =
          '<button type="submit" form="set-form" id="log-button" class="workout-primary">Save & rest <span aria-hidden="true">→</span></button>';
    } else {
      const highlights = T.highlights(w, allRecords());
      position = "Recap";
      content = `<h2 id="workout-title" tabindex="-1">${w.entries.length ? "Workout saved" : "Session ended"}</h2><p class="recap-summary">${w.entries.length}/${total} sets · ${Math.floor(w.elapsedMs / 60000)} min</p>${highlights
        .slice(0, 1)
        .map((h) => `<p class="highlight">${esc(h.text)}</p>`)
        .join(
          "",
        )}${w.entries.length ? `<details class="recap-details" ${recapOpen ? "open" : ""}><summary>View sets (${w.entries.length})</summary>${entryRows(w.entries)}</details>` : ""}`;
      actions =
        '<button type="button" class="workout-primary" data-action="done">Done <span aria-hidden="true">→</span></button>';
    }
    const notice =
      w.undo && Date.now() < undoUntil
        ? '<p class="undo-notice" id="undo-notice"><button type="button" class="text-button" data-action="undo">Undo last set</button></p>'
        : "";
    $("workout-content").innerHTML =
      `<header class="workout-header"><div>${position}</div>${sessionMenu()}</header><progress class="workout-progress" max="${total}" value="${w.entries.length}" aria-label="Sets saved"></progress><div class="workout-body">${content}</div><div class="workout-actions">${notice}${actions}</div>`;
    updateLogButton();
    if (focus && $("workout-dialog").open)
      $("workout-title").focus({ preventScroll: true });
    tick();
    timerTick = setInterval(tick, 250);
  }

  function openWorkout() {
    if (!active()) {
      const s = currentRoutine;
      if (!s.exercises.length) return;
      workout = T.createWorkout(s, LEVELS[settings().level].sets, log);
      workout.gear = settings().gear;
    } else workout = T.transition(workout, { type: "resume" });
    endPrompt = false;
    adjustmentsOpen = false;
    renderWorkout(false);
    openDialog("workout-dialog");
    $("workout-title").focus({ preventScroll: true });
    persistWorkout();
  }
  function closeWorkout() {
    captureDraft();
    if (active()) workout = T.transition(workout, { type: "pause" });
    persistWorkout();
    clearInterval(timerTick);
    closeDialog("workout-dialog");
    renderAll();
    document.querySelector(".start-workout").focus({ preventScroll: true });
  }
  function act(action) {
    const oldId = workout?.id;
    workout = T.transition(workout, action);
    adjustmentsOpen = false;
    if (action.type === "log") undoUntil = Date.now() + 6000;
    if (action.type === "undo") {
      undoUntil = 0;
      endPrompt = false;
    }
    if (action.type === "undo") history = history.filter((w) => w.id !== oldId);
    saveRecap();
    write("strength-history", history);
    rebuildLog();
    persistWorkout();
    renderWorkout();
    renderAll();
  }

  function openEditor(index) {
    const item = workout?.entries[index];
    if (!item) return;
    editor = { index, exercise: item.exercise, item: { ...item } };
    resumeAfterEdit = !!(
      active() &&
      $("workout-dialog").open &&
      !workout.paused
    );
    if (resumeAfterEdit) {
      captureDraft();
      workout = T.transition(workout, { type: "pause" });
      persistWorkout();
    }
    renderEditor();
    openDialog("edit-dialog");
  }
  function renderEditor() {
    const e = M.forVariation(T.catalog[editor.exercise], editor.item.version),
      item = editor.item;
    $("edit-title").textContent = "Correct your set";
    $("edit-content").innerHTML =
      `<form id="edit-form"><h3>${esc(e.name)}</h3><p class="muted">${date(item.t)} · Set ${item.set}</p>
      <label class="field-label" for="edit-version">Named variation<select id="edit-version">${variantOptions(e, item.version)}</select></label>
      <label class="field-label" for="edit-value">${e.unit}${e.side ? " on left side / both sides" : ""}<input id="edit-value" type="number" required min="0" step="1" inputmode="numeric" value="${item.sides?.[0] ?? item.value}"></label>
      ${e.side ? `<label class="field-label" for="edit-right">${e.unit} on right side<input id="edit-right" type="number" required min="0" step="1" inputmode="numeric" value="${item.sides?.[1] ?? item.value}"></label>` : ""}
      ${loadFields("edit-", e, item.version, item)}
      <div class="edit-buttons">${active() ? "<span></span>" : '<button type="button" class="danger-button" data-action="delete-entry">Delete this set</button>'}<button type="submit">Save set →</button></div>
      ${active() ? '<p class="small muted">To remove the latest set and return to it, close this editor and choose Undo last set.</p>' : ""}</form>`;
  }
  function collectEditor() {
    const version = $("edit-version").value,
      e = M.forVariation(T.catalog[editor.exercise], version);
    editor.item = {
      ...editor.item,
      value: Number($("edit-value").value),
      version,
      ...extrasFrom("edit-", e, version),
      ...(e.side
        ? {
            sides: [
              Number($("edit-value").value),
              Number($("edit-right")?.value ?? $("edit-value").value),
            ],
          }
        : {}),
    };
    delete editor.item.load;
    if ($("edit-load")?.value.trim())
      editor.item.load = {
        value: Number($("edit-load").value),
        unit: $("edit-unit").value,
      };
    if (M.variation(e, version).loadKind !== "band") delete editor.item.band;
    if (!e.side) delete editor.item.sides;
  }
  function saveEditor(remove = false) {
    if (!remove && !$("edit-form").reportValidity()) return;
    collectEditor();
    const payload = T.entry(
      editor.item.value,
      editor.item.version,
      editor.item.t,
      editor.item,
    );
    if (!remove && !payload) return;
    if (remove) workout.entries.splice(editor.index, 1);
    else {
      const { exercise, set } = workout.entries[editor.index];
      workout.entries[editor.index] = { ...payload, exercise, set };
    }
    if (workout.phase === "recap") saveRecap();
    if (workout.undo) {
      if (remove) workout.undo = null;
      else {
        const edited = workout.entries[editor.index];
        const matches = (item) =>
          item.exercise === edited.exercise && item.set === edited.set;
        const undo = workout.undo;
        undo.entries = undo.entries.map((old) => (matches(old) ? edited : old));
        if (
          matches({
            exercise: undo.exerciseNames[undo.exerciseIndex],
            set: undo.setIndex + 1,
          })
        ) {
          undo.draft = { ...edited, value: String(edited.value) };
        }
      }
    }
    rebuildLog();
    persistWorkout();
    renderAll();
    if ($("workout-dialog").open) renderWorkout(false);
    closeDialog("edit-dialog");
    toast(
      remove
        ? "Set removed. Your records are updated."
        : "Set saved. Your records are updated.",
    );
  }

  document.addEventListener("click", (event) => {
    const sessionMenu = $("session-menu");
    if (sessionMenu?.open && !sessionMenu.contains(event.target))
      sessionMenu.open = false;
    const close = event.target.closest("[data-close]");
    if (close) return closeDialog(close.dataset.close);
    const b = event.target.closest("[data-action]");
    if (!b) return;
    const a = b.dataset.action;
    if (sessionMenu?.open && sessionMenu.contains(b)) {
      sessionMenu.open = false;
      sessionMenu.querySelector("summary").focus({ preventScroll: true });
    }
    if (a === "help") return openAbout();
    if (a === "movement")
      return openMovement(b.dataset.exercise, b.dataset.version);
    if (a === "movement-current")
      return openMovement(exerciseNow().name, getDraft().version);
    if (a === "motion-toggle" && guide) return showGuideMotion(!guide.playing);
    if (a === "correct-last") return openEditor(workout.entries.length - 1);
    if (a === "exercise-options") {
      adjustmentsOpen = true;
      const panel = $("exercise-adjustments");
      panel.hidden = false;
      panel.open = true;
      $("set-version").focus();
      return;
    }
    if (a === "manual-time" || a === "timed-hold") {
      captureDraft();
      workout.draft.holdManual = a === "manual-time";
      if (a === "manual-time" && workout.hold?.startedAt !== null)
        workout = T.transition(workout, { type: "hold-pause" });
      persistWorkout();
      renderWorkout(false);
      return;
    }
    if (a === "start") return openWorkout();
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
    if (a === "edit") return openEditor(Number(b.dataset.index));
    if (a === "delete-entry") {
      if (b.dataset.confirm === "yes") saveEditor(true);
      else {
        b.dataset.confirm = "yes";
        b.textContent = "Delete this set? Tap to confirm";
      }
      return;
    }
    if (a === "close-workout") return closeWorkout();
    if (a === "done") {
      workout = null;
      persistWorkout();
      clearInterval(timerTick);
      closeDialog("workout-dialog");
      renderAll();
      return;
    }
    if (a === "end") {
      captureDraft();
      workout = T.transition(workout, { type: "pause" });
      endPrompt = true;
      persistWorkout();
      return renderWorkout();
    }
    if (a === "cancel-end") {
      endPrompt = false;
      workout = T.transition(workout, { type: "resume" });
      persistWorkout();
      return renderWorkout();
    }
    if (a === "confirm-end") {
      endPrompt = false;
      return act({ type: "finish" });
    }
    if (a === "increment" || a === "decrement") {
      const input = $("set-value"),
        step = exerciseNow().unit === "seconds" ? 5 : 1;
      input.value = String(
        Math.max(0, Number(input.value) + (a === "increment" ? step : -step)),
      );
      persistDraft();
      return;
    }
    if (a === "timer-toggle" || a === "timer-add") {
      workout = T.transition(workout, { type: a });
      persistWorkout();
      const label = $("session-menu")?.querySelector(
        '[data-action="timer-toggle"]',
      );
      if (label)
        label.textContent =
          workout.timer.deadline === null ? "Resume timer" : "Pause timer";
      tick();
      return;
    }
    if (a.startsWith("hold-")) {
      captureDraft();
      if (a === "hold-start") workout.draft.holdStage = "running";
      workout = T.transition(workout, { type: a });
      persistWorkout();
      return renderWorkout(false);
    }
    if (["continue", "skip", "undo", "warmup-next"].includes(a)) {
      captureDraft();
      return act({ type: a });
    }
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
  document.addEventListener("change", (event) => {
    const id = event.target.id;
    if (id === "workout-unit") {
      $("set-unit").value = event.target.value;
      captureDraft();
      renderWorkout(false);
      persistWorkout();
      $("workout-unit").focus({ preventScroll: true });
    }
    if (id === "set-version") {
      captureDraft();
      renderWorkout(false);
      persistWorkout();
      $("set-version").closest("details").open = true;
      $("set-version").focus({ preventScroll: true });
    }
    if (id === "different-sides") {
      captureDraft();
      if (workout.draft.separate && !workout.draft.sides)
        workout.draft.sides = [
          Number(workout.draft.value),
          Number(workout.draft.value),
        ];
      renderWorkout(false);
      persistWorkout();
      $("different-sides").focus({ preventScroll: true });
    }
    if (id === "edit-version") {
      collectEditor();
      renderEditor();
      $("edit-version").focus({ preventScroll: true });
    }
  });
  $("workout-dialog").addEventListener(
    "toggle",
    (event) => {
      if (event.target.id === "exercise-adjustments" && !event.target.open) {
        adjustmentsOpen = false;
        event.target.hidden = true;
      }
    },
    true,
  );
  $("workout-dialog").addEventListener("input", persistDraft);
  document.addEventListener("submit", (event) => {
    if (event.target.id === "form") {
      event.preventDefault();
      return;
    }
    if (event.target.id === "edit-form") {
      event.preventDefault();
      return saveEditor();
    }
    if (event.target.id !== "set-form") return;
    event.preventDefault();
    if (!event.target.reportValidity()) return;
    captureDraft();
    const d = workout.draft;
    act({
      type: "log",
      value: d.value,
      version: d.version,
      ...(d.load ? { load: d.load } : {}),
      ...(d.band ? { band: d.band } : {}),
      ...(d.separate ? { sides: d.sides } : {}),
    });
  });
  $("workout-dialog").addEventListener("cancel", (event) => {
    event.preventDefault();
    const menu = $("session-menu");
    if (menu?.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    } else closeWorkout();
  });
  window.addEventListener("pagehide", () => {
    captureDraft();
    persistWorkout();
  });
  $("print").addEventListener("click", () => {
    renderPrint();
    window.print();
  });
  saveRecap();
  rebuildLog();
  renderAll();
})();
