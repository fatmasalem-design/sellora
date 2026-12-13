// ============================================================
// data.js = all the text you typed in Figma frames, in ONE place.
// Every screen reads from here, so a change shows everywhere.
// ============================================================
const STAGES = ["Lead", "Qualified", "Proposal", "Negotiation", "Won"];
// Chance of closing per stage (for "Weighted")
const STAGE_PROBABILITY = { Lead: 10, Qualified: 25, Proposal: 40, Negotiation: 60, Won: 100, Lost: 0 };

// The rest of the team (Sara, Omar): fixed numbers, Ahmed's come from the deals
const TEAM_OTHERS = { closed: 820000, open: 1240000, weighted: 931250, won: 6, lost: 7 };
const TEAM_TARGET = 3000000;
const LOST_BEFORE = { "Price too high": 5, "Chose a competitor": 3, "No budget": 2, "No response": 1, "Product not available": 1, "Other": 0 };
const START_SETTINGS = { repDiscountLimit: 5, lostReasonRequired: true, nextStepRequired: true, inactiveDays: 45, followUpDays: 90 };
const MEMBERS = [
  { name: "Sara Mahmoud", role: "Sales Rep", target: 1200000, status: "Active" },
  { name: "Omar Khaled",  role: "Sales Rep", target: 700000,  status: "Active" },
  { name: "Ahmed Hassan", role: "Sales Rep", target: 600000,  status: "Active" },
  { name: "Nour A.",      role: "Sales Rep", target: 500000,  status: "Invite sent" },
];

// Numbers from before this quarter's demo deals (so KPIs start like Figma)
const QUARTER = { target: 600000, closedBefore: 200000, wonBefore: 2, lostBefore: 5 };

const START_TASKS = [
  { id: "t1", time: "Dec 7", text: "Follow-up call · Green Basket", overdue: true,  done: false },
  { id: "t2", time: "Dec 8", text: "Check late delivery · Cairo Bakeries", overdue: true, done: false },
  { id: "t3", time: "10:00", text: "Call Mona Adel · Fresh Mart", overdue: false, done: true },
  { id: "t4", time: "13:30", text: "Meeting · Royal Supermarket", overdue: false, done: false },
  { id: "t5", time: "16:00", text: "Call · Delta Foods", overdue: false, done: false },
];
const LOST_REASONS = ["Price too high", "Chose a competitor", "No budget", "No response", "Product not available", "Other"];

const START_DEALS = [
  { id: "d1", company: "Giza Plastics",   title: "Annual contract", value: 520000, stage: "Lead",        attention: true  },
  { id: "d2", company: "Delta Foods",     title: "Annual contract", value: 180000, stage: "Lead",        attention: false },
  { id: "d3", company: "Nile Pharma",     title: "Annual contract", value: 340000, stage: "Qualified",   attention: false },
  { id: "d4", company: "Cairo Tiles",     title: "Annual contract", value: 95000,  stage: "Qualified",   attention: true  },
  { id: "d5", company: "Al Noor Trading", title: "Annual contract", value: 410000, stage: "Proposal",    attention: false },
  { id: "d6", company: "Fresh Mart",      title: "Q4 restock",      value: 310000, stage: "Negotiation", attention: true,
    probability: 60, owner: "Ahmed Hassan", closeDate: "Dec 20",
    nextAction: "Follow up on the 12% discount approval",
    contacts: [ { name: "Mona Adel", role: "Purchasing manager · Decision maker" },
                { name: "Karim Samy", role: "Store operations" } ],
    quotation: { id: "Q-1051", status: "Pending", discount: 12, created: "Dec 3", validUntil: "Dec 17",
      lines: [ { product: "Sunflower oil 1L", unit: "Carton · 12 bottles", qty: 400, price: 420 },
               { product: "White rice 5kg",   unit: "Bag",                 qty: 600, price: 150 },
               { product: "Sugar 1kg",        unit: "Carton · 10 bags",    qty: 300, price: 220 },
               { product: "Pasta 400g",       unit: "Carton · 20 packs",   qty: 140, price: 200 } ] },
    activity: [ { text: "Discount 12% requested", date: "Dec 4" },
                { text: "Quotation Q-1051 sent", date: "Dec 3" },
                { text: "Call with Mona Adel · asked for a better price", date: "Dec 2" } ] },
  { id: "d7", company: "Mansoura Dairy",  title: "Annual contract", value: 220000, stage: "Won",         attention: false },
];

