function addEntry() {
  const date  = document.getElementById('logDate').value;
  const hours = parseFloat(document.getElementById('logHours').value);
  const note  = document.getElementById('logNote').value.trim();

  if (!date || isNaN(hours) || hours < 0 || hours > 24) return;

  const seconds = hours * 3600;
  
  State.sessions.push({
    id: Date.now().toString(),
    date: date,
    seconds: seconds,
    note: note || 'No subject',
    saved: new Date().toISOString()
  });
  persistSessions();

  const idx = State.data.findIndex(e => e.date === date);
  if (idx >= 0) {
    State.data[idx].hours = Math.round((State.data[idx].hours + hours) * 100) / 100;
  } else {
    State.data.push({ date, hours, note: '' });
  }
  State.data.sort((a, b) => b.date.localeCompare(a.date));
  persistData();

  document.getElementById('logHours').value = '';
  document.getElementById('logNote').value  = '';
  refreshLog();
}

function deleteSession(id, date, seconds) {
  State.sessions = State.sessions.filter(s => s.id !== id && s.saved !== id);
  persistSessions();

  const hrs = seconds / 3600;
  const idx = State.data.findIndex(e => e.date === date);
  if (idx >= 0) {
    State.data[idx].hours = Math.max(0, Math.round((State.data[idx].hours - hrs) * 100) / 100);
    if (State.data[idx].hours <= 0) State.data = State.data.filter(e => e.date !== date);
  }
  persistData();
  refreshLog();
}
function animateValue(element, start, end, duration) {
  let startTimestamp = null;
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    const easeOutQuart = 1 - Math.pow(1 - progress, 4);
    element.innerHTML = (easeOutQuart * (end - start) + start).toFixed(2) + 'h';
    if (progress < 1) window.requestAnimationFrame(step);
  };
  window.requestAnimationFrame(step);
}
function refreshLog() {
  document.getElementById('logDate').value = todayStr();
  document.getElementById('entryCount').textContent = State.sessions.length + ' entries';
  const wrap = document.getElementById('logTableWrap');

  if (!State.sessions.length) {
    wrap.innerHTML = `<div class="empty-state"><div class="empty-icon">&#128218;</div><div class="empty-text">No entries yet.</div></div>`;
    return;
  }

  const sorted = [...State.sessions].sort((a, b) => b.saved.localeCompare(a.saved));
  let totalSeconds = 0;

  const rows = sorted.map((s, index) => {
    totalSeconds += s.seconds;
    const hrs = Math.round((s.seconds / 3600) * 100) / 100;
    const id = s.id || s.saved;
    return `<tr style="animation-delay: ${index * 0.05}s">
      <td>${fmtDate(s.date)}</td>
      <td style="color:var(--text);font-weight:500;">${hrs}h</td>
      <td>${s.note}</td>
      <td><button class="delete-btn" onclick="deleteSession('${id}', '${s.date}', ${s.seconds})">&#x2715;</button></td>
    </tr>`;
  }).join('');

  const totalHrs = Math.round((totalSeconds / 3600) * 100) / 100;

  wrap.innerHTML = `
    <table class="log-table">
      <thead><tr><th>Date</th><th>Hours</th><th>Subject / Notes</th><th></th></tr></thead>
      <tbody>
        ${rows}
        <tr style="background:var(--surface2); border-top: 2px solid var(--border);">
          <td style="font-weight:bold;">TOTAL</td>
          <td id="totalHoursAnimated" style="color:var(--accent2); font-weight:bold; font-size:1.1rem;">0.00h</td>
          <td colspan="2"></td>
        </tr>
      </tbody>
    </table>`;

  setTimeout(() => {
    const totalEl = document.getElementById('totalHoursAnimated');
    if (totalEl) animateValue(totalEl, 0, totalHrs, 1000);
  }, 50);
}
