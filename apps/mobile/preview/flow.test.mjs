import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JSDOM } from "jsdom";
import { within, fireEvent } from "@testing-library/dom";
test("onboard, validate expense, update balance and check history", async (t) => {
  const dom = new JSDOM(await readFile("dist/preview.html", "utf8"), {
    url: "http://localhost:8197",
    runScripts: "dangerously",
    pretendToBeVisual: true,
    beforeParse(w) {
      w.ResizeObserver = class {
        observe() {}
        disconnect() {}
        unobserve() {}
      };
      w.fetch = fetch;
      w.TextEncoder = TextEncoder;
      w.TextDecoder = TextDecoder;
      w.Headers = Headers;
      w.Response = Response;
      w.Request = Request;
    },
  });
  t.after(() => dom.window.close());
  const body = dom.window.document.body;
  const ui = within(body);
  const find = async (s) =>
    ui.findByText(
      s,
      {},
      {
        timeout: process.env.LEDGER_TEST_EMAIL ? 15000 : 3500,
        onTimeout: () =>
          Error(
            "Missing " +
              s +
              " in " +
              body.querySelector("#root").textContent.slice(-320),
          ),
      },
    );
  // A new screen can render before React Native Web has attached press handlers.
  const frame = () =>
    new Promise((resolve) => dom.window.requestAnimationFrame(resolve));
  const click = async (s) => {
    await find(s);
    await frame();
    const target = await find(s);
    const button = target.closest('[role="button"]') ?? target;
    assert.ok(!button.disabled, s + " is disabled");
    fireEvent.click(button);
    await frame();
  };
  if (process.env.LEDGER_TEST_EMAIL) {
    await click("Sign in or create account");
    fireEvent.change(ui.getByLabelText("Email"), {
      target: { value: process.env.LEDGER_TEST_EMAIL },
    });
    fireEvent.change(ui.getByLabelText("Password"), {
      target: { value: process.env.LEDGER_TEST_PASSWORD },
    });
    await click("Sign in");
    await find("−₹55.10");
    await click("सेटिंग्स");
    await click("Sign out");
    await find("Get started");
    return;
  }
  for (const label of [
    "Get started",
    "Household",
    "Continue",
    "Stay on budget",
    "Continue",
    "Quick picks",
    "Continue",
    "₹15,000",
    "Show my dashboard",
    "Transport",
    "Save expense",
  ])
    await click(label);
  await find("Check the amount and try again.");
  fireEvent.change(ui.getByLabelText("Amount in rupees"), {
    target: { value: "55" },
  });
  await click("Save expense");
  await find("₹11,700");
  await click("Activity");
  await find("−₹55");
  await click("More");
  const tap = async (name) => {
    const el = ui.queryByRole("button", { name });
    if (!el)
      throw Error(
        "Missing button " +
          name +
          " " +
          body.querySelector("#root").textContent.slice(-320),
      );
    fireEvent.click(el);
    await frame();
    await frame();
  };
  const fill = (label, value) =>
    fireEvent.change(ui.getByLabelText(label), { target: { value } });
  fill("Display name", "Asha");
  await tap("Home");
  await find("Hi, Asha");
  await tap("More");
  await tap("Add");
  await tap("Income");
  fill("Amount in rupees", "8000");
  fill("Description", "Salary");
  await tap("Save income");
  await tap("Add");
  await tap("Transfer");
  fill("Amount in rupees", "500");
  await tap("Save transfer");
  await tap("Wallets");
  await find("₹500");
  await find("₹4,200");
  await tap("Back");
  await tap("Insights");
  await find("₹4,700");
  await tap("Appearance");
  await tap("Transport");
  await find("−₹55");
  assert.equal(ui.queryByText("Salary"), null);
  await tap("Appearance");
  const reset = ui
    .getAllByRole("button")
    .find((el) => el.textContent.includes("Clear filters"));
  assert.ok(reset);
  fireEvent.click(reset);
  await frame();
  await tap("Home");
  await tap("Week");
  await find("Last 7 weeks");
  await tap("Month");
  await find("Last 7 months");
  await tap("Day");
  await find("Last 7 days");
  await tap("Type");
  fill("Type an entry", "150 petrol");
  await tap("Review entry");
  assert.equal(ui.getByLabelText("Amount in rupees").value, "150");
  await tap("Save expense");
  await tap("Scan");
  fill("Receipt text", "Cafe\nGrand total 504.00\nCash to be collected: 512");
  await tap("Review entry");
  assert.equal(ui.getByLabelText("Amount in rupees").value, "");
  await tap("Cash to collect · ₹512");
  assert.equal(ui.getByLabelText("Amount in rupees").value, "512");
  await tap("Grand total · ₹504");
  assert.equal(ui.getByLabelText("Amount in rupees").value, "504");
  await tap("Back");
  await tap("Keep editing");
  assert.equal(ui.getByLabelText("Amount in rupees").value, "504");
  await tap("Back");
  await tap("Discard");
  assert.match(ui.getByLabelText("Receipt text").value, /Grand total/);
  await tap("Back");
  await tap("Scan");
  fill("Receipt text", "Corner Mart\nGrand total 234.50");
  await tap("Review entry");
  assert.equal(ui.getByLabelText("Amount in rupees").value, "234.5");
  await tap("Save expense");
  await tap("Voice");
  await tap("Start listening");
  await find(/Voice unavailable/);
  await tap("Back");
  dom.window.SpeechRecognition = class {
    start() {
      this.onresult({ results: [[{ transcript: "120 chai" }]] });
    }
  };
  await tap("Voice");
  await tap("Start listening");
  await tap("Review entry");
  assert.equal(ui.getByLabelText("Amount in rupees").value, "120");
  await tap("Back");
  await tap("Save draft");
  await tap("Back");
  await tap("Resume draft");
  assert.equal(ui.getByLabelText("Amount in rupees").value, "120");
  await tap("Back");
  await tap("Discard");
  assert.equal(ui.queryByText("Resume draft"), null);
  await tap("Ask");
  await tap("Biggest category");
  await find(/leads with/);
  await tap("Back");
  await tap("More");
  await tap("Household");
  await tap("Add tracker");
  fill("Name", "Daily milk");
  fill("Amount in rupees", "60");
  await tap("Save tracker");
  const d = new Date();
  const today = [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
  await tap(today);
  await find("1 day · ₹60");
  await tap("Add tracker");
  await tap("Bill");
  fill("Name", "Internet");
  fill("Amount in rupees", "800");
  await tap("Save bill");
  await tap("Mark paid");
  await tap("Use remaining amount");
  await tap("Confirm payment");
  await find("Settled");
  await tap("Add tracker");
  await tap("Bill");
  fill("Name", "Water");
  fill("Amount in rupees", "450");
  fireEvent.click(ui.getByRole("switch"));
  await tap("Save bill");
  await tap("Mark paid");
  await tap("Use remaining amount");
  await tap("Confirm payment");
  const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  await find(
    new RegExp(
      "Bill · " +
        next.getFullYear() +
        "-" +
        String(next.getMonth() + 1).padStart(2, "0"),
    ),
  );
  await tap("Back");
  await tap("Udhaar");
  await tap("Add lent");
  fill("Person", "Demo friend");
  fill("Amount in rupees", "450");
  await tap("Save lent");
  await tap("Record repayment");
  fill("Amount paid", "200");
  await tap("Confirm payment");
  await find("₹250 outstanding");
  await tap("Back");
  await tap("Goals");
  await tap("Add goal");
  fill("Name", "Laptop");
  fill("Amount in rupees", "3000");
  await tap("Save goal");
  await tap("Add savings");
  fill("Amount paid", "1000");
  await tap("Confirm payment");
  await find("₹2,000 to go");
  await tap("Back");
  await tap("Categories");
  await tap("Add category");
  fill("Name", "Wellness");
  await tap("Health");
  await tap("Save category");
  await find("Wellness");
  await tap("Back");
  await tap("Activity");
  fill("Search transactions", "Corner Mart");
  await find("−₹234.50");
  await tap("Calendar & filters");
  fill("Minimum ₹", "300");
  await find("No matching transactions.");
  await tap("Clear filters");
  await tap("Show list");
  await click("Corner Mart");
  fill("Description", "Edited merchant");
  await tap("Save changes");
  await click("Edited merchant");
  await tap("Remove record");
  await tap("Confirm removal");
  assert.equal(ui.queryByText("Edited merchant"), null);
  await tap("Add");
  await tap("Split");
  fill("Bill name", "Pizza party");
  fill("Amount in rupees", "600");
  fill("Other people, separated by commas", "A, B");
  await tap("Save split");
  await tap("More");
  await tap("Udhaar");
  await find("₹400 outstanding");
  await tap("Back");
  await tap("Home");
  await tap("Appearance");
  await tap("Add");
  fill("Amount in rupees", "350");
  fill("Description", "Subscription");
  const old = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  fill(
    "Date",
    old.getFullYear() +
      "-" +
      String(old.getMonth() + 1).padStart(2, "0") +
      "-01",
  );
  fireEvent.click(ui.getByRole("switch"));
  await tap("Save expense");
  await tap("Review recurring expense");
  await tap("Save expense");
  assert.equal(ui.queryByText("Review recurring expense"), null);
  await tap("More");
  await click("Privacy & security");
  await find("Privacy policy");
  assert.equal(ui.queryByText("Delete account"), null);
  await click("Close");
  await click("हिन्दी");
  await find("पसंद बदलें");
  assert.ok(ui.getByRole("button", { name: "सेटिंग्स" }));
});
test("screen tour renders every destination without a cloud connection", async (t) => {
  const dom = new JSDOM(await readFile("dist/preview.html", "utf8"), {
    url: "http://localhost:8197/preview.html?tour",
    runScripts: "dangerously",
    pretendToBeVisual: true,
    beforeParse(w) {
      w.ResizeObserver = class {
        observe() {}
        disconnect() {}
        unobserve() {}
      };
    },
  });
  t.after(() => dom.window.close());
  const root = dom.window.document.querySelector("#root");
  const select = dom.window.document.querySelector("select");
  const options = [...select.options].slice(1);
  assert.equal(options.length, 23);
  for (const option of options) {
    fireEvent.change(select, { target: { value: option.value } });
    await new Promise((resolve) => setTimeout(resolve, 65));
    assert.ok(root.textContent.trim().length > 5, option.label);
    if (option.value === "Splash") {
      fireEvent.click(await within(root).findByText(/Start preview/));
      await within(root).findByText("Get started");
    }
    if (option.value === "Add") assert.match(root.textContent, /Save expense/);
    if (option.value === "More") assert.match(root.textContent, /Preferences/);
    if (option.value === "Sign in")
      assert.match(root.textContent, /Preview only/);
  }
});
