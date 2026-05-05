/* ============================================================
   analytics.js  —  Charts (Chart.js) + AI-style insights
   ============================================================ */

let _anaMonth  = (() => { const d = new Date(); d.setDate(1); return d; })();
let _chartD    = null;
let _chartW    = null;
let _chartDow  = null;

/* ---- Month navigation ---- */
function prevMonthA() { _anaMonth.setMonth(_anaMonth.getMonth() - 1); refreshAnalytics(); }
function nextMonthA() { _anaMonth.setMonth(_anaMonth.getMonth() + 1); refreshAnalytics(); }

/* ---- Main render ---- */
function refreshAnalytics() {
  const y  = _anaMonth.getFullYear();
  const m  = _anaMonth.getMonth();
  const ms = `${y}-${pad(m + 1)}`;

  document.getElementById('anaMonthLabel').textContent =
    _anaMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  const monthEntries = State.data.filter(e => e.date.startsWith(ms));
  const daysInMonth  = new Date(y, m + 1, 0).getDate();
  const total  = monthEntries.reduce((s, e) => s + e.hours, 0);
  const avg    = monthEntries.length ? total / monthEntries.length : 0;
  const streak = calcStreak();
  const pct    = State.targets.monthly ? Math.round(total / State.targets.monthly * 100) : 0;

  _renderPerfCircles(avg, total, pct, streak);
  _renderDailyChart(y, ms, daysInMonth);
  _renderWeeklyChart(monthEntries);
  _renderDowChart();
  _renderInsights(monthEntries, avg, total, streak);
}

/* ---- Performance circles ---- */
function _renderPerfCircles(avg, total, pct, streak) {
  const dayPct = avg / State.targets.daily * 100;

  const cls = p => p >= 100 ? 'great' : p >= 70 ? 'good2' : p >= 40 ? 'avg' : 'poor';
  const lbl = p => p >= 100 ? 'Excellent' : p >= 70 ? 'On Track' : p >= 40 ? 'Average' : 'Needs Work';

  const streakCls = streak >= 7 ? 'great' : streak >= 3 ? 'good2' : streak >= 1 ? 'avg' : 'poor';
  const streakLbl = streak >= 7 ? 'On Fire!' : streak >= 3 ? 'Building!' : streak >= 1 ? 'Started' : 'No Streak';

  document.getElementById('perfCards').innerHTML = `
    <div class="card" style="text-align:center;">
      <div class="perf-circle ${cls(dayPct)}">${Math.round(dayPct)}%</div>
      <div style="font-size:0.8rem;font-weight:500;">${lbl(dayPct)}</div>
      <div style="font-size:0.75rem;color:var(--text3);margin-top:4px;">Daily avg vs target<br>${avg.toFixed(1)}h / ${State.targets.daily}h</div>
    </div>
    <div class="card" style="text-align:center;">
      <div class="perf-circle ${cls(pct)}">${Math.min(pct, 999)}%</div>
      <div style="font-size:0.8rem;font-weight:500;">${lbl(pct)}</div>
      <div style="font-size:0.75rem;color:var(--text3);margin-top:4px;">Monthly target<br>${(State.data.filter(e => e.date.startsWith(document.getElementById('anaMonthLabel').textContent)).reduce((s,e)=>s+e.hours,0) || 0).toFixed(1)}h / ${State.targets.monthly}h</div>
    </div>
    <div class="card" style="text-align:center;">
      <div class="perf-circle ${streakCls}">${streak}</div>
      <div style="font-size:0.8rem;font-weight:500;">${streakLbl}</div>
      <div style="font-size:0.75rem;color:var(--text3);margin-top:4px;">Current streak<br>${streak} consecutive days</div>
    </div>`;
}

/* ---- Daily bar chart ---- */
function _renderDailyChart(y, ms, daysInMonth) {
  const labels = [], values = [], colors = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const ds    = `${ms}-${pad(d)}`;
    const entry = State.data.find(e => e.date === ds);
    const h     = entry ? entry.hours : 0;
    labels.push(d);
    values.push(h);
    colors.push(
      h >= State.targets.daily       ? '#3dd68c' :
      h >= State.targets.daily * 0.6 ? '#4f9eff' :
      h > 0                          ? '#ffb347' : '#252d3a'
    );
  }

  if (_chartD) _chartD.destroy();
  _chartD = new Chart(document.getElementById('dailyChart'), {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Hours', data: values, backgroundColor: colors, borderRadius: 3 }] },
    options: _chartOpts(),
  });
}

