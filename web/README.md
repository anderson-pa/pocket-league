# Pocket League for the web

Run a league among friends from your phone. One scorekeeper signs in with a passcode, sets up players and teams, and records who won. Everyone else follows along from a view-only link.

It replaces the Android app in the rest of this repository, which stays as the reference for the rules. So far it covers players, teams, leagues where everyone plays everyone once, and standings. Brackets and Polish Horseshoes scoring come next.

## Run it locally

You need Node 22.18 or later and Postgres.

```sh
npm install
cp .env.example .env.local   # then fill in both values
npm run db:migrate
npm run dev
```

## Put it online

It runs on any Node host with a Postgres database. With Vercel and Supabase:

1. Create a Supabase project. Under **Connect**, copy the **Transaction pooler** connection string and put your database password in it.
2. Import this repository in Vercel and set **Root Directory** to `web`.
3. Add two environment variables: `DATABASE_URL` (the string from step 1) and `SCOREKEEPER_PASSCODE` (long and hard to guess).
4. Deploy. Each deploy brings the database up to date before it builds.

Preview deployments use whatever `DATABASE_URL` they are given, so set it for Production only unless you have a second database for previews.

## How it works

- **Standings** rank by most wins, then fewest losses, then the matches between those still level. Anyone still level shares a rank. See `src/lib/standings.ts`.
- **Access** is checked in every scorekeeper page and action (`src/lib/auth.ts`). Changing the passcode signs everyone out. Ten wrong tries lock an address out for 15 minutes.
- **Friends' links** hold a random token per league, and can be replaced in the league's settings. An open page checks for changes every 10 seconds.
- **Database changes** are SQL files in `db/migrations`, applied in name order. Add a new file rather than editing one that has been deployed.

## Check it

```sh
npm run lint && npm run typecheck && npm test
npm run test:e2e
```

The browser tests **empty** the database they use. That is `league_test` on localhost, or `TEST_DATABASE_URL`, whose name must end in `_test`.
