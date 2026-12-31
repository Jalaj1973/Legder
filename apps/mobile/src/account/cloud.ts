import { cloudSource, type Source } from "../finance/books";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Expense } from "../storage/expenses";
export type Preferences = {
  hi: boolean;
  profiles: number[];
  goal: number;
  quick: number;
  budget: number;
};
export type Store = {
  source?: Source;
  recent: () => Expense[];
  since: (date: number) => Expense[];
  add: (amount: number, description: string) => unknown;
  prefs?: Preferences;
  save?: (p: Preferences) => Promise<void>;
};
export function connect(storage?: StorageAdapter) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key
    ? createClient(url, key, {
        auth: {
          storage,
          detectSessionInUrl: false,
          persistSession: true,
          autoRefreshToken: true,
          storageKey: "ledger-" + new URL(url).hostname,
        },
      })
    : null;
}
type StorageAdapter = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};
export async function loadAccount(
  client: SupabaseClient,
  userId: string,
): Promise<Store> {
  const { data: prefs } = await client
    .from("ledger_preferences")
    .select("hi,profiles,goal,quick,budget")
    .eq("user_id", userId)
    .maybeSingle()
    .throwOnError();
  const find = () =>
    client
      .from("ledgers")
      .select("id")
      .eq("owner_id", userId)
      .eq("name", "Personal")
      .maybeSingle()
      .throwOnError();
  let { data: ledger } = await find();
  if (!ledger) {
    const { error } = await client
      .from("ledgers")
      .insert({ owner_id: userId, name: "Personal" });
    if (error && error.code !== "23505") throw error;
    ledger = (await find()).data;
  }
  if (!ledger) throw Error("Ledger unavailable");
  const id = ledger.id;
  const rows: Expense[] = [];
  for (;;) {
    const { data } = await client
      .from("expenses")
      .select("id,amount_minor,description,created_at")
      .eq("ledger_id", id)
      .order("created_at", { ascending: false })
      .order("id")
      .range(rows.length, rows.length + 499)
      .throwOnError();
    for (const r of data)
      rows.push({
        id: r.id,
        amount: r.amount_minor,
        description: r.description,
        createdAt: Date.parse(r.created_at),
      });
    if (data.length < 500) break;
  }
  return {
    source: await cloudSource(client, userId, id, rows),
    prefs: prefs ?? undefined,
    recent: () => rows.slice(0, 25),
    since: (date) => rows.filter((r) => r.createdAt >= date),
    async save(p) {
      await client
        .from("ledger_preferences")
        .upsert({ ...p, user_id: userId })
        .throwOnError();
    },
    async add(amount, description) {
      const createdAt = Date.now();
      const { data } = await client
        .from("expenses")
        .insert({
          ledger_id: id,
          amount_minor: amount,
          description,
          created_at: new Date(createdAt).toISOString(),
        })
        .select("id")
        .single()
        .throwOnError();
      rows.unshift({ id: data.id, amount, description, createdAt });
    },
  };
}
