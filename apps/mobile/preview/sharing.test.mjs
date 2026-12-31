import { test } from "node:test";
import assert from "node:assert/strict";
import cloud from "../src/account/cloud.ts";
import model from "../src/finance/model.ts";
test(
  "isolated accounts, edits, optimistic conflict, family grant and revocation",
  { skip: !process.env.LEDGER_FIXTURES },
  async (t) => {
    const clients = await Promise.all(
      JSON.parse(process.env.LEDGER_FIXTURES).map(async ({ id, pwd }) => {
        const client = cloud.connect();
        t.after(() => client.auth.signOut({ scope: "local" }));
        const { error } = await client.auth.signInWithPassword({
          email: id + "@example.invalid",
          password: pwd,
        });
        if (error) throw error;
        return {
          client,
          id,
          source: (await cloud.loadAccount(client, id)).source,
        };
      }),
    );
    const [a, b] = clients;
    const own = a.source.books[0];
    const item = {
      ...model.newItem(),
      name: "Test",
      id: "fixture",
      amount: 500,
    };
    const saved = await a.source.put(own, item);
    await a.source.put(own, { ...saved, amount: 800 });
    await assert.rejects(a.source.put(own, saved));
    assert.equal((await a.source.load(own))[0].amount, 800);
    assert.deepEqual(await b.source.load(own), []);
    const family = await a.source.create();
    await a.source.member(family.id, b.id, false);
    const shared = (await cloud.loadAccount(b.client, b.id)).source;
    assert.equal(shared.books[1].id, family.id);
    const purchase = await shared.put(family, item);
    const other = await a.source.put(family, { ...item, id: "second" });
    assert.equal((await a.source.load(family)).length, 2);
    await assert.rejects(shared.put(family, other));
    await shared.put(family, { ...purchase, removed: true });
    assert.equal((await a.source.load(family)).length, 1);
    await a.source.member(family.id, b.id, true);
    assert.deepEqual(await shared.load(family), []);
    await assert.rejects(shared.put(family, { ...item, id: "third" }));
  },
);
