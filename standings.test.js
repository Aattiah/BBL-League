const test = require('node:test');
const assert = require('node:assert');
const { computeStandings } = require('./standings');

const teams = [{ id: 1, name: 'A' }, { id: 2, name: 'B' }, { id: 3, name: 'C' }];

test('ranks by wins first, then point difference', () => {
  const matches = [
    { homeId: 1, awayId: 2, homeScore: 50, awayScore: 40 },
    { homeId: 3, awayId: 2, homeScore: 60, awayScore: 40 },
  ];
  const rows = computeStandings(teams, matches);
  assert.strictEqual(rows[0].team.name, 'C'); // same wins as A, bigger difference
  assert.strictEqual(rows[1].team.name, 'A');
  assert.strictEqual(rows[2].team.name, 'B');
});

test('unplayed matches do not count', () => {
  const rows = computeStandings(teams, [{ homeId: 1, awayId: 2, homeScore: null, awayScore: null }]);
  assert.ok(rows.every(r => r.p === 0));
});

test('totals are tracked correctly', () => {
  const rows = computeStandings(teams, [{ homeId: 1, awayId: 2, homeScore: 52, awayScore: 48 }]);
  const a = rows.find(r => r.team.name === 'A');
  const b = rows.find(r => r.team.name === 'B');
  assert.deepStrictEqual([a.w, a.l, a.pf, a.pa, a.diff], [1, 0, 52, 48, 4]);
  assert.deepStrictEqual([b.w, b.l, b.pf, b.pa, b.diff], [0, 1, 48, 52, -4]);
});
