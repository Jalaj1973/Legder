# Ledger

INR expense tracking for Android and iOS. Sign in before onboarding to store expenses and preferences in Supabase. Use synthetic data. Guest records have no cloud backup or recovery yet.

## Local development

Use Node 22 and pnpm 10.28.2 (pinned in package.json). From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm android
# Or on macOS with Xcode and CocoaPods
pnpm ios
```

Use a simulator or a connected development device. Android requires the Android SDK and JDK 17. These commands build a native client. Expo Go lacks SQLCipher. Run `pnpm start` for subsequent JS-only changes. Rebuild after changing native dependencies or plugins. Guest mode needs no API keys. To enable accounts, copy apps/mobile/.env.example to apps/mobile/.env.local and fill in only the project URL and publishable key. Restart Expo after changing these values.

## Code ownership

| Path | Responsibility |
| --- | --- |
| apps/mobile/src/app | Expo Router entry points and database lifecycle |
| apps/mobile/src/features/home | Expense entry and recent activity |
| apps/mobile/src/storage | SecureStore key, SQLCipher migration, Drizzle queries |
| packages/core/src | Platform-independent money rules and tests |
| supabase/migrations | Versioned PostgreSQL changes for optional personal sync |
| supabase/tests | In-memory PostgreSQL policy tests with simulated auth |
| .github/workflows | Type checks, tests and JS bundle exports |

Add each new workflow under features and keep routes thin. Move reusable financial rules into core. Core must never import Expo, React or storage code. Database reads should be bounded. Keep local migration SQL and Drizzle columns aligned and bump user_version inside a transaction for every schema change.

## Data boundaries

The native guest database keeps entries and preferences on the device. Signed-in users read from Supabase on login or manual refresh. Preferences are saved on completing setup or changing language. Expenses are saved online before leaving the entry screen. Guest records are separate and never uploaded. No offline write queue exists for signed-in accounts. Native sessions use the encrypted SQLite settings table. Web sessions use browser storage, so sign out on shared devices.

## Browser preview

Run `cd apps/mobile && npm run preview && python3 -m http.server 8197 --bind 127.0.0.1 --directory dist` and visit http://127.0.0.1:8197/preview.html. Guest entries are sample data reset on reload. Accounts use the configured project. Run `node --test preview/flow.test.mjs` from apps/mobile after building to exercise guest onboarding. The live test in preview/live.test.mjs requires an isolated disposable account and writes test data. Never use a personal account for it.

The migrations in supabase/migrations are already applied to the hosted Ledger project. For a new environment apply them in timestamp order. The local Supabase CLI defaults differ from hosted email confirmation settings.

## Release checks still required

- On both platforms, save an expense offline, force quit, reopen and verify persistence. Verify a build without SQLCipher refuses to start and an incorrect key cannot open the database.
- Test lost keys, uninstall, device backup exclusions and recovery. Guest data may be permanently lost if the key disappears.
- Review app identifiers, signing, app lock, privacy disclosures and dependency support before release. Keep financial details out of logs.
- Test real Supabase authorization, sync conflicts and backup restoration before accepting real cloud data.

## Finance screens and storage

Open [the account preview](http://127.0.0.1:8197/preview.html) or [the separate sample dashboard](http://127.0.0.1:8197/preview.html?demo). The sample page bypasses authentication and resets on refresh. Rebuild the preview with the script above after changes. Serve the whole dist directory over localhost for the OCR worker and English model.

The finance screens are in apps/mobile/src/finance. Ledger records use integer paise, dates in local calendar time and a revision number for concurrent edits. The records migration adds ledger_records and ledger_members. Existing expenses remain readable. Edits overlay the original by ID, and removal uses a tombstone. Optional small receipt photos are stored within the record and visible to anyone with access to that ledger. An original expense or tombstone can remain in storage after removal.

Create a separate Family ledger under More. Add another registered account by its ID. Members can see all family entries and edit their own. The owner can edit all and revoke access. Refresh after membership changes. A previously loaded copy stays in memory until refreshed. Personal entries stay separate.

The assistant uses local classification and supported question patterns. Voice depends on system speech services. Bill payments, savings progress and IOUs are tracking records, with money movements logged separately. Recurring transactions prompt for review. An equal split records the whole purchase as paid by the user and tracks aggregate repayments. No bank connection or funds transfer takes place.

## Verification

Run pnpm check at the root. From apps/mobile run npm run preview, followed by node --import tsx --test preview/flow.test.mjs preview/model.test.mjs. The tests use guest records and simulated speech. Only use disposable isolated accounts for live.test.mjs and sharing.test.mjs. These write cloud data. No test credentials belong in version control.
