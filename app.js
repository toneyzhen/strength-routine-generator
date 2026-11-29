(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const read = key => { try { return localStorage.getItem(key); } catch { storageWarning(); return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { storageWarning(); } };
  function storageWarning() { $('storage-warning').hidden = false; }
  const demoUrl = name => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`how to do ${name} exercise`);
  const versionOptions = picked => VERSIONS.map(v => `<option value="${v}"${v === picked ? ' selected' : ''}>${v[0].toUpperCase() + v.slice(1)}</option>`).join('');
  const date = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const time = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const variationCue = (e, version) => version === 'standard' ? e.how : e[version];
  const range = e => `${RANGES[e.unit].join('–')} ${e.unit}${e.side ? ` each ${e.side}` : ''}`;
  let toastTimeout;
  function toast(message) {
    $('toast').textContent = message; $('toast').hidden = false;
    clearTimeout(toastTimeout); toastTimeout = setTimeout(() => { $('toast').hidden = true; }, 4500);
  }

  for (const [key, { label }] of Object.entries(LEVELS)) $('level').add(new Option(label, key));
  $('gear').innerHTML = Object.entries(GEAR).map(([key, label]) =>
    `<label><input type="checkbox" value="${key}"><span>${esc(label)}</span></label>`).join('');
  const gearBoxes = [...$('gear').querySelectorAll('input')];
  try {
    const saved = JSON.parse(read('strength-routine'));
    if (saved && Object.hasOwn(LEVELS, saved.level)) {
      const gear = Array.isArray(saved.gear) ? saved.gear : [saved.equipment];
      for (const box of gearBoxes) box.checked = gear.includes(box.value);
      $('level').value = saved.level; $('older').checked = !!saved.older; $('focus').checked = !!saved.focus;
    }
  } catch { /* An old or malformed save falls back to the defaults. */ }
  let log = readLog(read('strength-log'));
  let history = Journey.readHistory(read('strength-history'));
  let practice = Journey.readPractice(read('strength-practice'));
  let workout = Journey.readWorkout(read('strength-workout'));
  let skillProgress = Journey.readProgress(read('strength-skills'));
  // Migrate known practice from older last-set logs and recaps, without guessing other steps.
  for (const [name, entry] of Object.entries(log)) skillProgress = Journey.rememberPractice(skillProgress, name, entry.version);
  for (const entry of history.flatMap(w => w.entries).concat(workout?.entries || []))
    skillProgress = Journey.rememberPractice(skillProgress, entry.exercise, entry.version);
  write('strength-skills', skillProgress);
  let viewedPath = practice?.path || 'push', viewedVersion = practice?.version || 'easier';
  let currentSessions = [], returnFocus = null, timerTick = null, endPrompt = false;
  const shown = new Map();
  const dialog = $('workout-dialog');
  const settings = () => ({ gear: gearBoxes.filter(b => b.checked).map(b => b.value), level: $('level').value,
    older: $('older').checked, focus: $('focus').checked });

  function advice(e) {
    const entry = log[e.name];
    return !entry ? '' : `Last: ${entry.value} ${e.unit} (${entry.version}) on ${date(entry.t)}. ${nextStep(e, entry.value, entry.version)}`;
  }
  function renderPaths() {
    const focused = document.activeElement;
    const focusSelector = focused?.dataset.path ? `[data-path="${focused.dataset.path}"]`
      : focused?.dataset.step ? `[data-step="${focused.dataset.step}"]` : null;
    const path = Journey.pathFor(viewedPath), e = Journey.catalog[path.exercise], gear = settings().gear;
    const practiced = VERSIONS.map(v => Journey.practiced(path, v, log, history, skillProgress));
    $('path-tabs').innerHTML = Journey.paths.map((p, i) => `<button type="button" class="path-tab" data-path="${p.id}"
      aria-pressed="${p.id === viewedPath}" aria-controls="path-content">${['Push-up', 'Squat', 'Plank', 'Pull-up'][i]}</button>`).join('');
    const selected = VERSIONS.indexOf(viewedVersion), canPractice = Journey.available(path, gear);
    const added = practice?.path === path.id && practice.version === viewedVersion && canPractice;
    $('path-content').innerHTML = `
      <div class="path-intro">
        <div><p class="eyebrow">${path.category} / YOUR SKILL MAP</p><h3>${path.title}</h3><p>${path.description}</p></div>
        <span class="path-count">${practiced.filter(Boolean).length} / 3 steps practiced</span>
      </div>
      <div class="route">
        <svg class="route-line" viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 C150 0 150 38 300 38 S450 0 600 0" fill="none" stroke="#69705a" stroke-width="1" stroke-dasharray="4 6" vector-effect="non-scaling-stroke"/></svg>
        <ol class="route-nodes">${VERSIONS.map((v, i) => `<li><button type="button" class="route-node" data-step="${v}"
          aria-pressed="${i === selected}" data-practiced="${practiced[i]}" aria-controls="step-detail">
          <span class="node-circle" aria-hidden="true">${practiced[i] ? '✓' : `0${i + 1}`}</span>
          <span class="node-label">${path.steps[i]}</span><span class="node-status">${practiced[i] ? 'Practiced' : ['Find your start', 'Build your skill', 'Explore more'][i]}${i === selected ? ' · Selected' : ''}</span>
        </button></li>`).join('')}</ol>
      </div>
      <div id="step-detail" class="step-detail">
        <div><p class="eyebrow">STEP 0${selected + 1} / ${range(e)}</p><h4>${path.steps[selected]}</h4>
          <p>${esc(variationCue(e, viewedVersion))}</p>${!canPractice ? '<p class="path-footnote">Select a pull-up bar in your gear to practice this path.</p>' : ''}</div>
        <button type="button" data-action="practice" ${!canPractice ? 'disabled' : ''}>${!canPractice ? 'Needs a pull-up bar' : added ? 'Added to Session A ✓' : 'Practice in Session A →'}</button>
      </div>`;
    if (focusSelector) document.querySelector(focusSelector)?.focus({ preventScroll: true });
  }

  function renderSessions() {
    const { gear, level, older, focus } = settings();
    currentSessions = Journey.sessions(gear, level, older, focus, practice);
    shown.clear();
    $('start').hidden = level !== 'new'; $('balance-rule').hidden = !older;
    const path = practice && Journey.pathFor(practice.path);
    $('practice-note').hidden = !path;
    if (path) $('practice-note').innerHTML = `<span>${Journey.available(path, gear)
      ? `Your practice: <strong>${esc(path.steps[VERSIONS.indexOf(practice.version)])}</strong> in Session A.`
      : 'Your pull-up practice is waiting. Select a pull-up bar to include it in Session A.'}</span><button class="text-button" type="button" data-action="clear-practice">Clear</button>`;
    const active = workout && workout.phase !== 'recap';
    $('sessions').innerHTML = currentSessions.map(s => {
      for (const e of s.exercises) shown.set(e.name, e);
      return `<article class="session">
        <div class="session-top"><div><h3>Session ${s.name}</h3><p>${s.exercises.length} EXERCISES · FULL BODY · ~${s.minutes} MIN</p></div><span class="session-letter" aria-hidden="true">${s.name}</span></div>
        <button type="button" class="start-workout ${s.name === 'B' ? 'secondary' : ''}" data-session="${s.name}" ${active && workout.session !== s.name ? 'disabled title="Finish or end your current session first"' : ''}>${active && workout.session === s.name ? 'Resume' : 'Start'} Session ${s.name} <span aria-hidden="true">→</span></button>
        <p class="warmup"><strong>First, a ${WARMUP.minutes}-minute warm-up.</strong> <span class="warmup-preview">Your guide will walk you through it.</span><span class="print-warmup">${esc(WARMUP.how)}</span></p>
        <ol>${s.exercises.map(e => `<li><h4>${esc(e.name)}${e.plannedVersion ? ' <span aria-label="Skill practice">✦</span>' : ''}</h4>
          <span class="dose">${esc(e.dose)}${e.plannedVersion ? ` · ${e.plannedVersion} version` : ''}</span>
          <p>${esc(e.plannedVersion ? variationCue(e, e.plannedVersion) : e.how)}</p>
          <p class="groups">${e.groups.length ? `Works: ${e.groups.join(', ')}` : 'Balance'}</p>
          <details class="variations"><summary>Variations & demo</summary><p class="alt">Easier: ${esc(e.easier)}</p><p class="alt">Harder: ${esc(e.harder)}</p>
            <a class="demo" href="${demoUrl(e.name)}" target="_blank" rel="noopener">Watch how (YouTube) ↗</a></details>
          <div class="log"><label>Last set <input type="number" min="0" step="1" inputmode="numeric" data-name="${esc(e.name)}"
            aria-label="${esc(e.name)}: ${e.unit} on your last set" value="${log[e.name]?.value ?? ''}"> ${e.unit}${e.side ? ` / ${e.side}` : ''}</label>
            <select data-name="${esc(e.name)}" aria-label="${esc(e.name)}: version you did">${versionOptions(log[e.name]?.version || e.plannedVersion || 'standard')}</select></div>
          <p class="next" aria-live="polite">${esc(advice(e))}</p></li>`).join('')}</ol></article>`;
    }).join('');
    renderBanner();
    $('recent').hidden = history.length === 0;
    if (history.length) {
      const last = history[history.length - 1];
      $('recent').textContent = `${history.length} session${history.length === 1 ? '' : 's'} saved on this device · Last: Session ${last.session}, ${date(last.endedAt)} · ${last.entries.length}/${last.plannedSets} sets logged`;
    }
  }

  function renderBanner() {
    $('resume-banner').hidden = !workout;
    if (!workout) return;
    const recap = workout.phase === 'recap';
    $('resume-banner').innerHTML = `<p><strong>${recap ? 'A moment to look back.' : 'Your session is right here.'}</strong><br>Session ${workout.session} · ${workout.entries.length} of ${Journey.plannedSets(workout)} sets logged${recap ? '' : ' · Paused'}</p>
      <button type="button" data-action="resume">${recap ? 'View recap' : 'Resume session'} →</button>`;
  }

  function persistWorkout() {
    // Store a paused snapshot; reloading never starts a timer or counts time away as training.
    write('strength-workout', workout ? Journey.transition(workout, { type: 'pause' }) : null);
  }
  function saveRecap() {
    if (workout?.phase === 'recap' && workout.entries.length && !history.some(w => w.id === workout.id)) {
      history = history.concat(Journey.summary(workout)).slice(-100);
      write('strength-history', history);
    }
  }
  function saveLog(e, entry) {
    if (entry) log[e.name] = entry; else delete log[e.name];
    write('strength-log', log);
    if (entry) {
      skillProgress = Journey.rememberPractice(skillProgress, e.name, entry.version);
      write('strength-skills', skillProgress);
    }
  }
  function captureDraft() {
    const form = $('set-form');
    if (workout?.phase === 'exercise' && form) workout.draft = { value: $('set-value').value, version: $('set-version').value };
  }

  function openWorkout(sessionName) {
    returnFocus = document.activeElement;
    if (!workout || (sessionName && workout.phase === 'recap')) {
      const session = currentSessions.find(s => s.name === sessionName);
      if (!session) return;
      workout = Journey.createWorkout(session, LEVELS[settings().level].sets, log);
    } else workout = Journey.transition(workout, { type: 'resume' });
    endPrompt = false;
    persistWorkout(); renderWorkout();
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('workout-open');
    $('workout-title').focus({ preventScroll: true });
  }
  function closeWorkout() {
    captureDraft();
    if (workout && workout.phase !== 'recap') workout = Journey.transition(workout, { type: 'pause' });
    persistWorkout();
    clearInterval(timerTick); timerTick = null;
    dialog.close(); document.body.classList.remove('workout-open');
    renderPaths(); renderSessions();
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    else $('resume-banner').querySelector('button')?.focus({ preventScroll: true });
  }
  function dismissRecap() {
    workout = null; closeWorkout();
    document.querySelector('.start-workout')?.focus({ preventScroll: true });
  }

  function timerMarkup() {
    return `<div class="timer-face"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="94"/><circle class="timer-arc" id="timer-arc" cx="100" cy="100" r="94" pathLength="100"/></svg>
      <div class="timer-digits"><span id="timer-remaining" role="timer" aria-live="off">${time(Journey.remaining(workout.timer))}</span><small id="timer-caption">${workout.timer.deadline === null ? 'Timer paused' : 'Time remaining'}</small></div></div>
      <div class="timer-controls"><button type="button" class="secondary" data-action="timer-toggle">${workout.timer.deadline === null ? 'Resume timer' : 'Pause timer'}</button><button type="button" class="secondary" data-action="timer-add">+30 seconds</button></div>
      <p id="timer-status" class="up-next" role="status"></p>`;
  }
  function tickTimer() {
    if (!dialog.open || !workout?.timer || !$('timer-remaining')) return;
    const seconds = Journey.remaining(workout.timer), total = workout.phase === 'warmup' ? WARMUP.minutes * 60 : REST_SECONDS;
    $('timer-remaining').textContent = time(seconds);
    $('timer-arc').style.strokeDashoffset = String(100 - Math.min(1, seconds / total) * 100);
    $('timer-caption').textContent = !seconds ? 'Ready when you are' : workout.timer.deadline === null ? 'Timer paused' : 'Time remaining';
    const message = !seconds ? workout.phase === 'warmup' ? 'Warm-up time is up. Start when you feel ready.' : 'Rest time is up. Continue when you feel ready.' : '';
    if ($('timer-status').textContent !== message) $('timer-status').textContent = message;
  }
  function renderWorkout(moveFocus = true) {
    clearInterval(timerTick); timerTick = null;
    if (!workout) return;
    const w = workout, e = Journey.catalog[w.exerciseNames[w.exerciseIndex]], total = Journey.plannedSets(w);
    const complete = w.entries.length === total;
    const accounted = w.entries.length + w.skipped.reduce((sum, s) => sum + s.sets, 0);
    let content, position;
    if (endPrompt) {
      position = 'YOUR SESSION / TAKE YOUR TIME';
      content = `<p class="eyebrow">You can always come back</p><h2 id="workout-title" tabindex="-1">Call it for today?</h2>
        <p class="workout-cue">${w.entries.length} set${w.entries.length === 1 ? '' : 's'} logged. End here to save a recap, or pause and pick up where you left off.</p>
        <button type="button" class="workout-primary" data-action="confirm-end">End session & see recap</button>
        <button type="button" class="secondary workout-primary" data-action="close">Pause & close</button>
        <button type="button" class="text-button" data-action="cancel-end">← Keep going</button>`;
    } else if (w.phase === 'warmup') {
      position = 'WARM-UP / FIND YOUR RHYTHM';
      content = `<p class="eyebrow">Before the first rep</p><h2 id="workout-title" tabindex="-1">Ease into it.</h2>
        <p class="workout-cue">${esc(WARMUP.how)}</p>${timerMarkup()}
        <p class="up-next">Up first: ${esc(Journey.catalog[w.exerciseNames[0]].name)}</p>
        <button type="button" class="workout-primary" data-action="continue">I'm warmed up · Let's begin →</button>`;
    } else if (w.phase === 'rest') {
      position = 'REST / ROOM TO BREATHE';
      const last = w.entries[w.entries.length - 1], lastE = Journey.catalog[last.exercise];
      content = `<p class="eyebrow">${esc(last.exercise)} · ${last.value} ${lastE.unit} logged${lastE.side ? ` each ${lastE.side}` : ''}</p>
        <h2 id="workout-title" tabindex="-1">Take a breath.</h2>${timerMarkup()}
        <p class="up-next">Up next: <strong>${esc(e.name)}</strong> · Set ${w.setIndex + 1} of ${w.sets}</p>
        <p class="rest-advice">${esc(nextStep(lastE, last.value, last.version))}</p>
        <button type="button" class="workout-primary" data-action="continue">I'm ready · Continue →</button>`;
    } else if (w.phase === 'exercise') {
      position = `EXERCISE ${w.exerciseIndex + 1} OF ${w.exerciseNames.length} / SET ${w.setIndex + 1} OF ${w.sets}`;
      const previous = w.previous[e.name], selected = w.draft?.version || w.versions[w.exerciseIndex];
      const thisSession = w.entries.filter(entry => entry.exercise === e.name);
      content = `<p class="eyebrow">${e.groups.length ? e.groups.join(' / ') : 'Balance practice'}</p>
        <h2 id="workout-title" tabindex="-1">${esc(e.name)}</h2><p class="workout-dose">Aim for ${range(e)}</p>
        <p class="workout-cue" id="variation-cue">${esc(variationCue(e, selected))}</p>
        ${e.side ? `<p class="recap-note">Complete both sides, then log the number for each ${e.side}.</p>` : ''}
        <details class="variations"><summary>All variations & demo</summary><p>Easier: ${esc(e.easier)}</p><p>Standard: ${esc(e.how)}</p><p>Harder: ${esc(e.harder)}</p>
          <a class="demo" href="${demoUrl(e.name)}" target="_blank" rel="noopener">Watch how (YouTube) ↗</a></details>
        <div class="workout-previous"><span>YOUR LAST VISIT</span>${previous ? `${previous.value} ${e.unit} · ${previous.version} · ${date(previous.t)}` : 'A fresh start. Find a version that feels right today.'}
          ${thisSession.length ? `<span style="margin-top:8px">THIS SESSION: ${thisSession.map(entry => `${entry.value} ${entry.version}`).join(' · ')} ${e.unit}</span>` : ''}</div>
        <form id="set-form"><div class="workout-fields"><label for="set-value">${e.unit[0].toUpperCase() + e.unit.slice(1)}${e.side ? ` each ${e.side}` : ''}
          <input id="set-value" type="number" required min="0" step="1" inputmode="numeric" placeholder="e.g. ${RANGES[e.unit][0]}" value="${esc(w.draft?.value ?? '')}"></label>
          <label for="set-version">Version you did<select id="set-version">${versionOptions(selected)}</select></label></div>
          <button type="submit" class="workout-primary">Log set ${w.setIndex + 1}${w.exerciseIndex === w.exerciseNames.length - 1 && w.setIndex === w.sets - 1 ? ' & finish' : ' & rest'} →</button>
        </form><button type="button" class="text-button" data-action="skip">Skip ${w.setIndex ? 'remaining sets of this exercise' : 'this exercise'} →</button>`;
    } else {
      position = `SESSION ${w.session} / YOUR RECAP`;
      const distinct = [...new Set(w.entries.map(entry => entry.exercise))];
      content = `<div class="recap-mark" aria-hidden="true">${complete ? '✓' : '✦'}</div>
        <p class="eyebrow">${complete ? 'You showed up. You did the work.' : 'Your progress is saved.'}</p>
        <h2 id="workout-title" tabindex="-1">${complete ? 'One session stronger.' : w.entries.length ? 'A little practice counts.' : 'Until next time.'}</h2>
        <p class="workout-cue">${complete ? 'Session complete. Take this feeling with you.' : `${w.entries.length} of ${total} planned sets logged. You can start a fresh session whenever you're ready.`}</p>
        <div class="recap-stats"><div><strong>${w.entries.length}<small>/${total}</small></strong><span>sets logged</span></div>
          <div><strong>${distinct.length}</strong><span>exercises practiced</span></div><div><strong>${Math.floor(w.elapsedMs / 60000)}</strong><span>active minutes</span></div></div>
        <ul class="recap-list">${distinct.map(name => {
          const entries = w.entries.filter(entry => entry.exercise === name), item = Journey.catalog[name];
          return `<li>${esc(name)}<span>${entries.map(entry => `${entry.value} ${item.unit} (${entry.version})`).join('<br>')}${item.side ? `<br>each ${item.side}` : ''}</span></li>`;
        }).join('')}</ul>
        <p class="recap-note">${w.entries.length ? 'Your sets are saved, and your skill map reflects the variations you practiced.' : 'No sets were logged, so your skill map is unchanged.'}</p>
        <button type="button" class="workout-primary" data-action="done">Back to my routine →</button>`;
    }
    $('workout-content').innerHTML = `<div class="workout-top"><span class="workout-brand">STRENGTH / SESSION ${w.session}</span>
      <button type="button" class="secondary" data-action="close">${w.phase === 'recap' ? 'Close recap' : 'Pause & close'}</button></div>
      <progress class="workout-progress" max="${total}" value="${accounted}" aria-label="Workout progress"></progress>
      <div class="workout-position"><span>${position}</span><span>${w.entries.length}/${total} SETS LOGGED</span></div>${content}
      ${w.phase !== 'recap' && !endPrompt ? '<div class="workout-bottom"><p>Move at your pace. Stop if anything hurts.</p><button type="button" class="text-button" data-action="end">Finish early</button></div>' : ''}`;
    if (moveFocus && dialog.open) $('workout-title').focus({ preventScroll: true });
    dialog.scrollTop = 0;
    if (w.timer && !endPrompt) { tickTimer(); timerTick = setInterval(tickTimer, 250); }
  }

  function act(action) {
    const before = workout;
    workout = Journey.transition(workout, action);
    if (action.type === 'log' && workout !== before) {
      const entry = workout.entries[workout.entries.length - 1];
      saveLog(Journey.catalog[entry.exercise], { value: entry.value, version: entry.version, t: entry.t });
      renderPaths();
    }
    saveRecap(); persistWorkout(); renderWorkout();
  }

  $('form').addEventListener('change', () => { write('strength-routine', settings()); renderPaths(); renderSessions(); });
  $('path-tabs').addEventListener('click', ({ target }) => {
    const tab = target.closest('[data-path]'); if (!tab) return;
    viewedPath = tab.dataset.path;
    const path = Journey.pathFor(viewedPath);
    viewedVersion = practice?.path === viewedPath ? practice.version : log[path.exercise]?.version || 'easier';
    renderPaths(); document.querySelector(`[data-path="${viewedPath}"]`).focus({ preventScroll: true });
  });
  $('path-content').addEventListener('click', ({ target }) => {
    const node = target.closest('[data-step]');
    if (node) { viewedVersion = node.dataset.step; renderPaths(); document.querySelector(`[data-step="${viewedVersion}"]`).focus({ preventScroll: true }); }
    if (target.closest('[data-action="practice"]') && Journey.available(Journey.pathFor(viewedPath), settings().gear)) {
      practice = { path: viewedPath, version: viewedVersion }; write('strength-practice', practice);
      renderPaths(); renderSessions(); toast('Practice added to your next Session A.');
      document.querySelector('[data-action="practice"]').focus({ preventScroll: true });
    }
  });
  $('practice-note').addEventListener('click', ({ target }) => {
    if (!target.closest('[data-action="clear-practice"]')) return;
    practice = null; write('strength-practice', null); renderPaths(); renderSessions();
    document.querySelector('[data-action="practice"]').focus({ preventScroll: true });
  });
  $('sessions').addEventListener('click', ({ target }) => {
    const button = target.closest('[data-session]'); if (button) openWorkout(button.dataset.session);
  });
  $('sessions').addEventListener('change', ({ target }) => {
    const e = shown.get(target.dataset.name); if (!e) return;
    const box = target.closest('.log'), input = box.querySelector('input'), select = box.querySelector('select');
    if (!input.validity.valid) { input.reportValidity(); return; }
    const entry = logEntry(input.value, select.value, Date.now()); saveLog(e, entry);
    for (const other of $('sessions').querySelectorAll('.log input')) {
      if (other.dataset.name !== e.name) continue;
      other.value = entry ? entry.value : ''; other.closest('.log').querySelector('select').value = select.value;
      other.closest('li').querySelector('.next').textContent = advice(e);
    }
    renderPaths();
  });
  $('resume-banner').addEventListener('click', ({ target }) => { if (target.closest('button')) openWorkout(); });
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeWorkout(); });
  dialog.addEventListener('submit', event => {
    if (event.target.id !== 'set-form') return;
    event.preventDefault();
    if (!$('set-value').reportValidity()) return;
    act({ type: 'log', value: $('set-value').value, version: $('set-version').value });
  });
  dialog.addEventListener('input', () => { captureDraft(); persistWorkout(); });
  dialog.addEventListener('change', ({ target }) => {
    if (target.id === 'set-version') $('variation-cue').textContent = variationCue(Journey.catalog[workout.exerciseNames[workout.exerciseIndex]], target.value);
    captureDraft(); persistWorkout();
  });
  dialog.addEventListener('click', ({ target }) => {
    const action = target.closest('[data-action]')?.dataset.action;
    if (!action) return;
    if (action === 'close') return closeWorkout();
    if (action === 'done') return dismissRecap();
    if (action === 'end') { captureDraft(); workout = Journey.transition(workout, { type: 'pause' }); endPrompt = true; persistWorkout(); return renderWorkout(); }
    if (action === 'cancel-end') { endPrompt = false; workout = Journey.transition(workout, { type: 'resume' }); persistWorkout(); return renderWorkout(); }
    if (action === 'confirm-end') { endPrompt = false; return act({ type: 'finish' }); }
    if (['timer-toggle', 'timer-add'].includes(action)) {
      workout = Journey.transition(workout, { type: action }); persistWorkout();
      if (action === 'timer-toggle') target.closest('button').textContent = workout.timer.deadline === null ? 'Resume timer' : 'Pause timer';
      tickTimer(); return;
    }
    if (['continue', 'skip'].includes(action)) act({ type: action });
  });
  window.addEventListener('pagehide', () => { captureDraft(); persistWorkout(); });
  $('print').addEventListener('click', () => {
    // Expand variations so their cues remain useful on a paper copy.
    const details = [...document.querySelectorAll('.variations')], opened = details.map(d => d.open);
    for (const detail of details) detail.open = true;
    window.print(); details.forEach((detail, i) => { detail.open = opened[i]; });
  });
  saveRecap(); renderPaths(); renderSessions();
})();
