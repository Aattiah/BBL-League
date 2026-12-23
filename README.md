# BBL League

A small web app that runs a six-team basketball league: live standings, a 10-round fixtures page,
and password-protected result entry.

**Live demo:** _add your link here_
**Stack:** Node.js, Express 5, EJS, Bootstrap, Prisma (SQLite locally, PostgreSQL in production)

## Features
- Standings ranked by wins, then point difference, then points scored
- Fixtures grouped by round, with dates and kick-off times (imported from a CSV)
- Admin login (single password) to enter or correct results; visitors get a read-only view
- Validation (no tied or negative scores), rate-limited login, security headers (Helmet)
- Automated tests for the standings logic and access control

## Run locally
```bash
npm install
cp .env.example .env        # then edit the secrets in .env
npx prisma migrate dev --name init
npm run seed                # creates the league and six teams
npm run import              # loads fixtures.csv (30 matches)
npm start                   # http://localhost:3000
npm test
```

League name, season and teams live in `config.js`. The importer is safe to re-run: it skips matches that already exist.

## Fixtures CSV
Columns: `round,date,time,home,away` (date as `YYYY-MM-DD`, time optional). Team names must match `config.js` exactly.
The dates in `fixtures.csv` use 2025 for November/December; change them if your season runs in a different year.

## Deploying (Render or Railway)
1. Create a PostgreSQL database on the host and copy its connection string.
2. In `prisma/schema.prisma` change `provider = "sqlite"` to `provider = "postgresql"`.
3. Delete the `prisma/migrations` folder, point `DATABASE_URL` at a Postgres database (a local one is fine) and run
   `npx prisma migrate dev --name init`. Commit the new `prisma/migrations` folder.
4. On the host set: `DATABASE_URL`, `SESSION_SECRET` (long and random), `ADMIN_PASSWORD` (strong), `NODE_ENV=production`.
5. Build command: `npm install && npm run build`   Start command: `npm start`
6. After the first deploy, run `npm run seed` and `npm run import` once from the host's shell.

Note: sessions are stored in memory, so an admin is logged out when the server restarts. That's fine for a single-admin app;
`connect-pg-simple` is the usual upgrade if it bothers you.

## Project layout
```
app.js              routes, auth, validation
server.js           starts the server
standings.js        ranking logic
config.js           league name, season, teams
prisma/             schema, seed, fixtures importer
views/              EJS templates
*.test.js           tests (npm test)
```
