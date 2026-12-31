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
