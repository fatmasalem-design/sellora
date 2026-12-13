// ============================================================
// app.js = the "Prototype tab": what shows and what happens on click
// ============================================================
let deals = loadDeals();
let tasks = loadTasks();
let settings = loadKey("sellora-settings", START_SETTINGS);
let role = loadKey("sellora-role", "rep");
let activities = loadKey("sellora-activities-v2", START_ACTIVITIES);
let aiState = loadKey("sellora-ai", { hidden: [], added: [], emailSent: false });   // "rep" or "manager"

// ---------- Top nav: tabs depend on the role ----------
const TABS = {
  rep:     ["Overview", "Pipeline", "Activities", "Orders", "Companies"],
  manager: ["Overview", "Pipeline", "Activities", "Orders", "Companies", "Analytics", "Team"],
};
function drawNav() {
  document.querySelector(".tabs").innerHTML = TABS[role]
    .map(t => `<a class="tab" href="#${t.toLowerCase()}">${t}</a>`).join("");
  document.querySelector(".user").innerHTML = role === "rep"
    ? `<div class="avatar">AH</div><div class="caption">Ahmed Hassan · Sales Rep</div>`
    : `<div class="avatar">HF</div><div class="caption">Hany Fouad · Sales Manager</div>`;
  document.querySelectorAll(".role-btn").forEach(b => b.classList.toggle("on", b.dataset.role === role));
}
function setRole(r) {
  role = r; saveKey("sellora-role", r);
  drawNav();
  if (location.hash === "#overview" || location.hash === "") show(); else location.hash = "#overview";
}

// 520000 -> "EGP 520K",  1855000 -> "EGP 1.86M"
function money(n) {
  if (n >= 1000000) return "EGP " + (Math.round(n / 10000) / 100) + "M";
  return "EGP " + Math.round(n / 1000) + "K";
}

// ---------- Screen: 01 Pipeline ----------
function dealCard(d) {
  return `
    <a class="deal-card" href="#deal/${d.id}">
      <div class="body-bold">${d.company}</div>
      <div class="caption muted">${d.title}</div>
      <div class="card-bottom">
        <span class="card-value">${money(d.value)}</span>
        ${d.attention ? '<span class="tag tag-hot">Attention</span>' : ""}
      </div>
    </a>`;
}

function pipelineScreen() {
  const open = deals.filter(d => d.stage !== "Won" && d.stage !== "Lost");
  const openTotal = open.reduce((sum, d) => sum + d.value, 0);
  const columns = STAGES.map(stage => {
    const list = deals.filter(d => d.stage === stage);
    const total = list.reduce((sum, d) => sum + d.value, 0);
    return `
      <section class="column ${stage === "Won" ? "column-won" : ""}">
        <header class="column-head">
          <span class="col-title">${stage}</span>
          <span class="brand col-total">${money(total)}</span>
        </header>
        ${list.map(dealCard).join("")}
      </section>`;
  }).join("");
  return `
    <div>
      <h1 class="ov-title pipe-title">Pipeline</h1>
      <div class="body-regular muted">${open.length} open deals · ${money(openTotal)} in play</div>
    </div>
    <div class="board">${columns}</div>`;
}

function comingSoon(name) {
  return `<h1 class="display-h2" style="margin:0">${name}</h1><p class="muted">Coming soon.</p>`;
}

// ---------- Screen: 02 Rep Dashboard ----------
function overviewScreen() {
  const won = deals.filter(d => d.stage === "Won");
  const lost = deals.filter(d => d.stage === "Lost");
  const open = deals.filter(d => d.stage !== "Won" && d.stage !== "Lost");
  const closed = QUARTER.closedBefore + won.reduce((s, d) => s + d.value, 0);
  const pct = Math.min(100, Math.round(closed / QUARTER.target * 100));
  const wins = QUARTER.wonBefore + won.length, losses = QUARTER.lostBefore + lost.length;
  const winRate = Math.round(wins / (wins + losses) * 100);
  const overdueLeft = tasks.filter(t => t.overdue && !t.done).length;
  const findDeal = id => deals.find(d => d.id === id);

  // Needs attention: built from the real data
  const att = (title, meta, tag, tagCls, button) => `
    <div class="att-item"><div class="body-bold">${title}</div><div class="caption muted">${meta}</div>
      <div class="att-btns"><span class="att-tag ${tagCls}">${tag}</span>${button}</div></div>`;
  const attention = [];
  deals.filter(d => d.attention && d.stage !== "Won" && d.stage !== "Lost" && !d.quotation).forEach(d =>
    attention.push(att(`Stalled deal · ${d.company}`, `No next step · ${d.stage}`, "Stalled", "att-hot",
      `<a class="btn btn-secondary att-btn" href="#deal/${d.id}">Add next step</a>`)));
  deals.filter(d => d.quotation && ["Pending", "Approved", "Rejected"].includes(d.quotation.status)).forEach(d => {
    const st = d.quotation.status;
    attention.push(att(`Discount ${d.quotation.discount}% · ${d.company}`,
      st === "Pending" ? "Waiting for manager approval since yesterday" : st === "Approved" ? "Approved by Hany Fouad · ready to send" : "Rejected by Hany Fouad",
      st, st === "Pending" ? "att-hot" : st === "Approved" ? "att-good" : "att-bad",
      `<a class="btn btn-secondary att-btn" href="#quote/${d.id}">${st === "Approved" ? "Send quotation" : "View request"}</a>`));
  });
  if (!decided.reminderQ1042) attention.push(att("Quote expires in 2 days · Nile Foods", "Q-1042 · EGP 185K", "Expiring", "att-bad",
    `<button class="btn btn-secondary att-btn" onclick="sendReminder()">Send reminder</button>`));

  const taskRow = t => {
    const d = t.deal && findDeal(t.deal);
    const note = d ? [t.note, d.stage === "Won" || d.stage === "Lost" ? d.stage : "", !t.note ? `${d.stage} · ${money(d.value)}` : ""].filter(Boolean).join(" · ") : t.note;
    const right = t.done ? '<span class="att-tag att-good">Done ✓</span>'
      : t.overdue ? `<button class="btn btn-primary task-btn" onclick="toggleTask('${t.id}')">${t.button}</button>`
      : `${d ? `<span class="att-tag att-good">${d.stage}</span><a class="btn btn-secondary task-btn" href="#deal/${d.id}">Open deal</a>` : ""}`;
    return `<div class="task2 ${t.overdue && !t.done ? "task2-overdue" : ""} ${t.done ? "task2-done" : ""}">
      <span class="task2-time">${t.done && t.overdue ? "Done" : t.time}</span>
      <div class="task2-text"><div class="body-bold">${t.type} · ${t.company}</div><div class="caption muted">${note}</div></div>
      <div class="att-btns">${right}</div></div>`;
  };
  const left = tasks.filter(t => !t.done).length;

  return `
    <div><a class="tag tag-ai ai-pill" href="#ai">✦ ${AI_SUGGESTIONS.filter(x => !aiState.hidden.includes(x.id)).length} AI suggestions</a></div>
    <div class="an-head">
      <div><h1 class="ov-title">Good morning, Ahmed</h1>
        <div class="body-regular muted">${left} follow-ups today${overdueLeft ? ` · ${overdueLeft} overdue` : ""}</div></div>
      <button class="btn btn-secondary ov-drop" onclick="alertNote('The demo has Quarter data only')">This quarter ▾</button>
    </div>
    <div class="kpis">
      <section class="ov-kpi"><div class="muted">MY CLOSED REVENUE</div><div class="ov-big">${money(closed)}</div>
        <div class="ov-bar"><div style="width:${pct}%"></div></div>
        <div class="muted">${pct}% of ${money(QUARTER.target)} target</div></section>
      <section class="ov-kpi"><div class="muted">MY OPEN DEALS</div><div class="ov-big">${open.length}</div>
        <div class="muted">${money(open.reduce((s, d) => s + d.value, 0))} in pipeline</div></section>
      <section class="ov-kpi"><div class="muted">MY WIN RATE</div><div class="ov-big brand">${winRate}%</div>
        <div class="muted">${wins} won · ${losses} lost this quarter</div></section>
    </div>
    <div class="rep-row">
      <section class="ov-card">
        <div class="row-between"><span class="ov-card-title">Today</span><span class="tag tag-good">${left} tasks</span></div>
        ${tasks.map(taskRow).join("")}
      </section>
      <section class="ov-card">
        <div class="row-between"><span class="ov-card-title">Needs attention</span><span class="tag tag-hot">${attention.length}</span></div>
        ${attention.join("") || '<p class="muted" style="margin:0">All clear 🎉</p>'}
      </section>
    </div>`;
}
function sendReminder() { decided.reminderQ1042 = true; saveKey("sellora-decisions", decided); alertNote("Reminder sent to Nile Foods ✓"); show(); }
function toggleTask(id) {
  const t = tasks.find(x => x.id === id);
  t.done = true;
  saveTasks(tasks);
  if (t.button === "Log call") alertNote("Call logged ✓");
  show();
}

