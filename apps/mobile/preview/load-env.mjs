import { existsSync } from "node:fs";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
export const env = Object.fromEntries(
  ["EXPO_PUBLIC_SUPABASE_URL", "EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY"].map(
    (name) => ["process.env." + name, JSON.stringify(process.env[name] || "")],
  ),
);
