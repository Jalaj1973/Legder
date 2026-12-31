// Auth identifies the caller. Never accept an account identifier from a client.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (status: number) =>
  Response.json({ deleted: status === 200 }, { status, headers: cors });
Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS")
    return new Response(null, { headers: cors });
  if (request.method !== "POST") return reply(405);
  const auth = request.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return reply(401);
  const input = await request.json().catch(() => null);
  if (
    input?.confirm !== "DELETE" ||
    typeof input.password !== "string" ||
    !input.password ||
    input.password.length > 4096 ||
    Object.keys(input).length !== 2
  )
    return reply(400);
  const base = Deno.env.get("SUPABASE_URL") + "/auth/v1";
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const admin = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  try {
    const user = await fetch(base + "/user", {
      headers: { apikey: anon, Authorization: auth },
    });
    if (!user.ok) return reply(401);
    const { id, email } = await user.json();
    if (!id || !email) return reply(403);
    const check = await fetch(base + "/token?grant_type=password", {
      method: "POST",
      headers: { apikey: anon, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: input.password }),
    });
    if (!check.ok) return reply(check.status === 429 ? 429 : 403);
    const session = await check.json();
    if (session.user?.id !== id) return reply(403);
    const deleted = await fetch(
      base + "/admin/users/" + encodeURIComponent(id),
      {
        method: "DELETE",
        headers: { apikey: admin, Authorization: "Bearer " + admin },
      },
    );
    return reply(deleted.ok ? 200 : 502);
  } catch {
    return reply(503);
  }
});
