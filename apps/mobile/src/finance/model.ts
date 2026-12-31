import { receiptLimit } from "./receiptPhoto";
import { z } from "zod";
import { formatINR, parseINR } from "@ledger/core";
export const kinds = [
  "Expense",
  "Income",
  "Transfer",
  "Account",
  "Category",
  "Bill",
  "Tracker",
  "Lent",
  "Borrowed",
  "Split",
  "Goal",
] as const;
const short = z.string().max(100);
export const schema = z.object({
  subscription: short.optional(),
  cycle: short.optional(),
  created: z.number().int().nonnegative().optional(),
  billingDay: z.number().int().min(1).max(31).optional(),
  kind: z.enum(kinds),
  name: short.min(1),
  amount: z.number().int().nonnegative().max(1e12),
  date: z.string().regex(/^\d{4}-\d\d-\d\d$/),
  category: short.default("Other"),
  from: short.default("Cash"),
  to: short.default("Bank"),
  method: short.default("Cash"),
  note: z.string().max(3000).default(""),
  color: z
    .string()
    .regex(/^#[a-f0-9]{6}$/i)
    .default("#5361ef"),
  icon: z
    .enum([
      "Bag",
      "Food",
      "Travel",
      "Home",
      "Health",
      "Income",
      "Bills",
      "Study",
    ])
    .default("Bag"),
  paid: z.number().int().min(0).max(1e12).default(0),
  days: z.array(short).default([]),
  repeat: z.boolean().default(false),
  people: z.array(short).max(50).default([]),
  receipt: z.string().max(receiptLimit).optional(),
  removed: z.boolean().optional(),
});
export type Kind = (typeof kinds)[number];
export type Item = z.infer<typeof schema> & {
  id: string;
  version: number;
  author?: string;
};
export const dateKey = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const today = () => dateKey();
export function newItem(kind: Kind = "Expense"): Item {
  return {
    ...schema.parse({ kind, name: kind, amount: 0, date: today() }),
    name: "",
    id: "",
    version: 0,
  };
}
export const money = (v: number) =>
  (v < 0 ? "−" : "") + formatINR(Math.abs(v)).replace(/\.00$/, "");
export function balance(items: Item[], wallet?: string) {
  return items.reduce((s, r) => {
    if (r.kind === "Account" && (!wallet || r.name === wallet))
      return s + r.amount;
    if (r.kind === "Transfer")
      return (
        s +
        (r.to === wallet ? r.amount : 0) -
        (r.from === wallet ? r.amount : 0)
      );
    if (wallet && r.from !== wallet) return s;
    return (
      s +
      (r.kind === "Income"
        ? r.amount
        : r.kind === "Expense" || r.kind === "Split"
          ? -r.amount
          : 0)
    );
  }, 0);
}
export const spending = (r: Item) => r.kind === "Expense" || r.kind === "Split";
export function sum(items: { amount: number }[]) {
  return items.reduce((s, r) => s + r.amount, 0);
}
export function breakdown(items: Item[]) {
  const map = new Map<string, number>();
  for (const r of items.filter(spending))
    map.set(r.category, (map.get(r.category) || 0) + r.amount);
  return [...map].sort((a, b) => b[1] - a[1]);
}
export function classify(text: string, history: Item[] = []) {
  const samples = [
    ["Food", "lunch dinner coffee chai tea pizza cafe breakfast खाना चाय"],
    [
      "Groceries",
      "sabzi groceries grocery vegetables kirana दूध सब्जी milk ration",
    ],
    ["Travel", "bus train flight petrol fuel ola uber taxi cab metro"],
    ["Shopping", "clothes shoes amazon shopping"],
    ["Bills", "electricity internet rent wifi बिजली"],
    ["Health", "doctor pharmacy medicine"],
    ["Income", "salary income received freelance सैलरी"],
  ];
  const tokenize = (v: string) =>
    v.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];
  // Multinomial naive Bayes. Include prior user labels in the training set.
  const docs = new Map<string, string[]>();
  for (const [label, words] of [
    ...samples,
    ...history.filter(spending).map((r) => [r.category, r.name]),
  ]) {
    if (label && words)
      docs.set(label, [...(docs.get(label) ?? []), ...tokenize(words)]);
  }
  const vocab = new Set([...docs.values()].flat());
  const tokens = tokenize(text).filter((t) => vocab.has(t));
  if (!tokens.length) return "Other";
  let best = -Infinity,
    result = "Other";
  for (const [label, words] of docs) {
    const score = tokens.reduce(
      (s, t) =>
        s +
        Math.log(
          (1 + words.filter((w) => w === t).length) /
            (words.length + vocab.size),
        ),
      0,
    );
    if (score > best) {
      best = score;
      result = label;
    }
  }
  return result;
}
export function interpret(text: string, items: Item[] = []) {
  const raw = text.replace(/(\d),(?=\d)/g, "$1");
  const n = raw.match(/\d+(?:\.\d+)?/g);
  if (n?.length !== 1 || /-\s*\d/.test(raw)) return null;
  const amount = parseINR(n[0]!);
  if (!amount) return null;
  const name = raw
    .replace(
      /\d+(?:\.\d+)?|₹|\b(yesterday|today|spent|on|aaj|rupees|rs|kal)\b|आज|कल/gi,
      " ",
    )
    .trim()
    .replace(/\s+/g, " ");
  const category = classify(name, items);
  const d = new Date();
  if (/yesterday|\bkal\b|कल/i.test(text)) d.setDate(d.getDate() - 1);
  return {
    ...newItem(category === "Income" ? "Income" : "Expense"),
    date: dateKey(d),
    amount,
    name: name || category,
    category,
  };
}
export function receipt(text: string) {
  const lines = text
    .split(/\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  const totals = lines.filter(
    (l) =>
      /\b(total|payable|amount due|balance due|कुल)\b/i.test(l) &&
      !/sub\s*total|tax total|total tax|total items/i.test(l),
  );
  const line =
    totals.find((l) => /grand total|amount payable|net total/i.test(l)) ||
    totals.at(-1) ||
    "";
  const val = line
    .replace(/,/g, "")
    .match(/\d+(?:\.\d{1,2})?/g)
    ?.at(-1);
  return {
    ...newItem(),
    amount: parseINR(val || "") || 0,
    name: (lines[0] || "").slice(0, 80),
    category: classify(text),
    note: text.slice(0, 3000),
  };
}
export function answer(query: string, items: Item[], budget: number) {
  const q = query.toLowerCase(),
    d = new Date();
  if (/last month|पिछले/.test(q)) d.setDate(0);
  const m = dateKey(d).slice(0, 7);
  const all = items.filter((r) => r.date.startsWith(m) && r.date <= today());
  const costs = all.filter(spending),
    spent = sum(costs);
  if (/owe|lent|udhaar|उधार/.test(q))
    return (
      "To receive " +
      money(
        items
          .filter((r) => r.kind === "Lent" || r.kind === "Split")
          .reduce((s, r) => s + owed(r) - r.paid, 0),
      ) +
      " · To repay " +
      money(
        items
          .filter((r) => r.kind === "Borrowed")
          .reduce((s, r) => s + r.amount - r.paid, 0),
      )
    );
  if (/budget|left|बजट/.test(q))
    return budget
      ? money(budget - spent) + " remaining · " + m
      : "Set a budget in Settings first.";
  if (/income|earn/.test(q))
    return (
      money(sum(all.filter((r) => r.kind === "Income"))) + " income · " + m
    );
  if (/biggest|most|top|where/.test(q)) {
    const top = breakdown(costs)[0];
    return top
      ? top[0] + " leads with " + money(top[1]) + " · " + m
      : "No expenses for " + m;
  }
  const cat =
    breakdown(costs).find(([c]) => q.includes(c.toLowerCase()))?.[0] ??
    classify(q, items);
  if (cat !== "Other" && cat !== "Income")
    return (
      cat +
      " · " +
      money(sum(costs.filter((x) => x.category === cat))) +
      " · " +
      m
    );
  if (
    /^(how much (did i )?(spend|spent)|total|spending|expenses?)( this month| last month)?\??$/.test(
      q.trim(),
    )
  )
    return money(spent) + " spent · " + m;
  return "Try “Biggest category”, “Total last month”, “Food”, “Budget left” or “Udhaar”.";
}
export const owed = (r: Item) =>
  r.kind === "Split"
    ? Math.floor(r.amount / (r.people.length + 1)) * r.people.length
    : r.amount;
