# rz0vn Discord Vouch System

## Required Vercel environment variables

Set these for Production (and Preview if you test preview deployments):

- `APP_ORIGIN`: your canonical website origin, for example `https://your-domain.com` (no trailing slash).
- `DISCORD_CLIENT_ID`: your Discord application's client ID.
- `DISCORD_CLIENT_SECRET`: your Discord application's client secret. Keep this private.
- `DISCORD_REDIRECT_URI`: exactly `https://your-domain.com/api/auth/discord/callback`.
- `SESSION_SECRET`: a random secret with at least 32 characters.
- `DATABASE_URL`: your Neon PostgreSQL connection string. Keep this private.

Never commit secrets to GitHub or put them in frontend HTML.

## Discord Developer Portal

In your Discord application's OAuth2 settings, add the exact same redirect URI as
`DISCORD_REDIRECT_URI`. The application requests only the `identify` scope.

## Neon database

Open the Neon SQL Editor and run the contents of `schema.sql` once.

## Deploy

Vercel deploys this repository from the connected GitHub branch. After adding or
changing environment variables, redeploy the project so the functions receive them.

The API routes are:

- `GET /api/auth/discord/login`
- `GET /api/auth/discord/callback`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/vouches`
- `POST /api/vouches`

A Discord account can submit one vouch. Public vouch entries contain only the
Discord username, avatar URL, vouch text, and submission date.
