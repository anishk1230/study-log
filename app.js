/* ============================================================
   app.js  —  App bootstrap: page router + initialization
   This file runs last (after all other scripts are loaded).
   ============================================================ */

/* ---- Page router ---- */
function showPage(id, btn) {
  // Hide all pages, deactivate all nav buttons
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  // Show selected page
  document.getElementById('page-' + id).classList.add('active');
  if (btn) btn.classList.add('active');

  // Render the relevant page
  switch (id) {
    case 'timer':     refreshTimer();     break;
    case 'log':       document.getElementById('logDate').value = todayStr();
                      refreshLog();       break;
    case 'calendar':  refreshCalendar();  break;
    case 'analytics': refreshAnalytics(); break;
    case 'targets':   refreshTargets();   break;
    case 'ai':        refreshAI();        break;
  }
}

/* ---- Init on page load ---- */
(function init() {
  // Set manual log date to today
  document.getElementById('logDate').value = todayStr();

  // Render the default (Timer) page
  refreshTimer();

  // Keep header timer display ticking on every page
  setInterval(() => {
    // timerRunning is exposed by timer.js via the Timer IIFE closure;
    // we read the header text directly — it's always up to date from _updateUI().
    // Nothing extra needed here — the tick() function updates httext every second.
  }, 1000);
})();