// ---------- Numbers for the manager screens ----------
function teamNumbers() {
  const won = deals.filter(d => d.stage === "Won"), lost = deals.filter(d => d.stage === "Lost");
  const open = deals.filter(d => d.stage !== "Won" && d.stage !== "Lost");
  const ahmedClosed = QUARTER.closedBefore + won.reduce((s, d) => s + d.value, 0);
  const ahmedOpen = open.reduce((s, d) => s + d.value, 0);
  const ahmedWeighted = open.reduce((s, d) => s + d.value * STAGE_PROBABILITY[d.stage] / 100, 0);
  const ahmedWon = QUARTER.wonBefore + won.length, ahmedLost = QUARTER.lostBefore + lost.length;
  return {
    ahmed: { closed: ahmedClosed, won: ahmedWon, lost: ahmedLost },
    closed: TEAM_OTHERS.closed + ahmedClosed,
    open: TEAM_OTHERS.open + ahmedOpen,
    weighted: TEAM_OTHERS.weighted + ahmedWeighted,
    won: TEAM_OTHERS.won + ahmedWon, lost: TEAM_OTHERS.lost + ahmedLost,
  };
}
function repRows() {
  const t = teamNumbers();
  return [
    { name: "Sara Mahmoud", closed: 510000, won: 4, lost: 4 },
    { name: "Ahmed Hassan", closed: t.ahmed.closed, won: t.ahmed.won, lost: t.ahmed.lost },
    { name: "Omar Khaled",  closed: 310000, won: 2, lost: 3 },
  ].sort((a, b) => b.closed - a.closed);
}

// ---------- Screen: 03 Manager Dashboard (matches the Figma frame) ----------
// Delta Retail's request is another rep's deal: its answer is saved here
let decided = loadKey("sellora-decisions", {});
function decideOther(key, answer) {
  decided[key] = answer; saveKey("sellora-decisions", decided);
  alertNote(answer === "Approved" ? "Approved ✓" : "Rejected. The rep will see it"); show();
}
function managerScreen() {
  const t = teamNumbers();
  const pct = Math.min(100, Math.round(t.closed / TEAM_TARGET * 100));
  const item = (title, name, meta, buttons) => `
    <div class="dec-item"><div><div><b>${title}</b> · ${name}</div><div class="caption muted">${meta}</div></div>
      <div class="dec-btns">${buttons}</div></div>`;
  const items = [];
  deals.filter(d => d.quotation && d.quotation.status === "Pending").forEach(d => items.push(item(
    "Discount request", d.company, `${d.quotation.discount}% · ${money(d.value)} · Rep: ${(d.owner || "Ahmed Hassan").split(" ")[0]}`,
    `<button class="btn btn-outline-brand" onclick="rejectDiscount('${d.id}')">Reject</button>
     <button class="btn btn-primary btn-lg" onclick="approveDiscount('${d.id}')">Approve</button>`)));
  if (!decided.deltaRetail) items.push(item("Discount request", "Delta Retail", "15% · EGP 180K · waiting 1 day",
    `<button class="btn btn-outline-brand" onclick="decideOther('deltaRetail','Rejected')">Reject</button>
     <button class="btn btn-primary btn-lg" onclick="decideOther('deltaRetail','Approved')">Approve</button>`));
  deals.filter(d => d.attention && d.stage !== "Won" && d.stage !== "Lost" && !d.quotation).forEach(d => items.push(item(
    "Needs follow-up", d.company, `${d.stage} · ${money(d.value)} · no next action`,
    `<a class="btn btn-outline-brand btn-lg" href="#deal/${d.id}">View deal</a>`)));
  // Revenue vs Target, per week (bar height = % of the weekly target)
  const weeks = [75, 94, 69, 78];
  const ov = tasks.filter(x => x.overdue && !x.done).length;
  const ahmedOpen = deals.filter(d => d.stage !== "Won" && d.stage !== "Lost").length;
  const team = [
    { name: "Ahmed H.", closed: t.ahmed.closed, open: ahmedOpen, overdue: ov, won: t.ahmed.won, lost: t.ahmed.lost },
    { name: "Sara M.",  closed: 510000, open: 5, overdue: 0, won: 4, lost: 4 },
    { name: "Omar K.",  closed: 310000, open: 7, overdue: 3, won: 2, lost: 3 },
  ];
  const big = n => "EGP " + (n / 1000000).toFixed(2) + "M";
  return `
    <div class="an-head">
      <div><h1 class="ov-title">Overview</h1><div class="body-regular muted">Q4 2026 · Oct 1 – Dec 9</div></div>
      <button class="btn btn-secondary ov-drop" onclick="alertNote('The demo has Quarter data only')">This quarter ▾</button>
    </div>
    <div class="kpis">
      <section class="ov-kpi"><div class="muted">Closed revenue</div><div class="ov-big">${big(t.closed)}</div>
        <div class="ov-bar"><div style="width:${pct}%"></div></div>
        <div class="brand">${pct}% of EGP ${(TEAM_TARGET / 1000000).toFixed(1)}M target</div></section>
      <section class="ov-kpi"><div class="muted">Open pipeline</div><div class="ov-big">${big(t.open)}</div>
        <div class="muted">${ahmedOpen + 12} open deals</div></section>
      <section class="ov-kpi"><div class="muted">Weighted forecast</div><div class="ov-big brand">${big(t.weighted)}</div>
        <div class="muted">Closed + probability-weighted</div></section>
    </div>
    <div class="ov-row">
      <section class="ov-card">
        <div class="ov-card-title">Needs your decision today <span class="tag tag-hot">${items.length}</span></div>
        ${items.join("") || '<p class="muted" style="margin:0">Nothing waiting for you 🎉</p>'}
      </section>
      <section class="ov-card">
        <div class="row-between"><span class="ov-card-title">Revenue vs Target</span>
          <span class="legend"><span><i class="dot dot-round fill-brand"></i>Actual</span><span><i class="dot dot-round fill-track"></i>Target</span></span></div>
        <div class="ov-chart">
          ${weeks.map((w, i) => `<div class="ov-week"><div class="ov-bars"><div class="fill-brand" style="height:${w}%"></div><div class="fill-track" style="height:100%"></div></div><span>Week ${i + 1}</span></div>`).join("")}
        </div>
      </section>
    </div>
    <section class="ov-card">
      <a class="ov-card-title link-plain" href="#team">Team overview</a>
      <table class="table ov-table">
        <tr><th>Rep</th><th>Closed</th><th>Open deals</th><th>Overdue follow-ups</th><th>Win rate</th></tr>
        ${team.map(r => `<tr><td>${r.name}</td><td>${money(r.closed)}</td><td>${r.open}</td>
          <td><span class="tag ${r.overdue ? "tag-hot" : "tag-good"}">${r.overdue}</span></td>
          <td>${Math.round(r.won / (r.won + r.lost) * 100)}%</td></tr>`).join("")}
      </table>
    </section>`;
}

