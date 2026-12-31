import type { SupabaseClient } from "@supabase/supabase-js";
import { newItem, schema, dateKey, type Item } from "./model";
import type { Expense } from "../storage/expenses";
export type Book = {
  name: string;
  id: string;
  owner: boolean;
  members: string[];
};
export type Source = {
  books: Book[];
  user?: string;
  create?: () => Promise<Book>;
  member?: (id: string, user: string, remove: boolean) => Promise<void>;
  load: (book: Book) => Promise<Item[]>;
  put: (book: Book, item: Item) => Promise<Item>;
};
export const personal = {
  name: "Personal",
  id: "local",
  owner: true,
  members: [],
};
export function legacy(rows: Expense[]): Item[] {
  return rows.map((r) => ({
    ...newItem(),
    id: r.id,
    created: r.createdAt,
    name: r.description,
    date: dateKey(new Date(r.createdAt)),
    amount: r.amount,
  }));
}
const merge = (a: Item[], b: Item[]) =>
  Array.from(new Map([...a, ...b].map((r) => [r.id, r])).values()).filter(
    (r) => !r.removed,
  );
export function localSource(
  initial: Item[],
  read?: () => Item[],
  write?: (item: Item) => void,
): Source {
  let records: Item[] = [];
  return {
    books: [personal],
    async load() {
      return merge(initial, read?.() ?? records);
    },
    async put(_, item) {
      const saved = { ...item, version: item.version + 1 };
      if (write) write(saved);
      else records = [...records, saved];
      return saved;
    },
  };
}
export async function cloudSource(
  client: SupabaseClient,
  user: string,
  id: string,
  expenses: Expense[],
): Promise<Source> {
  const books: Book[] = [{ ...personal, id }];
  const { data: owned } = await client
    .from("ledgers")
    .select("id")
    .eq("name", "Family")
    .eq("owner_id", user)
    .throwOnError();
  const { data: members } = await client
    .from("ledger_members")
    .select("member_id,ledger_id")
    .throwOnError();
  for (const r of owned)
    books.push({
      id: r.id,
      owner: true,
      name: "Family",
      members: members
        .filter((m) => m.ledger_id === r.id)
        .map((m) => m.member_id),
    });
  for (const r of members.filter((m) => m.member_id === user))
    books.push({
      id: r.ledger_id,
      owner: false,
      name: "Shared " + r.ledger_id.slice(0, 5),
      members: [],
    });
  return {
    books,
    user,
    async create() {
      const { data } = await client
        .from("ledgers")
        .insert({ owner_id: user, name: "Family" })
        .select("id")
        .single()
        .throwOnError();
      const book = { name: "Family", id: data.id, owner: true, members: [] };
      books.push(book);
      return book;
    },
    async member(ledger_id, member_id, remove) {
      const table = client.from("ledger_members");
      if (remove)
        await table
          .delete()
          .match({ ledger_id, member_id })
          .select()
          .single()
          .throwOnError();
      else await table.insert({ ledger_id, member_id }).throwOnError();
    },
    async load(book) {
      const list: Item[] = [];
      for (;;) {
        const { data } = await client
          .from("ledger_records")
          .select("*")
          .eq("ledger_id", book.id)
          .order("id")
          .range(list.length, list.length + 99)
          .throwOnError();
        for (const r of data) {
          const parsed = schema.safeParse(r.payload);
          if (!parsed.success) throw Error("Invalid shared record");
          list.push({
            ...parsed.data,
            id: r.id,
            version: r.version,
            author: r.author,
          });
        }
        if (data.length < 100) break;
      }
      return merge(book.id === id ? legacy(expenses) : [], list);
    },
    async put(book, item) {
      const payload = schema.parse(item);
      const values = { payload, version: item.version + 1 };
      const table = client.from("ledger_records");
      const query = item.version
        ? table
            .update(values)
            .match({ ledger_id: book.id, id: item.id, version: item.version })
        : table.insert({
            ...values,
            ledger_id: book.id,
            id: item.id,
            author: user,
          });
      const { data } = await query
        .select("author,version")
        .single()
        .throwOnError();
      return {
        ...payload,
        id: item.id,
        version: data.version,
        author: data.author,
      };
    },
  };
}
