import { localSource, legacy } from "../finance/books";
import { useMemo } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { expenseStore } from "../storage/expenses";
import { connect, type Preferences } from "../account/cloud";
import Account from "../account/Account";
export default function Home({ task }: { task: string }) {
  const db = useSQLiteContext();
  const props = useMemo(() => {
    db.execSync(
      "create table if not exists settings (key text primary key,value text not null)",
    );
    const storage = {
      getItem: (k: string) =>
        db.getFirstSync<{ value: string }>(
          "select value from settings where key=?",
          k,
        )?.value ?? null,
      setItem: (k: string, v: string) => {
        db.runSync("insert or replace into settings values (?,?)", k, v);
      },
      removeItem: (k: string) => {
        db.runSync("delete from settings where key=?", k);
      },
    };
    db.execSync(
      "create table if not exists records(id text primary key,payload text not null)",
    );
    return {
      storage,
      client: connect(storage),
      guest: {
        ...expenseStore(db),
        source: localSource(
          legacy(expenseStore(db).since(0)),
          () =>
            db
              .getAllSync<{ payload: string }>(
                "select payload from records order by rowid desc",
              )
              .map((r) => JSON.parse(r.payload)),
          (r) => {
            db.runSync(
              "insert or replace into records values (?,?)",
              r.id,
              JSON.stringify(r),
            );
          },
        ),
        get prefs() {
          return JSON.parse(storage.getItem("guest") ?? "null");
        },
        async save(p: Preferences) {
          storage.setItem("guest", JSON.stringify(p));
        },
      },
    };
  }, [db]);
  return <Account task={task} {...props} />;
}