// ---------- Screen: 11 Analytics ----------
function analyticsScreen() {
  const t = teamNumbers();
  // Lost reasons: the 12 from before + any deal you mark lost
  const reasons = { ...LOST_BEFORE };
  deals.filter(d => d.stage === "Lost").forEach(d => reasons[d.lostReason] = (reasons[d.lostReason] || 0) + 1);
  const totalLost = Object.values(reasons).reduce((a, b) => a + b, 0);
  const sorted = Object.entries(reasons).filter(r => r[1] > 0).sort((a, b) => b[1] - a[1]);
  const LABEL = { "No budget": "No budget right now", "No response": "No response from client" };
  const label = r => LABEL[r] || r;
  const winRate = Math.round(t.won / (t.won + t.lost) * 100);
  const avgDeal = t.closed / t.won;
  const forecast = t.closed + t.weighted;
  const gap = Math.max(0, TEAM_TARGET - forecast);
  const pct = n => n / TEAM_TARGET * 100;
  // Pipeline conversion: deals that reached each stage this quarter (Won = live)
  const funnel = [["Lead", 64], ["Qualified", 41], ["Proposal", 27], ["Negotiation", 18], ["Won", t.won]];
  // Months: Oct + Nov are closed months, Dec = whatever is won so far
  const months = [["Oct", 520000], ["Nov", 480000], ["Dec (so far)", t.closed - 1000000]];
  const mMax = Math.max(...months.map(m => m[1]));
  const reps = repRows().map(r => ({ ...r, cycle: { "Sara Mahmoud": 34, "Ahmed Hassan": 41, "Omar Khaled": 40 }[r.name] }));
  const short = n => n.split(" ")[0] + " " + n.split(" ")[1][0] + ".";
  const num = n => n.toLocaleString("en-US");
  const kpi = (lab, value, sub, cls = "") => `
    <section class="an-kpi"><div class="caption">${lab}</div><div class="an-big ${cls}">${value}</div><div class="caption">${sub}</div></section>`;
  return `
    <div class="an-head">
      <div><h1 class="display-h2" style="margin:0">Analytics</h1><div class="caption">Q4 2026 · Oct 1 – Dec 9 · whole team</div></div>
      <div class="an-actions">
        <div class="seg">${["Month", "Quarter", "Year"].map(p => `<button class="seg-btn ${p === "Quarter" ? "on" : ""}" onclick="${p === "Quarter" ? "" : "alertNote('The demo has Quarter data only')"}">${p}</button>`).join("")}</div>
        <button class="btn btn-secondary btn-tall" onclick="alertNote('Export is not part of the demo')">Export</button>
      </div>
    </div>
    <div class="an-kpis">
      ${kpi("Win rate", winRate + "%", `${t.won} won · ${t.lost} lost`)}
      ${kpi("Avg deal size", money(avgDeal), "Won deals only")}
      ${kpi("Avg sales cycle", "38 days", "lead to won")}
      ${kpi("Lost deals", t.lost, "This quarter", "bad")}
    </div>
    <div class="an-grid">
      <section class="an-card">
        <div><div class="title-h3">Lost reasons</div><div class="caption">${totalLost} lost deals · from the Lost reason form</div></div>
        <div class="an-rows">
          ${sorted.map(([r, n], i) => `
            <div class="lost-row"><span>${label(r)}</span>
              <div class="track"><div class="fill ${i === 0 ? "fill-bad" : "fill-gray"}" style="width:${n / totalLost * 100}%"></div></div>
              <span class="an-val">${n} · ${Math.round(n / totalLost * 100)}%</span></div>`).join("")}
        </div>
        <div class="an-insight"><b>${sorted[0][0] === "Price too high" ? "Price" : label(sorted[0][0])} is the top reason.</b> Worth reviewing the rep discount limit (${settings.repDiscountLimit}%).</div>
      </section>

      <section class="an-card">
        <div><div class="title-h3">Pipeline conversion</div><div class="caption">Deals that reached each stage this quarter</div></div>
        <div class="an-rows funnel">
          ${funnel.map(([s, n]) => `
            <div class="funnel-row ${s === "Won" ? "won" : ""}"><span>${s}</span>
              <div class="track track-tall"><div class="fill ${s === "Won" ? "fill-brand" : "fill-soft"}" style="width:${n / 64 * 100}%"></div></div>
              <span class="an-val">${n}</span></div>`).join("")}
        </div>
        <div class="caption">Biggest drop: Lead → Qualified (23 deals).</div>
      </section>

      <section class="an-card">
        <div><div class="title-h3">Q4 forecast</div><div class="caption">Won + weighted open deals vs target</div></div>
        <div class="row-between"><span><b>EGP ${(forecast / 1000000).toFixed(2)}M</b> forecast</span><span class="muted">Target <b class="ink">${(TEAM_TARGET / 1000000).toFixed(2)}M</b></span></div>
        <div class="stack">
          <div class="fill-brand" style="width:${pct(t.closed)}%"></div>
          <div class="fill-soft" style="width:${pct(Math.min(t.weighted, TEAM_TARGET - t.closed))}%"></div>
        </div>
        <div class="legend caption">
          <span><i class="dot fill-brand"></i>Won ${money(t.closed).replace("EGP ", "")}</span>
          <span><i class="dot fill-soft"></i>Weighted open ${money(t.weighted).replace("EGP ", "")}</span>
          <span><i class="dot fill-track"></i>Gap ${(gap / 1000000).toFixed(2)}M</span>
        </div>
        <div class="months">
          ${months.map(([m, v]) => `<div class="month"><b>${money(v).replace("EGP ", "")}</b><div class="month-bar" style="height:${v / mMax * 80}px"></div><span class="muted">${m}</span></div>`).join("")}
        </div>
      </section>

      <section class="an-card">
        <div><div class="title-h3">By rep</div><div class="caption">Who wins, and how fast</div></div>
        <table class="table rep-table">
          <tr><th>Rep</th><th class="num">Won (EGP)</th><th class="num">Won / Lost</th><th class="num">Win rate</th><th class="num">Avg cycle</th></tr>
          ${reps.map(r => `<tr><td class="caption-bold">${short(r.name)}</td><td class="num">${num(r.closed)}</td><td class="num">${r.won} / ${r.lost}</td>
            <td class="num">${Math.round(r.won / (r.won + r.lost) * 100)}%</td><td class="num">${r.cycle} d</td></tr>`).join("")}
          <tr class="total"><td class="caption">Team</td><td class="num">${num(t.closed)}</td><td class="num">${t.won} / ${t.lost}</td><td class="num">${winRate}%</td><td class="num">38 d</td></tr>
        </table>
      </section>
    </div>`;
}

// ---------- Screen: 12 Team & Settings ----------
function teamScreen() {
  const t = teamNumbers();
  const total = MEMBERS.reduce((s, m) => s + m.target, 0);
  const city = { "Sara Mahmoud": "Alexandria", "Omar Khaled": "Giza", "Ahmed Hassan": "Cairo" };
  const won = { "Sara Mahmoud": 510000, "Omar Khaled": 310000, "Ahmed Hassan": t.ahmed.closed };
  const short = n => n.includes(" ") && !n.endsWith(".") ? n.split(" ")[0] + " " + n.split(" ")[1][0] + "." : n;
  const av = n => n.split(" ").map(w => w[0]).join("").slice(0, 2);
  const row = (avatar, name, sub, role, target, w, limit, status, invite) => `<tr>
    <td><div class="comp-name"><span class="avatar comp-av ${invite ? "av-gray" : ""}">${avatar}</span><div><div class="ord-co">${name}</div><div class="caption muted">${sub}</div></div></div></td>
    <td class="center"><span class="status-pill ${role === "Manager" ? "att-good" : "st-muted"} role-pill">${role}</span></td>
    <td class="num">${num(target)}</td><td class="num">${w}</td><td class="num">${limit}</td>
    <td><span class="status-pill ${invite ? "att-hot" : "att-good"} st-small">${status}</span></td>
    <td class="num"><button class="dots" onclick="alertNote('Member options are not part of the demo')">⋯</button></td></tr>`;
  const toggle = (key, title, sub) => `<div class="rule"><div><div class="body-bold">${title}</div><div class="caption muted">${sub}</div></div>
    <label class="switch"><input type="checkbox" ${settings[key] ? "checked" : ""} onchange="setSetting('${key}', this.checked)"><span></span></label></div>`;
  const numRule = (key, title, sub, unit) => `<div class="rule"><div><div class="body-bold">${title}</div><div class="caption muted">${sub}</div></div>
    <label class="rule-box"><input type="number" min="0" max="365" value="${settings[key]}" onchange="setSetting('${key}', Number(this.value))">${unit}</label></div>`;
  return `
    <div class="an-head"><div><h1 class="ov-title">Team &amp; Settings</h1>
      <div class="body-regular muted">3 reps · 1 invite pending · Q4 target EGP ${(total / 1000000).toFixed(2)}M</div></div>
      <button class="btn btn-primary qa-btn" onclick="alertNote('Inviting reps is not part of the demo')">+ Invite rep</button></div>
    <div class="set-tabs">${["Team", "Sales rules", "Pipeline stages", "Company"].map((x, i) => `<button class="${i === 0 ? "on" : ""}" onclick="${i === 1 ? "document.getElementById('rules').scrollIntoView({behavior:'smooth'})" : i === 0 ? "" : "alertNote('This tab is not part of the demo')"}">${x}</button>`).join("")}</div>
    <div class="deal-cols">
      <section class="ov-card col ord-card team-card">
        <table class="table team-table">
          <tr><th>Member</th><th class="center">Role</th><th class="num">Q4 target (EGP)</th><th class="num">Won so far</th><th class="num">Discount limit</th><th>Status</th><th></th></tr>
          ${row("HF", "You", "Sales Manager", "Manager", TEAM_TARGET, num(t.closed), "Approves", "Active")}
          ${MEMBERS.map(m => m.status === "Active"
            ? row(av(m.name), short(m.name), city[m.name], "Sales rep", m.target, num(won[m.name]), settings.repDiscountLimit + "%", "Active")
            : row("NA", m.name, "nour.a@company.com", "Sales rep", m.target, "–", settings.repDiscountLimit + "%", "Invite sent", true)).join("")}
        </table>
        <div class="caption muted">Rep targets add up to the team target: ${MEMBERS.map(m => m.target / 1000000 + "M").join(" + ")} = ${(total / 1000000).toFixed(2)}M.</div>
      </section>
      <section class="ov-card deal-side" id="rules"><div class="ov-card-title">Sales rules</div>
        ${numRule("repDiscountLimit", "Rep discount limit", "Above this, the manager must approve (06 Quotation)", "%")}
        ${toggle("lostReasonRequired", "Lost reason required", "Reps must pick a reason (10 Lost reason)")}
        ${toggle("nextStepRequired", "Next step required", "Every deal and activity needs a next step (05, 09)")}
        ${numRule("inactiveDays", "Flag inactive companies after", 'Shows "No activity" on 07 Companies', "d")}
        ${numRule("followUpDays", "Follow-up after a lost deal", "Default reminder in the Lost reason form", "d")}
      </section>
    </div>`;
}
function setSetting(key, value) { settings[key] = value; saveKey("sellora-settings", settings); alertNote("Saved ✓"); show(); }

// ============ Phase 3 screens ============
const searchState = { orders: "", ordersTab: "All", companies: "", acts: "All" };
function onSearch(key, value) { searchState[key] = value; show(); const el = document.getElementById("search-" + key); if (el) { el.focus(); el.setSelectionRange(value.length, value.length); } }

