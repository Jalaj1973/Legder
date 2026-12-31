import { test } from "node:test";
import assert from "node:assert/strict";
import cloud from "../src/account/cloud.ts";
import { webcrypto } from "node:crypto";
const { LEDGER_TEST_EMAIL: email, LEDGER_TEST_PASSWORD: password } =
  process.env;
test(
  "Supabase login, save, sign out, sign in and reload",
  { skip: !email || !password },
  async (t) => {
    const client = cloud.connect();
    assert.ok(client);
    t.after(() => client.auth.signOut({ scope: "local" }));
    const login = async () => {
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      return cloud.loadAccount(client, data.user.id);
    };
    const account = await login();
    const p = {
      hi: true,
      profiles: [1, 3],
      goal: 1,
      quick: 1,
      budget: 1500000,
    };
    await account.save({ ...p, hi: false });
    await account.save(p);
    const label = webcrypto.randomUUID();
    await account.add(5510, label);
    await client.auth.signOut({ scope: "local" });
    const loaded = await login();
    assert.deepEqual(loaded.prefs, p);
    assert.equal(
      loaded.recent().find((x) => x.description === label)?.amount,
      5510,
    );
  },
);
