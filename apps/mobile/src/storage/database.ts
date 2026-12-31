import type { SQLiteDatabase } from "expo-sqlite";
import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";

const keyId = "ledger.guest.v1";
export async function initialize(db: SQLiteDatabase) {
  const cipher = await db.getFirstAsync<{ cipher_version: string }>(
    "PRAGMA cipher_version",
  );
  if (!cipher?.cipher_version) throw new Error("Encrypted storage unavailable");
  let key = await SecureStore.getItemAsync(keyId);
  if (key === null) {
    const bytes = await Crypto.getRandomBytesAsync(32);
    key = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    await SecureStore.setItemAsync(keyId, key, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  }
  if (!/^[a-f0-9]{64}$/.test(key)) throw new Error("Invalid storage key");
  await db.execAsync(`PRAGMA key = "x'${key}'"`);
  const version = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version",
  );
  if (!version || version.user_version > 1)
    throw new Error("Unsupported schema");
  if (version.user_version === 0)
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
 CREATE TABLE expenses (
 id TEXT PRIMARY KEY NOT NULL,
 amount_minor INTEGER NOT NULL CHECK(amount_minor BETWEEN 1 AND 9007199254740991),
 description TEXT NOT NULL CHECK(length(description) BETWEEN 1 AND 80),
 created_at INTEGER NOT NULL
 ) STRICT;
 CREATE INDEX expenses_recent ON expenses(created_at DESC);
 PRAGMA user_version=1;`);
    });
}
