/* ============================================================
   ai.js  —  AI Study Coach, Prediction, Schedule, Burnout,
             Reward System  (Gemini via Go backend)
   ============================================================ */

/* ---- Call AI (Gemini via Go backend) ---- */
async function callAI(systemPrompt, userPrompt, outputEl, btnTxtEl) {
  outputEl.innerHTML = '<span class="ai-thinking">✦ Thinking...</span>';
  if (btnTxtEl) btnTxtEl.closest('button').disabled = true;

  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system: systemPrompt,
        prompt: userPrompt
      }),
    });

    const data = await res.json();

    if (!data.text) {
      outputEl.innerHTML = '<span style="color:var(--red);">No response from AI</span>';
      return null;
    }

    return data.text;

  } catch (err) {
    outputEl.innerHTML = `<span style="color:var(--red);">Error: ${err.message}</span>`;
    return null;
  } finally {
    if (btnTxtEl) btnTxtEl.closest('button').disabled = false;
  }
}

/* ---- Build study context summary for prompts ---- */
function buildStudyContext() {
  const t        = todayStr();
  const todayH   = getTodayHours();
  const streak   = calcStreak();

  const last14 = State.data.filter(e => {
    const d = new Date(e.date);
    const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 14);
    return d >= cutoff;
  });

  const last7 = State.data.filter(e => {
    const d = new Date(e.date);
    const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 7);
    return d >= cutoff;
  });

  const monthStr = t.slice(0, 7);
  const monthE   = State.data.filter(e => e.date.startsWith(monthStr));

  const avg7  = last7.length  ? (last7.reduce((s,e)=>s+e.hours,0)/last7.length).toFixed(2) : '0';
  const avg14 = last14.length ? (last14.reduce((s,e)=>s+e.hours,0)/last14.length).toFixed(2) : '0';
  const monthTotal = monthE.reduce((s,e)=>s+e.hours,0).toFixed(1);

  const dowTotals = Array(7).fill(0), dowCounts = Array(7).fill(0);
  State.data.forEach(e => {
    const dow = new Date(e.date).getDay();
    dowTotals[dow] += e.hours; dowCounts[dow]++;
  });

  const dowAvg = dowTotals.map((t,i)=> dowCounts[i] ? (t/dowCounts[i]).toFixed(1) : '0');
  const dowNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const dowStr = dowNames.map((n,i)=> `${n}:${dowAvg[i]}h`).join(', ');
  const todayDow = dowNames[new Date().getDay()];

  return {
    summary: `
Student Study Data:
- Today: ${todayStr()} (${todayDow}), studied so far: ${todayH}h
- Current streak: ${streak} consecutive days
- 7-day average: ${avg7}h/day  |  14-day average: ${avg14}h/day
- This month total: ${monthTotal}h
- Monthly target: ${State.targets.monthly}h  |  Daily target: ${State.targets.daily}h  |  Weekly target: ${State.targets.weekly}h
- Average by day of week: ${dowStr}
- Last 14 days: ${last14.map(e => `${e.date}:${e.hours}h`).join(', ') || 'no data yet'}
- Total sessions today: ${State.sessions.filter(s => s.date === todayStr()).length}
    `.trim(),
    todayH,
    avg7: parseFloat(avg7),
    avg14: parseFloat(avg14),
    streak,
    monthTotal: parseFloat(monthTotal),
    dowAvg: dowAvg.map(parseFloat),
    todayDow,
  };
}

/* ================= FEATURE 1 — COACH ================= */
async function runCoach() {
  const out = document.getElementById('coachOutput');
  const btnTxt = document.getElementById('coachBtnTxt');
  const ctx = buildStudyContext();

  const system = `You are a motivating study coach. Give 3–5 specific actionable tips based on real data. Max 200 words.`;

  const user = `Data:\n${ctx.summary}`;

  const result = await callAI(system, user, out, btnTxt);
  if (result) {
    out.textContent = result;
    btnTxt.textContent = '✦ Refresh Coach';
  }
}

/* ================= FEATURE 2 — PREDICT ================= */
async function runPredict() {
  const out = document.getElementById('predictOutput');
  const btnTxt = document.getElementById('predictBtnTxt');
  const ctx = buildStudyContext();

  const system = `Predict study hours with short reasoning.`;

  const user = `${ctx.summary}\nPredict today's total. Already done: ${ctx.todayH}h`;

  const result = await callAI(system, user, out, btnTxt);
  if (result) {
    out.textContent = result;
    btnTxt.textContent = '✦ Re-predict';
  }
}

/* ================= FEATURE 3 — SCHEDULE ================= */
async function runSchedule() {
  const out = document.getElementById('scheduleOutput');
  const btnTxt = document.getElementById('scheduleBtnTxt');
  const ctx = buildStudyContext();

  const system = `Create a 7-day study plan table.`;

  const user = `${ctx.summary}\nWeekly target: ${State.targets.weekly}h`;

  const result = await callAI(system, user, out, btnTxt);
  if (result) {
    out.textContent = result;
    btnTxt.textContent = '✦ Regenerate';
  }
}

/* ================= FEATURE 4 — BURNOUT ================= */
async function runBurnout() {
  const out = document.getElementById('burnoutOutput');
  const btnTxt = document.getElementById('burnoutBtnTxt');
  const ctx = buildStudyContext();

  const system = `Analyze burnout risk (Low/Medium/High + advice).`;

  const user = ctx.summary;

  const result = await callAI(system, user, out, btnTxt);
  if (result) {
    out.innerHTML = _styleBurnoutRisk(result);
    btnTxt.textContent = '✦ Re-check';
  }
}

function _styleBurnoutRisk(text) {
  const safe = text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return safe
    .replace(/(Low)/i,'<strong style="color:var(--green)">$1</strong>')
    .replace(/(Medium)/i,'<strong style="color:var(--amber)">$1</strong>')
    .replace(/(High)/i,'<strong style="color:var(--red)">$1</strong>');
}

/* ================= REWARDS ================= */
async function runRewards() {
  const out = document.getElementById('rewardExplain');
  const btnTxt = document.getElementById('rewardBtnTxt');
  const ctx = buildStudyContext();

  const system = `Return ONLY JSON for rewards.`;

  const user = `${ctx.summary}`;

  const result = await callAI(system, user, out, btnTxt);
  if (!result) return;

  try {
    const json = JSON.parse(result);
    _renderRewardMeters(json);
    out.textContent = json.explain || '';
    btnTxt.textContent = '✦ Recalculate';
    _renderBadges();
  } catch {
    out.textContent = result;
  }
}

/* ================= BADGES ================= */
const BADGES = [
  { emoji:'🔥', label:'3-Day Streak', earned:()=>calcStreak()>=3 },
  { emoji:'⚡', label:'7-Day Streak', earned:()=>calcStreak()>=7 },
  { emoji:'💎', label:'30-Day Streak', earned:()=>calcStreak()>=30 },
];

function _renderBadges() {
  const container = document.getElementById('badges');
  if (!container) return;
  container.innerHTML = BADGES.map(b => {
    const ok = b.earned();
    return `<div class="badge-chip ${ok?'earned':'locked'}">
      <span>${b.emoji}</span>
      <span>${b.label}</span>
    </div>`;
  }).join('');
}

/* ================= INIT ================= */
function refreshAI() {
  _renderBadges();
}