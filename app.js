// ============================================================
// app.js = the "Prototype tab": what shows and what happens on click
// ============================================================
let deals = loadDeals();
let tasks = loadTasks();
let settings = loadKey("sellora-settings", START_SETTINGS);
let role = loadKey("sellora-role", "rep");
let activities = loadKey("sellora-activities", START_ACTIVITIES);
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
        <span class="number-mono">${money(d.value)}</span>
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
          <span class="title-h3">${stage}</span>
          <span class="number-mono brand">${money(total)}</span>
        </header>
        ${list.map(dealCard).join("")}
      </section>`;
  }).join("");
  return `
    <div>
      <h1 class="display-h2" style="margin:0">Pipeline</h1>
      <div class="caption muted">${open.length} open deals · ${money(openTotal)} in play</div>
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

  const attention = [];
  deals.filter(d => d.attention && d.stage !== "Won" && d.stage !== "Lost").forEach(d =>
    attention.push(`<a class="attn" href="#deal/${d.id}"><span class="tag tag-hot">Needs follow-up</span>
      <span class="body-bold">${d.company}</span><span class="caption muted">${d.title} · ${money(d.value)}</span></a>`));
  deals.filter(d => d.quotation && d.quotation.status === "Pending").forEach(d =>
    attention.push(`<a class="attn" href="#quote/${d.id}"><span class="tag tag-hot">Pending</span>
      <span class="body-bold">Discount ${d.quotation.discount}% · ${d.company}</span><span class="caption muted">Waiting for Hany Fouad</span></a>`));
  deals.filter(d => d.quotation && d.quotation.status === "Approved").forEach(d =>
    attention.push(`<a class="attn" href="#quote/${d.id}"><span class="tag tag-good">Approved</span>
      <span class="body-bold">Discount ${d.quotation.discount}% · ${d.company}</span><span class="caption muted">Ready to send</span></a>`));

  return `
    <div class="deal-header">
      <div>
        <h1 class="display-h2" style="margin:0">Good morning, Ahmed</h1>
        <div class="caption muted">You have ${tasks.filter(t => !t.done).length} tasks left today${overdueLeft ? ` · ${overdueLeft} overdue` : ""}</div>
      </div>
      <a class="tag tag-ai" style="text-decoration:none" href="#ai">✦ ${AI_SUGGESTIONS.filter(x => !aiState.hidden.includes(x.id)).length} AI suggestions</a>
    </div>
    <div class="kpis">
      <section class="panel">
        <div class="caption muted">CLOSED THIS QUARTER</div>
        <div class="number-big">${money(closed)}</div>
        <div class="bar"><div class="bar-fill" style="width:${pct}%"></div></div>
        <div class="caption muted">${pct}% of ${money(QUARTER.target)} target</div>
      </section>
      <section class="panel">
        <div class="caption muted">OPEN DEALS</div>
        <div class="number-big">${open.length}</div>
        <div class="caption muted">${money(open.reduce((s, d) => s + d.value, 0))} in play</div>
      </section>
      <section class="panel">
        <div class="caption muted">WIN RATE</div>
        <div class="number-big brand">${winRate}%</div>
        <div class="caption muted">${wins} won of ${wins + losses} closed</div>
      </section>
    </div>
    <div class="two-cols">
      <div class="col">
        <section class="panel">
          <div class="title-h3">Today</div>
          ${tasks.map(t => `
            <div class="task ${t.overdue && !t.done ? "task-overdue" : ""} ${t.done ? "task-done" : ""}">
              <span class="task-time number-mono">${t.time}</span>
              <span class="task-text">${t.text}</span>
              ${t.done ? '<span class="tag tag-good">Done</span>'
                       : `<button class="btn btn-small ${t.overdue ? "btn-primary" : "btn-secondary"}" onclick="toggleTask('${t.id}')">Mark done</button>`}
            </div>`).join("")}
        </section>
      </div>
      <div class="col col-side">
        <section class="panel">
          <div class="title-h3">Needs attention</div>
          ${attention.join("") || '<p class="muted">All clear 🎉</p>'}
        </section>
      </div>
    </div>`;
}
function toggleTask(id) {
  const t = tasks.find(x => x.id === id);
  t.done = true;
  saveTasks(tasks);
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

// ---------- Screen: 03 Manager Dashboard ----------
function managerScreen() {
  const t = teamNumbers();
  const pct = Math.min(100, Math.round(t.closed / TEAM_TARGET * 100));
  const pending = deals.filter(d => d.quotation && d.quotation.status === "Pending");
  const decisions = pending.map(d => `
    <div class="decision">
      <div><span class="tag tag-hot">Discount request</span>
        <div class="body-bold">${d.quotation.discount}% · ${d.company} · ${money(d.value)}</div>
        <div class="caption muted">Rep: ${d.owner || "Ahmed Hassan"} · limit ${settings.repDiscountLimit}%</div></div>
      <a class="btn btn-secondary btn-small" style="text-decoration:none" href="#quote/${d.id}">Review</a>
    </div>`).join("");
  return `
    <div><h1 class="display-h2" style="margin:0">Good morning, Hany</h1>
      <div class="caption muted">${pending.length ? pending.length + " decision" + (pending.length > 1 ? "s" : "") + " waiting for you" : "No decisions waiting"}</div></div>
    <div class="kpis">
      <section class="panel"><div class="caption muted">TEAM CLOSED · Q4</div><div class="number-big">${money(t.closed)}</div>
        <div class="bar"><div class="bar-fill" style="width:${pct}%"></div></div>
        <div class="caption muted">${pct}% of ${money(TEAM_TARGET)} target</div></section>
      <section class="panel"><div class="caption muted">OPEN PIPELINE</div><div class="number-big">${money(t.open)}</div>
        <div class="caption muted">All reps</div></section>
      <section class="panel"><div class="caption muted">WEIGHTED</div><div class="number-big brand">${money(t.weighted)}</div>
        <div class="caption muted">Value × chance of closing</div></section>
    </div>
    <div class="two-cols">
      <div class="col">
        <section class="panel"><div class="title-h3">Decisions</div>
          ${decisions || '<p class="muted" style="margin:0">Nothing to approve 🎉</p>'}</section>
      </div>
      <div class="col col-side">
        <section class="panel"><div class="row-between"><span class="title-h3">Team</span><a class="link caption" href="#team">View all</a></div>
          ${repRows().map(r => `<div class="list-row"><span>${r.name}</span><span class="number-mono">${money(r.closed)}</span></div>`).join("")}
        </section>
      </div>
    </div>`;
}

// ---------- Screen: 11 Analytics ----------
function analyticsScreen() {
  const t = teamNumbers();
  const reasons = { ...LOST_BEFORE };
  deals.filter(d => d.stage === "Lost").forEach(d => reasons[d.lostReason] = (reasons[d.lostReason] || 0) + 1);
  const totalLost = Object.values(reasons).reduce((a, b) => a + b, 0);
  const max = Math.max(...Object.values(reasons));
  const top = Object.entries(reasons).sort((a, b) => b[1] - a[1])[0];
  const winRate = Math.round(t.won / (t.won + t.lost) * 100);
  const forecast = t.closed + t.weighted;
  return `
    <div><h1 class="display-h2" style="margin:0">Analytics</h1><div class="caption muted">Q4 · whole team</div></div>
    <div class="kpis kpis-4">
      <section class="panel"><div class="caption muted">WIN RATE</div><div class="number-big brand">${winRate}%</div><div class="caption muted">${t.won} won · ${t.lost} lost</div></section>
      <section class="panel"><div class="caption muted">LOST DEALS</div><div class="number-big" style="color:var(--color-status-bad)">${t.lost}</div><div class="caption muted">This quarter</div></section>
      <section class="panel"><div class="caption muted">Q4 FORECAST</div><div class="number-big">${money(forecast)}</div><div class="caption muted">Closed + weighted · target ${money(TEAM_TARGET)}</div></section>
    </div>
    <div class="two-cols">
      <div class="col">
        <section class="panel"><div class="title-h3">Why we lose deals</div>
          ${Object.entries(reasons).filter(r => r[1] > 0).sort((a, b) => b[1] - a[1]).map(([r, n]) => `
            <div class="bar-row"><span class="bar-label">${r}</span>
              <div class="bar bar-thick"><div class="bar-fill ${r === top[0] ? "bar-bad" : "bar-muted"}" style="width:${n / max * 100}%"></div></div>
              <span class="number-mono">${n} · ${Math.round(n / totalLost * 100)}%</span></div>`).join("")}
          <div class="insight">💡 "${top[0]}" is the top reason (${Math.round(top[1] / totalLost * 100)}%). Check the discount rules in Team &amp; Settings.</div>
        </section>
      </div>
      <div class="col col-side">
        <section class="panel"><div class="row-between"><span class="title-h3">By rep</span><a class="link caption" href="#team">Team</a></div>
          ${repRows().map(r => `<div class="list-row"><span>${r.name}</span>
            <span class="caption muted">${r.won} won / ${r.lost} lost · ${Math.round(r.won / (r.won + r.lost) * 100)}%</span>
            <span class="number-mono">${money(r.closed)}</span></div>`).join("")}
        </section>
      </div>
    </div>`;
}

// ---------- Screen: 12 Team & Settings ----------
function teamScreen() {
  const total = MEMBERS.reduce((s, m) => s + m.target, 0);
  const toggle = (key, label) => `<div class="list-row"><span>${label}</span>
    <label class="switch"><input type="checkbox" ${settings[key] ? "checked" : ""} onchange="setSetting('${key}', this.checked)"><span></span></label></div>`;
  return `
    <div><h1 class="display-h2" style="margin:0">Team &amp; Settings</h1><div class="caption muted">Changes here change the app for everyone</div></div>
    <div class="two-cols">
      <div class="col">
        <section class="panel"><div class="title-h3">Team · Q4 targets</div>
          <table class="table"><tr><th>Name</th><th>Role</th><th>Status</th><th class="num">Q4 target</th></tr>
            ${MEMBERS.map(m => `<tr><td class="body-bold">${m.name}</td><td>${m.role}</td>
              <td>${m.status === "Active" ? '<span class="tag tag-good">Active</span>' : '<span class="tag tag-hot">Invite sent</span>'}</td>
              <td class="num number-mono">${money(m.target)}</td></tr>`).join("")}
            <tr><td class="body-bold">Total</td><td></td><td></td><td class="num number-mono body-bold">${money(total)}</td></tr>
          </table></section>
      </div>
      <div class="col col-side">
        <section class="panel"><div class="title-h3">Sales rules</div>
          <div class="list-row"><span>Rep discount limit</span>
            <span><input class="num-input" type="number" min="0" max="30" value="${settings.repDiscountLimit}" onchange="setSetting('repDiscountLimit', Number(this.value))"> %</span></div>
          ${toggle("lostReasonRequired", "Lost reason required")}
          ${toggle("nextStepRequired", "Next step required")}
          <div class="list-row"><span>Inactive after</span><span class="number-mono">${settings.inactiveDays} days</span></div>
          <div class="list-row"><span>Follow-up lost deals after</span><span class="number-mono">${settings.followUpDays} days</span></div>
          <div class="caption muted">Try it: set the limit to 12% and Fresh Mart's quotation can be sent without approval.</div>
        </section>
      </div>
    </div>`;
}
function setSetting(key, value) { settings[key] = value; saveKey("sellora-settings", settings); alertNote("Saved ✓"); }

// ============ Phase 3 screens ============
const searchState = { orders: "", ordersTab: "All", companies: "", acts: "All" };
function onSearch(key, value) { searchState[key] = value; show(); const el = document.getElementById("search-" + key); if (el) { el.focus(); el.setSelectionRange(value.length, value.length); } }

// ---------- 04 Orders ----------
function orderStatusTag(st) {
  const cls = st.startsWith("Late") ? "tag-hot" : st === "Delivered" ? "tag-muted" : st === "Out for delivery" ? "tag-good"
            : st === "Preparing" ? "tag-warn" : "tag-blue";
  return `<span class="tag ${cls}">${st}</span>`;
}
function ordersScreen() {
  const tabs = ["All", "Confirmed", "Preparing", "Out for delivery", "Delivered", "Needs attention"];
  const inTab = (o, t) => t === "All" || (t === "Needs attention" ? o.attention : o.status === t);
  const q = searchState.orders.toLowerCase();
  const list = ORDERS.filter(o => inTab(o, searchState.ordersTab))
                     .filter(o => !q || (o.id + o.company + o.deal).toLowerCase().includes(q));
  return `
    <div class="deal-header"><div><h1 class="display-h2" style="margin:0">Orders</h1>
      <div class="caption muted">${ORDERS.length} orders · ${ORDERS.filter(o => o.attention).length} need attention</div></div></div>
    <div class="chips">${tabs.map(t => `<button class="chip ${searchState.ordersTab === t ? "on" : ""} ${t === "Needs attention" ? "chip-hot" : ""}"
        onclick="searchState.ordersTab='${t}'; show()">${t} <b>${ORDERS.filter(o => inTab(o, t)).length}</b></button>`).join("")}</div>
    <section class="panel">
      <input id="search-orders" class="search" placeholder="Search order or company" value="${searchState.orders}" oninput="onSearch('orders', this.value)">
      <table class="table">
        <tr><th>Order</th><th>Company</th><th>From deal</th><th class="num">Value (EGP)</th><th>Delivery</th><th>Status</th><th>Payment</th></tr>
        ${list.map(o => `<tr class="${o.attention ? "row-attn" : ""}">
          <td class="number-mono">${o.id}</td><td><a class="link body-bold" href="#company/${encodeURIComponent(o.company)}">${o.company}</a></td>
          <td>${o.deal}</td><td class="num number-mono">${num(o.value)}</td><td>${o.delivery}</td><td>${orderStatusTag(o.status)}</td>
          <td style="${o.payment.startsWith("Overdue") ? "color:var(--color-status-bad);font-weight:600" : ""}">${o.payment}</td></tr>`).join("")
          || `<tr><td colspan="7" class="muted">No orders match.</td></tr>`}
      </table>
    </section>`;
}

// ---------- 07 Companies ----------
function companyStats(name) {
  const ds = deals.filter(d => d.company === name);
  const open = ds.filter(d => d.stage !== "Won" && d.stage !== "Lost");
  return { open: open.length, pipeline: open.reduce((s, d) => s + d.value, 0), orders: ORDERS.filter(o => o.company === name).length };
}
function allCompanies() {
  const names = new Set(COMPANIES.map(c => c.name));
  const extra = deals.filter(d => !names.has(d.company)).map(d => ({ name: d.company, type: "Customer", city: "Egypt", lastActivity: "This week" }));
  return COMPANIES.concat(extra.filter((c, i, a) => a.findIndex(x => x.name === c.name) === i));
}
function companiesScreen() {
  const q = searchState.companies.toLowerCase();
  const all = allCompanies();
  const list = all.filter(c => !q || (c.name + c.type + c.city).toLowerCase().includes(q));
  const withOpen = all.filter(c => companyStats(c.name).open > 0).length;
  return `
    <div><h1 class="display-h2" style="margin:0">Companies</h1>
      <div class="caption muted">${all.length} companies · ${withOpen} with open deals</div></div>
    <section class="panel">
      <input id="search-companies" class="search" placeholder="Search by name or city" value="${searchState.companies}" oninput="onSearch('companies', this.value)">
      <table class="table">
        <tr><th>Company</th><th>Type · City</th><th class="num">Open pipeline</th><th class="num">Orders</th><th>Last activity</th></tr>
        ${list.map(c => { const st = companyStats(c.name); return `<tr class="clickable" onclick="location.hash='#company/${encodeURIComponent(c.name)}'">
          <td><span class="avatar avatar-sm">${c.name.split(" ").map(w => w[0]).join("").slice(0, 2)}</span> <span class="body-bold">${c.name}</span></td>
          <td class="muted">${c.type} · ${c.city}</td>
          <td class="num number-mono">${st.pipeline ? money(st.pipeline) : "—"}</td>
          <td class="num number-mono">${st.orders || "—"}</td>
          <td>${c.inactive ? `<span class="tag tag-hot">No activity ${c.lastActivity.replace(" ago", "")}</span>` : c.lastActivity}</td></tr>`; }).join("")
          || `<tr><td colspan="5" class="muted">No companies match.</td></tr>`}
      </table>
    </section>`;
}

// ---------- 08 Company profile ----------
function companyScreen(name) {
  name = decodeURIComponent(name || "");
  const c = allCompanies().find(x => x.name === name);
  if (!c) return comingSoon("Company not found");
  const ds = deals.filter(d => d.company === name);
  const past = name === "Fresh Mart" ? FRESH_MART.pastDeals : [];
  const rows = ds.map(d => ({ title: d.title, note: d.quotation ? d.quotation.id + " · discount " + d.quotation.status.toLowerCase() : "", value: d.value, stage: d.stage, date: d.closeDate || "—", href: "#deal/" + d.id })).concat(past);
  const won = rows.filter(r => r.stage === "Won"), lost = rows.filter(r => r.stage === "Lost");
  const open = rows.filter(r => r.stage !== "Won" && r.stage !== "Lost");
  const winRate = won.length + lost.length ? Math.round(won.length / (won.length + lost.length) * 100) + "%" : "—";
  const stageTag = st => st === "Won" ? '<span class="tag tag-good">Won</span>' : st === "Lost" ? '<span class="tag tag-bad">Lost</span>' : `<span class="tag tag-good">${st}</span>`;
  const contacts = (ds.find(d => d.contacts) || {}).contacts || [];
  const acts = activities.filter(a => a.company === name).slice(0, 4);
  return `
    <div class="caption muted"><a class="link" href="#companies">Companies</a> / ${name}</div>
    <div class="deal-header"><div><h1 class="display-h2" style="margin:0">${name}</h1>
      <div class="caption muted">${name === "Fresh Mart" ? FRESH_MART.meta : c.type + " · " + c.city}</div></div>
      <div class="row-gap"><button class="btn btn-secondary" onclick="location.hash='#activities'">Log activity</button></div></div>
    <div class="kpis">
      <section class="panel"><div class="caption muted">WON REVENUE</div><div class="number-big">${money(won.reduce((s, r) => s + r.value, 0))}</div><div class="caption muted">${won.length} won deals</div></section>
      <section class="panel"><div class="caption muted">OPEN DEALS</div><div class="number-big">${open.length}</div><div class="caption muted">${open.length ? money(open.reduce((s, r) => s + r.value, 0)) + " in progress" : "None"}</div></section>
      <section class="panel"><div class="caption muted">WIN RATE</div><div class="number-big brand">${winRate}</div><div class="caption muted">${won.length} of ${won.length + lost.length} closed deals</div></section>
    </div>
    <div class="two-cols">
      <div class="col">
        <section class="panel"><div class="title-h3">Deals</div>
          <table class="table"><tr><th>Deal</th><th>Stage</th><th class="num">Value (EGP)</th><th>Date</th></tr>
          ${rows.map(r => `<tr ${r.href ? `class="clickable" onclick="location.hash='${r.href}'"` : ""}><td><div class="body-bold">${r.title}</div><div class="caption muted">${r.note}</div></td>
            <td>${stageTag(r.stage)}</td><td class="num number-mono">${num(r.value)}</td><td>${r.date}</td></tr>`).join("") || '<tr><td colspan="4" class="muted">No deals yet.</td></tr>'}
          </table></section>
        <section class="panel"><div class="title-h3">Activity</div>
          ${acts.map(a => `<div class="list-row"><span>${a.title}</span><span class="caption muted">${a.time}</span></div>`).join("") || '<p class="muted" style="margin:0">No activity yet.</p>'}</section>
      </div>
      <div class="col col-side">
        <section class="panel"><div class="title-h3">Contacts</div>
          ${contacts.map(p => `<div class="list-row"><span class="body-bold">${p.name}</span><span class="caption muted">${p.role}</span></div>`).join("") || '<p class="muted" style="margin:0">No contacts yet.</p>'}</section>
        ${name === "Fresh Mart" ? `<section class="panel"><div class="title-h3">Terms</div>
          ${FRESH_MART.terms.map(t => `<div class="list-row"><span class="muted">${t[0]}</span><span class="body-bold">${t[1]}</span></div>`).join("")}</section>` : ""}
      </div>
    </div>`;
}

// ---------- 09 Activities ----------
function activitiesScreen() {
  const types = { All: null, Calls: "CALL", Meetings: "MEET", Visits: "VISIT", Emails: "EMAIL", "Follow-ups": "F/UP" };
  const list = activities.filter(a => !types[searchState.acts] || a.type === types[searchState.acts]);
  const groups = ["Overdue", "Today", "Tomorrow", "Later"];
  const done = activities.filter(a => a.done).length, overdue = activities.filter(a => a.group === "Overdue" && !a.done).length;
  return `
    <div><h1 class="display-h2" style="margin:0">Activities</h1>
      <div class="caption muted">This week · ${activities.length - done} to do · ${overdue} overdue</div></div>
    <div class="chips">${Object.keys(types).map(t => `<button class="chip ${searchState.acts === t ? "on" : ""}" onclick="searchState.acts='${t}'; show()">${t} <b>${activities.filter(a => !types[t] || a.type === types[t]).length}</b></button>`).join("")}</div>
    <div class="two-cols">
      <div class="col">
        ${groups.map(g => { const items = list.filter(a => a.group === g); if (!items.length) return "";
          return `<section class="panel"><div class="title-h3" ${g === "Overdue" ? 'style="color:var(--color-accent-hot)"' : ""}>${g} <span class="caption muted">${items.length}</span></div>
          ${items.map(a => `<div class="task ${g === "Overdue" && !a.done ? "task-overdue" : ""} ${a.done ? "task-done" : ""}">
            <span class="task-time number-mono">${a.time}</span><span class="type-dot">${a.type}</span>
            <span class="task-text"><span class="body-bold">${a.title}</span><br><span class="caption muted">${a.company}${a.link ? ` · <a class="link" href="${a.link.href}">${a.link.label}</a>` : ""}</span></span>
            ${a.done ? '<span class="tag tag-good">Done</span>' : `<button class="btn btn-small btn-secondary" onclick="doneActivity('${a.id}')">Log</button>`}
          </div>`).join("")}</section>`; }).join("")}
      </div>
      <div class="col col-side">
        <section class="panel"><div class="title-h3">Your week</div>
          <div class="kpi-mini"><div><b class="number-big">${done}</b><br><span class="caption muted">Done</span></div>
            <div><b class="number-big">${activities.length - done}</b><br><span class="caption muted">To do</span></div>
            <div><b class="number-big" style="color:var(--color-accent-hot)">${overdue}</b><br><span class="caption muted">Overdue</span></div></div></section>
        <section class="panel"><div class="title-h3">Log activity</div>
          <select id="f-type" class="field"><option>CALL</option><option>MEET</option><option>VISIT</option><option>EMAIL</option></select>
          <select id="f-company" class="field">${allCompanies().map(c => `<option>${c.name}</option>`).join("")}</select>
          <input id="f-what" class="field" placeholder="What happened">
          <input id="f-next" class="field" placeholder="Next step ${settings.nextStepRequired ? "(required)" : "(optional)"}">
          <div id="f-error" class="caption" style="color:var(--color-status-bad)"></div>
          <button class="btn btn-primary" onclick="saveActivity()">Save activity</button>
        </section>
      </div>
    </div>`;
}
function doneActivity(id) { activities.find(a => a.id === id).done = true; saveKey("sellora-activities", activities); show(); }
function saveActivity() {
  const what = document.getElementById("f-what").value.trim(), next = document.getElementById("f-next").value.trim();
  if (!what) { document.getElementById("f-error").textContent = "Write what happened."; return; }
  if (settings.nextStepRequired && !next) { document.getElementById("f-error").textContent = "Next step is required (Team & Settings rule)."; return; }
  const company = document.getElementById("f-company").value, type = document.getElementById("f-type").value;
  activities.unshift({ id: "a" + Date.now(), group: "Today", time: "Now", type, title: what, company, link: null, done: true });
  if (next) activities.push({ id: "n" + Date.now(), group: "Tomorrow", time: "Tmrw", type: "F/UP", title: next, company, link: null, done: false });
  saveKey("sellora-activities", activities);
  const d = deals.find(x => x.company === company && x.stage !== "Won" && x.stage !== "Lost");
  if (d) { (d.activity = d.activity || []).unshift({ text: type + " · " + what, date: "Today" }); saveDeals(deals); }
  alertNote("Activity saved ✓"); show();
}

// ---------- 13 AI Next actions ----------
function aiScreen() {
  const list = AI_SUGGESTIONS.filter(s => !aiState.hidden.includes(s.id));
  return `
    <div class="deal-header"><div><span class="tag tag-ai">✦ AI suggestions</span>
      <h1 class="display-h2" style="margin:4px 0 0">Next best actions</h1>
      <div class="caption muted">${list.length} suggestions for today · prepared examples, not a live AI</div></div></div>
    <div class="two-cols">
      <div class="col">
        ${list.map(s => `<section class="panel ai-card">
          <div class="row-between"><span class="title-h3">${s.title}</span><span class="tag ${s.priority === "High" ? "tag-bad" : "tag-hot"}">${s.priority}${s.priority === "High" ? " priority" : ""}</span></div>
          <div class="caption muted">${s.sub}</div>
          <div class="why"><b>Why this?</b><ul>${s.why.map(w => `<li>${w}</li>`).join("")}</ul></div>
          <div class="row-gap">
            ${s.action === "draft" ? (aiState.emailSent ? '<span class="tag tag-good">Email sent ✓</span>' : `<button class="btn btn-primary btn-small" onclick="document.getElementById('draft').scrollIntoView({behavior:'smooth'})">Review draft</button>`)
              : aiState.added.includes(s.id) ? '<span class="tag tag-good">Added to Activities ✓</span>'
              : `<button class="btn btn-primary btn-small" onclick="aiAdd('${s.id}')">Add to Activities</button>`}
            <button class="btn btn-secondary btn-small" onclick="aiHide('${s.id}')">Not now</button>
          </div></section>`).join("") || '<section class="panel"><p class="muted" style="margin:0">All done for today 🎉</p></section>'}
      </div>
      <div class="col col-side">
        <section class="panel" id="draft"><div class="row-between"><span class="title-h3">Draft email</span><span class="tag tag-ai">✦ Written by AI</span></div>
          <div class="caption muted">To: Accounts · Seoudi Corner</div>
          <div class="caption muted">Subject: Payment reminder: Order O-1052</div>
          <textarea id="draft-text" style="min-height:190px">Hello,

A friendly reminder that payment for order O-1052 (EGP 54,000, delivered Oct 28) is now 12 days past the agreed 30-day terms.

Could you share the expected payment date?

Thank you,
Ahmed</textarea>
          <div class="chips"><span class="chip">Order O-1052</span><span class="chip">Payment terms: 30 days</span><span class="chip">Reminder history: none</span></div>
          ${aiState.emailSent ? '<span class="tag tag-good">Sent ✓</span>' : `<button class="btn btn-primary" onclick="aiSend()">Send email</button>`}
        </section>
      </div>
    </div>`;
}
function saveAi() { saveKey("sellora-ai", aiState); }
function aiHide(id) { aiState.hidden.push(id); saveAi(); show(); }
function aiAdd(id) {
  const s = AI_SUGGESTIONS.find(x => x.id === id);
  activities.push({ id: "ai" + Date.now(), group: "Today", time: "Next", type: s.activity.type, title: s.activity.title, company: s.activity.company, link: null, done: false });
  saveKey("sellora-activities", activities);
  aiState.added.push(id); saveAi(); alertNote("Added to Activities ✓"); show();
}
function aiSend() {
  aiState.emailSent = true; saveAi();
  activities.unshift({ id: "e" + Date.now(), group: "Today", time: "Now", type: "EMAIL", title: "Payment reminder sent (AI draft, reviewed)", company: "Seoudi Corner", link: { label: "Order O-1052", href: "#orders" }, done: true });
  saveKey("sellora-activities", activities);
  alertNote("Email sent ✓ and logged in Activities"); show();
}

// ---------- Screen: 05 Deal details ----------
function dealScreen(id) {
  const d = deals.find(x => x.id === id);
  if (!d) return comingSoon("Deal not found");
  const stageIndex = STAGES.indexOf(d.stage);
  const stageBar = STAGES.map((st, i) => `
    <div class="stage ${d.stage === "Lost" ? "" : (i <= stageIndex ? "stage-done" : "")}">${st}</div>`).join("");
  const isOpen = d.stage !== "Won" && d.stage !== "Lost";
  const statusTag = d.stage === "Lost" ? `<span class="tag tag-bad">Lost · ${d.lostReason}</span>`
                  : d.stage === "Won"  ? `<span class="tag tag-good">Won</span>`
                  : `<span class="tag tag-good">${d.stage}</span>`;
  const prob = d.probability || 50;
  return `
    <div class="caption muted"><a class="link" href="#pipeline">Pipeline</a> / ${d.company} · ${d.title}</div>
    <div class="deal-header">
      <div>
        <h1 class="display-h2" style="margin:0">${d.title} ${statusTag}</h1>
        <div class="muted"><a class="link" href="#company/${encodeURIComponent(d.company)}">${d.company}</a> · ${money(d.value)}</div>
      </div>
      ${isOpen ? `<div class="row-gap">
        <button class="btn btn-secondary" onclick="openLostModal('${d.id}')">Mark lost</button>
        <button class="btn btn-primary" onclick="markWon('${d.id}')">Mark won</button>
      </div>` : ""}
    </div>
    <div class="stage-bar">${stageBar}</div>
    <div class="two-cols">
      <div class="col">
        <section class="panel">
          <div class="title-h3">Next action</div>
          <div class="next-action">${d.nextAction || "Plan the next step for this deal"}</div>
        </section>
        <section class="panel">
          <div class="title-h3">Activity</div>
          ${(d.activity || []).map(a => `
            <div class="list-row"><span>${a.text}</span><span class="caption muted">${a.date}</span></div>`).join("")
            || '<p class="muted">No activity yet.</p>'}
        </section>
      </div>
      <div class="col col-side">
        <section class="panel">
          <div class="title-h3">Deal info</div>
          <div class="list-row"><span class="muted">Value</span><span class="number-mono">${money(d.value)}</span></div>
          <div class="list-row"><span class="muted">Probability</span><span class="number-mono">${prob}%</span></div>
          <div class="list-row"><span class="muted">Weighted</span><span class="number-mono brand">${money(d.value * prob / 100)}</span></div>
          <div class="list-row"><span class="muted">Owner</span><span>${d.owner || "Ahmed Hassan"}</span></div>
        </section>
        ${d.contacts ? `<section class="panel">
          <div class="title-h3">Contacts</div>
          ${d.contacts.map(c => `<div class="list-row"><span class="body-bold">${c.name}</span><span class="caption muted">${c.role}</span></div>`).join("")}
        </section>` : ""}
        ${d.quotation ? `<section class="panel">
          <div class="title-h3">Quotation</div>
          <div class="list-row"><span class="number-mono">${d.quotation.id}</span>${quoteTag(d.quotation.status)}</div>
          <a class="btn btn-secondary" style="text-align:center;text-decoration:none" href="#quote/${d.id}">Open quotation</a>
        </section>` : ""}
      </div>
    </div>
    <div id="modal-root"></div>`;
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
  const approvalCard =
    (q.status === "Pending" && role === "manager") ? `
      <div class="list-row"><span class="muted">Requested</span><span class="number-mono">${q.discount}%</span></div>
      <div class="list-row"><span class="muted">Rep limit</span><span class="number-mono">${settings.repDiscountLimit}%</span></div>
      <div class="list-row"><span class="muted">Requested by</span><span>${d.owner || "Ahmed Hassan"}</span></div>
      <textarea id="manager-note" placeholder="Note to the rep (optional)"></textarea>
      <div class="row-gap"><button class="btn btn-secondary" style="flex:1" onclick="rejectDiscount('${d.id}')">Reject</button>
        <button class="btn btn-primary" style="flex:1" onclick="approveDiscount('${d.id}')">Approve</button></div>`
  : q.status === "Pending" ? `
      <div class="list-row"><span class="muted">Requested</span><span class="number-mono">${q.discount}%</span></div>
      <div class="list-row"><span class="muted">Your limit</span><span class="number-mono">${settings.repDiscountLimit}%</span></div>
      <div class="list-row"><span class="muted">Sent to</span><span>Hany Fouad · Sales Manager</span></div>
      <button class="btn btn-secondary" onclick="cancelDiscount('${d.id}')">Cancel request</button>`
  : q.status === "Approved" ? `<p style="margin:0">Hany Fouad approved ${q.discount}%. ${role === "rep" ? "You can send it now." : ""} ${q.managerNote || ""}</p>`
  : q.status === "Rejected" ? `<p style="margin:0">Hany Fouad rejected ${q.discount}%. ${q.managerNote || ""}</p>
      <button class="btn btn-primary" onclick="requestDiscount('${d.id}')">Request again</button>`
  : `<p class="muted" style="margin:0">Discount above ${settings.repDiscountLimit}% needs the manager's approval.</p>
      <button class="btn btn-primary" onclick="requestDiscount('${d.id}')">Request ${q.discount}% discount</button>`;
  return `
    <div class="caption muted"><a class="link" href="#pipeline">Pipeline</a> / <a class="link" href="#deal/${d.id}">${d.company} · ${d.title}</a> / ${q.id}</div>
    <div class="deal-header">
      <div>
        <h1 class="display-h2" style="margin:0">Quotation ${q.id} ${quoteTag(q.status)}</h1>
        <div class="muted">${d.company} · Created ${q.created} · Valid until ${q.validUntil} · By ${d.owner || "Ahmed Hassan"}</div>
      </div>
      <div class="row-gap">
        <button class="btn btn-secondary">Download PDF</button>
        <button class="btn btn-primary" ${canSend ? "" : "disabled"} onclick="sendQuote('${d.id}')">Send to client</button>
      </div>
    </div>
    <div class="two-cols">
      <div class="col">
        <section class="panel">
          <div class="title-h3">Products</div>
          <table class="table">
            <tr><th>Product</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Total</th></tr>
            ${q.lines.map(l => `<tr><td><div class="body-bold">${l.product}</div><div class="caption muted">${l.unit}</div></td>
              <td class="num number-mono">${num(l.qty)}</td><td class="num number-mono">${num(l.price)}</td>
              <td class="num number-mono">${num(l.qty * l.price)}</td></tr>`).join("")}
          </table>
        </section>
      </div>
      <div class="col col-side">
        <section class="panel">
          <div class="title-h3">Summary</div>
          <div class="list-row"><span class="muted">Subtotal</span><span class="number-mono">EGP ${num(subtotal)}</span></div>
          <div class="list-row"><span class="muted">Discount ${q.discount}%</span><span class="number-mono" style="color:var(--color-status-bad)">− ${num(discountValue)}</span></div>
          <div class="list-row"><span class="body-bold">Total</span><span class="number-mono body-bold">EGP ${num(total)}</span></div>
        </section>
        <section class="panel ${q.status === "Pending" ? "panel-hot" : ""}">
          <div class="title-h3">Discount approval</div>
          ${approvalCard}
        </section>
      </div>
    </div>`;
}
function setQuote(id, changes, activityText) {
  const d = deals.find(x => x.id === id);
  Object.assign(d.quotation, changes);
  if (activityText) (d.activity = d.activity || []).unshift({ text: activityText, date: "Today" });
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
  const n = document.createElement("div"); n.className = "toast"; n.textContent = text;
  document.body.appendChild(n); setTimeout(() => n.remove(), 2200);
}

// ---------- 10 Lost reason (modal) ----------
function openLostModal(id) {
  const d = deals.find(x => x.id === id);
  document.getElementById("modal-root").innerHTML = `
    <div class="dim" onclick="closeModal()"></div>
    <div class="modal">
      <div class="modal-head"><span class="title-h3">Mark deal as lost</span>
        <button class="icon-btn" onclick="closeModal()">✕</button></div>
      <p class="muted" style="margin:0">${d.company} · ${d.title} · ${money(d.value)}</p>
      <div class="body-bold">Why was it lost? <span class="caption muted">(required)</span></div>
      <div class="reasons">
        ${LOST_REASONS.map(r => `<label class="reason"><input type="radio" name="reason" value="${r}"> ${r}</label>`).join("")}
      </div>
      <textarea id="lost-notes" placeholder="Notes (optional)"></textarea>
      <div id="lost-error" class="caption" style="color:var(--color-status-bad)"></div>
      <div class="modal-foot">
        <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
        <button class="btn btn-danger" onclick="markLost('${d.id}')">Mark as lost</button>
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
  (d.activity = d.activity || []).unshift({ text: "Marked as lost · " + d.lostReason, date: "Today" });
  saveDeals(deals);
  location.hash = "#pipeline";
}
function markWon(id) {
  const d = deals.find(x => x.id === id);
  d.stage = "Won";
  d.attention = false;
  (d.activity = d.activity || []).unshift({ text: "Marked as won", date: "Today" });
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
