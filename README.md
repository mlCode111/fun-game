# Christmas Arcade

Open index.html locally for offline play. For public scores, apply the SQL in supabase/migrations to a Supabase project. Import this repository into Vercel with the Other preset and set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY before deploying. Only use a browser-safe sb_publishable_ key. The build embeds both values in the page.

The leaderboard shows the best run per browser profile. Nicknames are public and do not authenticate players. Runs are client-reported and can be forged. Add server-side validation and rate limits before awarding prizes.

To verify a release, post a unique nickname after playing, close the first browser and check the Hall of Fame from another device. Refresh to confirm the score and streak.
