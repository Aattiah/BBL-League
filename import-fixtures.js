require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const db = require('./db');
const { LEAGUE_NAME } = require('./config');

async function main() {
  const file = process.argv[2] || path.join(__dirname, 'fixtures.csv');
  const leagueResult = await db.query('SELECT id FROM leagues WHERE name = $1', [LEAGUE_NAME]);
  const league = leagueResult.rows[0];
  if (!league) throw new Error(`League "${LEAGUE_NAME}" not found. Run the seed first.`);

  const teamsResult = await db.query('SELECT id, name FROM teams WHERE league_id = $1', [league.id]);
  const byName = Object.fromEntries(teamsResult.rows.map(team => [team.name, team.id]));
  const rows = parse(fs.readFileSync(file), { columns: true, skip_empty_lines: true, trim: true });
  let created = 0;
  let skipped = 0;

  for (const [i, row] of rows.entries()) {
    const line = i + 2;
    if (!byName[row.home] || !byName[row.away]) {
      throw new Error(`Line ${line}: unknown team in ${JSON.stringify(row)}`);
    }

    const round = Number.parseInt(row.round, 10);
    if (!Number.isInteger(round)) throw new Error(`Line ${line}: bad round "${row.round}"`);

    const date = row.date ? new Date(`${row.date}T00:00:00Z`) : null;
    if (date && Number.isNaN(date.getTime())) throw new Error(`Line ${line}: bad date "${row.date}"`);

    const result = await db.query(`
      INSERT INTO matches (league_id, round, date, time, home_id, away_id)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (league_id, round, home_id, away_id) DO NOTHING
    `, [league.id, round, date, row.time || null, byName[row.home], byName[row.away]]);

    if (result.rowCount) created++;
    else skipped++;
  }

  console.log(`Imported ${created} matches (${skipped} already existed).`);
}

main()
  .catch(error => { console.error(error.message); process.exitCode = 1; })
  .finally(() => db.end());
