import { randomUUID } from "expo-crypto";
import { drizzle } from "drizzle-orm/expo-sqlite";
import { desc, gte } from "drizzle-orm";
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import type { SQLiteDatabase } from "expo-sqlite";
const expenses = sqliteTable("expenses", {
  id: text("id").primaryKey(),
  amount: integer("amount_minor").notNull(),
  description: text("description").notNull(),
  createdAt: integer("created_at").notNull(),
});
export type Expense = typeof expenses.$inferSelect;
export function expenseStore(connection: SQLiteDatabase) {
  const db = drizzle(connection);
  return {
    since: (date: number) =>
      db.select().from(expenses).where(gte(expenses.createdAt, date)).all(),
    recent: () =>
      db
        .select()
        .from(expenses)
        .orderBy(desc(expenses.createdAt))
        .limit(25)
        .all(),
    add: (amount: number, description: string) =>
      db
        .insert(expenses)
        .values({
          id: randomUUID(),
          amount,
          description,
          createdAt: Date.now(),
        })
        .run(),
  };
}
