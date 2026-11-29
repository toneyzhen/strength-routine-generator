// Shared, DOM-free behavior. The page also works directly from index.html.
const Journey = (() => {
  const base = typeof module !== 'undefined' && module.exports ? require('./routine.js')
    : { EXERCISES, VERSIONS, WARMUP, REST_SECONDS, LEVELS, routine, dose, minutes, owns, logEntry, readLog };
  const catalog = Object.fromEntries(base.EXERCISES.map(e => [e.name, e]));
  const paths = [
    { id: 'push', title: 'Find your push-up', category: 'UPPER BODY', exercise: 'Push-up', slot: 1,
      description: 'Find your angle. Build toward the floor. Make it your own.',
      steps: ['Counter push-up', 'Floor push-up', 'Feet-elevated push-up'] },
    { id: 'squat', title: 'Stand a little stronger', category: 'LOWER BODY', exercise: 'Squat', slot: 0,
      description: 'From a chair to a controlled squat, one steady rep at a time.',
      steps: ['Chair squat', 'Bodyweight squat', 'Paused squat'] },
    { id: 'core', title: 'Build a steady core', category: 'CORE CONTROL', exercise: 'Plank', slot: 4,
      description: 'A little more control. A little more time. A stronger foundation.',
      steps: ['Kneeling plank', 'Forearm plank', 'One-foot plank'] },
    { id: 'pull', title: 'Work toward a pull-up', category: 'BAR SKILLS', exercise: 'Pull-up', slot: 2,
      description: 'Explore controlled lowering, full pull-ups, and a stronger hold.',
      steps: ['Slow lowering', 'Pull-up', 'Paused pull-up'] },
  ];
  const pathFor = id => paths.find(p => p.id === id);
  const available = (path, gear) => base.owns(gear, catalog[path.exercise].needs);

  function readPractice(text) {
    try {
      const p = JSON.parse(text);
      return p && pathFor(p.path) && base.VERSIONS.includes(p.version) ? { path: p.path, version: p.version } : null;
    } catch { return null; }
  }

  // Keep milestones independently of the latest set and the bounded session history.
  function readProgress(text) {
    try {
      const value = JSON.parse(text);
      if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
      return Object.fromEntries(paths.filter(p => Array.isArray(value[p.id]))
        .map(p => [p.id, base.VERSIONS.filter(v => value[p.id].includes(v))]));
    } catch { return {}; }
  }
  function rememberPractice(progress, exercise, version) {
    const path = paths.find(p => p.exercise === exercise);
    if (!path || !base.VERSIONS.includes(version) || progress[path.id]?.includes(version)) return progress;
    return { ...progress, [path.id]: base.VERSIONS.filter(v => v === version || progress[path.id]?.includes(v)) };
  }

  function sessions(gear, level, older, focus, practice) {
    const result = base.routine(gear, level, older, focus);
    const path = practice && pathFor(practice.path);
    if (path && base.VERSIONS.includes(practice.version) && available(path, gear)) {
      const e = catalog[path.exercise];
      result[0].exercises[path.slot] = { ...e, dose: base.dose(e, base.LEVELS[level].sets), plannedVersion: practice.version };
      result[0].minutes = base.minutes(result[0].exercises, base.LEVELS[level].sets);
    }
    return result;
  }

  const validEntry = e => e && Object.hasOwn(catalog, e.exercise) && Number.isInteger(e.value) && e.value >= 0
    && base.VERSIONS.includes(e.version) && Number.isFinite(e.t) && e.t >= 0 && Number.isInteger(e.set) && e.set >= 1 && e.set <= 3;
  function readHistory(text) {
    try {
      const h = JSON.parse(text);
      if (!Array.isArray(h)) return [];
      return h.filter(w => w && typeof w.id === 'string' && ['A', 'B'].includes(w.session)
        && Number.isFinite(w.endedAt) && Number.isFinite(w.elapsedMs) && w.elapsedMs >= 0
        && Number.isInteger(w.plannedSets) && w.plannedSets > 0 && Array.isArray(w.entries)
        && w.entries.length <= w.plannedSets && w.entries.every(validEntry)).slice(-100);
    } catch { return []; }
  }

  // A practiced node means this exact variation was logged; it never implies mastery of other nodes.
  function practiced(path, version, log, history, progress = {}) {
    const last = log[path.exercise];
    return !!progress[path.id]?.includes(version) || !!(last && last.version === version)
      || history.some(w => w.entries.some(e => e.exercise === path.exercise && e.version === version));
  }

  function createWorkout(session, sets, log = {}, now = Date.now()) {
    return {
      schema: 1, id: `${now}-${Math.random().toString(36).slice(2, 10)}`, session: session.name,
      exerciseNames: session.exercises.map(e => e.name),
      versions: session.exercises.map(e => e.plannedVersion || log[e.name]?.version || 'standard'),
      previous: base.readLog(JSON.stringify(log)), sets, exerciseIndex: 0, setIndex: 0,
      phase: 'warmup', entries: [], skipped: [], startedAt: now, endedAt: null,
      elapsedMs: 0, activeSince: now, paused: false,
      timer: { remaining: base.WARMUP.minutes * 60, deadline: now + base.WARMUP.minutes * 60000 },
      draft: null,
    };
  }
  const remaining = (timer, now = Date.now()) => !timer ? 0
    : timer.deadline === null ? timer.remaining : Math.max(0, Math.ceil((timer.deadline - now) / 1000));
  const elapsed = (w, now = Date.now()) => w.elapsedMs + (w.activeSince === null ? 0 : Math.max(0, now - w.activeSince));
  const plannedSets = w => w.exerciseNames.length * w.sets;
  function finish(w, now) {
    return { ...w, phase: 'recap', endedAt: now, elapsedMs: elapsed(w, now), activeSince: null, timer: null, paused: false, draft: null };
  }

  function transition(w, action, now = Date.now()) {
    if (w.phase === 'recap') return w;
    if (action.type === 'pause') return { ...w, paused: true, elapsedMs: elapsed(w, now), activeSince: null,
      timer: w.timer ? { remaining: remaining(w.timer, now), deadline: null } : null };
    if (action.type === 'resume') return { ...w, paused: false, activeSince: w.activeSince ?? now,
      timer: w.timer ? { ...w.timer, deadline: w.timer.deadline ?? now + w.timer.remaining * 1000 } : null };
    if (action.type === 'finish') return finish(w, now);
    if (w.paused) return w;
    if (action.type === 'timer-toggle' && w.timer) return { ...w, timer: {
      remaining: remaining(w.timer, now), deadline: w.timer.deadline === null ? now + w.timer.remaining * 1000 : null,
    } };
    if (action.type === 'timer-add' && w.timer) {
      const seconds = remaining(w.timer, now) + 30;
      return { ...w, timer: { remaining: seconds, deadline: w.timer.deadline === null ? null : now + seconds * 1000 } };
    }
    if (action.type === 'continue' && ['warmup', 'rest'].includes(w.phase)) return { ...w, phase: 'exercise', timer: null };
    if (w.phase !== 'exercise') return w;
    if (action.type === 'skip') {
      const next = { ...w, exerciseIndex: w.exerciseIndex + 1, setIndex: 0, draft: null,
        skipped: w.skipped.concat({ exercise: w.exerciseNames[w.exerciseIndex], sets: w.sets - w.setIndex }) };
      return next.exerciseIndex === next.exerciseNames.length ? finish(next, now) : next;
    }
    if (action.type !== 'log') return w;
    const entry = base.logEntry(String(action.value), action.version, now);
    if (!entry) return w;
    const next = { ...w, draft: null, versions: [...w.versions],
      entries: w.entries.concat({ ...entry, exercise: w.exerciseNames[w.exerciseIndex], set: w.setIndex + 1 }) };
    next.versions[w.exerciseIndex] = entry.version;
    if (w.setIndex + 1 < w.sets) next.setIndex++;
    else { next.exerciseIndex++; next.setIndex = 0; }
    if (next.exerciseIndex === next.exerciseNames.length) return finish(next, now);
    return { ...next, phase: 'rest', timer: { remaining: base.REST_SECONDS, deadline: now + base.REST_SECONDS * 1000 } };
  }

  function readWorkout(text, now = Date.now()) {
    try {
      const w = JSON.parse(text);
      if (!w || w.schema !== 1 || typeof w.id !== 'string' || !['A', 'B'].includes(w.session)
        || !Array.isArray(w.exerciseNames) || w.exerciseNames.length < 1 || w.exerciseNames.length > 12
        || !w.exerciseNames.every(n => Object.hasOwn(catalog, n)) || new Set(w.exerciseNames).size !== w.exerciseNames.length
        || !Array.isArray(w.versions) || w.versions.length !== w.exerciseNames.length || !w.versions.every(v => base.VERSIONS.includes(v))
        || ![1, 2, 3].includes(w.sets) || !Number.isInteger(w.exerciseIndex) || w.exerciseIndex < 0
        || !Number.isInteger(w.setIndex) || w.setIndex < 0 || w.setIndex >= w.sets
        || !['warmup', 'exercise', 'rest', 'recap'].includes(w.phase)
        || w.exerciseIndex > w.exerciseNames.length || (w.phase !== 'recap' && w.exerciseIndex === w.exerciseNames.length)
        || !Array.isArray(w.entries) || w.entries.length > plannedSets(w) || !w.entries.every(e => validEntry(e) && w.exerciseNames.includes(e.exercise) && e.set <= w.sets)
        || !Array.isArray(w.skipped) || w.skipped.length > w.exerciseNames.length
        || !w.skipped.every(s => s && w.exerciseNames.includes(s.exercise) && Number.isInteger(s.sets) && s.sets > 0 && s.sets <= w.sets)
        || new Set(w.entries.map(e => `${e.exercise}/${e.set}`)).size !== w.entries.length
        || w.entries.length + w.skipped.reduce((n, s) => n + s.sets, 0) !== w.exerciseIndex * w.sets + w.setIndex
        || (w.phase === 'rest' && w.entries.length === 0)
        || (w.phase === 'warmup' && (w.exerciseIndex !== 0 || w.setIndex !== 0))
        || !Number.isFinite(w.startedAt) || !Number.isFinite(w.elapsedMs) || w.elapsedMs < 0
        || (w.activeSince !== null && !Number.isFinite(w.activeSince))
        || (w.phase === 'recap' && !Number.isFinite(w.endedAt))
        || (['warmup', 'rest'].includes(w.phase) && (!w.timer || !Number.isFinite(w.timer.remaining) || w.timer.remaining < 0
          || (w.timer.deadline !== null && !Number.isFinite(w.timer.deadline))))
        || (['exercise', 'recap'].includes(w.phase) && w.timer !== null)) return null;
      w.previous = base.readLog(JSON.stringify(w.previous));
      w.draft = w.draft && typeof w.draft.value === 'string' && base.VERSIONS.includes(w.draft.version) ? w.draft : null;
      // A reload pauses the session. Time away is not silently counted as training.
      return w.phase === 'recap' ? w : transition(w, { type: 'pause' }, now);
    } catch { return null; }
  }

  function summary(w) {
    return { id: w.id, session: w.session, endedAt: w.endedAt, elapsedMs: w.elapsedMs,
      plannedSets: plannedSets(w), entries: w.entries.map(e => ({ ...e })) };
  }
  return { catalog, paths, pathFor, available, readPractice, readProgress, rememberPractice, sessions, practiced, readHistory,
    createWorkout, transition, readWorkout, remaining, elapsed, plannedSets, summary };
})();
if (typeof module !== 'undefined') module.exports = Journey;
