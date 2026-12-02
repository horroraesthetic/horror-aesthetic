# HORROR AESTHETIC accounts

The GitHub Pages site and the Android WebView use the same Supabase project. Diary data and film lists are private account records. The public profile RPC exposes a separate, opt-in selection of favorites, reviews and list snapshots.

## Connect a project

1. Create a Supabase project owned by HORROR AESTHETIC. Apply [the migration](migrations/20261201000100_shared_accounts.sql) using the project's SQL editor or the linked Supabase CLI.
2. Enable email and password sign-in with email confirmation. In Auth URL Configuration, set the Site URL to `https://horroraesthetic.github.io/horror-aesthetic/account/` and add that exact URL to Redirect URLs. Use custom SMTP for mail to the public. Test a new signup, confirmation and password reset with a test address before enabling signups for visitors.
3. Put the project URL and **publishable** key in [account/config.js](../account/config.js). The legacy `anon` key also works. Project secrets and the `service_role` key belong in Supabase and are never part of the static build.
4. Publish the GitHub Pages changes together. For a later config edit, bump the config URL version in `account/sync.js` and the service worker cache version. The installed Android app loads the shared account page from the site.

## Data

An unsigned-in browser keeps its existing local records. The owner can copy them into the account after signing in. The account's offline copy and sync base use separate keys per account. Signing out flushes outstanding changes and clears that account's local diary and lists.

Sync compares revisions before updating cloud data. Changes to different films and lists merge. When two devices edit the same field of the same record, the pending device's edit takes precedence. Concurrent changes to viewing dates and list membership are reconciled.

Profile publication is off by default. Display name, handle and explicitly selected profile content are separate from notes, email and cloud diary data. Public requests cannot read the private tables. Publishing a list makes a snapshot of its title and films. Save the profile again to refresh it.
