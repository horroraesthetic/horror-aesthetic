# HORROR AESTHETIC accounts

The GitHub Pages site and the Android WebView use the same Supabase project. Diary data and film lists are private account records. The public profile RPC exposes a separate, opt-in selection of favorites, reviews and list snapshots.

## Connect a project

1. Create a Supabase project owned by HORROR AESTHETIC. Apply the [migrations](migrations/) in order using the project's SQL editor or the linked Supabase CLI. Review the project-specific creator account migration before applying it to a different project.
2. Enable email and password sign-in with email confirmation. In Auth URL Configuration, set the Site URL to `https://horroraesthetic.github.io/horror-aesthetic/account/` and add that exact URL to Redirect URLs. Use custom SMTP for mail to the public. Test a new signup, confirmation and password reset with a test address before enabling signups for visitors.
3. Put the project URL and **publishable** key in [account/config.js](../account/config.js). The legacy `anon` key also works. Project secrets and the `service_role` key belong in Supabase and are never part of the static build.
4. Publish the GitHub Pages changes together. For a later config edit, bump the config URL version in `account/sync.js` and the service worker cache version. The installed Android app loads the shared account page from the site.

## Data

An unsigned-in browser keeps its existing local records. The owner can copy them into the account after signing in. The account's offline copy and sync base use separate keys per account. Signing out flushes outstanding changes and clears that account's local diary and lists.

Sync compares revisions before updating cloud data. Changes to different films and lists merge. When two devices edit the same field of the same record, the pending device's edit takes precedence. Concurrent changes to viewing dates and list membership are reconciled.

Display name, handle and explicitly selected profile content are separate from notes, email and cloud diary data. Public requests cannot read the private tables. Publishing a list makes a snapshot of its title and films. Save the profile again to refresh it.

## Community

On the website and in Android the signup form offers a preselected option to join the directory. After email confirmation, only registrations with this option enabled receive an automatically listed public card with a random handle and direct messages enabled. No email address or registration name is copied into the card. Other accounts stay private. Existing settings are preserved on sign-in.

The owner can edit the card, disable messages, unlist it or make it private. Only signed-in viewers can read the feed. Posting, replying and liking require a listed public card. Unlisting hides the author's contributions from others. The author can still manage their own posts under My posts. Blocks apply to the feed and notifications. The post author can remove replies under their post, and the site creator can moderate discussions.

The website checks notifications while open. Android background checks require permission and depend on the OS job scheduler. Run [community.sql](tests/community.sql) only on an isolated local database with the project migrations applied. Its test accounts and social activity are rolled back.

Film discussions use the catalogue ID across the site and the Android WebView. Apply the film_discussions migration before deploying the client. Only root posts can carry a film key. Replies, likes and notifications use the regular community endpoints. The client resolves titles and artwork from its local catalogue and checks the selected key there. The database enforces key format, membership, visibility, blocks, retry safety and posting limits. Test with [film-discussions.sql](tests/film-discussions.sql) on an isolated local database after the community tests.

### Personal homepage

Apply the home_activity migration before enabling the homepage panels. Only authenticated sessions can call the read-only `home_activity()` RPC. It returns up to six public posts and reviews by accepted friends, omitting spoiler text. The weekly ranking counts distinct visible participants in film discussions and viewer reviews over the last seven days, with two people required per title. Hidden profiles and blocked pairs are excluded. The homepage labels its separate editorial selection when rankings are empty. Recommendation scoring runs in the browser using the existing diary. Run [home-activity.sql](tests/home-activity.sql) only in an isolated test database after applying all migrations.

### Movie night

Apply the movie_vote migration before publishing the voting page. A signed-in host can create up to 20 polls per 24 hours. An invitation contains an unlisted UUID in the URL fragment. Anyone signed in with the link can participate unless blocked by or blocking the host. One ballot per account can be changed until the host finishes. Only the total participation count and the caller's choice are returned before closing. A row lock serializes voting with the final draw. Invitations expire after 24 hours. Later poll creation removes expired rooms and their ballots in batches. The one-phone mode only stores the draft and counts in session storage. Run [movie-vote.sql](tests/movie-vote.sql) in an isolated database.

### Film clubs

Apply the film_clubs migration before deploying the clubs tab. Guests see six starter clubs built into the client. Signed-in viewers can browse club names and topics. Any viewer with a listed public profile can create or join an open club and read the full history once joined. An invitation is a link to the room, with no membership privileges. Leaving keeps existing posts in the room. Unlisting hides messages and founded clubs until the profile is listed again. Blocks apply to messages, reactions and directory visibility.

The authenticated `film_clubs` RPC handles all access. Only the author, club founder or site creator can delete a message. The founder or site creator can archive a viewer-created club. Read positions belong to individual members. Active chats refresh while visible, and unread badges appear in the web and WebView navigation. Club messages are outside the Android notification job. Run [film-clubs.sql](tests/film-clubs.sql) only in an isolated database after all migrations.

### Stories, photos, presence and voice

Apply the social_media migration before deploying the client. The private tables have RLS enabled and no client grants. Authenticated requests use the social_media RPC. One active story per listed account is visible to signed-in viewers for 24 hours. An upload replaces that viewer's previous story. Expired stories cannot be retrieved and are pruned on the next media write. A post may include one image, deleted with its parent. Direct audio requires the existing message permissions. Only the two participants can retrieve a recording, subject to blocks.

The client re-encodes photos as JPEG and records up to 30 seconds in WebM or MP4. Attachments are stored transactionally with a 128 KiB per-file ceiling. The database limits uploads to roughly 8 MiB per sender and 160 MiB overall. Monitor usage before expanding these limits. The client fetches the full content on demand. No media bucket or public download URLs are required.

Presence starts disabled. A viewer can opt in from the feed. A visible community or account page refreshes the signal, which lapses after 90 seconds of inactivity. Only listed, unblocked profiles appear online. The optional Picks tab ranks the latest 80 visible posts from other authors using friendships, follows, liked authors and films, and freshness. It returns up to 16 suggestions. The other feeds remain chronological.

Run [social-media.sql](tests/social-media.sql) on an isolated database after all migrations. The Android wrapper requires the updated MediaChrome implementation for local image selection and voice capture.
