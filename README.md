# Find Your Vibe

A free directory where small Kick streamers list their vibe (chill, lurk-friendly, low-talk…) and viewers find someone new to watch. Streamers **sign in with Kick**, which proves the channel is theirs. Cards show who's **live right now**, viewers can leave **star ratings and reviews**, and **Raid roulette** picks a live small streamer to raid.

Made by ITPanda.

## How it works

- `public/` – the website (HTML, CSS, JavaScript)
- `functions/auth/` – "Sign in with Kick" (OAuth 2.1 + PKCE). We never see passwords and only read the Kick username and profile picture.
- `functions/api/` – listings, live status (Kick livestreams API, cached 60s), reviews and ratings, report button
- `schema.sql` – the database tables (Cloudflare D1)
- Hosting: Cloudflare Pages (free), with Pages Functions and a D1 database

## Setup (one time)

### 1. Put the code on GitHub
1. Make a free account at github.com.
2. Create a new repository called `find-your-vibe` and upload everything **inside** this folder.

### 2. Create the Cloudflare site
1. Make a free account at dash.cloudflare.com.
2. **Workers & Pages → Create → Pages → Connect to Git**, pick `find-your-vibe`.
3. Build settings: Framework **None**, build command **empty**, output directory **public**. Deploy.
4. You'll get an address like `https://find-your-vibe.pages.dev`.

### 3. Create the database
1. **Storage & Databases → D1 → Create** a database named `find-your-vibe`.
2. Open it → **Console**, paste the SQL from `schema.sql` and run it (one statement at a time works too).
3. In your Pages project: **Settings → Bindings → Add → D1 database**. Variable name `DB`, pick `find-your-vibe`.

### 4. Create the Kick app
1. Go to **kick.com/settings/developer** (signed in as ITPanda) and create an app.
2. Redirect URL: `https://YOUR-SITE.pages.dev/auth/callback` (must match exactly).
3. Scope: **user:read** only.
4. Copy the **Client ID** and **Client Secret**. Never share the secret or put it in the code.

### 5. Add the secrets to Cloudflare
In your Pages project: **Settings → Variables and Secrets** (Production), add:
- `KICK_CLIENT_ID` – from Kick
- `KICK_CLIENT_SECRET` – from Kick (choose **Encrypt**/Secret)
- `ADMIN_HANDLE` – `ITPanda` (lets you remove listings that break the rules)

Then **Deployments → Retry deployment** so it picks them up.

### 6. Test
Open your site, click **Sign in with Kick**, approve, add your listing. 🎉

## Ideas for later
- A custom domain (like findyourvibe.gg)
- Report review page for the admin
