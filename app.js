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
    reviewId = null;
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

  function renderToday() {
    const s = settings();
    currentSessions = T.sessions(s.gear, s.level, s.older, s.focus, practice);
    const recommended = T.nextSession(history),
      name = active() ? workout.session : selectedSession || recommended;
    const generated = currentSessions.find((p) => p.name === name);
    const displaySets = active() ? workout.sets : LEVELS[s.level].sets;
    const session = active()
        ? {
            name,
            minutes: minutes(
              workout.exerciseNames.map((n) => T.catalog[n]),
              workout.sets,
            ),
            exercises: workout.exerciseNames.map((n, i) => ({
              ...T.catalog[n],
              dose: dose(T.catalog[n], workout.sets),
              plannedVersion:
                i === workout.exerciseIndex
                  ? workout.draft?.version || workout.versions[i]
                  : workout.versions[i],
            })),
          }
        : generated,
      first = active()
        ? T.catalog[
            workout.exerciseNames[
              Math.min(workout.exerciseIndex, workout.exerciseNames.length - 1)
            ]
          ]
        : session.exercises[0];
    const firstVersion = active()
      ? workout.draft?.version ||
        workout.versions[
          Math.min(workout.exerciseIndex, workout.versions.length - 1)
        ]
      : first.plannedVersion || log[first.name]?.version || "standard";
    const last = [...history].sort((a, b) => b.endedAt - a.endedAt)[0];
    $("today").innerHTML =
      `<div><p class="eyebrow">${active() ? "YOUR SESSION IS SAVED" : "YOUR NEXT PRACTICE"}</p>
      <h1 id="today-title">Session ${name}.<br><span>${active() ? "Pick up here." : history.length ? "Keep it going." : "Start where you are."}</span></h1>
      <p class="intro">${active() ? `${workout.entries.length} of ${T.plannedSets(workout)} sets logged. Your place and results are saved.` : goalLabel() && name === "A" && T.available(T.pathFor(practice.path), s.gear) ? `A full-body session with ${esc(goalLabel().toLowerCase())} practice built in.` : "A full-body strength session. One movement at a time."}</p>
      <div class="today-meta"><span>${session.exercises.length} movements</span><span>About ${session.minutes} min</span><span>${displaySets} set${displaySets > 1 ? "s" : ""} per move</span></div>
      <div class="today-actions"><button type="button" class="start-workout" data-action="start" data-session="${name}">${active() ? "Resume" : "Start"} Session ${name}<span aria-hidden="true">→</span></button>
        ${active() ? "" : `<button type="button" class="text-button" data-action="switch-session">Choose Session ${name === "A" ? "B" : "A"}</button>`}</div>
      <p class="recommendation">${active() ? "You can change or skip any movement inside the guide." : !last ? "New to this? Start at light effort. Once a week is a fine beginning." : `Last saved: Session ${last.session} · ${date(last.endedAt)} · ${last.entries.length}/${last.plannedSets} sets. ${name === recommended ? `Session ${recommended} is next in your rotation.` : "You chose a different session for today."}`}</p></div>
      <div class="today-art">${M.illustration(first, firstVersion, active() ? workout.gear || s.gear : s.gear)}<p class="art-caption">${esc(M.variation(first, firstVersion).name)} / ${active() ? "where you left off" : "your first movement"}</p></div>`;
    $("setup-summary").textContent = [
      s.gear.length ? s.gear.map((k) => GEAR[k]).join(", ") : "Bodyweight",
      LEVELS[s.level].label,
    ].join(" · ");
    $("plan-summary").textContent =
      `See Session ${name} · ${session.exercises.length} movements`;
    const path = practice && T.pathFor(practice.path);
    $("session-plan").innerHTML =
      `${path ? `<div class="goal-note">${T.available(path, s.gear) ? `${esc(goalLabel())} is included in Session A. It replaces the matching movement; your whole body still gets covered.` : "Your pull-up practice needs a bar. Edit your setup to include it."}<button type="button" class="text-button" data-action="clear-practice">Remove skill focus</button></div>` : ""}
      ${session.exercises
        .map((e) => {
          const version =
            e.plannedVersion || log[e.name]?.version || "standard";
          return `<div class="plan-row"><div><h3>${esc(M.variation(e, version).name)}</h3><p>${esc(e.dose)}</p></div><button type="button" class="text-button" data-action="manual" data-exercise="${esc(e.name)}">Log a set</button></div>`;
        })
        .join("")}`;
    const days = T.week(history),
      weekCount = days.reduce((sum, d) => sum + d.count, 0),
      todayDate = new Date().toDateString();
    $("week-summary").textContent =
      `${weekCount} session${weekCount === 1 ? "" : "s"} recorded`;
    $("week-days").innerHTML = days
      .map(
        (d) =>
          `<span class="week-day ${d.count ? "trained" : ""} ${new Date(d.date).toDateString() === todayDate ? "today-day" : ""}" title="${longDate(d.date)}: ${d.count} sessions"><span>${new Date(d.date).toLocaleDateString(undefined, { weekday: "narrow" })}</span><span class="day-dot" aria-hidden="true"></span><span class="visually-hidden">${d.count} sessions</span></span>`,
      )
      .join("");
    $("last-session").hidden = !last;
    if (last) {
      const highlights = T.highlights(last, allRecords());
      $("last-session").innerHTML =
        `<div><p class="eyebrow">LAST TIME / ${date(last.endedAt)}</p><h3>Session ${last.session} · ${last.entries.length}/${last.plannedSets} sets</h3><p>${esc(highlights[0]?.text || "Your sets are here to revisit and correct whenever you need.")}</p></div><button type="button" class="secondary" data-action="review" data-id="${esc(last.id)}">Open your notes →</button>`;
    }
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
    const path = T.pathFor(viewedPath),
      e = T.catalog[path.exercise],
      all = allRecords(),
      index = VERSIONS.indexOf(viewedVersion),
      v = M.variation(e, viewedVersion);
    const stats = VERSIONS.map((version) =>
        T.skillStats(path, version, all, confidence, legacy),
      ),
      selected = stats[index],
      available = T.available(path, settings().gear);
    const chosen =
      practice?.path === path.id && practice.version === viewedVersion;
    $("path-tabs").innerHTML = T.paths
      .map(
        (p, i) =>
          `<button type="button" class="path-tab" data-action="path" data-path="${p.id}" aria-pressed="${p.id === viewedPath}" aria-controls="path-content">${["Push-up", "Squat", "Plank", "Pull-up"][i]}</button>`,
      )
      .join("");
    $("path-content").innerHTML =
      `<div class="path-body"><div class="path-heading"><h3>${esc(path.title)}</h3><span>Target: ${esc(M.variation(e, "standard").name)}</span></div>
      <p class="path-description">${esc(builds[path.id][index])} The route stays open; your records and your own comfort guide the next step.</p>
      <ol class="route">${VERSIONS.map((version, i) => `<li><button type="button" class="route-node" data-action="step" data-step="${version}" aria-pressed="${version === viewedVersion}" data-comfortable="${stats[i].comfortable}"><span class="node-orb" aria-hidden="true">${i + 1}</span><span class="node-label">${esc(M.variation(e, version).name)}</span><span class="node-status">${stats[i].comfortable ? "Comfortable · you chose" : stats[i].attempts.length ? `${stats[i].sessions} practice${stats[i].sessions === 1 ? "" : "s"}` : stats[i].earlier ? "Earlier record" : "Not tried yet"}</span></button></li>`).join("")}</ol>
      <div class="step-grid"><div class="step-art">${M.illustration(e, viewedVersion)}<p>${esc(v.cue)}</p></div><div class="step-content"><p class="eyebrow">${range(e)}</p><h4>${esc(v.name)}</h4>
        <label class="comfort-control"><input id="comfort" type="checkbox" ${selected.comfortable ? "checked" : ""}><span>I feel comfortable with this variation</span></label>
        ${
          selected.attempts.length
            ? `<div class="attempt-trail" aria-hidden="true">${selected.attempts
                .slice(-12)
                .map(
                  (item) =>
                    `<span style="height:${Math.max(5, Math.round((item.value / Math.max(...selected.attempts.slice(-12).map((r) => r.value))) * 28))}px" title="${esc(resultText(item, e))} · ${date(item.t)}"></span>`,
                )
                .join("")}</div><ul class="attempt-list">${selected.attempts
                .slice(-3)
                .reverse()
                .map(
                  (item) =>
                    `<li><span>${esc(resultText(item, e))}</span><time>${date(item.t)}</time></li>`,
                )
                .join(
                  "",
                )}</ul><p class="attempt-note">${selected.sessions} recorded practice${selected.sessions === 1 ? "" : "s"} · latest ${date(selected.last.t)}. Bars show the last ${Math.min(12, selected.attempts.length)} set results. Open History to edit a set.</p>`
            : `<p class="attempt-note">${selected.earlier ? "Your old log marked this variation as explored. It did not keep individual attempts." : "No positive result recorded for this variation yet. Trying it and feeling comfortable are separate milestones."}</p>`
        }
        ${selected.earlier ? '<button type="button" class="text-button small" data-action="reset-marker">Clear earlier marker</button>' : ""}
        ${selected.comfortable && index < 2 ? `<p class="next-step">A step to explore next: ${esc(M.variation(e, VERSIONS[index + 1]).name)}. Choose it above when you want to try it.</p>` : ""}
        <button type="button" class="practice-button" data-action="practice" ${available ? "" : "disabled"}>${!available ? "Add a pull-up bar in setup" : chosen ? "In your next Session A ✓" : "Use this step in Session A →"}</button>
        <p class="attempt-note">Replaces Session A's ${["squat", "push", "pull", "hinge", "core"][path.slot]} movement. The rest of your full-body session stays in place.</p></div></div></div>`;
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
    renderToday();
    renderPaths();
    renderPrint();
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
        ...(same && previous.load ? { load: previous.load } : {}),
        ...(same && previous.band ? { band: previous.band } : {}),
        ...(same && previous.sides
          ? { sides: previous.sides, separate: true }
          : {}),
      };
    }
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
    if (!b || !$("set-value")) return;
    const e = exerciseNow();
    b.innerHTML = `${$("different-sides")?.checked ? "Log both sides" : `Log ${esc($("set-value").value || "set")} ${e.unit}${e.side ? " / side" : ""}`}<span aria-hidden="true">→</span>`;
  }
  function timedMarkup() {
    return `<div class="timer-face"><div class="timer-digits" id="timer-remaining" role="timer" aria-live="off">${time(T.remaining(workout.timer))}</div><p id="timer-caption">${workout.timer?.deadline === null ? "Timer paused" : "Time remaining"}</p></div><div class="timer-controls"><button type="button" class="secondary" data-action="timer-toggle">${workout.timer?.deadline === null ? "Resume timer" : "Pause timer"}</button><button type="button" class="secondary" data-action="timer-add">+30 sec</button></div><p id="timer-status" class="timer-message" role="status"></p>`;
  }
  function holdMarkup(e) {
    const h = workout.hold,
      seconds = T.holdSeconds(h);
    return `<div class="hold-box"><div class="timer-face"><div class="timer-digits" id="hold-time" role="timer" aria-live="off">${time(seconds)}</div><p>${e.side ? `${h?.side === 1 ? "Right" : "Left"} ${e.side} · ` : ""}hold stopwatch</p></div><div class="timer-controls"><button type="button" class="secondary" data-action="${h?.startedAt !== null && h?.startedAt !== undefined ? "hold-pause" : "hold-start"}">${h?.startedAt !== null && h?.startedAt !== undefined ? "Pause hold" : "Start hold"}</button><button type="button" class="secondary" data-action="hold-use">Use time</button>${e.side && h?.side !== 1 ? '<button type="button" class="secondary" data-action="hold-switch">Switch sides</button>' : ""}<button type="button" class="text-button" data-action="hold-reset">Reset</button></div><p class="small muted" style="margin:10px 0 0">${e.side ? "Time both sides with Switch sides, or enter matching results below." : "Stop the timer when you stop holding. Logging is always a separate action."}</p></div>`;
  }
  function comparison(item, sessionId) {
    const previous = T.previousFor({ ...item, sessionId }, allRecords());
    if (previous) {
      const diff = item.value - previous.value;
      return diff > 0
        ? `${diff} more ${T.catalog[item.exercise].unit} than your previous matching set.`
        : diff === 0
          ? "Matched your previous set at the same recorded conditions."
          : `Previous matching set: ${previous.value} ${T.catalog[item.exercise].unit}. Today's result is recorded.`;
    }
    const kind = M.variation(T.catalog[item.exercise], item.version).loadKind;
    return kind === "weight" && !item.load
      ? "Weight was not recorded, so this set will not be used for load comparisons."
      : kind === "band" && !item.band
        ? "Add a band label to compare like-for-like results."
        : "A useful result to come back to next time.";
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
      e = exerciseNow();
    let content = "",
      actions = "",
      position = "";
    if (endPrompt) {
      position = "PAUSED";
      content = `<h2 id="workout-title" tabindex="-1">Finish here?</h2><p>${w.entries.length} sets are saved. You can keep this session open for later, or end it and save a recap.</p>`;
      actions =
        '<button type="button" class="workout-primary" data-action="confirm-end">End & save recap →</button><div class="action-links"><button type="button" class="text-button" data-action="cancel-end">Keep going</button><button type="button" class="text-button" data-action="close-workout">Pause for later</button></div>';
    } else if (w.phase === "warmup") {
      const index = w.warmupIndex || 0,
        step = T.warmup[index];
      position = `WARM-UP ${index + 1} / ${T.warmup.length}`;
      content = `<p class="eyebrow">ABOUT FIVE MINUTES TO GET MOVING</p><h2 id="workout-title" tabindex="-1">${step.title}</h2><div class="warmup-list" aria-hidden="true">${T.warmup.map((_, i) => `<span class="${i < index ? "done" : i === index ? "current" : ""}"></span>`).join("")}</div><p class="warmup-instruction">${step.detail}</p>${index === 3 ? `${M.illustration(T.catalog[w.exerciseNames[0]], w.versions[0])}<p>${esc(M.variation(T.catalog[w.exerciseNames[0]], w.versions[0]).cue)}</p>` : ""}${w.timer ? timedMarkup() : ""}<p class="up-next"><small>First movement</small>${esc(M.variation(T.catalog[w.exerciseNames[0]], w.versions[0]).name)}</p>`;
      actions = `<button type="button" class="workout-primary" data-action="warmup-next">${index === 3 ? "Start first set" : "Done · Next warm-up"} <span>→</span></button><div class="action-links"><button type="button" class="text-button" data-action="continue">Already warmed up? Skip</button><button type="button" class="text-button" data-action="end">Finish early</button></div>`;
    } else if (w.phase === "rest") {
      const last = w.entries.at(-1),
        lastE = T.catalog[last.exercise],
        next = M.variation(e, w.versions[w.exerciseIndex]);
      position = `${w.entries.length} / ${total} SETS LOGGED`;
      content = `<p class="eyebrow">SET SAVED / ${esc(M.variation(lastE, last.version).name)}</p><h2 id="workout-title" tabindex="-1">Rest. You've got time.</h2><p>${esc(resultText(last, lastE))}</p>${timedMarkup()}<p class="up-next"><small>Up next · Set ${w.setIndex + 1} of ${w.sets}</small>${esc(next.name)}</p><p class="small muted">${esc(comparison(last, w.id))}</p><button type="button" class="text-button" data-action="edit" data-scope="current" data-index="${w.entries.length - 1}">Correct the set you just logged</button>`;
      actions = `<button type="button" class="workout-primary" data-action="continue">Ready for the next set <span>→</span></button><div class="action-links"><button type="button" class="text-button" data-action="undo" ${w.undo ? "" : "disabled"}>↶ Undo last set</button><button type="button" class="text-button" data-action="end">Finish early</button></div>`;
    } else if (w.phase === "exercise") {
      const d = getDraft(),
        v = M.variation(e, d.version),
        previous =
          [...w.entries]
            .reverse()
            .find((x) => x.exercise === e.name && x.version === d.version) ||
          w.previous[e.name];
      position = `MOVEMENT ${w.exerciseIndex + 1} / ${w.exerciseNames.length} · SET ${w.setIndex + 1} / ${w.sets}`;
      content = `<p class="eyebrow">${e.groups.length ? e.groups.join(" · ") : "BALANCE PRACTICE"}</p><h2 id="workout-title" tabindex="-1">${esc(v.name)}</h2><p class="workout-target">${range(e)}</p>
        <div class="exercise-visual">${M.illustration(e, d.version, w.gear || settings().gear)}<p class="workout-cue">${esc(v.cue)}</p></div>
        ${previous ? `<p class="last-result"><strong>${w.entries.some((x) => x.exercise === e.name) ? "Last set here" : "Last visit"}:</strong> ${esc(M.variation(e, previous.version).name)} · ${esc(resultText(previous, e))}</p>` : ""}
        ${e.unit === "seconds" ? holdMarkup(e) : ""}
        <form id="set-form" class="result-form"><label class="value-label" for="set-value">${e.unit[0].toUpperCase() + e.unit.slice(1)}${e.side ? ` ${d.separate ? "on left side" : `each ${e.side}`}` : ""}</label><div class="stepper"><button type="button" class="secondary" data-action="decrement" aria-label="Decrease ${e.unit}">−</button><input id="set-value" type="number" required min="0" step="1" inputmode="numeric" value="${esc(e.side && d.separate ? (d.sides?.[0] ?? d.value) : d.value)}"><button type="button" class="secondary" data-action="increment" aria-label="Increase ${e.unit}">+</button></div>
        ${e.side ? `<label class="check small"><input type="checkbox" id="different-sides" ${d.separate ? "checked" : ""}>Different result on each side</label>${d.separate ? `<label class="field-label" for="side-value">${e.unit} on right side<input id="side-value" type="number" required min="0" step="1" inputmode="numeric" value="${d.sides?.[1] ?? d.value}"></label>` : ""}` : ""}
        ${loadFields("set-", e, d.version, d)}
        <details class="variation-control"><summary>Change variation / see demonstration</summary><label class="field-label" for="set-version">Your variation<select id="set-version">${variantOptions(e, d.version)}</select></label><a href="${demo(v.name)}" target="_blank" rel="noopener">Find a video demonstration ↗</a><p class="small muted">The illustration shows simplified positions. Stop if a movement causes pain.</p></details></form>
        ${previous && previous.version === d.version ? `<button type="button" class="secondary repeat-result" data-action="repeat">Repeat last result · ${esc(resultText(previous, e))}</button>` : ""}
        <p class="workout-safety">${e.side ? "Complete both sides before logging. Different results are kept separately; comparisons use the lower result." : "Use a controlled movement. You can change the variation or skip this exercise."}</p>`;
      actions = `<button type="submit" form="set-form" id="log-button" class="workout-primary">Log set <span>→</span></button><div class="action-links">${w.undo ? '<button type="button" class="text-button" data-action="undo">↶ Undo last set</button>' : '<button type="button" class="text-button" data-action="skip">Skip movement</button>'}<button type="button" class="text-button" data-action="end">Finish early</button></div>${w.undo ? '<button type="button" class="text-button small" data-action="skip">Skip this movement</button>' : ""}`;
    } else {
      const complete = w.entries.length === total,
        highlights = T.highlights(w, allRecords()),
        next = T.nextSession(history);
      position = `SESSION ${w.session} / SAVED NOTES`;
      content = `<p class="eyebrow">${complete ? "ALL PLANNED SETS RECORDED" : "YOUR PRACTICE IS RECORDED"}</p><h2 id="workout-title" tabindex="-1">Here's what you did.</h2><div class="recap-stats"><div><strong>${w.entries.length}/${total}</strong><span>sets recorded</span></div><div><strong>${new Set(w.entries.map((e) => e.exercise)).size}</strong><span>movements</span></div><div><strong>${Math.floor(w.elapsedMs / 60000)}</strong><span>active minutes</span></div></div>
        ${highlights.map((h) => `<p class="highlight">${esc(h.text)}</p>`).join("")}${entryRows(w.entries, "current", w.id)}<p class="up-next"><small>Next time in your rotation</small>Session ${next}</p>${w.entries.length ? "" : '<p class="muted">No sets were logged. Your practice records are unchanged.</p>'}`;
      actions = `<button type="button" class="workout-primary" data-action="done">Back to today <span>→</span></button><div class="action-links"><button type="button" class="text-button" data-action="undo" ${w.undo ? "" : "disabled"}>↶ Undo last set</button><button type="button" class="text-button" data-action="history-from-recap">Browse history</button></div>`;
    }
    $("workout-content").innerHTML =
      `<header class="workout-header"><div>Session ${w.session}<br>${position}</div><button type="button" class="secondary" data-action="close-workout">${w.phase === "recap" ? "Close" : "Pause & close"}</button></header><progress class="workout-progress" max="${total}" value="${w.entries.length}" aria-label="Sets logged"></progress><div class="workout-body">${content}</div><div class="workout-actions">${actions}</div>`;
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
    if (action.type === "undo") history = history.filter((w) => w.id !== oldId);
    saveRecap();
    write("strength-history", history);
    rebuildLog();
    persistWorkout();
    renderWorkout();
    renderAll();
  }

  function renderHistory() {
    const ordered = [...history].sort((a, b) => b.endedAt - a.endedAt);
    $("history-content").innerHTML =
      `<p class="history-intro">${ordered.length} saved session${ordered.length === 1 ? "" : "s"}. Open a session to revisit or correct a set. Editing a record also updates your skill history and comparisons.</p>
      ${
        ordered.length
          ? ordered
              .map(
                (w) =>
                  `<details class="history-card" data-record="${esc(w.id)}" ${reviewId === w.id ? "open" : ""}><summary>Session ${w.session} · ${date(w.endedAt)}<small>${w.entries.length}/${w.plannedSets} sets · ${Math.floor(w.elapsedMs / 60000)} min · ${T.isComplete(w) ? "All sets recorded" : "Partial session"}</small></summary>${T.highlights(
                    w,
                    allRecords(),
                  )
                    .map((h) => `<p class="highlight">${esc(h.text)}</p>`)
                    .join(
                      "",
                    )}${entryRows(w.entries, "history", w.id)}</details>`,
              )
              .join("")
          : '<p class="history-empty">Your first session will leave a record here. Start from Today, or log an individual set below.</p>'
      }
      <h3 class="manual-heading">Earlier & individual sets</h3><p class="history-intro">Individual sets and last-set notes from older saves. They don't count as completed sessions.</p>
      <ul class="recap-list">${[...individual]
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
        )}</ul><button type="button" class="secondary" data-action="manual">Log an individual set →</button>`;
  }
  function openHistory(id = null) {
    reviewId = id;
    renderHistory();
    openDialog("history-dialog");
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
    if ($("history-dialog").open) renderHistory();
    if ($("workout-dialog").open) renderWorkout(false);
    closeDialog("edit-dialog");
    toast(
      remove
        ? "Set removed. Your records are updated."
        : "Set saved. Your records are updated.",
    );
  }

  document.addEventListener("click", (event) => {
    const close = event.target.closest("[data-close]");
    if (close) return closeDialog(close.dataset.close);
    const b = event.target.closest("[data-action]");
    if (!b) return;
    const a = b.dataset.action;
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
      practice = { path: viewedPath, version: viewedVersion };
      write("strength-practice", practice);
      renderAll();
      toast("Your chosen step is in Session A.");
      document
        .querySelector('[data-action="practice"]')
        .focus({ preventScroll: true });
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
    if (a === "repeat") {
      const e = exerciseNow(),
        d = getDraft(),
        previous =
          [...workout.entries]
            .reverse()
            .find((x) => x.exercise === e.name && x.version === d.version) ||
          workout.previous[e.name];
      if (previous) return act({ type: "log", ...previous });
      return;
    }
    if (a === "timer-toggle" || a === "timer-add") {
      workout = T.transition(workout, { type: a });
      persistWorkout();
      if (a === "timer-toggle")
        b.textContent =
          workout.timer.deadline === null ? "Resume timer" : "Pause timer";
      tick();
      return;
    }
    if (a.startsWith("hold-")) {
      captureDraft();
      workout = T.transition(workout, { type: a });
      persistWorkout();
      return renderWorkout(false);
    }
    if (["continue", "skip", "undo", "warmup-next"].includes(a)) {
      captureDraft();
      return act({ type: a });
    }
  });
  $("setup-open").addEventListener("click", () => openDialog("setup-dialog"));
  $("history-open").addEventListener("click", () => openHistory());
  $("skills-link").addEventListener("click", () => {
    $("skills").scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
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
    closeWorkout();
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