// ---------- 04 Orders (matches the Figma frame) ----------
function orderStatusTag(st) {
  const cls = st.startsWith("Late") ? "att-hot" : st === "Delivered" ? "st-muted" : st === "Out for delivery" ? "att-good"
            : st === "Preparing" ? "st-warn" : "st-blue";
  return `<span class="status-pill ${cls}">${st}</span>`;
}
const ORDERS_PER_PAGE = 8;
function ordersScreen() {
  const tabs = ["All", "Confirmed", "Preparing", "Out for delivery", "Delivered", "Needs attention"];
  const inTab = (o, t) => t === "All" || (t === "Needs attention" ? o.attention : (o.group || o.status) === t);
  const q = searchState.orders.toLowerCase();
  const list = ORDERS.filter(o => inTab(o, searchState.ordersTab))
                     .filter(o => !q || (o.id + o.company + o.deal).toLowerCase().includes(q));
  const pages = Math.max(1, Math.ceil(list.length / ORDERS_PER_PAGE));
  const page = Math.min(searchState.ordersPage || 1, pages);
  const rows = list.slice((page - 1) * ORDERS_PER_PAGE, page * ORDERS_PER_PAGE);
  const info = c => COMPANIES.find(x => x.name === c) || { type: "Customer", city: "Egypt" };
  const payCls = p => p === "Paid" ? "brand" : p.startsWith("Overdue") ? "bad-text" : "";
  const go = n => `searchState.ordersPage=${n}; show()`;
  return `
    <div class="an-head"><div><h1 class="ov-title">Orders</h1>
      <div class="body-regular muted">${ORDERS.length} orders this month · ${ORDERS.filter(o => o.attention).length} need attention</div></div>
      <button class="btn btn-secondary ov-drop" onclick="alertNote('Export is not part of the demo')">Export</button></div>
    <div class="ord-bar">
      ${tabs.map(t => `<button class="ord-tab ${searchState.ordersTab === t ? "on" : ""} ${t === "Needs attention" ? "hot" : ""}"
        onclick="searchState.ordersTab='${t}'; searchState.ordersPage=1; show()">${t} <b>${ORDERS.filter(o => inTab(o, t)).length}</b></button>`).join("")}
      <label class="ord-search"><input id="search-orders" placeholder="Search order or company" value="${searchState.orders}" oninput="searchState.ordersPage=1; onSearch('orders', this.value)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg></label>
    </div>
    <section class="ov-card ord-card">
      <table class="table ord-table">
        <tr><th>Order</th><th>Company</th><th>From deal</th><th class="num">Value (EGP)</th><th>Delivery</th><th class="center">Status</th><th>Payment</th></tr>
        ${rows.map(o => `<tr class="${o.attention ? "ord-attn" : ""}">
          <td>${o.id}</td>
          <td><a class="link-plain" href="#company/${encodeURIComponent(o.company)}"><div class="ord-co">${o.company}</div><div class="caption muted">${info(o.company).type} · ${info(o.company).city}</div></a></td>
          <td>${o.deal}</td><td class="num">${num(o.value)}</td><td>${o.delivery}</td><td class="center">${orderStatusTag(o.status)}</td>
          <td class="${payCls(o.payment)}">${o.payment}</td></tr>`).join("")
          || `<tr><td colspan="7" class="muted">No orders match.</td></tr>`}
      </table>
    </section>
    <div class="row-between muted">
      <span>Showing ${list.length ? (page - 1) * ORDERS_PER_PAGE + 1 : 0}–${(page - 1) * ORDERS_PER_PAGE + rows.length} of ${list.length} orders</span>
      <span class="pager"><button ${page === 1 ? "disabled" : ""} onclick="${go(page - 1)}">‹</button>
        ${Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === page ? "on" : ""}" onclick="${go(i + 1)}">${i + 1}</button>`).join("")}
        <button ${page === pages ? "disabled" : ""} onclick="${go(page + 1)}">›</button></span>
    </div>`;
}

// ---------- 07 Companies ----------
function companyStats(name) {
  const ds = deals.filter(d => d.company === name);
  const open = ds.filter(d => d.stage !== "Won" && d.stage !== "Lost");
  const c = COMPANIES.find(x => x.name === name) || {};
  const live = ds.length > 0;
  return { open: live ? open.length : c.open || 0, pipeline: live ? open.reduce((s, d) => s + d.value, 0) : c.pipeline || 0,
           orders: ORDERS.filter(o => o.company === name).length };
}
function allCompanies() {
  const names = new Set(COMPANIES.map(c => c.name));
  const extra = deals.filter(d => !names.has(d.company)).map(d => ({ name: d.company, type: "Customer", city: "Egypt", lastActivity: "This week" }));
  return COMPANIES.concat(extra.filter((c, i, a) => a.findIndex(x => x.name === c.name) === i));
}
const COMPANIES_PER_PAGE = 12;
function companiesScreen() {
  const q = searchState.companies.toLowerCase();
  const f = searchState.compFilter || "My companies";
  const all = allCompanies();
  const pass = c => f === "Has open deal" ? companyStats(c.name).open > 0 : f === "No activity 30d+" ? c.inactive : true;
  const list = all.filter(pass).filter(c => !q || (c.name + c.type + c.city + (c.contact || "")).toLowerCase().includes(q));
  const pages = Math.max(1, Math.ceil(list.length / COMPANIES_PER_PAGE));
  const page = Math.min(searchState.compPage || 1, pages);
  const rows = list.slice((page - 1) * COMPANIES_PER_PAGE, page * COMPANIES_PER_PAGE);
  const withOpen = all.filter(c => companyStats(c.name).open > 0).length;
  const go = n => `searchState.compPage=${n}; show()`;
  const k = n => n ? Math.round(n / 1000) + "K" : "–";
  return `
    <div class="an-head"><div><h1 class="ov-title">Companies</h1>
      <div class="body-regular muted">${all.length} companies · ${withOpen} with open deals</div></div>
      <button class="btn btn-primary qa-btn" onclick="alertNote('Adding companies is not part of the demo')">+ Add company</button></div>
    <div class="ord-bar">
      <label class="ord-search comp-search"><input id="search-companies" placeholder="Search by name or city" value="${searchState.companies}" oninput="searchState.compPage=1; onSearch('companies', this.value)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg></label>
      ${["My companies", "All", "Has open deal", "No activity 30d+"].map(t => `<button class="ord-tab comp-tab ${f === t ? "on" : ""}" onclick="searchState.compFilter='${t}'; searchState.compPage=1; show()">${t}</button>`).join("")}
    </div>
    <section class="ov-card ord-card comp-card">
      <table class="table comp-table">
        <tr><th>Company</th><th>Main contact</th><th class="num">Open deals</th><th class="num">Pipeline (EGP)</th><th class="num">Last activity</th></tr>
        ${rows.map(c => { const st = companyStats(c.name); return `<tr class="clickable" onclick="location.hash='#company/${encodeURIComponent(c.name)}'">
          <td><div class="comp-name"><span class="avatar comp-av">${(w => w[0][0] + w[w.length - 1][0])(c.name.split(" "))}</span>
            <div><div class="ord-co">${c.name}</div><div class="caption muted">${c.type} · ${c.city}</div></div></div></td>
          <td>${c.contact || "–"}</td><td class="num">${st.open}</td><td class="num">${k(st.pipeline)}</td>
          <td class="num">${c.inactive ? `<span class="att-tag att-hot comp-tag">No activity ${c.lastActivity.replace(" days ago", "d")}</span>` : c.lastActivity}</td></tr>`; }).join("")
          || `<tr><td colspan="5" class="muted">No companies match.</td></tr>`}
      </table>
    </section>
    <div class="row-between muted">
      <span class="pager"><button ${page === 1 ? "disabled" : ""} onclick="${go(page - 1)}">‹</button>
        ${Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === page ? "on" : ""}" onclick="${go(i + 1)}">${i + 1}</button>`).join("")}
        <button ${page === pages ? "disabled" : ""} onclick="${go(page + 1)}">›</button></span>
      <span>Showing ${list.length ? (page - 1) * COMPANIES_PER_PAGE + 1 : 0}–${(page - 1) * COMPANIES_PER_PAGE + rows.length} of ${list.length} companies</span>
    </div>`;
}

// ---------- 08 Company profile ----------
function companyScreen(name) {
  name = decodeURIComponent(name || "");
  const c = allCompanies().find(x => x.name === name);
  if (!c) return comingSoon("Company not found");
  const ds = deals.filter(d => d.company === name);
  const past = name === "Fresh Mart" ? FRESH_MART.pastDeals : [];
  const rows = ds.map(d => ({ title: d.title, note: d.quotation ? d.quotation.id + " · discount " + d.quotation.status.toLowerCase() : d.stage === "Lost" ? "Lost reason: " + (d.lostReason || "").toLowerCase() : "", value: d.value, stage: d.stage, date: d.closeDate || "Dec 31", href: "#deal/" + d.id })).concat(past);
  const won = rows.filter(r => r.stage === "Won"), lost = rows.filter(r => r.stage === "Lost");
  const open = rows.filter(r => r.stage !== "Won" && r.stage !== "Lost");
  const st = companyStats(name);
  const winRate = won.length + lost.length ? Math.round(won.length / (won.length + lost.length) * 100) + "%" : "–";
  const pillCls = s => s === "Lost" ? "att-bad" : "att-good";
  const contacts = (ds.find(d => d.contacts) || {}).contacts || (c.contact ? [{ name: c.contact, role: "Main contact" }] : []);
  const acts = ds.flatMap(d => (d.activity || []).map(a => ({ ...a, sub: a.text.startsWith("Call") ? (a.sub || "").replace(" on the large order", "") : d.title }))).slice(0, 3);
  const initials = (w => w[0][0] + w[w.length - 1][0])(name.split(" "));
  const owner = name === "Fresh Mart" ? "" : " · Owner Ahmed H.";
  return `
    <div class="deal-header"><div>
      <div class="comp-name"><span class="avatar comp-av">${initials}</span><h1 class="ov-title">${name}</h1></div>
      <div class="body-regular muted" style="margin-top:6px">${name === "Fresh Mart" ? FRESH_MART.meta : c.type + " · " + c.city + owner}</div></div>
      <div class="row-gap"><a class="btn btn-secondary qa-btn link-plain" href="#activities">Log activity</a>
        <button class="btn btn-primary qa-btn" onclick="alertNote('Creating deals is not part of the demo')">+ New deal</button></div></div>
    <div class="kpis">
      <section class="ov-kpi"><div class="muted">WON REVENUE</div><div class="ov-big">${won.length ? money(won.reduce((s, r) => s + r.value, 0)) : "EGP 0"}</div><div class="muted">${won.length} won deals</div></section>
      <section class="ov-kpi"><div class="muted">OPEN DEALS</div><div class="ov-big">${st.open}</div>
        <div class="muted">${open.length ? money(open.reduce((s, r) => s + r.value, 0)) + " in " + open[0].stage : st.pipeline ? money(st.pipeline) + " in pipeline" : "None"}</div></section>
      <section class="ov-kpi"><div class="muted">WIN RATE</div><div class="ov-big brand">${winRate}</div><div class="muted">${won.length} of ${won.length + lost.length} closed deals</div></section>
    </div>
    <div class="deal-cols">
      <div class="col">
        <section class="ov-card"><div class="row-between"><span class="ov-card-title">Deals</span><a class="btn btn-secondary pill-btn" href="#pipeline">View all</a></div>
          <table class="table q-table co-deals"><tr><th>Deal</th><th class="center">Stage</th><th class="num">Value (EGP)</th><th>Date</th></tr>
          ${rows.map(r => `<tr ${r.href ? `class="clickable" onclick="location.hash='${r.href}'"` : ""}><td><div class="ord-co">${r.title}</div><div class="caption muted">${r.note}</div></td>
            <td class="center"><span class="status-pill ${pillCls(r.stage)}">${r.stage}</span></td><td class="num">${num(r.value)}</td><td>${r.date}</td></tr>`).join("") || '<tr><td colspan="4" class="muted">No deals in the pipeline yet.</td></tr>'}
          </table></section>
        <section class="ov-card"><div class="row-between"><span class="ov-card-title">Activity</span><a class="btn btn-secondary pill-btn" href="#activities">View all</a></div>
          ${acts.map(a => `<div class="act-row act-line"><span class="act-icon">${a.icon || "•"}</span>
            <div class="task2-text"><div class="body-bold">${a.text}</div><div class="caption muted">${a.sub || ""}</div></div><span class="caption muted">${a.date}</span></div>`).join("")
            || '<p class="muted" style="margin:0">No activity yet.</p>'}</section>
      </div>
      <div class="col deal-side">
        <section class="ov-card"><div class="row-between"><span class="ov-card-title">Contacts</span><button class="btn btn-secondary" onclick="alertNote('Adding contacts is not part of the demo')">+ Add</button></div>
          ${contacts.map(p => `<div class="contact-row"><span class="avatar">${p.name.split(" ").map(w => w[0]).join("")}</span>
            <div class="task2-text"><div class="body-bold">${p.name}</div><div class="caption muted">${p.role}</div></div>
            <button class="btn btn-secondary" onclick="alertNote('Calling ${p.name}…')">Call</button></div>`).join("") || '<p class="muted" style="margin:0">No contacts yet.</p>'}</section>
        ${name === "Fresh Mart" ? `<section class="ov-card"><div class="ov-card-title">Terms</div>
          ${FRESH_MART.terms.map(t => `<div class="info-row"><span class="muted">${t[0]}</span><b>${t[1]}</b></div>`).join("")}</section>` : ""}
      </div>
    </div>`;
}

// ---------- 09 Activities ----------
const logState = { id: null, type: "CALL" };
function activitiesScreen() {
  const types = { All: null, Calls: "CALL", Meetings: "MEET", Visits: "VISIT", Emails: "EMAIL", "Follow-ups": "F/UP" };
  const q = (searchState.actsQ || "").toLowerCase();
  const list = activities.filter(a => !types[searchState.acts] || a.type === types[searchState.acts])
                         .filter(a => !q || (a.title + a.company).toLowerCase().includes(q));
  const groups = [["Overdue", "OVERDUE"], ["Today", "Today · Wed Dec 9"], ["Tomorrow", "Tomorrow · Thu Dec 10"], ["Later", "Later this week"]];
  const doneN = DONE_EARLIER_THIS_WEEK + activities.filter(a => a.done).length;
  const todo = activities.filter(a => !a.done).length, overdue = activities.filter(a => a.group === "Overdue" && !a.done).length;
  const pct = Math.round(doneN / (doneN + todo) * 100);
  const sub = a => `${a.company}${a.extra ? " · " + a.extra : ""}${a.link ? ` · ${a.link.kind} <a class="link body-bold" href="${a.link.href}">${a.link.label}</a>` : ""}`;
  const row = (a, g) => `<div class="act2 ${g === "Overdue" && !a.done ? "act2-overdue" : ""} ${a.done ? "act2-done" : ""}">
      <button class="check ${a.done ? "on" : ""}" title="Mark done" onclick="${a.done ? "" : `startLog('${a.id}')`}">${a.done ? "✓" : ""}</button>
      <span class="act2-time">${a.time}</span><span class="type-circle">${a.type}</span>
      <div class="task2-text"><div class="act2-title">${a.title}</div><div class="caption muted act2-sub">${sub(a)}</div></div>
      <div class="att-btns">${a.done ? `<button class="btn btn-secondary task-btn" onclick="alertNote(${JSON.stringify(a.notes || "Logged ✓").replace(/"/g, "&quot;")})">View notes</button>`
        : `${g === "Overdue" ? `<button class="btn btn-secondary task-btn" onclick="rescheduleAct('${a.id}')">Reschedule</button>` : ""}<button class="btn btn-primary task-btn act-log" onclick="startLog('${a.id}')">Log</button>`}</div></div>`;
  const pending = logState.id && activities.find(a => a.id === logState.id);
  const options = allCompanies().map(c => { const d = deals.find(x => x.company === c.name && x.stage !== "Won" && x.stage !== "Lost"); return d ? `${c.name} · ${d.title}` : c.name; });
  const chosen = pending ? options.find(o => o.split(" · ")[0] === pending.company) : "Fresh Mart · Q4 restock";
  const typeBtns = [["CALL", "Call"], ["MEET", "Meeting"], ["VISIT", "Visit"], ["EMAIL", "Email"]];
  return `
    <div class="an-head"><div><h1 class="ov-title">Activities</h1>
      <div class="body-regular muted">This week · ${todo} to do · ${overdue} overdue</div></div>
      <button class="btn btn-primary qa-btn" onclick="startLog(null)">+ Log activity</button></div>
    <div class="ord-bar">
      ${Object.keys(types).map(t => `<button class="ord-tab ${(searchState.acts || "All") === t ? "on" : ""}" onclick="searchState.acts='${t}'; show()">${t} <b>${activities.filter(a => !types[t] || a.type === types[t]).length}</b></button>`).join("")}
      <label class="ord-search"><input id="search-actsQ" placeholder="Search activity or company" value="${searchState.actsQ || ""}" oninput="onSearch('actsQ', this.value)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg></label>
    </div>
    <div class="deal-cols">
      <section class="ov-card col act-list">
        ${groups.map(([g, label]) => { const items = list.filter(a => a.group === g); if (!items.length) return "";
          return `<div class="act-group ${g === "Overdue" ? "hot" : ""}">${label} <span class="count">${items.length}</span></div>${items.map(a => row(a, g)).join("")}`; }).join("")
          || '<p class="muted" style="margin:0">No activities match.</p>'}
      </section>
      <div class="col deal-side">
        <section class="ov-card"><div class="ov-card-title">Your week</div>
          <div class="week-boxes"><div><b>${doneN}</b><span>Done</span></div><div><b>${todo}</b><span>To do</span></div><div class="hot"><b>${overdue}</b><span>Overdue</span></div></div>
          <div class="ov-bar"><div style="width:${pct}%"></div></div>
          <div class="muted">${doneN} of ${doneN + todo} done this week</div></section>
        <section class="ov-card" id="log-card"><div class="ov-card-title">Log activity</div>
          ${pending ? `<div class="caption muted">Logging: <b class="ink">${pending.title}</b></div>` : ""}
          <div class="log-types">${typeBtns.map(([v, l]) => `<button class="log-type ${logState.type === v ? "on" : ""}" onclick="logState.type='${v}'; show(); document.getElementById('log-card').scrollIntoView()">${l}</button>`).join("")}</div>
          <label class="caption muted">Company · Deal</label>
          <select id="f-company" class="field">${options.map(o => `<option ${o === chosen ? "selected" : ""}>${o}</option>`).join("")}</select>
          <label class="caption muted">What happened</label>
          <textarea id="f-what" class="field" placeholder="Agreed on 12% if the manager approves."></textarea>
          <label class="caption muted">Next step ${settings.nextStepRequired ? '<i class="hot-text">(required)</i>' : "(optional)"}</label>
          <div class="row-gap"><input id="f-next" class="field" placeholder="Follow up on discount approval"><input id="f-date" class="field date-field" value="Dec 11"></div>
          <div id="f-error" class="caption bad-text"></div>
          <div class="row-gap" style="justify-content:flex-end"><button class="btn btn-secondary qa-btn" onclick="logState.id=null; show()">Cancel</button>
            <button class="btn btn-primary qa-btn" onclick="saveActivity()">Save activity</button></div>
        </section>
      </div>
    </div>`;
}
function startLog(id) {
  logState.id = id;
  const a = id && activities.find(x => x.id === id);
  if (a) logState.type = a.type === "F/UP" ? "CALL" : a.type;
  show();
  const card = document.getElementById("log-card"); card.scrollIntoView({ behavior: "smooth" });
  document.getElementById("f-what").focus();
}
function rescheduleAct(id) {
  const a = activities.find(x => x.id === id); a.group = "Tomorrow"; a.time = "10:00";
  saveKey("sellora-activities-v2", activities); alertNote("Moved to tomorrow ✓"); show();
}
function doneActivity(id) { activities.find(a => a.id === id).done = true; saveKey("sellora-activities-v2", activities); show(); }
function saveActivity() {
  const what = document.getElementById("f-what").value.trim(), next = document.getElementById("f-next").value.trim();
  const date = document.getElementById("f-date").value.trim() || "Tomorrow";
  if (!what) { document.getElementById("f-error").textContent = "Write what happened."; return; }
  if (settings.nextStepRequired && !next) { document.getElementById("f-error").textContent = "Next step is required (Team & Settings rule)."; return; }
  const company = document.getElementById("f-company").value.split(" · ")[0], type = logState.type;
  const pending = logState.id && activities.find(a => a.id === logState.id);
  if (pending) { pending.done = true; pending.notes = what; }
  else activities.unshift({ id: "a" + Date.now(), group: "Today", time: "Now", type, title: what, company, link: null, done: true, notes: what });
  if (next) activities.push({ id: "n" + Date.now(), group: "Later", time: date, type: "F/UP", title: next, company, link: null, done: false });
  saveKey("sellora-activities-v2", activities);
  const d = deals.find(x => x.company === company && x.stage !== "Won" && x.stage !== "Lost");
  if (d) { (d.activity = d.activity || []).unshift({ icon: "✓", text: { CALL: "Call", MEET: "Meeting", VISIT: "Visit", EMAIL: "Email" }[type] + " logged", sub: what, date: "Today" });
           if (next) { d.next = { title: "Next step · " + date, note: next }; d.attention = false; } d.lastActivity = "today"; saveDeals(deals); }
  logState.id = null;
  alertNote("Activity saved ✓"); show();
}

// ---------- 13 AI Next actions ----------
function aiScreen() {
  const list = AI_SUGGESTIONS.filter(s => !aiState.hidden.includes(s.id));
  const sub = { s1: 'Order <a class="link" href="#orders">O-1052</a> · EGP 54,000', s2: 'Deal <a class="link body-bold" href="#deal/d6">Q4 restock</a> · EGP 310,000', s3: "Company · no open deal" };
  const draftOpen = !aiState.hidden.includes("s1");
  return `
    <div><span class="tag tag-ai ai-pill">✦ AI suggestions</span></div>
    <div class="an-head"><div><h1 class="ov-title ai-title">Next best actions</h1>
      <div class="body-regular muted">${list.length} suggestion${list.length === 1 ? "" : "s"} for today · updated 8:00 AM</div></div>
      <button class="btn btn-secondary ov-drop" onclick="alertNote('Prepared examples built from your data: overdue payments, pending approvals, inactive companies. Not a live AI.')">How this works</button></div>
    <div class="deal-cols">
      <div class="col">
        ${list.map(s => `<section class="ov-card ai2 ${s.id === "s1" && !aiState.emailSent ? "selected" : ""}">
          <div class="row-between" style="align-items:flex-start"><div><div class="act2-title ai2-title">${s.title}</div><div class="muted">${sub[s.id]}</div></div>
            <span class="muted">${s.priority === "High" ? "High priority" : s.priority}</span></div>
          <div class="why2"><b>Why this?</b><ul>${s.why.map(w => `<li>${w}</li>`).join("")}</ul></div>
          <div class="row-gap">
            ${s.action === "draft" ? (aiState.emailSent ? '<span class="att-tag att-good">Email sent ✓</span>' : `<button class="btn btn-primary qa-btn" onclick="document.getElementById('draft').scrollIntoView({behavior:'smooth'})">Review draft</button>`)
              : aiState.added.includes(s.id) ? '<span class="att-tag att-good">Added to Activities ✓</span>'
              : `<button class="btn btn-primary qa-btn" onclick="aiAdd('${s.id}')">Add to Activities</button>`}
            <button class="btn btn-secondary qa-btn" onclick="aiHide('${s.id}')">Not now</button>
          </div></section>`).join("") || '<section class="ov-card"><p class="muted" style="margin:0">All done for today 🎉</p></section>'}
      </div>
      ${draftOpen ? `<section class="ov-card deal-side" id="draft"><div class="row-between"><span class="ov-card-title">Draft email</span><span class="tag tag-ai ai-pill">✦ Written by AI</span></div>
        <label class="caption muted">To</label><input class="field" value="Accounts · Seoudi Corner">
        <label class="caption muted">Subject</label><input class="field" value="Payment reminder: Order O-1052">
        <label class="caption muted">Message (you can edit)</label>
        <textarea id="draft-text" class="field draft-text">Hello,

A friendly reminder that payment for order O-1052 (EGP 54,000, delivered Oct 28) is now 12 days past the agreed 30-day terms.

Could you share the expected payment date?

Thank you,
Ahmed</textarea>
        <label class="caption muted">Based on</label>
        <div class="chips"><span class="chip">Order O-1052</span><span class="chip">Payment terms: 30 days</span><span class="chip">Reminder history: none</span></div>
        <div class="row-gap" style="align-items:center"><span class="muted">Was this useful?</span>
          <button class="thumb ${aiState.useful === true ? "on" : ""}" onclick="aiState.useful=true; saveAi(); alertNote('Thanks for the feedback'); show()">👍</button>
          <button class="thumb ${aiState.useful === false ? "on" : ""}" onclick="aiState.useful=false; saveAi(); alertNote('Thanks, we will improve it'); show()">👎</button></div>
        <div class="row-gap" style="justify-content:flex-end">
          ${aiState.emailSent ? '<span class="att-tag att-good">Sent ✓ · logged in Activities</span>' : `<button class="btn btn-secondary qa-btn" onclick="alertNote('This demo uses a prepared draft, so Regenerate gives the same text')">Regenerate</button>
          <button class="btn btn-primary qa-btn" onclick="aiSend()">Send email</button>`}</div>
      </section>` : ""}
    </div>`;
}
function saveAi() { saveKey("sellora-ai", aiState); }
function aiHide(id) { aiState.hidden.push(id); saveAi(); show(); }
function aiAdd(id) {
  const s = AI_SUGGESTIONS.find(x => x.id === id);
  activities.push({ id: "ai" + Date.now(), group: "Today", time: "Next", type: s.activity.type, title: s.activity.title, company: s.activity.company, link: null, done: false });
  saveKey("sellora-activities-v2", activities);
  aiState.added.push(id); saveAi(); alertNote("Added to Activities ✓"); show();
}
function aiSend() {
  aiState.emailSent = true; saveAi();
  activities.unshift({ id: "e" + Date.now(), group: "Today", time: "Now", type: "EMAIL", title: "Payment reminder sent (AI draft, reviewed)", company: "Seoudi Corner", link: { kind: "Order", label: "O-1052", href: "#orders" }, done: true, notes: "AI draft reviewed and sent." });
  saveKey("sellora-activities-v2", activities);
  alertNote("Email sent ✓ and logged in Activities"); show();
}

// ---------- Screen: 05 Deal details ----------
function dealScreen(id) {
  const d = deals.find(x => x.id === id);
  if (!d) return comingSoon("Deal not found");
  const isOpen = d.stage !== "Won" && d.stage !== "Lost";
  const at = STAGES.indexOf(d.stage);
  const steps = ["Lead", "Qualified", "Proposal", "Negotiation"].map((st, i) => {
    const cls = !isOpen ? "st-past" : i < at ? "st-past" : i === at ? "st-now" : "st-next";
    return `<div class="stage2 ${cls}">${st}</div>`;
  }).join("") + `<div class="stage2 ${d.stage === "Won" ? "st-now" : d.stage === "Lost" ? "st-lost" : "st-next"}">${isOpen ? "Won / Lost" : d.stage}</div>`;
  const prob = d.stage === "Won" ? 100 : d.stage === "Lost" ? 0 : d.probability || STAGE_PROBABILITY[d.stage];
  const owner = (d.owner || "Ahmed Hassan").split(" ");
  const qPill = st => `<span class="att-tag ${st === "Pending" ? "att-hot" : st === "Approved" ? "att-good" : st === "Rejected" ? "att-bad" : "st-muted"}">${st}</span>`;
  const nextCard = !isOpen ? `<div class="na-box na-empty"><div class="muted">This deal is ${d.stage.toLowerCase()}. No next action needed.</div></div>`
    : d.next ? `<div class="na-box"><div><div class="body-bold">${d.next.title}</div><div class="caption muted">${d.next.note}</div></div>
        <div class="att-btns"><button class="btn btn-secondary na-btn brand" onclick="rescheduleNext('${d.id}')">Reschedule</button>
        <button class="btn btn-primary na-btn" onclick="doneNext('${d.id}')">Mark done</button></div></div>`
    : `<div class="na-box na-form"><input id="next-input" class="field" placeholder="What is the next step? e.g. Call Mona to confirm the price">
        <button class="btn btn-primary na-btn" onclick="saveNext('${d.id}')">Save next step</button></div>`;
  return `
    <div class="caption muted"><a class="link-plain muted" href="#pipeline">Pipeline</a> <span class="ink">/ ${d.company} · ${d.title}</span></div>
    <div class="deal-header">
      <div>
        <h1 class="ov-title">${d.company} · ${d.title}</h1>
        <div class="caption muted deal-meta">
          <span>Value <b class="ink">${money(d.value)}</b></span><span>Close by <b class="ink">${d.closeDate || "Dec 31"}</b></span>
          <span>Owner ${owner[0]} ${owner[1][0]}.</span><span>Last activity ${d.lastActivity || "this week"}</span></div>
      </div>
      ${isOpen ? `<div class="row-gap">
        <button class="btn btn-secondary deal-lost" onclick="openLostModal('${d.id}')">Mark as lost</button>
        <button class="btn btn-primary deal-won" onclick="markWon('${d.id}')">Mark as won</button></div>` : ""}
    </div>
    <div class="stage-bar2">${steps}</div>
    <div class="deal-cols">
      <div class="col">
        <section class="ov-card"><div class="row-between"><span class="ov-card-title">Next action</span><span class="tag tag-good">Required</span></div>${nextCard}</section>
        <section class="ov-card">
          <div class="row-between"><span class="ov-card-title">Activity</span><a class="btn btn-secondary btn-small pill" href="#activities">+ Log activity</a></div>
          ${(d.activity || []).map(a => `
            <div class="act-row"><span class="act-icon">${a.icon || "•"}</span>
              <div class="task2-text"><div class="body-bold">${a.text}</div>${a.sub ? `<div class="caption muted">${a.sub}</div>` : ""}</div>
              ${a.kind === "discount" && d.quotation ? qPill(d.quotation.status) : `<span class="caption muted">${a.date}</span>`}</div>`).join("")
            || '<p class="muted" style="margin:0">No activity yet.</p>'}
        </section>
      </div>
      <div class="col deal-side">
        <section class="ov-card">
          <div class="ov-card-title">Deal info</div>
          <div class="info-row"><span class="muted">Company</span><a class="link-plain body-bold" href="#company/${encodeURIComponent(d.company)}">${d.company}</a></div>
          <div class="info-row"><span class="muted">Probability</span><b>${prob}%</b></div>
          <div class="info-row"><span class="muted">Weighted value</span><b>${money(d.value * prob / 100)}</b></div>
          <div class="info-row"><span class="muted">Created</span><b>${d.created || "Nov 2"}</b></div>
        </section>
        ${d.contacts ? `<section class="ov-card">
          <div class="row-between"><span class="ov-card-title">Contacts</span><button class="btn btn-secondary" onclick="alertNote('Adding contacts is not part of the demo')">+ Add</button></div>
          ${d.contacts.map(c => `<div class="contact-row"><span class="avatar">${c.name.split(" ").map(w => w[0]).join("")}</span>
            <div class="task2-text"><div class="body-bold">${c.name}</div><div class="caption muted">${c.role}</div></div>
            <button class="btn btn-secondary" onclick="alertNote('Calling ${c.name}…')">Call</button></div>`).join("")}
        </section>` : ""}
        ${d.quotation ? `<section class="ov-card">
          <div class="ov-card-title">Quotation</div>
          <div class="att-item"><div class="body-bold">${d.quotation.id} · ${money(d.value)}</div>
            <div class="caption muted">${d.quotation.discount}% discount · ${{ Pending: "needs manager approval", Approved: "approved, ready to send", Rejected: "rejected by manager", Draft: "draft" }[d.quotation.status] || ""}</div>
            <div class="row-between" style="margin-top:6px">${qPill(d.quotation.status)}<a class="btn btn-secondary att-btn" href="#quote/${d.id}">Open quotation</a></div></div>
        </section>` : ""}
      </div>
    </div>
    <div id="modal-root"></div>`;
}
function rescheduleNext(id) {
  const d = deals.find(x => x.id === id);
  d.next.title = d.next.title.replace("Today", "Tomorrow"); saveDeals(deals); alertNote("Moved to tomorrow ✓"); show();
}
function doneNext(id) {
  const d = deals.find(x => x.id === id);
  (d.activity = d.activity || []).unshift({ icon: "✓", text: d.next.title.split(" · ")[0] + " done", sub: d.next.note, date: "Today" });
  d.next = null; d.lastActivity = "today"; saveDeals(deals);
  alertNote("Done ✓ Now add the next step (it's required)"); show();
}
function saveNext(id) {
  const v = document.getElementById("next-input").value.trim();
  if (!v) { alertNote("Write the next step first"); return; }
  const d = deals.find(x => x.id === id);
  d.next = { title: "Next step · Tomorrow", note: v }; d.attention = false; d.lastActivity = "today";
  (d.activity = d.activity || []).unshift({ icon: "→", text: "Next step added", sub: v, date: "Today" });
  saveDeals(deals); alertNote("Saved ✓"); show();
}

// ---------- Screen: 06 Quotation ----------
const num = n => n.toLocaleString("en-US");
function quoteTag(status) {
  const cls = { Pending: "tag-hot", Approved: "tag-good", Rejected: "tag-bad", Draft: "tag-muted" }[status] || "tag-muted";
  const label = status === "Pending" ? "Waiting for approval" : status;
  return `<span class="tag ${cls}">${label}</span>`;
}
function quoteScreen(id) {
  const d = deals.find(x => x.id === id);
  if (!d || !d.quotation) return comingSoon("Quotation not found");
  const q = d.quotation;
  const subtotal = q.lines.reduce((s, l) => s + l.qty * l.price, 0);
  const discountValue = Math.round(subtotal * q.discount / 100);
  const total = subtotal - discountValue;
  const canSend = role === "rep" && (q.status === "Approved" || q.discount <= settings.repDiscountLimit);
  const owner = (d.owner || "Ahmed Hassan").split(" ");
  const pill = { Pending: ["Pending", "att-hot"], Approved: ["Approved", "att-good"], Rejected: ["Rejected", "att-bad"], Draft: ["Draft", "st-muted"] }[q.status];
  const rows = list => `<div class="qa-box ${q.status === "Approved" ? "good" : q.status === "Rejected" ? "bad" : ""}">${list.map(([k, v]) =>
    `<div class="info-row"><span class="muted">${k}</span><b>${v}</b></div>`).join("")}</div>`;
  const approval =
    q.status === "Pending" ? rows([["Requested", q.discount + "%"], [role === "rep" ? "Your limit" : "Rep limit", settings.repDiscountLimit + "%"],
                                   ["Reason", q.reason || "Large order"], ["Sent to", "Sales manager · yesterday"]])
      + (role === "manager"
        ? `<div class="row-between"><button class="btn btn-secondary qa-btn bad-text" onclick="rejectDiscount('${d.id}')">Reject</button>
           <button class="btn btn-primary qa-btn" onclick="approveDiscount('${d.id}')">Approve</button></div>`
        : `<div><button class="btn btn-secondary qa-btn" onclick="cancelDiscount('${d.id}')">Cancel request</button></div>`)
    : q.status === "Approved" ? rows([["Approved", q.discount + "%"], ["Approved by", "Hany Fouad · today"]].concat(q.managerNote ? [["Note", q.managerNote.replace("Note: ", "")]] : []))
      + (role === "rep" ? `<div class="caption muted">You can send the quotation to ${d.company} now.</div>` : "")
    : q.status === "Rejected" ? rows([["Rejected", q.discount + "%"], ["By", "Hany Fouad · today"]].concat(q.managerNote ? [["Note", q.managerNote.replace("Note: ", "")]] : []))
      + (role === "rep" ? `<div><button class="btn btn-primary qa-btn" onclick="requestDiscount('${d.id}')">Request again</button></div>` : "")
    : `<div class="caption muted">A discount above ${settings.repDiscountLimit}% needs the manager's approval.</div>`
      + (role === "rep" ? `<div><button class="btn btn-primary qa-btn" onclick="requestDiscount('${d.id}')">Request ${q.discount}% discount</button></div>` : "");
  return `
    <div class="caption muted"><a class="link-plain muted" href="#pipeline">Pipeline</a> / <a class="link-plain muted" href="#deal/${d.id}">${d.company} · ${d.title}</a> / <b class="ink">${q.id}</b></div>
    <div class="deal-header">
      <div>
        <h1 class="ov-title">Quotation ${q.id} ${quoteTag(q.status)}</h1>
        <div class="caption muted deal-meta"><span>${d.company}</span><span>Created <b class="ink">${q.created}</b></span>
          <span>Valid until <b class="ink">${q.validUntil}</b></span><span>By ${owner[0]} ${owner[1][0]}.</span></div>
      </div>
      <div class="row-gap">
        <button class="btn btn-secondary qa-btn" onclick="alertNote('PDF download is not part of the demo')">Download PDF</button>
        <button class="btn btn-primary qa-btn" ${canSend ? "" : "disabled"} onclick="sendQuote('${d.id}')">Send to client</button>
      </div>
    </div>
    <div class="deal-cols">
      <div class="col">
        <section class="ov-card">
          <div class="row-between"><span class="ov-card-title">Products</span>
            ${role === "rep" ? `<button class="btn btn-secondary" onclick="alertNote('Adding products is not part of the demo')">+ Add product</button>` : `<span class="tag tag-good">${q.lines.length}</span>`}</div>
          <table class="table q-table">
            <tr><th>Product</th><th class="num">Qty</th><th class="num">Unit Price</th><th class="num">Total</th></tr>
            ${q.lines.map(l => `<tr><td><div class="ord-co">${l.product}</div><div class="caption muted">${l.unit}</div></td>
              <td class="num">${num(l.qty)}</td><td class="num">${num(l.price)}</td><td class="num">${num(l.qty * l.price)}</td></tr>`).join("")}
          </table>
        </section>
      </div>
      <div class="col deal-side">
        <section class="ov-card">
          <div class="ov-card-title">Summary</div>
          <div class="info-row"><span class="muted">Subtotal</span><b>EGP ${num(subtotal)}</b></div>
          <div class="info-row"><span class="muted">Discount ${q.discount}%</span><span class="q-disc">– ${num(discountValue)}</span></div>
          <div class="info-row q-total"><span class="muted">Total</span><b>EGP ${num(total)}</b></div>
        </section>
        <section class="ov-card">
          <div class="row-between"><span class="ov-card-title">Discount approval</span><span class="att-tag ${pill[1]}">${pill[0]}</span></div>
          ${approval}
        </section>
      </div>
    </div>`;
}
function setQuote(id, changes, activityText) {
  const d = deals.find(x => x.id === id);
  Object.assign(d.quotation, changes);
  if (activityText) (d.activity = d.activity || []).unshift({ icon: "%", text: activityText, date: "Today" });
  saveDeals(deals);
  show();
}
function approveDiscount(id) {
  const d = deals.find(x => x.id === id);
  setQuote(id, { status: "Approved", managerNote: noteValue() }, "Hany Fouad approved discount " + d.quotation.discount + "%");
  alertNote("Approved ✓ Ahmed can send it now"); location.hash = "#overview";
}
function rejectDiscount(id) {
  const d = deals.find(x => x.id === id);
  setQuote(id, { status: "Rejected", managerNote: noteValue() }, "Hany Fouad rejected discount " + d.quotation.discount + "%");
  alertNote("Rejected. Ahmed will see your note"); location.hash = "#overview";
}
function noteValue() { const n = document.getElementById("manager-note"); return n && n.value.trim() ? "Note: " + n.value.trim() : ""; }
function requestDiscount(id) { const d = deals.find(x => x.id === id); setQuote(id, { status: "Pending" }, "Discount " + d.quotation.discount + "% requested"); }
function cancelDiscount(id)  { setQuote(id, { status: "Draft" }, "Discount request cancelled"); }
function sendQuote(id)       { const d = deals.find(x => x.id === id); setQuote(id, {}, "Quotation " + d.quotation.id + " sent to client"); alertNote("Sent to " + d.company + " ✓"); }
function alertNote(text) {
  document.querySelectorAll(".toast").forEach(t => t.remove());
  const n = document.createElement("div"); n.className = "toast"; n.textContent = text;
  document.body.appendChild(n); setTimeout(() => n.remove(), 2200);
}

