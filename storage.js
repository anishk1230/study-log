/* ============================================================
   storage.js  —  Shared state + localStorage helpers
   All other modules read/write through these exports.
   ============================================================ */

const State = {
  data:     JSON.parse(localStorage.getItem('sl_data')     || '[]'),
  sessions: JSON.parse(localStorage.getItem('sl_sessions') || '[]'),
  targets:  JSON.parse(localStorage.getItem('sl_targets')  || '{"daily":6,"weekly":35,"monthly":120}'),
};

function persistData()     { localStorage.setItem('sl_data',     JSON.stringify(State.data));     }
function persistSessions() { localStorage.setItem('sl_sessions', JSON.stringify(State.sessions)); }
function persistTargets()  { localStorage.setItem('sl_targets',  JSON.stringify(State.targets));  }

/* ---- Date helpers ---- */
function todayStr()  { return new Date().toISOString().slice(0, 10); }
function fmtDate(d)  { const p = d.split('-'); return `${p[2]}/${p[1]}/${p[0]}`; }
function pad(n)      { return String(n).padStart(2, '0'); }

/* ---- Duration helpers ---- */
function fmtTime(s) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}
function fmtDur(s) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}
function hm(h) {
  const hr = Math.floor(h), min = Math.round((h - hr) * 60);
  return `${hr}h ${min}m`;
}

/* ---- Streak calculator ---- */
function calcStreak() {
  if (!State.data.length) return 0;
  const dates = new Set(State.data.map(e => e.date));
  let streak = 0, d = new Date();
  while (true) {
    const s = d.toISOString().slice(0, 10);
    if (dates.has(s)) { streak++; d.setDate(d.getDate() - 1); }
    else break;
  }
  return streak;
}

/* ---- Today's saved hours (from data[], not timer) ---- */
function getTodayHours() {
  const e = State.data.find(d => d.date === todayStr());
  return e ? e.hours : 0;
}

/* ---- Toast ---- */
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className   = `toast show ${type}`;
  setTimeout(() => { t.className = 'toast'; }, 2800);
}
