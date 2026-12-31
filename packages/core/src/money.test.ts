import { test } from "node:test";
import assert from "node:assert/strict";
import { parseINR, formatINR } from "./index";
test("preserves paise exactly", () => {
  assert.equal(parseINR(" 12.3 "), 1230);
  assert.equal(parseINR("0.01"), 1);
  assert.equal(parseINR("90071992547409.91"), Number.MAX_SAFE_INTEGER);
  assert.equal(formatINR(12345678), "₹1,23,456.78");
});
test("rejects invalid or unsafe amounts", () => {
  for (const input of [
    "",
    "0",
    "-1",
    "2.345",
    "1e3",
    "90071992547409.92",
    "1,00",
  ])
    assert.equal(parseINR(input), null);
  assert.throws(() => formatINR(0.5));
});