// ---------- 10 Lost reason (modal) ----------
const REASON_LABEL = { "No budget": "No budget right now", "No response": "No response from client" };
function openLostModal(id) {
  const d = deals.find(x => x.id === id);
  document.getElementById("modal-root").innerHTML = `
    <div class="dim" onclick="closeModal()"></div>
    <div class="modal lost-modal">
      <div class="modal-head"><div><div class="ov-title">Mark deal as lost</div>
        <div class="muted" style="margin-top:6px">${d.company} · ${d.title} · EGP ${num(d.value)}</div></div>
        <button class="close-btn" onclick="closeModal()">✕</button></div>
      <div class="caption-bold">Why was it lost? ${settings.lostReasonRequired ? '<span class="hot-text">(required)</span>' : ""}</div>
      <div class="reasons">
        ${LOST_REASONS.map(r => `<label class="reason2"><input type="radio" name="reason" value="${r}"><i></i>${REASON_LABEL[r] || r}</label>`).join("")}
      </div>
      <div class="caption-bold">Notes</div>
      <textarea id="lost-notes" class="field" placeholder="Client asked for 15%. Our approved limit was 12%."></textarea>
      <label class="follow"><input type="checkbox" id="lost-follow" checked><i>✓</i>Remind me to follow up in ${settings.followUpDays} days</label>
      <div class="caption muted" style="margin-top:-8px">Adds a call to Activities on Mar 9. ${d.company} stays a client.</div>
      <div id="lost-error" class="caption bad-text"></div>
      <div class="modal-foot">
        <button class="btn btn-secondary qa-btn" onclick="closeModal()">Cancel</button>
        <button class="btn btn-danger qa-btn" onclick="markLost('${d.id}')">Mark as lost</button>
      </div>
    </div>`;
}
function closeModal() { document.getElementById("modal-root").innerHTML = ""; }

