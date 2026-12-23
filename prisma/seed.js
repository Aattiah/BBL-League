const { PrismaClient } = require('@prisma/client');
const { LEAGUE_NAME, SEASON, TEAMS } = require('../config');

const prisma = new PrismaClient();

async function main() {
  const league = await prisma.league.upsert({
    where: { name: LEAGUE_NAME },
    update: { season: SEASON },
    create: { name: LEAGUE_NAME, season: SEASON },
  });

  for (const name of TEAMS) {
    await prisma.team.upsert({
      where: { leagueId_name: { leagueId: league.id, name } },
      update: {},
      create: { name, leagueId: league.id },
    });
  }
  console.log(`Seeded ${LEAGUE_NAME} with ${TEAMS.length} teams.`);
}

main().finally(() => prisma.$disconnect());
