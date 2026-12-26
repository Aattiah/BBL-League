require('dotenv').config();
const db = require('./db');
const { LEAGUE_NAME, SEASON, TEAMS } = require('./config');

async function main() {
  const leagueResult = await db.query(`
    INSERT INTO leagues (name, season)
    VALUES ($1, $2)
    ON CONFLICT (name) DO UPDATE SET season = EXCLUDED.season
    RETURNING id
  `, [LEAGUE_NAME, SEASON]);

  const leagueId = leagueResult.rows[0].id;
  for (const name of TEAMS) {
    await db.query(`
      INSERT INTO teams (league_id, name)
      VALUES ($1, $2)
      ON CONFLICT (league_id, name) DO NOTHING
    `, [leagueId, name]);
  }

  console.log(`Seeded ${LEAGUE_NAME} with ${TEAMS.length} teams.`);
}

main()
  .catch(error => { console.error(error.message); process.exitCode = 1; })
  .finally(() => db.end());