// ---------- Actions: these really change the data ----------
function markLost(id) {
  const picked = document.querySelector('input[name="reason"]:checked');
  if (!picked && settings.lostReasonRequired) { document.getElementById("lost-error").textContent = "Pick a reason first."; return; }
  const d = deals.find(x => x.id === id);
  d.stage = "Lost";
  d.lostReason = picked ? picked.value : "Other";
  d.attention = false;
  const note = document.getElementById("lost-notes").value.trim();
  (d.activity = d.activity || []).unshift({ icon: "✕", text: "Marked as lost", sub: (REASON_LABEL[d.lostReason] || d.lostReason) + (note ? " · " + note : ""), date: "Today" });
  if (document.getElementById("lost-follow").checked) {
    activities.push({ id: "f" + Date.now(), group: "Later", time: "Mar 9", type: "CALL", title: "Follow up after the lost deal", company: d.company, link: null, done: false });
    saveKey("sellora-activities-v2", activities);
  }
  saveDeals(deals);
  alertNote("Marked as lost" + (document.getElementById("lost-follow").checked ? " · follow-up added for Mar 9" : ""));
  location.hash = "#pipeline";
}
function markWon(id) {
  const d = deals.find(x => x.id === id);
  d.stage = "Won";
  d.attention = false;
  (d.activity = d.activity || []).unshift({ icon: "★", text: "Marked as won", sub: "By Ahmed H.", date: "Today" });
  saveDeals(deals);
  location.hash = "#pipeline";
}

// ---------- Router: which "frame" to show ----------
const SCREENS = {
  overview:   () => role === "manager" ? managerScreen() : overviewScreen(),
  analytics:  analyticsScreen,
  team:       teamScreen,
  pipeline:   pipelineScreen,
  activities: activitiesScreen,
  orders:     ordersScreen,
  companies:  companiesScreen,
};

function show() {
  const [name, id] = (location.hash.slice(1) || "overview").split("/");
  if (!TABS[role].map(t => t.toLowerCase()).concat(["deal", "quote", "company", "ai"]).includes(name)) { location.hash = "#overview"; return; }
  const html = name === "deal" ? dealScreen(id)
             : name === "company" ? companyScreen(id)
             : name === "ai" ? aiScreen()
             : name === "quote" ? quoteScreen(id)
             : (SCREENS[name] || SCREENS.overview)();
  document.querySelector(".content").innerHTML = html;
  const activeTab = (name === "deal" || name === "quote") ? "pipeline" : name === "company" ? "companies" : name === "ai" ? "overview" : name;
  document.querySelectorAll(".tab").forEach(t =>
    t.classList.toggle("active", t.getAttribute("href") === "#" + activeTab));
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", show);
drawNav();
show();
