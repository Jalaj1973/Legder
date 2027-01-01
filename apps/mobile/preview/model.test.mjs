import { test } from "node:test";
import assert from "node:assert/strict";
import api from "../src/finance/model.ts";
const { interpret, receipt, balance, answer, newItem, owed, breakdown } = api;
test("local category model learns from labels, rejects ambiguous amounts", () => {
  assert.equal(interpret("aaj 135 sabzi").category, "Groceries");
  assert.equal(interpret("200 petrol").category, "Travel");
  assert.equal(interpret("Salary 65,000").kind, "Income");
  assert.equal(interpret("milk 55 and petrol 600"), null);
  assert.equal(
    interpret("200 Zeta", [{ ...newItem(), category: "Music", name: "Zeta" }])
      .category,
    "Music",
  );
});
test("receipt total selection and review", () => {
  assert.equal(
    receipt("Mart\nSubtotal 900\nGrand total ₹1,004.30\nTax Total 104.30")
      .amount,
    100430,
  );
  assert.equal(receipt("Milk 50").amount, 0);
});
test("transfers, split remainders and assistant totals", () => {
  const rows = [
    { ...newItem("Income"), amount: 100000 },
    { ...newItem("Transfer"), amount: 40000 },
    {
      ...newItem("Split"),
      amount: 10000,
      people: ["A", "B"],
      category: "Food",
    },
  ];
  assert.equal(balance(rows), 90000);
  assert.equal(balance(rows, "Bank"), 40000);
  assert.equal(balance(rows, "Cash"), 50000);
  assert.equal(owed(rows[2]), 6666);
  assert.deepEqual(breakdown(rows), [["Food", 10000]]);
  assert.match(answer("How much did I spend on Food?", rows, 0), /₹100/);
  assert.match(answer("Budget left", rows, 15000), /₹50/);
});
test("utility receipts separate charges, payments and outstanding amounts", () => {
  assert.equal(
    receipt(
      "जल मूल्य 1,171\nजमा राशि (₹)\n१,११७\nबकाया राशि 0\nअतिरिक्त जमा राशि 0",
    ).amount,
    111700,
  );
  assert.equal(
    receipt("Grand total 1171\nAmount paid INR 1,117\nBalance due 0").amount,
    111700,
  );
  assert.equal(receipt("Grand total\n₹1,23,456.50").amount, 12345650);
  assert.equal(receipt("Grand total 125\nGrand total 150").amount, 0);
});
test("confirm repeated numeric amounts using words even with lost labels", () => {
  const table = "1,171 0 0 0 0 1,117\nST fA 1,117 = wdte af online";
  assert.equal(
    receipt(table + "\nsgt i ONE THOUSAND ONE HUNDRED SEVENTEEN").amount,
    111700,
  );
  assert.equal(receipt(table).amount, 0);
  assert.equal(
    receipt("2,251\n2,251\nTWO THOUSAND TWO HUNDRED AND FIFTY-ONE ONLY").amount,
    225100,
  );
});
test("partial number words cannot confirm a smaller charge", () => {
  assert.equal(
    receipt("117\n117\nONE THOUSAND ONE HUNDRED SEVENTEEN").amount,
    0,
  );
  assert.equal(
    receipt("1000\n1000\nONE THOUSAND ONE HUNDRED SEVENTEEN").amount,
    0,
  );
});
