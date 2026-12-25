# Christmas Arcade

Open index.html locally for offline play. Import mlCode111/fun-game into Vercel with the Other preset. Connect Neon Free in Storage to Production and redeploy. The server reads DATABASE_URL and creates christmas_arcade_runs on first use. Never expose that URL in browser code.

The leaderboard shows the best run per nickname per browser profile (ignoring case and surrounding spaces). Nicknames are public and do not authenticate players. Runs are client-reported and can be forged. Add server-side validation and rate limits before awarding prizes.

To verify a release, post a unique nickname after playing, close the first browser and check the Hall of Fame from another device. Refresh to confirm the score and streak.
