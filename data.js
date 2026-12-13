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
  { id: "t1", time: "Overdue", type: "Call",    company: "Nile Foods",   note: "Follow up on quotation Q-1042 · 2 days late", overdue: true, button: "Log call", done: false },
  { id: "t2", time: "Overdue", type: "Email",   company: "Delta Market", note: "Send updated price list · 1 day late",        overdue: true, button: "Done",     done: false },
  { id: "t3", time: "10:00",   type: "Meeting", company: "Fresh Mart",   note: "", deal: "d6", overdue: false, done: false },
  { id: "t4", time: "12:30",   type: "Call",    company: "Cairo Tiles",  note: "Qualify needs · first call", deal: "d4", overdue: false, done: false },
  { id: "t5", time: "15:00",   type: "Visit",   company: "Al Noor Trading", note: "Deliver samples", deal: "d5", overdue: false, done: false },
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
    next: { title: "Meeting · Today 10:00", note: "Agree on final price with the purchasing manager" },
    lastActivity: "2 days ago", created: "Nov 18",
    contacts: [ { name: "Mona Adel", role: "Purchasing manager · Decision maker" },
                { name: "Karim Samy", role: "Store operations" } ],
    quotation: { id: "Q-1051", status: "Pending", discount: 12, created: "Dec 3", validUntil: "Dec 17", reason: "Large order · competitor offer",
      lines: [ { product: "Sunflower oil 1L", unit: "Carton · 12 bottles", qty: 400, price: 420 },
               { product: "White rice 5kg",   unit: "Bag",                 qty: 600, price: 150 },
               { product: "Sugar 1kg",        unit: "Carton · 10 packs",    qty: 300, price: 220 },
               { product: "Pasta 400g",       unit: "Carton · 20 packs",   qty: 140, price: 200 } ] },
    activity: [ { icon: "%", kind: "discount", text: "Discount 12% requested", sub: "Waiting for manager approval", date: "Dec 4" },
                { icon: "✉", text: "Quotation Q-1051 sent", sub: "EGP 352K before discount · 4 products", date: "Dec 3" },
                { icon: "☏", text: "Call with Mona Adel", sub: "Asked for a better price on the large order", date: "Dec 2" },
                { icon: "⇢", text: "Stage moved to Negotiation", sub: "By Ahmed H.", date: "Dec 1" },
                { icon: "+", text: "Deal created", sub: "From company profile", date: "Nov 18" } ] },
  { id: "d7", company: "Mansoura Dairy",  title: "Annual contract", value: 220000, stage: "Won",         attention: false },
];

