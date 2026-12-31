import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { transformSync } from "esbuild";
test("account deletion requires the caller's token, confirmation and matching password identity", async () => {
  const code = await readFile(
    new URL("../functions/delete-account/index.ts", import.meta.url),
    "utf8",
  );
  let handle,
    deleted = [],
    valid = true,
    identity = "caller";
  runInNewContext(transformSync(code, { loader: "ts" }).code, {
    Response,
    Deno: { env: { get: (key) => key }, serve: (fn) => (handle = fn) },
    fetch: async (url, opts) => {
      if (url.endsWith("/user"))
        return Response.json(
          { id: "caller", email: "test@example.org" },
          { status: valid ? 200 : 401 },
        );
      if (url.includes("/token?"))
        return Response.json(
          { user: { id: identity } },
          { status: JSON.parse(opts.body).password === "correct" ? 200 : 400 },
        );
      assert.equal(opts.method, "DELETE");
      deleted.push(url);
      return Response.json({});
    },
  });
  const body = { password: "correct", confirm: "DELETE" };
  const call = async (data = body, token = true) =>
    (
      await handle(
        new Request("https://example.org", {
          method: "POST",
          headers: token ? { Authorization: "Bearer test" } : {},
          body: JSON.stringify(data),
        }),
      )
    ).status;
  assert.equal(await call(body, false), 401);
  assert.equal(await call({ ...body, id: "other" }), 400);
  assert.equal(await call({ password: "correct" }), 400);
  valid = false;
  assert.equal(await call(), 401);
  valid = true;
  assert.equal(await call({ ...body, password: "incorrect" }), 403);
  identity = "other";
  assert.equal(await call(), 403);
  assert.deepEqual(deleted, []);
  identity = "caller";
  assert.equal(await call(), 200);
  assert.deepEqual(deleted, ["SUPABASE_URL/auth/v1/admin/users/caller"]);
});
