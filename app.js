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
  const longDate = (t) =>
    new Date(t).toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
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
    $("level").add(new Option(value.label, key));
  $("gear").innerHTML = Object.entries(GEAR)
    .map(
      ([key, label]) =>
        `<label><input type="checkbox" value="${key}"><span>${esc(label)}</span></label>`,
    )
    .join("");
  const gearBoxes = [...$("gear").querySelectorAll("input")];
  try {
    const s = JSON.parse(read("strength-routine"));
    if (s && Object.hasOwn(LEVELS, s.level)) {
      for (const box of gearBoxes)
        box.checked = (Array.isArray(s.gear) ? s.gear : [s.equipment]).includes(
          box.value,
        );
      $("level").value = s.level;
      $("focus").checked = !!s.focus;
      $("older").checked = !!s.older;
      $("load-unit").value = ["kg", "lb"].includes(s.loadUnit)
        ? s.loadUnit
        : "kg";
    }
  } catch {}
  let history = T.readHistory(read("strength-history")),
    workout = T.readWorkout(read("strength-workout"));
  let individual = T.readIndividual(read("strength-individual-sets"));
  let practice = T.readPractice(read("strength-practice")),
    legacy = T.readProgress(read("strength-skills"));
  let confidence = T.readConfidence(read("strength-confidence"));
  const baselineText = read("strength-log-baseline");
  let baseline = cleanLog(
      baselineText === null ? read("strength-log") : baselineText,
    ),
    log = {};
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
  let viewedPath = practice?.path || "push",
    viewedVersion = practice?.version || "easier";
  let selectedSession = null,
    currentSessions = [],
    timerTick = null,
    endPrompt = false,
    editor = null,
    resumeAfterEdit = false,
    reviewId = null,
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
  function goalLabel() {
    const path = practice && T.pathFor(practice.path);
    return path
      ? M.variation(T.catalog[path.exercise], practice.version).name
      : null;
  }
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
    captureDraft();
    resumeAfterGuide = !!(
      active() &&
      $("workout-dialog").open &&
      !workout.paused
    );
    if (resumeAfterGuide) {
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
  function equipmentLine(exercises, gear) {
    const labels = new Set(),
      short = {
        bands: "Bands",
        dumbbells: "Dumbbells",
        kettlebell: "Kettlebell",
        bench: "Bench",
        bar: "Pull-up bar",
        dip: "Dip bars / rings",
      };
    for (const e of exercises) {
      const version = e.plannedVersion || log[e.name]?.version || "standard",
        v = M.variation(e, version);
      for (const need of e.needs) {
        const choices = [].concat(need).filter((k) => gear.includes(k)),
          key = choices[0];
        if (!key) continue;
        if (
          ["bands", "dumbbells", "kettlebell"].includes(key) &&
          v.loadKind === "none"
        )
          continue;
        labels.add(
          choices.includes("dumbbells") && choices.includes("kettlebell")
            ? "Weights"
            : short[key],
        );
      }
      if (
        v.loadKind === "weight" &&
        !e.needs.flat().some((k) => ["dumbbells", "kettlebell"].includes(k)) &&
        /backpack/i.test(v.cue)
      )
        labels.add("Backpack");
    }
    return [...labels].join(" + ") || "Bodyweight";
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

  const currentView = () =>
    ["today", "skills", "history"].includes(location.hash.slice(1))
      ? location.hash.slice(1)
      : "today";
  function applyView(focus = false) {
    const view = currentView();
    for (const section of document.querySelectorAll("main > [data-view]"))
      section.hidden = section.dataset.view !== view;
    for (const link of document.querySelectorAll("[data-view-link]")) {
      if (link.dataset.viewLink === view)
        link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    document.body.dataset.view = view;
    document.title = `${view[0].toUpperCase() + view.slice(1)} · Strength practice`;
    if (view === "history") renderHistory();
    if (focus) {
      window.scrollTo(0, 0);
      document
        .querySelector(`main > [data-view="${view}"] h1`)
        ?.focus({ preventScroll: true });
    }
  }
  function navigate(view) {
    if (location.hash !== `#${view}`)
      window.history.pushState(null, "", `#${view}`);
    applyView(true);
  }
  window.addEventListener("popstate", () => applyView(true));
  window.addEventListener("hashchange", () => applyView(true));
  function renderToday() {
    const s = settings();
    currentSessions = T.sessions(s.gear, s.level, s.older, s.focus, practice);
    const name = active()
        ? workout.session
        : selectedSession || T.nextSession(history),
      sets = active() ? workout.sets : LEVELS[s.level].sets;
    const session = active()
      ? {
          name,
          minutes: minutes(
            workout.exerciseNames.map((n) => T.catalog[n]),
            sets,
          ),
          exercises: workout.exerciseNames.map((n, i) => ({
            ...T.catalog[n],
            dose: dose(T.catalog[n], sets),
            plannedVersion:
              i === workout.exerciseIndex
                ? workout.draft?.version || workout.versions[i]
                : workout.versions[i],
          })),
        }
      : currentSessions.find((item) => item.name === name);
    const last = [...history].sort((a, b) => b.endedAt - a.endedAt)[0];
    $("today").innerHTML =
      `<h1 id="today-title" tabindex="-1">Today</h1><div class="today-card"><div class="today-heading"><h2>Full-body strength</h2><span class="workout-reference" aria-label="Session ${name}">${name}</span></div><p class="today-meta">${session.minutes} min · ${session.exercises.length} exercises${active() ? ` · ${workout.entries.length}/${T.plannedSets(workout)} sets saved` : ""}</p><p class="today-context">${esc(equipmentLine(session.exercises, active() ? workout.gear || s.gear : s.gear))} · ${sets} set${sets === 1 ? "" : "s"} per exercise</p><button type="button" class="start-workout" data-action="start" data-session="${name}">${active() ? "Resume workout" : "Start workout"}<span aria-hidden="true">→</span></button></div>${practice ? `<p class="goal-line">Working on <a href="#skills" data-view-link="skills">${esc(goalLabel().toLowerCase())}</a> in Session A.</p>` : !last ? '<p class="first-note">New? Start light. One session this week is a good beginning.</p>' : ""}`;
    $("plan-summary").textContent = "View exercises";
    const path = practice && T.pathFor(practice.path);
    $("session-plan").innerHTML =
      `${path && !T.available(path, s.gear) ? '<p class="goal-note">Pull-up practice needs a bar. Select a pull-up bar under Equipment when available.</p>' : ""}${session.exercises
        .map((e) => {
          const version =
            e.plannedVersion || log[e.name]?.version || "standard";
          return `<div class="plan-row"><h3>${esc(M.variation(e, version).name)}</h3><p>${esc(e.dose)}</p></div>`;
        })
        .join(
          "",
        )}${active() ? "" : `<button type="button" class="text-button" data-action="switch-session">Use Session ${name === "A" ? "B" : "A"} instead</button>`}`;
    $("last-session").hidden = !last;
    if (last)
      $("last-session").textContent =
        `Last time: Session ${last.session} · ${date(last.endedAt)} · ${last.entries.length}/${last.plannedSets} sets.`;
  }

  const builds = {
    push: [
      "Practice the push-up pattern at a supported angle.",
      "Bring the same pattern to the floor.",
      "Explore a greater challenge with elevated feet.",
    ],
    squat: [
      "Practice sitting and standing with a clear landing point.",
      "Practice a controlled squat without the chair.",
      "Add a deliberate pause to the same movement.",
    ],
    core: [
      "Build familiarity with the plank position from your knees.",
      "Practice holding a steady forearm plank.",
      "Explore holding steady as your support changes.",
    ],
    pull: [
      "Practice controlling the lowering part of the movement.",
      "Practice the full pull-up movement.",
      "Explore a pause at the top of the pull-up.",
    ],
  };

  function renderPaths() {
    const notesOpen = document.querySelector(".practice-notes")?.open;
    const path = T.pathFor(viewedPath),
      e = T.catalog[path.exercise],
      index = VERSIONS.indexOf(viewedVersion),
      v = M.variation(e, viewedVersion),
      all = allRecords();
    const stats = VERSIONS.map((version) =>
        T.skillStats(path, version, all, confidence, legacy),
      ),
      selected = stats[index],
      available = T.available(path, settings().gear),
      chosen = practice?.path === path.id && practice.version === viewedVersion;
    $("path-tabs").innerHTML = T.paths
      .map(
        (p, i) =>
          `<button type="button" class="path-tab" data-action="path" data-path="${p.id}" aria-pressed="${p.id === viewedPath}" aria-controls="path-content">${["Push-up", "Squat", "Plank", "Pull-up"][i]}</button>`,
      )
      .join("");
    $("path-content").innerHTML =
      `<div class="path-body"><h2>${esc(path.title)}</h2><ol class="route">${VERSIONS.map(
        (version, i) => {
          const practicing =
            practice?.path === path.id && practice.version === version;
          return `<li><button type="button" class="route-node" data-action="step" data-step="${version}" aria-label="View ${esc(M.variation(e, version).name)}${practicing ? ", your planned step" : ""}" aria-pressed="${version === viewedVersion}" ${practicing && available ? 'aria-current="step"' : ""} data-practicing="${practicing && available}"><span class="node-orb" aria-hidden="true">${i + 1}</span><span class="node-label">${esc(M.variation(e, version).name)}</span><span class="node-status">${practicing ? (available ? "Practicing" : "Needs a bar") : stats[i].comfortable ? "Comfortable" : stats[i].attempts.length ? `${stats[i].sessions} practice${stats[i].sessions === 1 ? "" : "s"}` : stats[i].earlier ? "Earlier record" : ""}</span></button></li>`;
        },
      ).join("")}</ol>
      <div class="skill-step">${movementPreview(e, viewedVersion)}<p>${esc(v.cue)}</p><p class="muted small">${range(e)}</p><button type="button" class="practice-button" data-action="practice" ${available ? "" : "disabled"}>${available ? (chosen ? "Back to workout →" : `Practice ${esc(v.name.toLowerCase())} →`) : "Needs a pull-up bar"}</button></div>
      <details class="practice-notes" ${notesOpen ? "open" : ""}><summary>Practice notes</summary><p class="small muted">${esc(builds[path.id][index])}</p><label class="comfort-control"><input id="comfort" type="checkbox" ${selected.comfortable ? "checked" : ""}>I feel comfortable with this step</label>${
        selected.attempts.length
          ? `<ul class="attempt-list">${selected.attempts
              .slice(-3)
              .reverse()
              .map(
                (item) =>
                  `<li><span>${esc(resultText(item, e))}</span><time>${date(item.t)}</time></li>`,
              )
              .join(
                "",
              )}</ul><p class="small muted">${selected.sessions} recorded practice${selected.sessions === 1 ? "" : "s"}.</p>`
          : `<p class="small muted">${selected.earlier ? "An earlier log marked this step as explored." : "Your first completed result will appear here. Attempts stay in History."}</p>`
      }${selected.earlier ? '<button type="button" class="text-button" data-action="reset-marker">Clear earlier marker</button>' : ""}${practice ? '<button type="button" class="text-button" data-action="clear-practice">Remove skill focus</button>' : ""}</details></div>`;
  }

  function renderPrint() {
    const s = settings();
    $("print-plan").innerHTML =
      "<h1>Your strength practice</h1>" +
      T.sessions(s.gear, s.level, s.older, s.focus, practice)
        .map(
          (session) =>
            `<section><h2>Session ${session.name} · about ${session.minutes} minutes</h2><p><strong>Warm-up, about 5 minutes:</strong> ${esc(WARMUP.how)}</p>${session.exercises.map((e) => `<article><h3>${esc(M.variation(e, e.plannedVersion || "standard").name)}</h3><p>${esc(e.dose)}</p><p>${esc(M.variation(e, e.plannedVersion || "standard").cue)}</p><p>Other variations: ${esc(M.variation(e, "easier").name)} — ${esc(e.easier)} / ${esc(M.variation(e, "harder").name)} — ${esc(e.harder)}</p></article>`).join("")}</section>`,
        )
        .join("");
  }
  function renderAll() {
    const gear = settings().gear;
    $("equipment-summary").textContent = gear.length
      ? gear.length === 1
        ? GEAR[gear[0]]
        : `${gear.length} items selected`
      : "Bodyweight only";
    $("setup-note").hidden = !active();
    renderToday();
    renderPaths();
    renderPrint();
    applyView();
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
    if (phase === "recap") session.push(["history-from-recap", "View history"]);
    else if (!endPrompt) session.push(["end", "Finish session"]);
    const groups = endPrompt
      ? [["Session", session.filter(([action]) => action === "close-workout")]]
      : [
          [w.timer ? "Timer" : "Exercise", exercise],
          ["Last set", lastSet],
          ["Session", session],
        ];
    return `<details class="session-menu" id="session-menu"><summary aria-label="Session options">More</summary><div class="session-options">${groups
      .filter(([, items]) => items.length)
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
  function entryRows(entries, scope, id) {
    return `<ul class="recap-list">${entries
      .map((item, i) => {
        const e = T.catalog[item.exercise];
        return `<li><div>${esc(M.variation(e, item.version).name)}<span class="set-description">Set ${item.set} · ${esc(resultText(item, e))}</span></div><button type="button" class="secondary" data-action="edit" data-scope="${scope}" data-id="${esc(id)}" data-index="${i}">Edit</button></li>`;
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
      position = `Session ${w.session} saved`;
      content = `<h2 id="workout-title" tabindex="-1">${w.entries.length ? "Workout saved" : "Session ended"}</h2><p class="recap-summary">${w.entries.length}/${total} sets · ${Math.floor(w.elapsedMs / 60000)} min</p>${highlights
        .slice(0, 1)
        .map((h) => `<p class="highlight">${esc(h.text)}</p>`)
        .join(
          "",
        )}<details class="recap-details" ${recapOpen ? "open" : ""}><summary>View sets (${w.entries.length})</summary>${entryRows(w.entries, "current", w.id)}</details><p class="small muted">Next time: Session ${T.nextSession(history)}</p>`;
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

  function openWorkout(name) {
    if (!active()) {
      const s = currentSessions.find((s) => s.name === name);
      if (!s) return;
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
    $("today").querySelector("button")?.focus({ preventScroll: true });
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

  function renderHistory() {
    const ordered = [...history].sort((a, b) => b.endedAt - a.endedAt),
      all = allRecords();
    $("history-week").hidden = !ordered.length;
    if (ordered.length) {
      const days = T.week(history),
        count = days.reduce((sum, d) => sum + d.count, 0);
      $("week-summary").textContent =
        `${count} session${count === 1 ? "" : "s"}`;
      $("week-days").innerHTML = days
        .map(
          (d) =>
            `<span class="week-day ${d.count ? "trained" : ""}" title="${longDate(d.date)}: ${d.count} sessions"><span>${new Date(d.date).toLocaleDateString(undefined, { weekday: "narrow" })}</span><span class="day-dot" aria-hidden="true"></span></span>`,
        )
        .join("");
    }
    $("history-content").innerHTML = `${
      ordered.length
        ? ordered
            .map(
              (w) =>
                `<details class="history-card" data-record="${esc(w.id)}" ${reviewId === w.id ? "open" : ""}><summary>Session ${w.session}<span>${date(w.endedAt)} · ${w.entries.length}/${w.plannedSets} sets</span></summary>${T.highlights(
                  w,
                  all,
                )
                  .slice(0, 1)
                  .map((h) => `<p class="highlight">${esc(h.text)}</p>`)
                  .join("")}${entryRows(w.entries, "history", w.id)}</details>`,
            )
            .join("")
        : '<p class="history-empty">Your completed sessions will appear here.</p>'
    }
      <details class="individual-notes"><summary>Individual sets (${individual.length + Object.keys(baseline).length})</summary><ul class="recap-list">${[
        ...individual,
      ]
        .reverse()
        .map(
          (item) =>
            `<li><div>${esc(M.variation(T.catalog[item.exercise], item.version).name)}<span class="set-description">${esc(resultText(item, T.catalog[item.exercise]))} · ${date(item.t)}</span></div><button type="button" class="secondary" data-action="edit" data-scope="individual" data-id="${esc(item.id)}">Edit</button></li>`,
        )
        .join("")}${Object.entries(baseline)
        .sort((a, b) => b[1].t - a[1].t)
        .map(
          ([name, item]) =>
            `<li><div>${esc(M.variation(T.catalog[name], item.version).name)}<span class="set-description">${esc(resultText(item, T.catalog[name]))} · ${date(item.t)}</span></div><button type="button" class="secondary" data-action="edit" data-scope="manual" data-exercise="${esc(name)}">Edit</button></li>`,
        )
        .join(
          "",
        )}</ul><button type="button" class="text-button" data-action="manual">Log an individual set</button></details>`;
  }

  function openHistory(id = null) {
    reviewId = id;
    navigate("history");
  }
  function editorSource() {
    if (editor.scope === "current") return workout?.entries[editor.index];
    if (editor.scope === "history")
      return history.find((w) => w.id === editor.id)?.entries[editor.index];
    if (editor.scope === "individual")
      return individual.find((e) => e.id === editor.id);
    return baseline[editor.exercise];
  }
  function openEditor(data) {
    editor = {
      scope: data.scope || "individual",
      id: data.id,
      index: Number(data.index || 0),
      exercise: data.exercise || Object.keys(T.catalog)[0],
      isNew: !data.scope,
    };
    const original = editorSource();
    if (original) editor.exercise = original.exercise || editor.exercise;
    editor.item = {
      value: original?.value ?? RANGES[T.catalog[editor.exercise].unit][0],
      version: original?.version || "standard",
      t: original?.t || Date.now(),
      ...original,
    };
    if (editor.isNew) editor.item.t = Date.now();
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
    $("edit-title").textContent = editor.isNew
      ? "Log an individual set"
      : "Correct your set";
    $("edit-content").innerHTML = `<form id="edit-form">${
      editor.isNew
        ? `<label class="field-label" for="edit-exercise">Movement<select id="edit-exercise">${Object.keys(
            T.catalog,
          )
            .map(
              (name) =>
                `<option ${name === e.name ? "selected" : ""}>${esc(name)}</option>`,
            )
            .join("")}</select></label>`
        : `<h3>${esc(e.name)}</h3><p class="muted">${date(item.t)} · ${item.set ? `Set ${item.set}` : "Individual set"}</p>`
    }<label class="field-label" for="edit-version">Named variation<select id="edit-version">${variantOptions(e, item.version)}</select></label><label class="field-label" for="edit-value">${e.unit}${e.side ? " on left side / both sides" : ""}<input id="edit-value" type="number" required min="0" step="1" inputmode="numeric" value="${item.sides?.[0] ?? item.value}"></label>${e.side ? `<label class="field-label" for="edit-right">${e.unit} on right side<input id="edit-right" type="number" required min="0" step="1" inputmode="numeric" value="${item.sides?.[1] ?? item.value}"></label>` : ""}${loadFields("edit-", e, item.version, item)}<div class="edit-buttons">${!editor.isNew && !(editor.scope === "current" && active()) ? '<button type="button" class="danger-button" data-action="delete-entry">Delete this set</button>' : "<span></span>"}<button type="submit">Save set →</button></div>${editor.scope === "current" && active() ? '<p class="small muted">To remove the latest set and return to it, close this editor and choose Undo last set.</p>' : ""}</form>`;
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
    const e = T.catalog[editor.exercise];
    if (!remove && !$("edit-form").reportValidity()) return;
    collectEditor();
    const payload = T.entry(
      editor.item.value,
      editor.item.version,
      editor.item.t,
      editor.item,
    );
    if (!remove && !payload) return;
    if (editor.scope === "individual") {
      const index = individual.findIndex((e) => e.id === editor.id);
      if (remove) {
        if (index >= 0) individual.splice(index, 1);
      } else {
        const row = {
          ...payload,
          id:
            editor.id ||
            `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          exercise: editor.exercise,
          set: 1,
        };
        if (index >= 0) individual[index] = row;
        else individual.push(row);
      }
      individual = individual.slice(-500);
      write("strength-individual-sets", individual);
    } else if (editor.scope === "manual") {
      if (remove) delete baseline[editor.exercise];
      else baseline[editor.exercise] = payload;
      write("strength-log-baseline", baseline);
    } else {
      const target =
        editor.scope === "current"
          ? workout
          : history.find((w) => w.id === editor.id);
      if (!target) return;
      if (remove) target.entries.splice(editor.index, 1);
      else
        target.entries[editor.index] = {
          ...target.entries[editor.index],
          ...payload,
        };
      // Clear optional fields removed by the editor, rather than inheriting old load data.
      if (!remove)
        for (const key of ["load", "band", "sides"])
          if (!(key in payload)) delete target.entries[editor.index][key];
      if (
        editor.scope === "history" &&
        workout?.phase === "recap" &&
        target.id === workout.id
      )
        workout.entries = target.entries.map((e) => ({ ...e }));
      if (editor.scope === "current" && workout.phase === "recap") saveRecap();
      if (
        workout?.undo &&
        (editor.scope === "current" || editor.id === workout.id)
      ) {
        if (remove) workout.undo = null;
        else {
          workout.undo.entries = workout.undo.entries.map(
            (old) =>
              workout.entries.find(
                (item) =>
                  item.exercise === old.exercise && item.set === old.set,
              ) || old,
          );
          const undoExercise =
              workout.undo.exerciseNames[workout.undo.exerciseIndex],
            edited = target.entries[editor.index];
          if (
            edited.exercise === undoExercise &&
            edited.set === workout.undo.setIndex + 1
          )
            workout.undo.draft = { ...edited, value: String(edited.value) };
        }
      }
      history = history.filter((w) => w.entries.length);
      write("strength-history", history);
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
    const viewLink = event.target.closest("[data-view-link]");
    if (viewLink) {
      event.preventDefault();
      return navigate(viewLink.dataset.viewLink);
    }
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
    if (a === "correct-last")
      return openEditor({
        scope: "current",
        index: String(workout.entries.length - 1),
      });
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
    if (a === "start") return openWorkout(b.dataset.session);
    if (a === "switch-session") {
      selectedSession =
        (selectedSession || T.nextSession(history)) === "A" ? "B" : "A";
      renderToday();
      return;
    }
    if (a === "path") {
      viewedPath = b.dataset.path;
      viewedVersion =
        practice?.path === viewedPath ? practice.version : "easier";
      renderPaths();
      document
        .querySelector(`[data-path="${viewedPath}"]`)
        .focus({ preventScroll: true });
      return;
    }
    if (a === "step") {
      viewedVersion = b.dataset.step;
      renderPaths();
      document
        .querySelector(`[data-step="${viewedVersion}"]`)
        .focus({ preventScroll: true });
      return;
    }
    if (a === "practice") {
      if (!T.available(T.pathFor(viewedPath), settings().gear)) return;
      if (practice?.path === viewedPath && practice.version === viewedVersion)
        return navigate("today");
      practice = { path: viewedPath, version: viewedVersion };
      write("strength-practice", practice);
      renderAll();
      if (!active()) selectedSession = "A";
      renderToday();
      navigate("today");
      toast("Added to Session A.");
      return;
    }
    if (a === "clear-practice") {
      practice = null;
      write("strength-practice", null);
      renderAll();
      return;
    }
    if (a === "reset-marker") {
      legacy[viewedPath] = (legacy[viewedPath] || []).filter(
        (v) => v !== viewedVersion,
      );
      write("strength-skills", legacy);
      renderPaths();
      return;
    }
    if (a === "manual") return openEditor({ exercise: b.dataset.exercise });
    if (a === "edit") return openEditor(b.dataset);
    if (a === "review") return openHistory(b.dataset.id);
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
      selectedSession = null;
      persistWorkout();
      clearInterval(timerTick);
      closeDialog("workout-dialog");
      renderAll();
      return;
    }
    if (a === "history-from-recap") {
      closeWorkout();
      return openHistory(workout?.id);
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
  $("form").addEventListener("change", () => {
    write("strength-routine", settings());
    selectedSession = null;
    renderAll();
  });
  document.addEventListener("change", (event) => {
    const id = event.target.id;
    if (id === "comfort") {
      confidence[`${viewedPath}:${viewedVersion}`] = event.target.checked;
      write("strength-confidence", confidence);
      renderPaths();
      $("comfort").focus({ preventScroll: true });
    }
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
    if (id === "edit-exercise") {
      editor.exercise = event.target.value;
      editor.item = {
        value: RANGES[T.catalog[editor.exercise].unit][0],
        version: "standard",
        t: Date.now(),
      };
      renderEditor();
    }
  });
  $("history-content").addEventListener(
    "toggle",
    (event) => {
      if (event.target.matches(".history-card") && event.target.open)
        reviewId = event.target.dataset.record;
    },
    true,
  );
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
