/* ============================================================
   calendar.js  —  Monthly calendar grid + 30-day heatmap
   ============================================================ */

let _calMonth = (() => { const d = new Date(); d.setDate(1); return d; })();

function prevMonth() { _calMonth.setMonth(_calMonth.getMonth() - 1); refreshCalendar(); }
function nextMonth() { _calMonth.setMonth(_calMonth.getMonth() + 1); refreshCalendar(); }

function refreshCalendar() {
  const y  = _calMonth.getFullYear();
  const m  = _calMonth.getMonth();
  const ms = `${y}-${pad(m + 1)}`;

  document.getElementById('calMonthLabel').textContent =
    _calMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  _renderCalendarGrid(y, m, ms);
  _renderMonthStats(ms);
  _renderHeatmap();
}

/* ---- Calendar grid ---- */
function _renderCalendarGrid(y, m, ms) {
  const firstDay    = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const t           = todayStr();

  const monthEntries = State.data.filter(e => e.date.startsWith(ms));
  const maxH = Math.max(...monthEntries.map(e => e.hours), 1);

  // Day-name row
  let html = '<div class="calendar">';
  ['S','M','T','W','T','F','S'].forEach(d => { html += `<div class="cal-day-name">${d}</div>`; });

  // Empty cells before first day
  for (let i = 0; i < firstDay; i++) html += '<div class="cal-day empty"></div>';

// Day cells
  for (let d = 1; d <= daysInMonth; d++) {
    const ds    = `${ms}-${pad(d)}`;
    const entry = State.data.find(e => e.date === ds);
    const cls   = ds === t ? ' today' : '';

    if (entry) {
      const h = entry.hours;
      console.log("DATE:", ds, "HOURS:", h);
      // Exact hour rules to match your legend
      const shade = h <= 3 ? 'low' : h <= 6 ? 'mid' : 'high';
      
      const tooltip = h + 'h' + (entry.note ? ' — ' + entry.note : '');
      html += `<div class="cal-day has-data ${shade}${cls}" title="${tooltip}">
                 ${d}<div class="cal-hours">${h}h</div>
               </div>`;
    } else {
      // This part was missing, which breaks the grid rendering
      html += `<div class="cal-day no-data${cls}">${d}</div>`;
    }
  }

  html += '</div>';
  document.getElementById('calendarGrid').innerHTML = html;
}

/* ---- Month summary panel ---- */
function _renderMonthStats(ms) {
  const monthEntries = State.data.filter(e => e.date.startsWith(ms));
  const total = monthEntries.reduce((s, e) => s + e.hours, 0);
  const avg   = monthEntries.length ? total / monthEntries.length : 0;
  const best  = monthEntries.length ? Math.max(...monthEntries.map(e => e.hours)) : 0;
  const pct   = Math.min(100, Math.round(total / State.targets.monthly * 100));
  const fillCls = pct >= 100 ? 'fill-green' : pct >= 60 ? 'fill-blue' : 'fill-amber';

  document.getElementById('calMonthStats').innerHTML = `
    <div class="target-row"><span class="target-label">Total hours</span>   <span class="target-val">${total.toFixed(1)}h</span></div>
    <div class="target-row"><span class="target-label">Days logged</span>   <span class="target-val">${monthEntries.length}</span></div>
    <div class="target-row"><span class="target-label">Daily average</span> <span class="target-val">${avg.toFixed(1)}h</span></div>
    <div class="target-row"><span class="target-label">Best day</span>      <span class="target-val">${best}h</span></div>
    <div class="target-row"><span class="target-label">Monthly target</span><span class="target-val">${State.targets.monthly}h</span></div>
    <div style="margin-top:1rem;">
      <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:var(--text3);margin-bottom:4px;">
        <span>Monthly goal progress</span><span>${pct}%</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill ${fillCls}" style="width:${pct}%"></div>
      </div>
    </div>`;
}

/* ---- 30-day heatmap strip ---- */
function _renderHeatmap() {
  let html = '';
  for (let i = 29; i >= 0; i--) {
    const d  = new Date();
    d.setDate(d.getDate() - i);
    const ds    = d.toISOString().slice(0, 10);
    const entry = State.data.find(e => e.date === ds);
    const h     = entry ? entry.hours : 0;
// Replace your old cls logic with this to match the calendar exactly:
const cls = h === 0 ? 's0' : h <= 3 ? 's1' : h <= 6 ? 's2' : 's3';
    html += `<div class="streak-day ${cls}" title="${fmtDate(ds)}: ${h}h">${d.getDate()}</div>`;
  }
  document.getElementById('heatmapRow').innerHTML = html;
}
