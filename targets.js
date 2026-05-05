/* ============================================================
   targets.js  —  Save targets + render progress bars & smart recs
   ============================================================ */

function saveTargets() {
  const d  = parseFloat(document.getElementById('tgtDaily').value);
  const w  = parseFloat(document.getElementById('tgtWeekly').value);
  const mo = parseFloat(document.getElementById('tgtMonthly').value);

  if (isNaN(d) || isNaN(w) || isNaN(mo)) {
    showToast('Please fill all three target fields.');
    return;
  }

  State.targets = { daily: d, weekly: w, monthly: mo };
  persistTargets();
  refreshTargets();
  showToast('Targets saved!', 'success');
}

function refreshTargets() {
  // Fill inputs
  document.getElementById('tgtDaily').value   = State.targets.daily;
  document.getElementById('tgtWeekly').value  = State.targets.weekly;
  document.getElementById('tgtMonthly').value = State.targets.monthly;

  // Gather current totals
  const t        = todayStr();
  const todayH   = getTodayHours();

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekH = State.data
    .filter(e => e.date >= weekStart.toISOString().slice(0, 10))
    .reduce((s, e) => s + e.hours, 0);

  const monthH = State.data
    .filter(e => e.date.startsWith(t.slice(0, 7)))
    .reduce((s, e) => s + e.hours, 0);

  // Progress bars
  document.getElementById('targetProgress').innerHTML = `
    <div style="margin-bottom:1.25rem;">
      <div style="font-size:0.8rem;font-weight:500;margin-bottom:8px;">Today</div>
      ${_progressBar(todayH, State.targets.daily)}
    </div>
    <div style="margin-bottom:1.25rem;">
      <div style="font-size:0.8rem;font-weight:500;margin-bottom:8px;">This Week</div>
      ${_progressBar(weekH, State.targets.weekly)}
    </div>
    <div>
      <div style="font-size:0.8rem;font-weight:500;margin-bottom:8px;">This Month</div>
      ${_progressBar(monthH, State.targets.monthly)}
    </div>`;

  // Smart recommendations
  const today       = new Date();
  const daysLeft    = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate() - today.getDate();
  const monthNeeded = Math.max(0, State.targets.monthly - monthH);
  const dailyNeeded = daysLeft > 0 ? monthNeeded / daysLeft : 0;
  const weekNeeded  = Math.max(0, State.targets.weekly - weekH);
  const dayNeeded   = Math.max(0, State.targets.daily  - todayH);
  const monthDone   = monthNeeded <= 0;
  const dayDone     = dayNeeded   <= 0;

  document.getElementById('smartRecs').innerHTML = `
    <div class="insight-card tip">
      <div class="insight-title">📋 Today's task</div>
      <div class="insight-text">
        ${dayDone
          ? `You've already hit today's ${State.targets.daily}h goal! 🎉`
          : `You need <strong>${dayNeeded.toFixed(1)}h</strong> more today to reach your ${State.targets.daily}h target.`}
      </div>
    </div>

    <div class="insight-card">
      <div class="insight-title">📅 Weekly check-in</div>
      <div class="insight-text">
        ${weekNeeded <= 0
          ? `Weekly target of ${State.targets.weekly}h reached! 🎉`
          : `You need <strong>${weekNeeded.toFixed(1)}h</strong> more this week to hit your ${State.targets.weekly}h target.`}
      </div>
    </div>

    <div class="insight-card ${dailyNeeded > State.targets.daily * 1.3 ? 'warn' : 'good'}">
      <div class="insight-title">🎯 Monthly forecast</div>
      <div class="insight-text">
        ${monthDone
          ? `Monthly target of ${State.targets.monthly}h reached! 🎉`
          : `Need <strong>${monthNeeded.toFixed(1)}h</strong> more in <strong>${daysLeft} days</strong>
             — that's <strong>${dailyNeeded.toFixed(1)}h/day</strong>.
             ${dailyNeeded > State.targets.daily * 1.3
                ? 'This is high — consider adjusting your monthly target.'
                : 'You can do it!'}`}
      </div>
    </div>`;
}

/* ---- Reusable progress bar HTML ---- */
function _progressBar(val, target) {
  const pct = Math.min(100, Math.round(val / target * 100));
  const cls = pct >= 100 ? 'fill-green' : pct >= 60 ? 'fill-blue' : pct >= 30 ? 'fill-amber' : 'fill-red';
  return `
    <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--text3);margin-bottom:4px;">
      <span>${val.toFixed(1)}h / ${target}h</span><span>${pct}%</span>
    </div>
    <div class="progress-bar">
      <div class="progress-fill ${cls}" style="width:${pct}%"></div>
    </div>`;
}
