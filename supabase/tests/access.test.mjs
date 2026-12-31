import { PGlite } from "@electric-sql/pglite";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
test("personal expenses are isolated by ledger owner", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
 create role authenticated;
 create role anon;
 create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values (gen_random_uuid()),(gen_random_uuid());
 create function auth.uid() returns uuid language sql as
 $$ select current_setting('test.uid')::uuid $$;
 grant usage on schema auth to authenticated;
 `);
  await db.exec(
    await readFile(
      new URL("../migrations/20261230000100_personal.sql", import.meta.url),
      "utf8",
    ),
  );
  await db.exec(
    await readFile(
      new URL("../migrations/20261231000100_preferences.sql", import.meta.url),
      "utf8",
    ),
  );
  await db.exec(
    await readFile(
      new URL("../migrations/20261231000200_records.sql", import.meta.url),
      "utf8",
    ),
  );
  const [a, b] = (await db.query("select id from auth.users")).rows;
  await db.exec(`set role authenticated; set test.uid='${a.id}'`);
  await db.exec(
    "insert into ledger_preferences(budget) values (100); update ledger_preferences set hi=true",
  );
  await assert.rejects(
    db.exec("update ledger_preferences set profiles='{7}'"),
    { code: "23514" },
  );
  const ledger = (
    await db.query("insert into ledgers(name) values ('Home') returning id")
  ).rows[0].id;
  const insert = `insert into expenses values ('${ledger}',gen_random_uuid(),100,'Milk',now())`;
  await db.exec(insert);
  assert.equal((await db.query("select * from expenses")).rows.length, 1);
  await assert.rejects(db.exec("delete from expenses"), { code: "42501" });
  await db.exec(`set test.uid='${b.id}'`);
  for (const table of ["ledgers", "expenses", "ledger_preferences"])
    assert.deepEqual((await db.query("select * from " + table)).rows, []);
  await assert.rejects(db.exec(insert), { code: "42501" });
  await assert.rejects(
    db.exec(`insert into ledgers(name,owner_id) values ('Home','${a.id}')`),
    { code: "42501" },
  );
  await assert.rejects(
    db.exec(`insert into ledger_preferences(user_id) values ('${a.id}')`),
    { code: "42501" },
  );
  assert.equal(
    (await db.query("update ledger_preferences set budget=1 returning *")).rows
      .length,
    0,
  );
  await db.exec(`set test.uid='${a.id}'`);
  const family = (
    await db.query("insert into ledgers(name) values ('Family') returning id")
  ).rows[0].id;
  await assert.rejects(
    db.exec(`insert into ledger_members values ('${ledger}','${b.id}')`),
    { code: "42501" },
  );
  await db.exec(`insert into ledger_members values ('${family}','${b.id}');
  insert into ledger_records(ledger_id,id,payload) values ('${family}','a','{}'),('${ledger}','b','{}');
  set test.uid='${b.id}'`);
  assert.equal((await db.query("select * from ledger_records")).rows.length, 1);
  assert.equal(
    (await db.query("update ledger_records set version=2 returning id")).rows
      .length,
    0,
  );
  await db.exec(
    `insert into ledger_records(ledger_id,id,payload) values ('${family}','c','{}')`,
  );
  assert.equal(
    (
      await db.query(
        "update ledger_records set version=2 where version=1 returning id",
      )
    ).rows.length,
    1,
  );
  await db.exec(
    `set test.uid='${a.id}';delete from ledger_members;set test.uid='${b.id}'`,
  );
  assert.equal((await db.query("select * from ledger_records")).rows.length, 0);
  await db.exec("set role anon");
  await assert.rejects(db.query("select * from ledger_preferences"), {
    code: "42501",
  });
  await assert.rejects(db.query("select * from expenses"), { code: "42501" });

  await db.exec(`reset role;
    insert into ledger_members values ('${family}','${b.id}');
    delete from auth.users where id='${b.id}'`);
  assert.equal((await db.query("select * from ledger_members")).rows.length, 0);
  assert.equal((await db.query("select * from ledger_records")).rows.length, 2);
  await db.exec(`delete from auth.users where id='${a.id}'`);
  for (const table of [
    "ledger_records",
    "ledgers",
    "ledger_preferences",
    "expenses",
  ])
    assert.equal(
      (await db.query("select * from " + table)).rows.length,
      0,
      table,
    );
});
