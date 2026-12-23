// Usage: node prisma/import-fixtures.js [path/to/fixtures.csv]
// CSV columns: round,date,time,home,away   (date as YYYY-MM-DD, time optional)
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const { PrismaClient } = require('@prisma/client');
const { LEAGUE_NAME } = require('../config');

const prisma = new PrismaClient();

async function main() {
  const file = process.argv[2] || path.join(__dirname, '..', 'fixtures.csv');
  const league = await prisma.league.findUnique({ where: { name: LEAGUE_NAME } });
  if (!league) throw new Error(`League "${LEAGUE_NAME}" not found. Run the seed first.`);

  const teams = await prisma.team.findMany({ where: { leagueId: league.id } });
  const byName = Object.fromEntries(teams.map(t => [t.name, t.id]));

  const rows = parse(fs.readFileSync(file), { columns: true, skip_empty_lines: true, trim: true });
  let created = 0;
  let skipped = 0;

  for (const [i, r] of rows.entries()) {
    const line = i + 2; // header is line 1
    if (!byName[r.home] || !byName[r.away]) {
      throw new Error(`Line ${line}: unknown team in ${JSON.stringify(r)}`);
    }
    const round = Number.parseInt(r.round, 10);
    if (!Number.isInteger(round)) throw new Error(`Line ${line}: bad round "${r.round}"`);

    const date = r.date ? new Date(r.date) : null;
    if (date && Number.isNaN(date.getTime())) throw new Error(`Line ${line}: bad date "${r.date}"`);

    const where = { leagueId_round_homeId_awayId: {
      leagueId: league.id, round, homeId: byName[r.home], awayId: byName[r.away],
    } };
    if (await prisma.match.findUnique({ where })) { skipped++; continue; }

    await prisma.match.create({
      data: {
        leagueId: league.id, round, date, time: r.time || null,
        homeId: byName[r.home], awayId: byName[r.away],
      },
    });
    created++;
  }
  console.log(`Imported ${created} matches (${skipped} already existed).`);
}

main().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => prisma.$disconnect());
