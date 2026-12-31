# Ledger Android release review

The build in GitHub Actions is a test build. Do not submit its debug signature. Keep the upload key outside Git. Confirm the application ID before first publication. Configure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY for the release. Never bundle an admin key. Verify production signing, installed app behavior and the Play pre-launch report on the exact release artifact.

## Play Console draft

- Privacy policy — https://github.com/Jalaj1973/Legder/blob/main/docs/privacy.md
- Account deletion — https://github.com/Jalaj1973/Legder/blob/main/docs/delete-account.md
- Financial features — describe personal budgeting and expense tracking under Other if the form has no specific budget category. Ledger records cash, debts and transfers entered by users. It does not initiate payments, issue loans, broker investments or connect to bank accounts.
- Data safety — review email, user IDs, financial information, user-generated notes and names, app interactions/preferences, optional photos and voice input. Include service logs and SDK diagnostics, identifiers and performance data as applicable. Specify authentication, account management and app functionality. Cloud use is optional in guest mode. Verify whether speech is processed remotely, what providers retain, and whether a service-provider or user-directed transfer exception actually applies before declaring sharing. Verify encryption in transit for every SDK. Review [ML Kit](https://developers.google.com/ml-kit/android-data-disclosure) and [Play guidance](https://support.google.com/googleplay/android-developer/answer/10787469).
- Deletion — users can delete in-app or request it by email. Support must verify mailbox ownership and the exact account before deletion, explain shared-ledger effects, use Supabase Auth administration and confirm completion. Never solicit a password. Confirm operational log and backup retention with the hosting provider before publishing.
- App access — provide reviewers a dedicated account with fictional records through Play Console, never in Git.

## Device checks

1. Install fresh on Android 9, 13 and 16. Confirm no sensitive prompts at launch. Enter a manual expense.
2. Choose a single receipt via the picker, cancel and retry. Check camera allow, denial, permanent denial and revocation. Only Android 9 or earlier should need legacy write access. Check that scan attachments start off and an explicit attachment is retained.
3. Run voice entry with and without a recognition service. Test deny, allow, revoke and typing fallback. Reopen device settings from Privacy & security.
4. Check the public links while signed out. With disposable accounts test wrong password, cancel, deletion, re-login rejection, member access and guest separation. Never use real records.