/* ---- Weekly comparison chart ---- */
function _renderWeeklyChart(monthEntries) {
  const weeks = {};
  monthEntries.forEach(e => {
    const wk = Math.ceil(parseInt(e.date.slice(8)) / 7);
    weeks[wk] = (weeks[wk] || 0) + e.hours;
  });

  const labels = Object.keys(weeks).sort().map(w => `Week ${w}`);
  const values = Object.keys(weeks).sort().map(w => weeks[w]);

  if (_chartW) _chartW.destroy();
  _chartW = new Chart(document.getElementById('weeklyChart'), {
    type: 'bar',
    data: {
      labels: labels.length ? labels : ['Week 1','Week 2','Week 3','Week 4'],
      datasets: [{
        label: 'Hours',
        data: values.length ? values : [0, 0, 0, 0],
        backgroundColor: 'rgba(79,158,255,0.6)',
        borderColor: '#4f9eff',
        borderWidth: 1,
        borderRadius: 4,
      }],
    },
    options: _chartOpts(),
  });
}

/* ---- Day-of-week average chart ---- */
function _renderDowChart() {
  const names  = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const totals = Array(7).fill(0);
  const counts = Array(7).fill(0);

  State.data.forEach(e => {
    const dow = new Date(e.date).getDay();
    totals[dow] += e.hours;
    counts[dow]++;
  });

  const avgs = totals.map((t, i) => counts[i] ? Math.round(t / counts[i] * 10) / 10 : 0);

  if (_chartDow) _chartDow.destroy();
  _chartDow = new Chart(document.getElementById('dowChart'), {
    type: 'bar',
    data: {
      labels: names,
      datasets: [{
        label: 'Avg hrs',
        data: avgs,
        backgroundColor: avgs.map(v => v >= State.targets.daily ? '#3dd68c' : 'rgba(167,139,250,0.6)'),
        borderRadius: 4,
      }],
    },
    options: _chartOpts(),
  });
}

/* ---- Shared Chart.js options ---- */
function _chartOpts() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { color: '#5a6478', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.04)' } },
      y: { ticks: { color: '#5a6478', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.04)' }, min: 0 },
    },
  };
}

/* ---- Insight cards ---- */
function _renderInsights(entries, avg, total, streak) {
  const dowAvg = _getDowAvg();
  const days   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const bestDow = dowAvg.indexOf(Math.max(...dowAvg));
  const ins = [];

  // Streak insight
  if (streak >= 7)
    ins.push({ type: 'good', icon: '🔥', title: 'Outstanding streak!', text: `${streak} days in a row! Consistency is the #1 success predictor.` });
  else if (streak >= 3)
    ins.push({ type: '', icon: '⚡', title: 'Great momentum', text: `${streak}-day streak. Aim for 7 — that's when habits really solidify.` });
  else
    ins.push({ type: 'warn', icon: '⏰', title: 'Start your streak today', text: 'No current streak. Log even 30 minutes today to get going.' });

  // Daily average vs target
  if (avg < State.targets.daily * 0.5)
    ins.push({ type: 'warn', icon: '📉', title: 'Below daily target', text: `Averaging ${avg.toFixed(1)}h vs your ${State.targets.daily}h target. Try 2–3 focused blocks per day.` });
  else if (avg >= State.targets.daily)
    ins.push({ type: 'good', icon: '✅', title: 'Hitting daily targets', text: `Averaging ${avg.toFixed(1)}h/day — meeting your ${State.targets.daily}h goal!` });

  // Best day-of-week
  if (dowAvg[bestDow] > 0)
    ins.push({ type: 'tip', icon: '💡', title: `Best day: ${days[bestDow]}`, text: `You study most on ${days[bestDow]}s (avg ${dowAvg[bestDow]}h). Plan your hardest material for then.` });

  // Trend (if enough data)
  if (entries.length >= 10) {
    const recent = entries.slice(0, 5).reduce((s, e) => s + e.hours, 0) / 5;
    const old    = entries.slice(-5).reduce((s, e) => s + e.hours, 0) / 5;
    const trend  = recent - old;
    if (trend > 1)
      ins.push({ type: 'good', icon: '📈', title: 'Improving trend', text: `Recent sessions are ${trend.toFixed(1)}h/day higher than earlier. Great momentum!` });
    else if (trend < -1)
      ins.push({ type: 'warn', icon: '📉', title: 'Declining trend', text: `Sessions down ${Math.abs(trend).toFixed(1)}h recently. Review your schedule.` });
  }

  document.getElementById('insightsList').innerHTML = ins.slice(0, 4).map(i => `
    <div class="insight-card ${i.type}">
      <div class="insight-title">${i.icon} ${i.title}</div>
      <div class="insight-text">${i.text}</div>
    </div>`).join('');
}

/* ---- Helper: day-of-week averages across all data ---- */
function _getDowAvg() {
  const totals = Array(7).fill(0), counts = Array(7).fill(0);
  State.data.forEach(e => {
    const dow = new Date(e.date).getDay();
    totals[dow] += e.hours; counts[dow]++;
  });
  return totals.map((t, i) => counts[i] ? Math.round(t / counts[i] * 10) / 10 : 0);
}
