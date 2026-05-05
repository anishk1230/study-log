/* ============================================================
   timer.js  —  Study timer: start / pause / stop / reset
                Pomodoro mode, custom mode, free mode.
                Auto-saves session to State on stop.
   ============================================================ */

const Timer = (() => {

  /* ---- Internal state ---- */
  let seconds     = 0;
  let running     = false;
  let paused      = false;
  let interval    = null;
  let sessionStart = null;
  let targetSec   = 0;        // 0 = free (no limit)
  let startTime   = null;   // ✅ real-time reference

  /* ---- DOM shortcuts ---- */
  const el = id => document.getElementById(id);

  /* ---- Public: called when mode <select> changes ---- */
  function modeChanged() {
    const mode = el('timerMode').value;
    el('customDurGroup').style.display = mode === 'custom' ? 'block' : 'none';
  }

  /* ---- Public: Start / Pause / Resume (single button) ---- */
  function timerAction() {
    if (!running && !paused) {
      _startFresh();
    } else if (running && !paused) {
      _pause();
    } else if (paused) {
      _resume();
    }
    _updateUI();
  }

  function _startFresh() {
    const mode = el('timerMode').value;
    if (mode === 'pomo')        targetSec = 25 * 60;
    else if (mode === 'custom') targetSec = (parseInt(el('customDur').value) || 60) * 60;
    else                        targetSec = 0;

    seconds      = 0;
    sessionStart = new Date();
    startTime    = Date.now();   // ✅ ADD THIS
    running      = true;
    paused       = false;
    startTime = Date.now() - (seconds * 1000); // ✅ keeps time accurate
    interval = setInterval(_tick, 1000);

    el('btnStop').style.display  = 'inline-block';
    el('btnReset').style.display = 'inline-block';
  }

  function _pause() {
    running = false; paused = true;
    clearInterval(interval);
  }

  function _resume() {
    paused = false; running = true;
    interval = setInterval(_tick, 1000);
  }

  /* ---- Internal tick ---- */
function _tick() {
  // ✅ REAL TIME (no drift ever)
  seconds = Math.floor((Date.now() - startTime) / 1000);

  if (targetSec > 0 && seconds >= targetSec && el('timerMode').value === 'pomo') {
    clearInterval(interval);
    running = false;

    showToast('Pomodoro complete! Take a 5-minute break.', 'success');

    // 🔔 ADD SOUND + NOTIFICATION
    new Audio("https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg").play();

    if (Notification.permission === "granted") {
      new Notification("Study Session Complete!", {
        body: "Take a break 👍"
      });
    }

    _openSaveModal();
    return;
  }

  _updateUI();
}

  /* ---- Public: Stop & Save button ---- */
  function stopTimer() {
    if (seconds < 60) {
      resetTimer();
      showToast('Session too short (< 1 min) — not saved.');
      return;
    }
    clearInterval(interval);
    running = false; paused = false;
    _openSaveModal();
  }

  /* ---- Public: Reset button ---- */
  function resetTimer() {
    if ((running || paused) && seconds > 30) {
      if (!confirm('Reset timer? Unsaved progress will be lost.')) return;
    }
    clearInterval(interval);
    _resetState();
    _updateUI();
  }

  /* ---- Save modal ---- */
  function _openSaveModal() {
    const subj     = el('timerSubject').value.trim();
    const startStr = sessionStart
      ? sessionStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '';
    el('saveNote').value = subj;
    el('saveInfo').innerHTML =
      `Duration: <strong>${fmtDur(seconds)}</strong> &nbsp;|&nbsp; Started: <strong>${startStr}</strong>`;
    el('saveOverlay').classList.add('open');
  }

  /* ---- Public: Confirm save (called from modal button) ---- */
  function confirmSave() {
    const note     = el('saveNote').value.trim();
    const hrs      = Math.round(seconds / 36) / 100;     // seconds → 2-dp hours
    const t        = todayStr();
    const startStr = sessionStart
      ? sessionStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '';

    // Push to sessions log
    State.sessions.push({ date: t, seconds, note, startTime: startStr, saved: new Date().toISOString() });
    persistSessions();

    // Merge into daily data
    const idx = State.data.findIndex(e => e.date === t);
    if (idx >= 0) {
      State.data[idx].hours = Math.round((State.data[idx].hours + hrs) * 100) / 100;
      if (note && !State.data[idx].note.includes(note))
        State.data[idx].note += (State.data[idx].note ? ', ' : '') + note;
    } else {
      State.data.push({ date: t, hours: hrs, note: note || '' });
      State.data.sort((a, b) => b.date.localeCompare(a.date));
    }
    persistData();

    el('saveOverlay').classList.remove('open');
    const dur = fmtDur(seconds);
    _resetState();
    _updateUI();
    showToast(`${dur} logged successfully!`, 'success');
    refreshTimer();   // re-render timer page stats
  }

  /* ---- Public: Discard session ---- */
  function discardSession() {
    el('saveOverlay').classList.remove('open');
    _resetState();
    _updateUI();
    showToast('Session discarded.');
  }

  /* ---- Reset internal state (no UI yet) ---- */
  function _resetState() {
    clearInterval(interval);
    seconds = 0; running = false; paused = false; sessionStart = null;
  }

  /* ---- Sync all timer UI elements ---- */
  function _updateUI() {
    // Clock text
    el('timerDisplay').textContent = fmtTime(seconds);
    el('httext').textContent       = fmtTime(seconds);

    // Colours & status
    if (running) {
      el('timerDisplay').className = 'timer-display running';
      el('timerStatus').textContent = 'Studying...';
      el('btnStart').innerHTML  = '&#9646;&#9646; Pause';
      el('btnStart').className  = 'btn-t btn-pause';
      el('htdot').className     = 'ht-dot running';
    } else if (paused) {
      el('timerDisplay').className = 'timer-display paused';
      el('timerStatus').textContent = 'Paused — click Resume';
      el('btnStart').innerHTML  = '&#9654; Resume';
      el('btnStart').className  = 'btn-t btn-start';
      el('htdot').className     = 'ht-dot paused';
    } else {
      el('timerDisplay').className = 'timer-display';
      el('timerStatus').textContent = 'Ready to study';
      el('btnStart').innerHTML  = '&#9654; Start';
      el('btnStart').className  = 'btn-t btn-start';
      el('htdot').className     = 'ht-dot';
      el('btnStop').style.display  = 'none';
      el('btnReset').style.display = 'none';
    }

    // Ring — includes live timer seconds
    const todayH  = getTodayHours() + (seconds / 3600);
    const pct     = Math.min(todayH / State.targets.daily, 1);
    const circ    = 477.5;
    el('ringFill').style.strokeDashoffset = circ - (circ * pct);
    el('ringFill').className = 'ring-fill' + (paused ? ' paused' : '');
    el('ringPct').textContent = Math.round(pct * 100) + '%';

    _renderPomoDots();
  }

  /* ---- Pomodoro session dots ---- */
  function _renderPomoDots() {
    const t = todayStr();
    const n = State.sessions.filter(s => s.date === t).length;
    const total = Math.max(n + 1, 4);
    el('pomoDots').innerHTML = Array.from({ length: total }, (_, i) =>
      `<div class="pomo-dot${i < n ? ' done' : ''}"></div>`
    ).join('');
    el('pomoLabel').textContent = `${n} session${n !== 1 ? 's' : ''} today`;
  }

  /* ---- Public: refresh the whole Timer page stats ---- */
  function refreshTimer() {
    const t         = todayStr();
    const todaySess = State.sessions.filter(s => s.date === t);
    const todayH    = getTodayHours();

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekStr   = weekStart.toISOString().slice(0, 10);
    const weekE     = State.data.filter(e => e.date >= weekStr);
    const monthStr  = t.slice(0, 7);
    const monthE    = State.data.filter(e => e.date.startsWith(monthStr));

    // Stat cards
    el('st-today').textContent     = hm(todayH);
    el('st-today-sub').textContent = `${todaySess.length} session${todaySess.length !== 1 ? 's' : ''}`;
    el('st-week').textContent      = weekE.reduce((s, e) => s + e.hours, 0).toFixed(1) + 'h';
    el('st-week-sub').textContent  = `${weekE.length} of 7 days`;
    el('st-month').textContent     = monthE.reduce((s, e) => s + e.hours, 0).toFixed(1) + 'h';
    el('st-month-sub').textContent = `${monthE.length} days`;
    el('st-streak').textContent    = calcStreak();

    // Today's sessions list
    const totSec = todaySess.reduce((s, e) => s + e.seconds, 0);
    el('todayTotal').textContent = fmtDur(totSec) + ' total';

    if (!todaySess.length) {
      el('sessionsList').innerHTML = `
        <div class="empty-state" style="padding:1rem 0;">
          <div class="empty-icon">&#9201;</div>
          <div class="empty-text">No sessions yet today</div>
        </div>`;
    } else {
      el('sessionsList').innerHTML = [...todaySess].reverse().map(s => `
        <div class="session-item">
          <div>
            <div class="session-time">${s.startTime} &rarr; ${fmtDur(s.seconds)}</div>
            <div class="session-note">${s.note || 'No subject'}</div>
          </div>
          <div class="session-dur">${fmtDur(s.seconds)}</div>
        </div>`).join('');
    }

    // Ring (saved hours only — timer not running)
    if (!running && !paused) {
      const pct  = Math.min(todayH / State.targets.daily, 1);
      const circ = 477.5;
      el('ringFill').style.strokeDashoffset = circ - (circ * pct);
      el('ringPct').textContent = Math.round(pct * 100) + '%';
    }

    _renderPomoDots();
  }

  /* ---- Expose public API ---- */
  return { timerAction, modeChanged, stopTimer, resetTimer, confirmSave, discardSession, refreshTimer };

})();

/* ---- Global function bindings (called from HTML onclick) ---- */
function timerAction()   { Timer.timerAction(); }
function modeChanged()   { Timer.modeChanged(); }
function stopTimer()     { Timer.stopTimer(); }
function resetTimer()    { Timer.resetTimer(); }
function confirmSave()   { Timer.confirmSave(); }
function discardSession(){ Timer.discardSession(); }
function refreshTimer()  { Timer.refreshTimer(); }
