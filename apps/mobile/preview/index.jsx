import { PreviewStart, PreviewDark } from "../src/design/Surface";
import { legacy, localSource } from "../src/finance/books";
import { dateKey, newItem } from "../src/finance/model";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createRoot } from "react-dom/client";
import Account from "../src/account/Account";
import { connect } from "../src/account/cloud";
const rows = ["Groceries", "Bus fare", "Lunch", "Electricity", "Milk"].map(
  (description, i) => ({
    id: "demo" + i,
    description,
    amount: [125000, 6000, 22000, 165000, 6500][i],
    createdAt: Date.now() - i * 60000,
  }),
);
const tour = location.search === "?tour";
const demo = tour || location.search === "?demo";
const seed = legacy(rows).map((r, i) => ({
  ...r,
  category: ["Groceries", "Travel", "Food", "Bills", "Groceries"][i],
}));
if (demo) {
  const daysAgo = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return dateKey(d);
  };
  seed.forEach((r, i) => {
    r.date = daysAgo([1, 0, 3, 5, 4][i]);
  });
  seed.push(
    {
      ...newItem("Expense"),
      name: "Coffee",
      category: "Food",
      amount: 32500,
      id: "demo-coffee",
      date: daysAgo(2),
    },
    {
      ...newItem("Expense"),
      name: "Pharmacy",
      category: "Health",
      amount: 95000,
      id: "demo-med",
      date: daysAgo(6),
    },
  );
}
if (demo)
  seed.push(
    {
      ...newItem("Income"),
      name: "Salary",
      id: "demo-pay",
      amount: 6500000,
      category: "Income",
      from: "Bank",
    },
    {
      ...newItem("Expense"),
      name: "Rent",
      date: dateKey(
        new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      ),
      id: "demo-rent",
      amount: 1450000,
      category: "Bills",
      from: "Bank",
    },
  );
if (demo)
  document.querySelector("footer a:last-child").textContent =
    "Sample data · Reset";
if (tour) {
  for (const [kind, name, amount, paid] of [
    ["Tracker", "Daily milk", 6500, 0],
    ["Bill", "Internet", 79900, 0],
    ["Goal", "Weekend trip", 2000000, 750000],
    ["Lent", "Aarav", 240000, 80000],
    ["Borrowed", "Meera", 50000, 0],
    ["Category", "Fitness", 0, 0],
  ]) {
    seed.push({
      ...newItem(kind),
      name,
      amount,
      paid,
      id: "example-" + kind,
      days: kind === "Tracker" ? [dateKey()] : [],
      icon: "Health",
      color: "#5b7876",
    });
  }
}
const store = {
  source: localSource(seed),
  prefs: demo
    ? { hi: false, profiles: [0], budget: 3500000, goal: 0, quick: 0 }
    : undefined,
  recent: () => rows.slice(0, 25),
  since: (date) => rows.filter((r) => r.createdAt >= date),
  add(amount, description) {
    rows.unshift({
      id: String(rows.length),
      amount,
      description,
      createdAt: Date.now(),
    });
  },
};
const root = createRoot(document.getElementById("root"));
const client = demo ? null : connect();
const groups = {
  "First launch": ["Splash", "Welcome", "Sign in", "Sign up"],
  Personalisation: ["Profiles", "Priorities", "Entry", "Budget"],
  "Daily use": ["Home", "Activity", "Add", "Insights", "More"],
  Capture: ["Scan", "Voice", "Type", "Ask"],
  "Money tools": [
    "Wallets",
    "Categories",
    "Household",
    "Udhaar",
    "Goals",
    "Family",
  ],
};
const labels = {
  More: "Settings",
  Entry: "Entry method",
  Add: "Add expense",
  Home: "Dashboard",
  Type: "Quick entry",
  Ask: "Ask Ledger",
  Scan: "Receipt scan",
  Voice: "Voice entry",
};
let serial = 0;
function render(screen = null) {
  root.render(
    <SafeAreaProvider>
      <PreviewDark.Provider value={tour && location.hash.endsWith("-dark")}>
        <PreviewStart.Provider value={screen}>
          <Account
            sampleName={demo ? "Jalaj" : ""}
            key={++serial}
            guest={store}
            client={client}
          />
        </PreviewStart.Provider>
      </PreviewDark.Provider>
    </SafeAreaProvider>,
  );
}
if (tour) {
  document.title = "Ledger · Design preview";
  document.body.classList.add("tour");
  const nav = document.createElement("nav");
  nav.setAttribute("aria-label", "Preview screens");
  nav.innerHTML = "<strong>Ledger</strong><small>Interactive preview</small>";
  const selector = document.createElement("select");
  selector.setAttribute("aria-label", "Jump to screen");
  const placeholder = document.createElement("option");
  placeholder.textContent = "Jump to screen";
  placeholder.value = "";
  selector.append(placeholder);
  for (const [group, screens] of Object.entries(groups)) {
    const heading = document.createElement("h2");
    heading.textContent = group;
    nav.append(heading);
    const list = document.createElement("optgroup");
    list.label = group;
    selector.append(list);
    for (const screen of screens) {
      const button = document.createElement("button");
      button.textContent = labels[screen] || screen;
      button.onclick = () => render(screen);
      nav.append(button);
      const option = document.createElement("option");
      option.textContent = button.textContent;
      option.value = screen;
      list.append(option);
    }
  }
  selector.onchange = () => {
    if (selector.value) render(selector.value);
    selector.value = "";
  };
  document.body.prepend(nav);
  const footer = document.querySelector("footer");
  footer.innerHTML = '<a href="preview.html">My Ledger</a>';
  footer.prepend(selector);
  store.save = async (prefs) => {
    store.prefs = prefs;
  };
  const initial = location.hash.slice(1).replace(/-dark$/, "");
  render(Object.values(groups).flat().includes(initial) ? initial : "Splash");
} else render();
