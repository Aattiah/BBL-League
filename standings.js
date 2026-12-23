// Ranks teams by wins, then point difference, then points scored.
// Matches without both scores are ignored.
function computeStandings(teams, matches) {
  const table = new Map(
    teams.map(t => [t.id, { team: t, p: 0, w: 0, l: 0, pf: 0, pa: 0, diff: 0 }])
  );

  for (const m of matches) {
    if (m.homeScore == null || m.awayScore == null) continue;
    for (const [id, pf, pa] of [
      [m.homeId, m.homeScore, m.awayScore],
      [m.awayId, m.awayScore, m.homeScore],
    ]) {
      const row = table.get(id);
      if (!row) continue;
      row.p++;
      row.pf += pf;
      row.pa += pa;
      if (pf > pa) row.w++;
      else row.l++;
    }
  }

  return [...table.values()]
    .map(r => ({ ...r, diff: r.pf - r.pa }))
    .sort((a, b) => b.w - a.w || b.diff - a.diff || b.pf - a.pf || a.team.name.localeCompare(b.team.name));
}

module.exports = { computeStandings };
