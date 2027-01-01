# Ledger privacy policy

Ledger is a personal and household expense tracker maintained by Jalaj Balodi. Contact **storagejalaj11@gmail.com** for access, correction, privacy and deletion requests.

## What Ledger uses

- **Guest mode.** The Android app stores guest preferences, financial records and optional receipt attachments on the device in an encrypted database. Clearing app storage deletes them. Guest entries are separate from your account.
- **Drafts and session recovery.** Android stores unfinished entries, selected attachments, receipt fields, typed text, search filters and navigation state in the encrypted device database. Drafts stay local until you save an entry. Discard a draft to remove it. Signing out clears the signed-in account’s drafts and navigation state on this device. Guest drafts remain separate.
- **Account mode.** Supabase handles email and password authentication, account identifiers and sessions. Ledger sends preferences and entries over HTTPS to Supabase for storage and synchronization. Entries may include balances, income, expenses, notes, bill dates, names you enter, repayments and attached photos. Service logs may include IP addresses and request metadata for operation and abuse prevention.
- **Households.** People with access to a family ledger can read its entries, names, notes and attachments. Owners can manage members. Personal ledgers remain separate.
- **Receipts.** Camera access is optional. On Android 9 and earlier the camera integration also requests storage write access. You can select an individual photo or enter details manually. Text recognition runs on the device using Google ML Kit. Its SDK may send diagnostic and usage information to Google. A selected attachment syncs when saved in an account ledger. Original gallery photos are unaffected.
- **Voice.** When you start listening, the Android speech service uses your microphone and may process audio online according to its own privacy terms. Ledger uses the transcript to draft an entry. Ledger does not retain raw audio. You can type instead. Revoke camera or microphone access at any time in Android settings.
- **Support.** Emailing us provides your email address and message for responding and verifying requests. Do not send passwords or financial records.

Ledger does not sell your information or use it for advertising. Service providers process data to operate the features described above. [Google ML Kit disclosures](https://developers.google.com/ml-kit/android-data-disclosure) and [Supabase privacy information](https://supabase.com/privacy) provide additional details.

## Retention and control

Account data is retained while the account exists. Removing an entry hides it from the ledger and a synchronization record may persist until account deletion. You can edit your entries and preferences in the app. [Delete your account and associated data](delete-account.md) in Ledger or by email without reinstalling the app. Successful account deletion removes active data immediately, including owned family ledgers and your contributions elsewhere. Provider backups and operational logs may remain until they rotate. Guest data must be cleared separately on your device.
