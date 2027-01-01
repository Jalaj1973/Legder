import { parseINR } from "@ledger/core";

const small =
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
    " ",
  );
const tens =
  "zero ten twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
function inWords(n: number): string {
  if (n < 20) return small[n]!;
  for (const [unit, label] of [
    [10000000, "crore"],
    [100000, "lakh"],
    [1000, "thousand"],
    [100, "hundred"],
    [10, ""],
  ] as const) {
    if (n < unit) continue;
    const q = Math.floor(n / unit),
      rest = n % unit;
    const first = unit === 10 ? tens[q] : inWords(q) + " " + label;
    return first + (rest ? " " + inWords(rest) : "");
  }
  return "";
}
const paid =
  /\b(?:amount paid|paid amount|total paid|payment received|amount received)\b|जमा\s*राशि|भुगतान\s*राशि/i;
const total =
  /\b(?:grand total|net total|amount payable|total payable|net payable)\b|कुल\s*देय/i;
const due = /\b(?:total|payable|amount due|balance due)\b|कुल(?:\s*राशि)?/i;
const exclude =
  /sub\s*total|tax total|total tax|total items|total qty|अतिरिक्त|बकाया/i;
function amounts(line: string) {
  const values: number[] = [];
  for (const m of line.matchAll(
    /(?:^|[^\p{L}\d.,/\-])((?:\d{1,3}(?:,\d{2})*,\d{3}|\d+)(?:\.\d{1,2})?)(?![\p{L}\d.,/%\-])/gu,
  )) {
    const v = parseINR(m[1]!.replaceAll(",", ""));
    if (v && v <= 1e12) values.push(v);
  }
  return values;
}

export function receiptAmount(input: string): number {
  const lines = input
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966))
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const ranks = [new Set<number>(), new Set<number>(), new Set<number>()];
  const seen = new Map<number, number>();
  for (const [i, line] of lines.entries()) {
    if (exclude.test(line)) continue;
    for (const v of amounts(line)) seen.set(v, (seen.get(v) ?? 0) + 1);
    for (const [rank, label] of [paid, total, due].entries()) {
      const match = label.exec(line);
      if (!match) continue;
      let tail = line
        .slice(match.index + match[0].length)
        .replace(/\b(?:INR|Rs\.?)\s*/gi, " ");
      if (!/\d/.test(tail) && /^[\s:₹().=-]*$/.test(tail))
        tail = lines[i + 1] ?? "";
      const values = amounts(" " + tail);
      if (values.length === 1) ranks[rank]!.add(values[0]!);
      break;
    }
  }
  // When OCR loses a label, independently corroborate repeated figures
  // against the printed amount in words. Never pick the biggest number.
  const vocabulary = new Set([
    ...small,
    ...tens.slice(2),
    "hundred",
    "thousand",
    "lakh",
    "crore",
  ]);
  const phrases = new Set<string>();
  let phrase: string[] = [];
  for (const token of [
    ...lines
      .join(" ")
      .toLowerCase()
      .split(/[^a-z]+/),
    "",
  ]) {
    if (vocabulary.has(token)) phrase.push(token);
    else if (token !== "and" && phrase.length) {
      phrases.add(phrase.join(" "));
      phrase = [];
    }
  }
  const confirmed = [...seen]
    .filter(
      ([v, count]) =>
        count >= 2 &&
        v % 100 === 0 &&
        v >= 10000 &&
        phrases.has(inWords(v / 100)),
    )
    .map(([v]) => v);
  const strongest = ranks.find((group) => group.size);
  if (confirmed.length === 1 && (!strongest || strongest.has(confirmed[0]!)))
    return confirmed[0]!;
  if (confirmed.length) return 0;
  return strongest?.size === 1 ? [...strongest][0]! : 0;
}

export type ReceiptChoices = { grand: number; cash: number };
const collection = /\bcash\s+to\s+be\s+c[op0]llected\b/i;
const grandLabel = /\bgrand\s+total\b/i;
function priceCell(value: string) {
  const cell = value.trim().replace(/^(?:[:=₹\s]|rs\.?|inr)+/i, "");
  if (!/^[\d,]+(?:\.\d{1,2})?$/.test(cell)) return;
  return amounts(cell)[0];
}

export function reviewReceipt(input: string): {
  amount: number;
  choices?: ReceiptChoices;
} {
  const amount = receiptAmount(input);
  const lines = input
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const gi = lines.findIndex((l) => grandLabel.test(l));
  const ci = lines.findIndex((l) => collection.test(l));
  if (
    gi < 0 ||
    ci <= gi ||
    ci - gi > 8 ||
    lines.filter((l) => grandLabel.test(l)).length !== 1 ||
    lines.filter((l) => collection.test(l)).length !== 1
  )
    return { amount };
  const grandTail = lines[gi]!.split(grandLabel)[1]!;
  const cashTail = lines[ci]!.split(collection)[1]!;
  let grand = priceCell(grandTail);
  let cash = priceCell(cashTail);
  const empty = (s: string) => /^[\s:₹=]*$/.test(s);
  if (empty(grandTail) && gi + 1 < ci) grand = priceCell(lines[gi + 1]!);
  if (grand && empty(cashTail)) cash = priceCell(lines[ci + 1] ?? "");
  // ML Kit sometimes emits all labels first, then the right-hand
  // column. Only pair the final two cells after an explicit rounding row.
  if (
    !grand &&
    empty(grandTail) &&
    empty(cashTail) &&
    lines
      .slice(Math.max(0, gi - 6), ci)
      .some((l) => /\b(?:r|f:?)ound\s*off\b/i.test(l))
  ) {
    const tail = lines.slice(ci + 1, ci + 16);
    const round = tail.findIndex((l) => /^[+-]\s*0\.\d{1,2}$/.test(l));
    if (round >= 0 && !priceCell(tail[round + 3] ?? "")) {
      grand = priceCell(tail[round + 1] ?? "");
      cash = priceCell(tail[round + 2] ?? "");
    }
  }
  if (!grand || !cash || (amount && amount !== grand)) return { amount };
  if (grand === cash) return { amount: grand };
  return { amount: 0, choices: { grand, cash } };
}
