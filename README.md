# BBL League

A small web app that runs a six-team basketball league: live standings, a 10-round fixtures page,
and password-protected result entry.

**Live demo:** bbl-league.onrender.com
**Stack:** Node.js, Express 5, EJS, Bootstrap, PostgreSQL

## Features

- Standings ranked by wins, then point difference, then points scored
- Fixtures grouped by round, with dates and kick-off times (imported from a CSV)
- Admin login (single password) to enter or correct results; visitors get a read-only view
- Validation (no tied or negative scores), rate-limited login, security headers (Helmet)
- Automated tests for standings logic and access control

## Run locally

```bash
npm install
cp .env.example .env
npm run build              # creates the PostgreSQL tables
npm run seed               # creates the league and six teams
npm run import             # loads fixtures.csv (30 matches)
npm start                  # http://localhost:3000
npm test
```

Set `DATABASE_URL` to a PostgreSQL connection string. Neon and hosted PostgreSQL strings are supported.
League name, season and teams live in `config.js`.

## Deploying (Render or Railway)

1. Create a PostgreSQL database and copy its connection string.
2. Set `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_PASSWORD`, and `NODE_ENV=production` on the host.
3. Build command: `npm install && npm run build`
4. Start command: `npm start`
5. Run `npm run seed` and `npm run import` once after deployment.

## Project layout

```
app.js              routes and authentication
db.js               PostgreSQL connection pool
server.js           starts the server
seed.js             seeds the league and teams
import-fixtures.js  imports fixtures from CSV
schema.sql          PostgreSQL table definitions
standings.js        ranking logic
config.js           league name, season, teams
views/              EJS templates
*.test.js           tests
```
