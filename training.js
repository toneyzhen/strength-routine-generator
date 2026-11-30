// Training behavior shared by the browser and the Node tests.
const Training = (() => {
  const J =
    typeof module !== "undefined" && module.exports
      ? require("./journey.js")
      : Journey;
  const M =
    typeof module !== "undefined" && module.exports
      ? require("./movements.js")
      : Movements;
  const versions = ["easier", "standard", "harder"];
  const warmup = [
    {
      title: "March in place",
      detail: "One minute of easy movement.",
      seconds: 60,
    },
    { title: "Arm circles", detail: "10 circles in each direction." },
    {
      title: "Slow squats",
      detail: "10 slow repetitions. Use a chair if you need one.",
    },
    {
      title: "Rehearse your first move",
      detail: "Do one light practice set of your first exercise.",
    },
  ];
  const validLoad = (load) =>
    load === undefined ||
    load === null ||
    (Number.isFinite(load.value) &&
      load.value >= 0 &&
      ["kg", "lb"].includes(load.unit));
  function entry(value, version, t, extras = {}) {
    if (
      !versions.includes(version) ||
      String(value).trim() === "" ||
      !Number.isInteger(Number(value)) ||
      Number(value) < 0 ||
      !Number.isFinite(Number(value)) ||
      !Number.isFinite(t)
    )
      return null;
    if (!validLoad(extras.load)) return null;
    const result = { value: Number(value), version, t };
    if (extras.load)
      result.load = { value: extras.load.value, unit: extras.load.unit };
    if (typeof extras.band === "string" && extras.band.trim())
      result.band = extras.band.trim().slice(0, 80);
    if (
      extras.band !== undefined &&
      extras.band !== null &&
      typeof extras.band !== "string"
    )
      return null;
    if (extras.sides !== undefined && extras.sides !== null) {
      if (
        !Array.isArray(extras.sides) ||
        extras.sides.length !== 2 ||
        !extras.sides.every((n) => Number.isInteger(n) && n >= 0)
      )
        return null;
      result.sides = [...extras.sides];
      result.value = Math.min(...result.sides);
    }
    return result;
  }
  const validEntry = (e) =>
    !!e &&
    Object.hasOwn(J.catalog, e.exercise) &&
    !!entry(e.value, e.version, e.t, e) &&
    entry(e.value, e.version, e.t, e).value === e.value &&
    Number.isInteger(e.set) &&
    e.set >= 1 &&
    e.set <= 3;
  function readHistory(text) {
    return J.readHistory(text)
      .filter((w) => w.entries.every(validEntry))
      .filter((w) =>
        w.entries.every(
          (e) =>
            validLoad(e.load) &&
            (!e.sides ||
              (Array.isArray(e.sides) &&
                e.sides.length === 2 &&
                e.sides.every((n) => Number.isInteger(n) && n >= 0))),
        ),
      );
  }
  function readIndividual(text) {
    try {
      const rows = JSON.parse(text);
      return Array.isArray(rows)
        ? rows
            .filter((e) => typeof e?.id === "string" && validEntry(e))
            .slice(-500)
        : [];
    } catch {
      return [];
    }
  }
  function createWorkout(session, sets, log = {}, now = Date.now()) {
    return {
      ...J.createWorkout(session, sets, log, now),
      schema: 2,
      warmupIndex: 0,
      hold: null,
      undo: null,
      timer: { remaining: 60, deadline: now + 60000 },
    };
  }
  const holdSeconds = (h, now = Date.now()) =>
    !h
      ? 0
      : Math.floor(
          (h.elapsed +
            (h.startedAt === null ? 0 : Math.max(0, now - h.startedAt))) /
            1000,
        );
  const frozenHold = (h, now) =>
    !h ? null : { ...h, elapsed: holdSeconds(h, now) * 1000, startedAt: null };
  function transition(w, action, now = Date.now()) {
    if (action.type === "undo" && w.undo) {
      return {
        ...w.undo,
        elapsedMs: J.elapsed(w, now),
        activeSince: now,
        paused: false,
        timer: null,
        phase: "exercise",
        undo: null,
        endedAt: null,
      };
    }
    if (w.phase === "recap") return w;
    if (action.type === "pause")
      return { ...J.transition(w, action, now), hold: frozenHold(w.hold, now) };
    if (action.type === "resume") return J.transition(w, action, now);
    if (w.paused && action.type !== "finish") return w;
    if (action.type === "warmup-next" && w.phase === "warmup") {
      const index = (w.warmupIndex || 0) + 1;
      return index >= warmup.length
        ? { ...w, phase: "exercise", timer: null }
        : { ...w, warmupIndex: index, timer: null };
    }
    if (
      action.type.startsWith("hold-") &&
      w.phase === "exercise" &&
      J.catalog[w.exerciseNames[w.exerciseIndex]].unit === "seconds"
    ) {
      const h = w.hold || { elapsed: 0, startedAt: null, side: 0, values: [] };
      if (action.type === "hold-start")
        return { ...w, hold: { ...h, startedAt: h.startedAt ?? now } };
      if (action.type === "hold-pause")
        return { ...w, hold: frozenHold(h, now) };
      if (action.type === "hold-reset")
        return {
          ...w,
          hold: null,
          draft: w.draft
            ? { ...w.draft, holdStage: "idle", holdManual: false }
            : null,
        };
      const seconds = holdSeconds(h, now);
      if (action.type === "hold-next-side" && w.draft?.holdStage === "between")
        return {
          ...w,
          hold: { elapsed: 0, startedAt: now, side: 1, values: [seconds] },
          draft: { ...w.draft, holdStage: "running" },
        };
      if (action.type === "hold-stop") {
        const stopped = transition(w, { type: "hold-use" }, now);
        const e = M.forVariation(
          J.catalog[w.exerciseNames[w.exerciseIndex]],
          w.draft?.version || w.versions[w.exerciseIndex],
        );
        return {
          ...stopped,
          draft: {
            ...stopped.draft,
            holdStage: e.side && h.side === 0 ? "between" : "ready",
          },
        };
      }
      if (action.type === "hold-switch" && seconds > 0)
        return {
          ...w,
          hold: { elapsed: 0, startedAt: null, side: 1, values: [seconds] },
        };
      if (action.type === "hold-use") {
        const sides = h.side === 1 ? [h.values[0], seconds] : null;
        return {
          ...w,
          hold: frozenHold(h, now),
          draft: {
            ...(w.draft || {}),
            value: String(sides ? Math.min(...sides) : seconds),
            version: w.draft?.version || w.versions[w.exerciseIndex],
            ...(sides ? { sides, separate: true } : {}),
          },
        };
      }
    }
    if (action.type === "log" && w.phase === "exercise") {
      const item = entry(action.value, action.version, now, action);
      if (!item) return w;
      const next = J.transition(
        w,
        { type: "log", value: String(item.value), version: item.version },
        now,
      );
      if (next === w) return w;
      next.entries[next.entries.length - 1] = {
        ...next.entries.at(-1),
        ...item,
      };
      next.hold = null;
      next.undo = {
        ...w,
        undo: null,
        hold: frozenHold(w.hold, now),
        draft: {
          ...w.draft,
          ...item,
          value: String(item.value),
          ...(item.sides ? { separate: true } : {}),
        },
      };
      return next;
    }
    const next = J.transition(w, action, now);
    return action.type === "skip" ? { ...next, hold: null, undo: null } : next;
  }
  function readWorkout(text, now = Date.now()) {
    try {
      const w = JSON.parse(text);
      if (!w || ![1, 2].includes(w.schema)) return null;
      // Validate the shared shape with the original reader, then restore optional new fields.
      const check = {
        ...w,
        schema: 1,
        timer:
          w.phase === "warmup" ? { remaining: 60, deadline: null } : w.timer,
      };
      // Editing a finished record can legitimately leave gaps in its logged sets.
      if (w.phase === "recap") {
        check.exerciseIndex = 0;
        check.setIndex = 0;
        check.skipped = [];
        check.entries = [];
      }
      const checked = J.readWorkout(JSON.stringify(check), now);
      if (!checked || !w.entries.every(validEntry)) return null;
      if (w.entries.length > J.plannedSets(w)) return null;
      const h = w.hold;
      if (
        h &&
        (!Number.isFinite(h.elapsed) ||
          h.elapsed < 0 ||
          ![0, 1].includes(h.side) ||
          (h.startedAt !== null && !Number.isFinite(h.startedAt)) ||
          !Array.isArray(h.values) ||
          !h.values.every((n) => Number.isInteger(n) && n >= 0))
      )
        return null;
      const index =
        Number.isInteger(w.warmupIndex) &&
        w.warmupIndex >= 0 &&
        w.warmupIndex < 4
          ? w.warmupIndex
          : 0;
      if (
        w.timer &&
        (!Number.isFinite(w.timer.remaining) ||
          w.timer.remaining < 0 ||
          (w.timer.deadline !== null && !Number.isFinite(w.timer.deadline)))
      )
        return null;
      const restored = {
        ...w,
        schema: 2,
        warmupIndex: index,
        undo: null,
        previous: Object.fromEntries(
          Object.entries(checked.previous)
            .filter(
              ([name, item]) =>
                Object.hasOwn(J.catalog, name) &&
                entry(item.value, item.version, item.t, item),
            )
            .map(([name, item]) => [
              name,
              entry(item.value, item.version, item.t, item),
            ]),
        ),
        gear: Array.isArray(w.gear)
          ? w.gear.filter((k) =>
              [
                "bands",
                "dumbbells",
                "kettlebell",
                "bench",
                "bar",
                "dip",
              ].includes(k),
            )
          : undefined,
        hold: frozenHold(h, now),
        timer:
          w.phase === "warmup" && index > 0
            ? null
            : w.schema === 1 && w.phase === "warmup"
              ? {
                  remaining: Math.min(w.timer?.remaining ?? 60, 60),
                  deadline: null,
                }
              : w.timer,
      };
      // An undo checkpoint is optional; malformed checkpoints never prevent session recovery.
      if (w.undo) {
        const undo = readWorkout(
          JSON.stringify({ ...w.undo, undo: null }),
          now,
        );
        if (undo?.phase === "exercise") restored.undo = undo;
      }
      return w.phase === "recap"
        ? restored
        : transition(restored, { type: "pause" }, now);
    } catch {
      return null;
    }
  }
  const isComplete = (w) =>
    w.entries.length === w.plannedSets && w.entries.length > 0;
  function nextSession(history) {
    const last = [...history]
      .filter(isComplete)
      .sort((a, b) => b.endedAt - a.endedAt)[0];
    return last?.session === "A" ? "B" : "A";
  }
  const loadKg = (load) => load.value * (load.unit === "lb" ? 0.45359237 : 1);
  function comparable(a, b) {
    if (!a || !b || !J.catalog[a.exercise] || !J.catalog[b.exercise])
      return false;
    const av = M.variation(J.catalog[a.exercise], a.version),
      bv = M.variation(J.catalog[b.exercise], b.version);
    if (
      av.name !== bv.name ||
      J.catalog[a.exercise].unit !== J.catalog[b.exercise].unit ||
      av.side !== bv.side
    )
      return false;
    const kind = M.variation(J.catalog[a.exercise], a.version).loadKind;
    if (kind === "weight" || a.load || b.load)
      return (
        !!a.load && !!b.load && Math.abs(loadKg(a.load) - loadKg(b.load)) < 0.01
      );
    if (kind === "band") return !!a.band && a.band === b.band;
    return true;
  }
  function records(history, workout = null, baseline = {}, individual = []) {
    const all = history
      .filter((w) => w.id !== workout?.id)
      .flatMap((w) => w.entries.map((e) => ({ ...e, sessionId: w.id })));
    if (workout)
      all.push(
        ...workout.entries.map((e) => ({ ...e, sessionId: workout.id })),
      );
    for (const [exercise, e] of Object.entries(baseline))
      if (Object.hasOwn(J.catalog, exercise))
        all.push({ ...e, exercise, set: 1, sessionId: "manual" });
    all.push(
      ...individual.map((e) => ({ ...e, sessionId: `individual-${e.id}` })),
    );
    return all.sort((a, b) => a.t - b.t);
  }
  function previousFor(item, all) {
    return [...all]
      .reverse()
      .find(
        (e) =>
          e.t < item.t &&
          e.sessionId !== item.sessionId &&
          e.set === item.set &&
          comparable(item, e),
      );
  }
  function highlights(w, all) {
    const result = [];
    for (const item of w.entries) {
      const old = previousFor({ ...item, sessionId: w.id }, all);
      if (old && item.value > old.value)
        result.push({
          exercise: item.exercise,
          version: item.version,
          text: `${M.variation(J.catalog[item.exercise], item.version).name}: ${item.value - old.value} more ${J.catalog[item.exercise].unit} on set ${item.set}${item.load ? ` at ${item.load.value} ${item.load.unit} total` : ""}.`,
        });
    }
    if (result.length) return result.slice(0, 3);
    const first = w.entries.find(
      (item) =>
        item.value > 0 &&
        !all.some(
          (e) =>
            e.sessionId !== w.id &&
            e.t < item.t &&
            e.exercise === item.exercise &&
            e.version === item.version,
        ),
    );
    return first
      ? [
          {
            exercise: first.exercise,
            version: first.version,
            text: `First saved practice of ${M.variation(J.catalog[first.exercise], first.version).name.toLowerCase()}.`,
          },
        ]
      : [];
  }
  function skillStats(path, version, all, confidence = {}, legacy = {}) {
    const name = M.variation(J.catalog[path.exercise], version).name;
    const attempts = all.filter(
      (e) =>
        e.value > 0 &&
        M.variation(J.catalog[e.exercise], e.version).name === name,
    );
    return {
      attempts,
      last: attempts.at(-1),
      sessions: new Set(
        attempts.map((e) =>
          e.sessionId === "manual" ? `manual-${e.t}` : e.sessionId,
        ),
      ).size,
      comfortable: confidence[`${path.id}:${version}`] === true,
      earlier: !!legacy[path.id]?.includes(version),
    };
  }
  function readConfidence(text) {
    try {
      const x = JSON.parse(text);
      return Object.fromEntries(
        J.paths
          .flatMap((p) => versions.map((v) => `${p.id}:${v}`))
          .filter((k) => typeof x?.[k] === "boolean")
          .map((k) => [k, x[k]]),
      );
    } catch {
      return {};
    }
  }
  function week(history, now = Date.now()) {
    const monday = new Date(now);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(monday);
      day.setDate(day.getDate() + i);
      const end = new Date(day);
      end.setDate(end.getDate() + 1);
      return {
        date: day.getTime(),
        count: history.filter(
          (w) =>
            w.endedAt >= day.getTime() &&
            w.endedAt < end.getTime() &&
            w.entries.some((e) => e.value > 0),
        ).length,
      };
    });
  }
  return {
    ...J,
    warmup,
    entry,
    validEntry,
    validLoad,
    readHistory,
    readIndividual,
    createWorkout,
    transition,
    readWorkout,
    holdSeconds,
    nextSession,
    isComplete,
    comparable,
    records,
    previousFor,
    highlights,
    skillStats,
    readConfidence,
    week,
  };
})();
if (typeof module !== "undefined") module.exports = Training;