// Saved copy in the browser (so changes stay after refresh)
function loadDeals() {
  try {
    const saved = localStorage.getItem("sellora-deals-v2");
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return JSON.parse(JSON.stringify(START_DEALS));
}
function loadTasks() {
  try { const t = localStorage.getItem("sellora-tasks"); if (t) return JSON.parse(t); } catch (e) {}
  return JSON.parse(JSON.stringify(START_TASKS));
}
function saveTasks(tasks) { try { localStorage.setItem("sellora-tasks", JSON.stringify(tasks)); } catch (e) {} }
function loadKey(key, start) {
  try { const v = localStorage.getItem(key); if (v) return JSON.parse(v); } catch (e) {}
  return JSON.parse(JSON.stringify(start));
}
function saveKey(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
function resetDemo() {
  try { ["sellora-deals-v2", "sellora-tasks", "sellora-settings", "sellora-role", "sellora-activities", "sellora-ai"].forEach(k => localStorage.removeItem(k)); } catch (e) {}
  location.hash = "#overview";
  location.reload();
}
function saveDeals(deals) {
  try { localStorage.setItem("sellora-deals-v2", JSON.stringify(deals)); } catch (e) {}
}


// ============================================================
// Phase 3 data: orders, companies, activities, AI suggestions
// ============================================================
const ORDERS = [
  { id: "O-1094", company: "Marina Resorts",    deal: "Q4 hotel supplies", value: 160000, delivery: "Dec 11", status: "Preparing",        payment: "Due Jan 10" },
  { id: "O-1091", company: "Alex Grocers",      deal: "Weekly restock",    value: 72500,  delivery: "Today",  status: "Out for delivery", payment: "Due Jan 8" },
  { id: "O-1089", company: "Cairo Bakeries",    deal: "Flour & sugar",     value: 48000,  delivery: "Dec 8",  status: "Late 1 day",       payment: "Due Jan 7", attention: true },
  { id: "O-1088", company: "Royal Supermarket", deal: "Winter stock",      value: 96000,  delivery: "Dec 14", status: "Confirmed",        payment: "Due Jan 13" },
  { id: "O-1086", company: "Delta Market",      deal: "December restock",  value: 95000,  delivery: "Dec 7",  status: "Delivered",        payment: "Paid" },
  { id: "O-1083", company: "Taiba Pharmacies",  deal: "Personal care",     value: 64000,  delivery: "Dec 6",  status: "Delivered",        payment: "Paid" },
  { id: "O-1079", company: "Nile Foods",        deal: "November promo",    value: 118000, delivery: "Dec 4",  status: "Delivered",        payment: "Due Jan 3" },
  { id: "O-1052", company: "Seoudi Corner",     deal: "Autumn restock",    value: 54000,  delivery: "Oct 28", status: "Delivered",        payment: "Overdue 12 days", attention: true },
];

const COMPANIES = [
  { name: "Fresh Mart",        type: "Supermarket chain",  city: "Cairo",       lastActivity: "Today" },
  { name: "Marina Resorts",    type: "Hotel group",        city: "Alexandria",  lastActivity: "Dec 9" },
  { name: "Alex Grocers",      type: "Grocery chain",      city: "Alexandria",  lastActivity: "Dec 8" },
  { name: "Cairo Bakeries",    type: "Bakery chain",       city: "Cairo",       lastActivity: "Dec 8" },
  { name: "Royal Supermarket", type: "Supermarket",        city: "Giza",        lastActivity: "Dec 9" },
  { name: "Delta Market",      type: "Supermarket",        city: "Mansoura",    lastActivity: "Dec 9" },
  { name: "Taiba Pharmacies",  type: "Pharmacy chain",     city: "Mansoura",    lastActivity: "Dec 6" },
  { name: "Nile Foods",        type: "Food distributor",   city: "Giza",        lastActivity: "Dec 4" },
  { name: "Seoudi Corner",     type: "Supermarket",        city: "Bani Swaif",  lastActivity: "Dec 10" },
  { name: "Green Basket",      type: "Grocery chain",      city: "Cairo",       lastActivity: "45 days ago", inactive: true },
];

// Extra details for Fresh Mart (08 Company profile)
const FRESH_MART = {
  meta: "Supermarket chain · Cairo · 12 branches · Customer since 2024 · Owner Ahmed H.",
  pastDeals: [
    { title: "Ramadan stock", note: "Order O-0871", value: 420000, stage: "Won",  date: "Mar 2" },
    { title: "Q3 restock",    note: "Order O-1012", value: 280000, stage: "Won",  date: "Sep 14" },
    { title: "Summer promo",  note: "Lost reason: price", value: 150000, stage: "Lost", date: "Jun 8" },
  ],
  terms: [ ["Price list", "Wholesale B"], ["Payment", "30 days"], ["Usual discount", "5%"], ["Delivery", "Weekly · Sun"] ],
};

const START_ACTIVITIES = [
  { id: "a1", group: "Overdue",  time: "Dec 7",  type: "CALL",  title: "Check in after 45 days with no activity", company: "Green Basket", link: null, done: false },
  { id: "a2", group: "Overdue",  time: "Dec 8",  type: "F/UP",  title: "Explain the late delivery", company: "Cairo Bakeries", link: { label: "Order O-1089", href: "#orders" }, done: false },
  { id: "a3", group: "Today",    time: "10:00",  type: "MEET",  title: "Negotiate the 12% discount", company: "Fresh Mart", link: { label: "Deal Q4 restock", href: "#deal/d6" }, done: true },
  { id: "a4", group: "Today",    time: "13:30",  type: "CALL",  title: "Confirm delivery date Dec 14", company: "Royal Supermarket", link: { label: "Order O-1088", href: "#orders" }, done: false },
  { id: "a5", group: "Today",    time: "16:00",  type: "VISIT", title: "Present the January price list", company: "Delta Market", link: null, done: false },
  { id: "a6", group: "Tomorrow", time: "11:00",  type: "EMAIL", title: "Payment reminder, 12 days overdue", company: "Seoudi Corner", link: { label: "Order O-1052", href: "#orders" }, done: false },
  { id: "a7", group: "Tomorrow", time: "14:00",  type: "MEET",  title: "Kick off Q1 hotel supplies", company: "Marina Resorts", link: null, done: false },
  { id: "a8", group: "Later",    time: "Sat 12", type: "CALL",  title: "Get feedback on the November promo", company: "Nile Foods", link: { label: "Order O-1079", href: "#orders" }, done: false },
];

const AI_SUGGESTIONS = [
  { id: "s1", priority: "High", title: "Send a payment reminder to Seoudi Corner", sub: "Order O-1052 · EGP 54,000",
    why: ["Payment is 12 days overdue", "No reminder was sent yet", "Terms: 30 days after delivery (Oct 28)"], action: "draft" },
  { id: "s2", priority: "Medium", title: "Ask the manager about Fresh Mart's discount", sub: "Deal Q4 restock · EGP 310,000",
    why: ["12% discount waiting for approval", "Client meeting was yesterday"], action: "activity",
    activity: { type: "F/UP", title: "Ask Hany about the 12% discount", company: "Fresh Mart" } },
  { id: "s3", priority: "Medium", title: "Call Green Basket to re-connect", sub: "Company · no open deal",
    why: ["No activity for 45 days", "Used to order every month"], action: "activity",
    activity: { type: "CALL", title: "Re-connect call", company: "Green Basket" } },
];
