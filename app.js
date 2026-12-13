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
  let customNames = null, // your own routine, once you add or remove an exercise
    versions = {}; // { exercise name: "easier" | "harder" }; standard when absent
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
      for (const [name, v] of Object.entries(s.versions || {}))
        if (Object.hasOwn(catalog, name) && VERSIONS.includes(v))
          versions[name] = v;
    }
  } catch {}
  const settings = () => ({
    gear: gearBoxes.filter((b) => b.checked).map((b) => b.value),
    level: $("level").value,
    routine: customNames,
    versions,
  });
  const versionOf = (name) => versions[name] || "standard";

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
      `<div id="guide-media" class="guide-media">${M.illustration(e, version, guide.gear)}</div>${M.hasMotion(e) ? '<button id="motion-toggle" type="button" class="secondary motion-toggle" data-action="motion-toggle" aria-pressed="false">Play movement</button>' : ""}<p class="guide-cue">${esc(M.variation(e, version).cue)}</p>${e.main.length ? `<p class="guide-muscles">Works ${esc(e.main.map((m) => MUSCLES[m].label).join(", "))}${e.helper.length ? ` · helps ${esc(e.helper.map((m) => MUSCLES[m].label).join(", "))}` : ""}</p>` : ""}<a class="guide-video" href="${demo(M.variation(e, version).name)}" target="_blank" rel="noopener">Video examples ↗</a>`;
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
        const version = versionOf(e.name);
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

  // Edit routine: each exercise has one Change button that opens its version, Replace and Remove.
  // Reordering is a separate mode so the arrows don't crowd every row.
  let openRow = null, // exercise whose options are open
    rowMode = "menu", // "menu" | "replace"
    reordering = false;
  // Moves you could do instead: ones you own, not already in the routine, sharing a main muscle; closest first.
  function alternatives(e) {
    const names = routineNames();
    const shared = (x) => x.main.filter((m) => e.main.includes(m)).length;
    return EXERCISES.filter(
      (x) =>
        x.main.length &&
        owns(settings().gear, x.needs) &&
        !names.includes(x.name) &&
        shared(x),
    ).sort((a, b) => shared(b) - shared(a));
  }
  function rowPanel(e) {
    if (rowMode === "replace") {
      const list = alternatives(e);
      return `<p class="small muted">Similar moves you can do:</p>${
        list.length
          ? `<ol class="plan">${list
              .map(
                (x) =>
                  `<li class="plan-row">${exerciseButton(x, "standard", x.main.map((m) => MUSCLES[m].label).join(", "))}<button type="button" class="row-action" data-action="replace-with" data-exercise="${esc(e.name)}" data-with="${esc(x.name)}">Use</button></li>`,
              )
              .join("")}</ol>`
          : '<p class="small">No similar moves with your equipment.</p>'
      }<button type="button" class="text-button" data-action="row-menu" data-exercise="${esc(e.name)}">Back</button>`;
    }
    const current = versionOf(e.name);
    const level = { easier: "Easier", standard: "Standard", harder: "Harder" };
    return `<div class="version-choice" role="group" aria-label="Version">${VERSIONS.map(
      (v) =>
        `<button type="button" data-action="set-version" data-exercise="${esc(e.name)}" data-version="${v}" aria-pressed="${v === current}"><span>${level[v]}</span>${esc(M.variation(e, v).name)}</button>`,
    ).join(
      "",
    )}</div><div class="row-panel-actions"><button type="button" class="text-button" data-action="row-replace" data-exercise="${esc(e.name)}">Replace with…</button><button type="button" class="text-button" data-action="toggle-exercise" data-exercise="${esc(e.name)}">Remove</button></div>`;
  }
  function renderRoutineEditor() {
    const { exercises, missing } = currentRoutine;
    const movable = exercises.filter((e) => e.main.length);
    $("reorder-toggle").hidden = movable.length < 2;
    $("reorder-toggle").textContent = reordering ? "Done" : "Reorder";
    $("edit-routine-list").innerHTML = [...exercises, ...missing]
      .map((e) => {
        const version = versionOf(e.name);
        const name = M.variation(e, version).name;
        const index = movable.indexOf(e);
        const unavailable = missing.includes(e);
        const move = (dir, arrow, word) =>
          `<button type="button" class="row-action move" data-action="move" data-exercise="${esc(e.name)}" data-dir="${dir}" aria-label="Move ${esc(name)} ${word}"${movable[index + dir] ? "" : " disabled"}>${arrow}</button>`;
        const open = !reordering && openRow === e.name;
        const control = reordering
          ? index >= 0
            ? move(-1, "↑", "up") + move(1, "↓", "down")
            : ""
          : e.main.length
            ? `<button type="button" class="row-action change-button" data-action="row-options" data-exercise="${esc(e.name)}" aria-expanded="${open}">${open ? "Close" : "Change"}</button>`
            : "";
        return `<li class="plan-row${unavailable ? " is-missing" : ""}${open ? " is-open" : ""}">${exerciseButton(e, version, unavailable ? `Needs ${needsText(e)}` : "")}${control}${open ? `<div class="row-panel">${rowPanel(e)}</div>` : ""}</li>`;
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
    renderSuggestions();
  }

  function renderPrint() {
    const sets = LEVELS[settings().level].sets;
    $("print-plan").innerHTML =
      `<h1>Your strength practice</h1><section><h2>Your routine · about ${currentRoutine.minutes} minutes</h2><p><strong>Warm-up, about 5 minutes:</strong> ${esc(WARMUP.how)}</p>` +
      currentRoutine.exercises
        .map((e) => {
          const version = versionOf(e.name);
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
    if (removing) delete versions[name];
    if (openRow === name) openRow = null;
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
  function focusRow(name, action) {
    document
      .querySelector(
        `#edit-routine-list [data-action="${action}"][data-exercise="${CSS.escape(name)}"]`,
      )
      ?.focus({ preventScroll: true });
  }
  function setVersion(name, v) {
    if (v === "standard") delete versions[name];
    else versions[name] = v;
    write("strength-routine", settings());
    renderAll();
    $("routine-change").textContent =
      `${M.variation(catalog[name], v).name} it is.`;
    document
      .querySelector(
        `#edit-routine-list [data-action="set-version"][data-exercise="${CSS.escape(name)}"][data-version="${v}"]`,
      )
      ?.focus({ preventScroll: true });
  }
  function replaceExercise(old, replacement) {
    customNames = routineNames().map((n) => (n === old ? replacement : n));
    delete versions[old];
    openRow = null;
    write("strength-routine", settings());
    renderAll();
    $("routine-change").textContent =
      `${M.variation(catalog[replacement]).name} replaces ${M.variation(catalog[old], versionOf(old)).name}.`;
    focusRow(replacement, "row-options");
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
    versions = {};
    openRow = null;
    write("strength-routine", settings());
    renderAll();
    $("equipment-feedback").textContent = "";
    $("routine-change").textContent = "Suggested routine restored.";
    $("routine-editor-title").focus();
  }

  // The body on the home page: turn it, tap a muscle, add or remove its exercises. Shading follows your routine.
  let homeMuscle = null,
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
  // Above the body: muscles the routine doesn't train (often on the back, so out of view). Tapping one
  // turns the body to face it. Once all major groups are covered they're offered as optional, not missing.
  // Beside the body: a tapped muscle's exercises.
  function renderMusclePanel() {
    const levels = muscleLevels(currentRoutine.exercises);
    const gaps = Object.keys(MUSCLES).filter((m) => !levels[m]);
    const fullBody = covered(currentRoutine).size === GROUPS.length;
    $("gap-line").innerHTML = gaps.length
      ? `${fullBody ? "Optional:" : "Not trained yet:"} ${gaps.map((m) => `<button type="button" class="gap-button" data-action="show-muscle" data-target="${m}">${MUSCLES[m].label}</button>`).join(" ")}`
      : "Every muscle on the body gets some work.";
    $("muscle-panel").hidden = !homeMuscle;
    $("muscle-panel").innerHTML = homeMuscle
      ? `<div class="picker-results-heading"><h3 id="muscle-panel-title" tabindex="-1">${MUSCLES[homeMuscle].label}</h3><button type="button" class="text-button" data-action="close-muscle">Close</button></div>${muscleResults(homeMuscle)}`
      : "";
  }
  function showMuscle(m) {
    homeMuscle = m;
    angle = BodyMap.facing(m);
    drawBody();
    renderMusclePanel();
    const title = $("muscle-panel-title");
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function renderExerciseResults() {
    const usable = usableExercises();
    const rows = addRows;
    const query = searchText($("exercise-search").value);
    const title = $("exercise-results-title");
    const results = $("exercise-results");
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
      renderExerciseResults();
    } else {
      renderRoutineEditor();
    }
    $("routine-dialog").querySelector(".routine-editor-content").scrollTop = 0;
  }

  function openRoutineEditor() {
    $("routine-change").textContent = "";
    openRow = null;
    reordering = false;
    showRoutinePanel(false);
    openDialog("routine-dialog");
    $("routine-editor-title").focus();
  }

  function returnToRoutineEditor() {
    showRoutinePanel(false);
    $("routine-editor-panel").querySelector(".add-exercises").focus();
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
  $("exercise-search").addEventListener("input", renderExerciseResults);
  $("routine-dialog").addEventListener("cancel", (event) => {
    if ($("exercise-picker").hidden) return;
    event.preventDefault();
    returnToRoutineEditor();
  });

  // In Edit routine: ways to train muscles your routine doesn't touch. Swaps first (same slot, nothing lost),
  // then adds with the time they cost. Hidden once every muscle gets some work.
  function renderSuggestions() {
    const sets = LEVELS[settings().level].sets;
    const picks = improvements(
      currentRoutine.exercises.filter((e) => e.main.length),
      settings().gear,
    );
    const muscles = (keys) =>
      keys.map((m) => MUSCLES[m].label.toLowerCase()).join(" and ");
    $("suggestions").hidden = !picks.length;
    $("suggestion-list").innerHTML = picks
      .map((p) => {
        const name = M.variation(p.exercise).name;
        const text =
          p.type === "swap"
            ? `To also work your ${muscles(p.covers)}, you could swap ${M.variation(p.out, versionOf(p.out.name)).name} for ${name}. Same time.`
            : `To also work your ${muscles(p.covers)}, you could add ${name}. About ${addedMinutes(p.exercise, sets)} min more.`;
        return `<li class="suggestion"><p>${esc(text)} <button type="button" class="text-button" data-action="movement" data-exercise="${esc(p.exercise.name)}" data-version="standard">How to do it</button></p><button type="button" class="secondary small-button" data-action="apply-suggestion" data-type="${p.type}" data-out="${esc(p.out?.name ?? "")}" data-exercise="${esc(p.exercise.name)}">${p.type === "swap" ? "Swap" : "Add"}</button></li>`;
      })
      .join("");
  }
  function applySuggestion(b) {
    const { type, out, exercise } = b.dataset,
      names = routineNames();
    customNames =
      type === "swap"
        ? names.map((n) => (n === out ? exercise : n))
        : [...names, exercise];
    write("strength-routine", settings());
    renderAll();
    const name = M.variation(catalog[exercise]).name;
    $("routine-change").textContent =
      type === "swap"
        ? `${name} replaces ${M.variation(catalog[out]).name}.`
        : `${name} added.`;
    (
      $("suggestion-list").querySelector('[data-action="apply-suggestion"]') ||
      $("routine-editor-panel").querySelector(".add-exercises")
    ).focus({ preventScroll: true });
  }

  function renderAll() {
    renderRoutine();
    renderPrint();
    drawBody();
    renderMusclePanel();
    if ($("routine-dialog").open) {
      if ($("exercise-picker").hidden) renderRoutineEditor();
      else {
        renderExerciseResults();
      }
    }
  }

  // The workout: warm-up, each set with a running timer, a rest countdown between sets. Only your place is
  // saved (so a reload resumes it), never results. run.phase: "warmup" | "work" | "rest" | "ready" | "done";
  // until: when a countdown ends; since: when a set began; pausedAt: set while paused or closed.
  let run = null,
    tickTimer = null,
    wakeLock = null;
  const PHASES = ["warmup", "work", "rest", "ready", "done"];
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
  function readRun(text) {
    try {
      const r = JSON.parse(text);
      const whole = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
      const ok =
        r &&
        Array.isArray(r.list) &&
        r.list.length &&
        r.list.every((n) => Object.hasOwn(catalog, n)) &&
        whole(r.sets, 1, 3) &&
        whole(r.i, 0, r.list.length - 1) &&
        whole(r.set, 1, r.sets) &&
        whole(r.done, 0, 999) &&
        whole(r.skipped, 0, 999) &&
        PHASES.includes(r.phase) &&
        r.phase !== "done" &&
        ["until", "since", "began", "pausedAt"].every(
          (k) => r[k] === undefined || Number.isFinite(r[k]),
        );
      return ok ? { ...r, pausedAt: r.pausedAt ?? now() } : null;
    } catch {
      return null;
    }
  }
  run = readRun(read("strength-run")); // a workout left open resumes, paused
  const saveRun = () => {
    if (active()) write("strength-run", run);
    else
      try {
        localStorage.removeItem("strength-run");
      } catch {}
  };

  function startRun() {
    const { exercises } = currentRoutine;
    if (!exercises.length) return;
    run = {
      list: exercises.map((e) => e.name),
      sets: LEVELS[settings().level].sets,
      i: 0,
      set: 1,
      done: 0,
      skipped: 0,
      phase: "warmup",
      until: now() + WARMUP.minutes * 60000,
      began: now(),
    };
  }
  const lastSet = () => run.set === run.sets && run.i === run.list.length - 1;
  function beginSet() {
    run.phase = "work";
    run.since = now();
    run.buzzed = 0; // holds: 1 after the minimum, 2 after the top of the range
  }
  function nextStep() {
    if (run.phase === "work") {
      run.done += 1;
      // Skipping leaves an exercise, so reaching its last set means every set was done.
      if (run.set === run.sets)
        run.completed = [...(run.completed || []), run.list[run.i]];
      if (lastSet()) run.phase = "done";
      else {
        if (run.set === run.sets) {
          run.i += 1;
          run.set = 1;
        } else run.set += 1;
        run.phase = "rest";
        run.until = now() + REST_SECONDS * 1000;
      }
    } else beginSet(); // from warm-up, rest or ready
    saveRun();
    renderWorkout();
  }
  // Skip the rest of this exercise and go straight to the next one, no rest.
  function skipExercise() {
    run.skipped += run.sets - run.set + 1;
    if (run.i === run.list.length - 1) run.phase = "done";
    else {
      run.i += 1;
      run.set = 1;
      beginSet();
    }
    saveRun();
    renderWorkout();
  }
  function pauseRun() {
    if (active() && run.pausedAt === undefined) run.pausedAt = now();
    saveRun();
  }
  function resumeRun() {
    if (run.pausedAt === undefined) return;
    const away = now() - run.pausedAt; // timers don't run while you're away
    for (const k of ["until", "since", "began"])
      if (run[k] !== undefined) run[k] += away;
    delete run.pausedAt;
    saveRun();
  }

  function renderWorkout() {
    const total = run.list.length * run.sets,
      counted = run.done + run.skipped,
      e = catalog[run.list[run.i]],
      tally = `${run.done} of ${total} sets done${run.skipped ? ` · ${run.skipped} skipped` : ""}`;
    let position = "",
      content = "",
      actions = "";
    const v = versionOf(e.name);
    const upNext = `<p class="up-next"><span>Next</span> ${esc(M.variation(e, v).name)} · Set ${run.set} of ${run.sets}</p>`;
    if (run.phase === "warmup") {
      position = "Warm-up";
      content = `<h2 id="workout-title" tabindex="-1">Warm up</h2><p class="workout-cue">${esc(WARMUP.how)}</p><div class="timer-face"><div class="timer-digits" id="run-timer" role="timer">${time(left())}</div><p>Warm-up time left</p></div>`;
      actions = `<button type="button" class="workout-primary" data-action="run-next">Start exercises <span aria-hidden="true">→</span></button>`;
    } else if (run.phase === "work") {
      const name = M.variation(e, v).name,
        hold = e.unit === "seconds";
      position = `Exercise ${run.i + 1} of ${run.list.length} · Set ${run.set} of ${run.sets}`;
      content = `<h2 id="workout-title" tabindex="-1">${esc(name)}</h2>${hold ? `<p class="workout-target">${esc(plainDose(M.forVariation(e, v)))}</p>` : ""}<button type="button" class="movement-preview" data-action="movement" data-exercise="${esc(e.name)}" data-version="${v}" aria-label="How to do ${esc(name)}"><span aria-hidden="true">${M.illustration(e, v, settings().gear, true)}</span><span class="movement-caption" aria-hidden="true">View movement</span></button><p class="workout-cue">${esc(M.variation(e, v).cue)}</p>${
        hold
          ? `<div class="timer-face"><div class="timer-digits" id="run-timer" role="timer">0:00</div><p id="hold-status" role="status">Hold to at least ${time(RANGES.seconds[0])}</p></div>`
          : `<div class="timer-face"><div class="timer-digits">${RANGES[e.unit].join("–")}</div><p>${e.unit}${M.forVariation(e, v).side ? ` each ${M.forVariation(e, v).side}` : ""}</p><p class="set-clock">Set time <span id="run-timer">0:00</span></p></div>`
      }`;
      actions = `<button type="button" class="workout-primary" data-action="run-next">${lastSet() ? "Finish workout" : "Done · rest"} <span aria-hidden="true">→</span></button><button type="button" class="text-button" data-action="run-skip">${run.i === run.list.length - 1 ? "Skip and finish" : "Skip this exercise"}</button>`;
    } else if (run.phase === "rest") {
      position = `Rest · ${tally}`;
      content = `<h2 id="workout-title" tabindex="-1">Rest</h2><div class="timer-face"><div class="timer-digits" id="run-timer" role="timer">${time(left())}</div><p>Rest time left</p></div>${upNext}`;
      actions = `<button type="button" class="workout-primary" data-action="run-next">Start set now <span aria-hidden="true">→</span></button><button type="button" class="text-button" data-action="run-more-rest">+30 seconds</button>`;
    } else if (run.phase === "ready") {
      position = tally;
      content = `<h2 id="workout-title" tabindex="-1">Ready for next set</h2><p class="workout-cue">Rest is over. Start when you're set; the set timer begins then.</p>${upNext}`;
      actions = `<button type="button" class="workout-primary" data-action="run-next">Start set <span aria-hidden="true">→</span></button><button type="button" class="text-button" data-action="run-more-rest">Rest 30 more seconds</button>`;
    } else {
      position = "";
      const next = { easier: "standard", standard: "harder" };
      const easy = (run.completed || []).filter((n) => next[versionOf(n)]);
      content =
        `<h2 id="workout-title" tabindex="-1">Workout complete</h2><p class="recap-summary">${tally} · ${Math.max(1, Math.round((now() - run.began) / 60000))} min</p><p class="workout-cue">Nice work. Do it again on another day this week.</p>` +
        (easy.length
          ? `<h3 class="level-up-title">Felt easy? Switch for next time</h3><ul class="level-up">${easy
              .map((n) => {
                const e = catalog[n],
                  from = M.variation(e, versionOf(n)).name,
                  to = M.variation(e, next[versionOf(n)]).name;
                return `<li><span>${esc(from)} → ${esc(to)}</span><button type="button" class="secondary small-button" data-action="level-up" data-exercise="${esc(n)}">Switch</button></li>`;
              })
              .join("")}</ul>`
          : "");
      actions = `<button type="button" class="workout-primary" data-action="run-close">Done</button>`;
    }
    const controls =
      run.phase === "done"
        ? ""
        : '<button type="button" class="text-button" data-action="run-pause">Pause &amp; exit</button><button type="button" class="text-button" data-action="run-end">End</button>';
    $("workout-content").innerHTML =
      `<header class="workout-header"><div>${position}</div><div class="workout-controls">${controls}</div></header><progress class="workout-progress" max="${total}" value="${Math.min(counted, total)}" aria-label="Sets done or skipped"></progress><div class="workout-body">${content}</div><div class="workout-actions">${actions}</div>`;
    tick();
    $("workout-title").focus({ preventScroll: true });
  }
  // Update only the timer text, so taps on the buttons are never lost to a re-render.
  function tick() {
    if (!run || !$("run-timer")) return;
    if (run.phase === "work") {
      const seconds = Math.floor((now() - run.since) / 1000);
      $("run-timer").textContent = time(seconds);
      const [lo, hi] = RANGES.seconds;
      if (
        $("hold-status") &&
        seconds >= lo &&
        (run.buzzed || 0) < (seconds >= hi ? 2 : 1)
      ) {
        run.buzzed = seconds >= hi ? 2 : 1;
        navigator.vibrate?.(run.buzzed === 2 ? [200, 100, 200] : 200);
        $("hold-status").textContent =
          run.buzzed === 2
            ? "Top of the range. You can stop."
            : `Minimum reached. Keep going to ${time(hi)} if you can.`;
      }
    } else {
      $("run-timer").textContent = time(left());
      if (run.phase === "rest" && !left()) {
        navigator.vibrate?.([200, 100, 200]); // rest is over; wait for you to start the set
        run.phase = "ready";
        saveRun();
        renderWorkout();
      }
    }
  }
  async function openWorkout() {
    if (!active()) startRun();
    if (!run) return;
    resumeRun();
    saveRun();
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
    if (active()) pauseRun();
    else {
      run = null;
      saveRun();
    }
    closeDialog("workout-dialog");
    renderRoutine();
  }
  // The browser drops the wake lock whenever the page is hidden; ask again when you come back to an open workout.
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden || !$("workout-dialog").open || (wakeLock && !wakeLock.released)) return;
    try {
      wakeLock = await navigator.wakeLock?.request("screen");
    } catch {}
  });
  // Reloading or leaving keeps your place: store a paused copy (the open page itself keeps running).
  window.addEventListener("pagehide", () => {
    if (active() && run.pausedAt === undefined)
      write("strength-run", { ...run, pausedAt: now() });
  });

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
      const wasReady = run.phase === "ready"; // rest was over: start a fresh 30 seconds
      if (wasReady) {
        run.phase = "rest";
        run.until = now();
      }
      run.until += 30000;
      saveRun();
      return wasReady ? renderWorkout() : tick();
    }
    if (a === "run-pause" || a === "run-close") return closeWorkout();
    if (a === "run-end") {
      if (b.dataset.confirm !== "yes") {
        b.dataset.confirm = "yes"; // one stray tap shouldn't end the workout
        b.textContent = "End workout?";
        return;
      }
      run.phase = "done"; // ends without the summary; nothing to save
      return closeWorkout();
    }
    if (a === "apply-suggestion") return applySuggestion(b);
    if (a === "level-up") {
      const name = b.dataset.exercise,
        to = { easier: "standard", standard: "harder" }[versionOf(name)];
      if (to === "standard") delete versions[name];
      else versions[name] = to;
      write("strength-routine", settings());
      renderAll(); // the workout screen stays; only the home list behind it changes
      b.textContent = "Switched ✓";
      b.disabled = true;
      return;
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
    if (a === "show-muscle") return showMuscle(b.dataset.target);
    if (a === "close-muscle") {
      homeMuscle = null;
      drawBody();
      renderMusclePanel();
      $("turn").focus({ preventScroll: true }); // the panel is gone; stay on the body
      return;
    }
    if (a === "toggle-exercise") return toggleExercise(b);
    if (a === "reset-routine") return resetRoutine();
    if (a === "move")
      return moveExercise(b.dataset.exercise, Number(b.dataset.dir));
    if (a === "row-options") {
      const name = b.dataset.exercise;
      openRow = openRow === name ? null : name;
      rowMode = "menu";
      renderRoutineEditor();
      return focusRow(name, "row-options");
    }
    if (a === "row-replace" || a === "row-menu") {
      rowMode = a === "row-replace" ? "replace" : "menu";
      renderRoutineEditor();
      return (
        $("edit-routine-list").querySelector(
          rowMode === "replace"
            ? '[data-action="replace-with"], [data-action="row-menu"]'
            : '[data-action="row-replace"]',
        ) || $("edit-routine-list")
      ).focus({ preventScroll: true });
    }
    if (a === "set-version")
      return setVersion(b.dataset.exercise, b.dataset.version);
    if (a === "replace-with")
      return replaceExercise(b.dataset.exercise, b.dataset.with);
    if (a === "reorder-toggle") {
      reordering = !reordering;
      openRow = null;
      renderRoutineEditor();
      return $("reorder-toggle").focus();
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
  document.addEventListener("submit", (event) => event.preventDefault());
  $("workout-dialog").addEventListener("cancel", (event) => {
    event.preventDefault(); // Escape pauses and exits; Resume workout picks up where you were
    closeWorkout();
  });
  $("print").addEventListener("click", () => {
    renderPrint();
    window.print();
  });
  renderAll();
})();