// Saved copy in the browser (so changes stay after refresh)
function loadDeals() {
  try {
    const saved = localStorage.getItem("sellora-deals-v3");
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return JSON.parse(JSON.stringify(START_DEALS));
}
function loadTasks() {
  try { const t = localStorage.getItem("sellora-tasks-v2"); if (t) return JSON.parse(t); } catch (e) {}
  return JSON.parse(JSON.stringify(START_TASKS));
}
function saveTasks(tasks) { try { localStorage.setItem("sellora-tasks-v2", JSON.stringify(tasks)); } catch (e) {} }
function loadKey(key, start) {
  try { const v = localStorage.getItem(key); if (v) return JSON.parse(v); } catch (e) {}
  return JSON.parse(JSON.stringify(start));
}
function saveKey(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
function resetDemo() {
  try { ["sellora-deals-v3", "sellora-tasks", "sellora-settings", "sellora-role", "sellora-activities", "sellora-activities-v2", "sellora-ai", "sellora-decisions", "sellora-tasks-v2"].forEach(k => localStorage.removeItem(k)); } catch (e) {}
  location.hash = "#overview";
  location.reload();
}
function saveDeals(deals) {
  try { localStorage.setItem("sellora-deals-v3", JSON.stringify(deals)); } catch (e) {}
}


// ============================================================
// Phase 3 data: orders, companies, activities, AI suggestions
// ============================================================
const ORDERS = [
  { id: "O-1094", company: "Marina Resorts",    deal: "Q4 hotel supplies", value: 160000, delivery: "Dec 11", status: "Preparing",        payment: "Due Jan 10" },
  { id: "O-1091", company: "Alex Grocers",      deal: "Weekly restock",    value: 72500,  delivery: "Today",  status: "Out for delivery", payment: "Due Jan 8" },
  { id: "O-1089", company: "Cairo Bakeries",    deal: "Flour & sugar",     value: 48000,  delivery: "Dec 8",  status: "Late 1 day",       payment: "Due Jan 7", attention: true, group: "Out for delivery" },
  { id: "O-1088", company: "Royal Supermarket", deal: "Winter stock",      value: 96000,  delivery: "Dec 14", status: "Confirmed",        payment: "Due Jan 13" },
  { id: "O-1086", company: "Delta Market",      deal: "December restock",  value: 95000,  delivery: "Dec 7",  status: "Delivered",        payment: "Paid" },
  { id: "O-1083", company: "Taiba Pharmacies",  deal: "Personal care",     value: 64000,  delivery: "Dec 6",  status: "Delivered",        payment: "Paid" },
  { id: "O-1079", company: "Nile Foods",        deal: "November promo",    value: 118000, delivery: "Dec 4",  status: "Delivered",        payment: "Due Jan 3" },
  { id: "O-1052", company: "Seoudi Corner",     deal: "Autumn restock",    value: 54000,  delivery: "Oct 28", status: "Delivered",        payment: "Overdue 12 days", attention: true },
  // pages 2-3 (demo rows so the tab counts add up to 18)
  { id: "O-1078", company: "Delta Market",      deal: "Holiday stock",      value: 82000,  delivery: "Dec 16", status: "Confirmed",        payment: "Due Jan 15" },
  { id: "O-1076", company: "Taiba Pharmacies",  deal: "Winter care",        value: 58000,  delivery: "Dec 18", status: "Confirmed",        payment: "Due Jan 17" },
  { id: "O-1074", company: "Royal Supermarket", deal: "Snacks & drinks",    value: 41000,  delivery: "Dec 12", status: "Preparing",        payment: "Due Jan 11" },
  { id: "O-1071", company: "Nile Foods",        deal: "Year-end promo",     value: 133000, delivery: "Dec 13", status: "Preparing",        payment: "Due Jan 12" },
  { id: "O-1069", company: "Alex Grocers",      deal: "Weekly restock",     value: 70000,  delivery: "Dec 12", status: "Preparing",        payment: "Due Jan 11" },
  { id: "O-1066", company: "Marina Resorts",    deal: "Breakfast supplies", value: 88000,  delivery: "Nov 30", status: "Delivered",        payment: "Paid" },
  { id: "O-1063", company: "Cairo Bakeries",    deal: "Flour",              value: 45000,  delivery: "Nov 28", status: "Delivered",        payment: "Paid" },
  { id: "O-1060", company: "Seoudi Corner",     deal: "Weekly restock",     value: 39000,  delivery: "Nov 25", status: "Delivered",        payment: "Paid" },
  { id: "O-1057", company: "Royal Supermarket", deal: "November stock",     value: 91000,  delivery: "Nov 22", status: "Delivered",        payment: "Paid" },
  { id: "O-1055", company: "Delta Market",      deal: "Promo pack",         value: 66000,  delivery: "Nov 20", status: "Delivered",        payment: "Paid" },
];

// open + pipeline: fixed numbers for companies whose deals are not in Ahmed's pipeline (01).
// Companies that have deals in 01 get their numbers from the deals.
const COMPANIES = [
  { name: "Fresh Mart",        type: "Supermarket chain",  city: "Cairo",       contact: "Mona Adel",     lastActivity: "2 days ago" },
  { name: "Nile Foods",        type: "Food distributor",   city: "Giza",        contact: "Hassan Fouad",  open: 1, pipeline: 185000, lastActivity: "Today" },
  { name: "Alex Grocers",      type: "Grocery chain",      city: "Alexandria",  contact: "Rania Said",    open: 1, pipeline: 175000, lastActivity: "Today" },
  { name: "Delta Market",      type: "Supermarket",        city: "Mansoura",    contact: "Tarek Nabil",   open: 1, pipeline: 160000, lastActivity: "8 days ago" },
  { name: "Cairo Bakeries",    type: "Bakery chain",       city: "Cairo",       contact: "Sherif Gamal",  open: 1, pipeline: 120000, lastActivity: "Today" },
  { name: "Royal Supermarket", type: "Supermarket",        city: "Giza",        contact: "Hany Mostafa",  open: 2, pipeline: 240000, lastActivity: "Yesterday" },
  { name: "Bab El Bahr Foods", type: "Food distributor",   city: "Port Said",   contact: "Dina Wael",     open: 1, pipeline: 100000, lastActivity: "3 days ago" },
  { name: "Taiba Pharmacies",  type: "Pharmacy chain",     city: "Mansoura",    contact: "Mahmoud Said",  open: 1, pipeline: 130000, lastActivity: "Today" },
  { name: "Seoudi Corner",     type: "Supermarket",        city: "Bani Swaif",  contact: "Laila Hassan",  open: 0, pipeline: 0,      lastActivity: "12 days ago" },
  { name: "Marina Resorts",    type: "Hotel group",        city: "Alexandria",  contact: "Youssef Kamal", open: 3, pipeline: 410000, lastActivity: "2 days ago" },
  { name: "El Baraka Mart",    type: "Supermarket",        city: "Tanta",       contact: "Amr Ragab",     open: 1, pipeline: 88000,  lastActivity: "5 days ago" },
  { name: "Green Basket",      type: "Grocery",            city: "Tanta",       contact: "Omar Lotfy",    open: 0, pipeline: 0,      lastActivity: "45 days ago", inactive: true },
  // page 2: the other companies from the pipeline (01)
  { name: "Giza Plastics",     type: "Plastics maker",     city: "Giza",        contact: "Walid Samir",   lastActivity: "9 days ago" },
  { name: "Delta Foods",       type: "Food distributor",   city: "Tanta",       contact: "Nermeen Adel",  lastActivity: "4 days ago" },
  { name: "Nile Pharma",       type: "Pharmacy chain",     city: "Cairo",       contact: "Ahmed Zaki",    lastActivity: "Yesterday" },
  { name: "Cairo Tiles",       type: "Building supplies",  city: "Cairo",       contact: "Sameh Ali",     lastActivity: "7 days ago" },
  { name: "Al Noor Trading",   type: "Trading company",    city: "Alexandria",  contact: "Heba Mansour",  lastActivity: "2 days ago" },
  { name: "Mansoura Dairy",    type: "Dairy producer",     city: "Mansoura",    contact: "Karim Fathy",   lastActivity: "Dec 1" },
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
  { id: "a1", group: "Overdue",  time: "Dec 7",  type: "CALL",  title: "Check in after 45 days with no activity", company: "Green Basket", extra: "no open deal", link: null, done: false },
  { id: "a2", group: "Overdue",  time: "Dec 8",  type: "F/UP",  title: "Explain the late delivery", company: "Cairo Bakeries", link: { kind: "Order", label: "O-1089", href: "#orders" }, done: false },
  { id: "a3", group: "Today",    time: "10:00",  type: "MEET",  title: "Negotiate the 12% discount", company: "Fresh Mart", link: { kind: "Deal", label: "Q4 restock", href: "#deal/d6" }, done: true, notes: "Agreed on 12% if the manager approves." },
  { id: "a4", group: "Today",    time: "13:30",  type: "CALL",  title: "Confirm delivery date Dec 14", company: "Royal Supermarket", link: { kind: "Order", label: "O-1088", href: "#orders" }, done: false },
  { id: "a5", group: "Today",    time: "16:00",  type: "VISIT", title: "Present the January price list", company: "Delta Market", link: { kind: "Deal", label: "January restock", href: "#company/Delta%20Market" }, done: false },
  { id: "a6", group: "Tomorrow", time: "11:00",  type: "EMAIL", title: "Payment reminder, 12 days overdue", company: "Seoudi Corner", link: { kind: "Order", label: "O-1052", href: "#orders" }, done: false },
  { id: "a7", group: "Tomorrow", time: "14:00",  type: "MEET",  title: "Kick off Q1 hotel supplies", company: "Marina Resorts", link: { kind: "Deal", label: "Q1 hotel supplies", href: "#company/Marina%20Resorts" }, done: false },
  { id: "a8", group: "Later",    time: "Sat 12", type: "CALL",  title: "Get feedback on the November promo", company: "Nile Foods", link: { kind: "Order", label: "O-1079", href: "#orders" }, done: false },
];
const DONE_EARLIER_THIS_WEEK = 5;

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
