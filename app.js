require('dotenv').config();
const crypto = require('crypto');
const path = require('path');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const db = require('./db');
const { computeStandings } = require('./standings');
const { LEAGUE_NAME } = require('./config');

const app = express();
const isProd = process.env.NODE_ENV === 'production';

if (isProd && (!process.env.SESSION_SECRET || !process.env.ADMIN_PASSWORD)) {
  throw new Error('SESSION_SECRET and ADMIN_PASSWORD must be set in production.');
}

app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      ...helmet.contentSecurityPolicy.getDefaultDirectives(),
      // Only force HTTPS upgrades in production; this breaks plain-http localhost in some browsers.
      'upgrade-insecure-requests': isProd ? [] : null,
    },
  },
}));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-only-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: isProd, maxAge: 1000 * 60 * 60 * 8 },
}));

app.use((req, res, next) => {
  res.locals.isAdmin = Boolean(req.session.isAdmin);
  res.locals.fmtDate = d =>
    d ? d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '';
  next();
});

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function requireAdmin(req, res, next) {
  if (req.session.isAdmin) return next();
  res.redirect('/login');
}

const getLeague = async () => {
  const { rows } = await db.query('SELECT id, name, season FROM leagues WHERE name = $1', [LEAGUE_NAME]);
  return rows[0] || null;
};

app.get('/', async (req, res, next) => {
  try {
    const league = await getLeague();
    if (!league) return res.status(404).send('League not set up yet. Run the seed script.');

    const [teamsResult, matchesResult] = await Promise.all([
      db.query('SELECT id, name FROM teams WHERE league_id = $1', [league.id]),
      db.query('SELECT home_id AS "homeId", away_id AS "awayId", home_score AS "homeScore", away_score AS "awayScore" FROM matches WHERE league_id = $1', [league.id]),
    ]);
    res.render('standings', { league, rows: computeStandings(teamsResult.rows, matchesResult.rows) });
  } catch (err) { next(err); }
});

app.get('/fixtures', async (req, res, next) => {
  try {
    const league = await getLeague();
    if (!league) return res.status(404).send('League not set up yet. Run the seed script.');

    const { rows } = await db.query(`
      SELECT m.id, m.round, m.date, m.time,
             m.home_score AS "homeScore", m.away_score AS "awayScore",
             json_build_object('id', ht.id, 'name', ht.name) AS home,
             json_build_object('id', at.id, 'name', at.name) AS away
      FROM matches m
      JOIN teams ht ON ht.id = m.home_id
      JOIN teams at ON at.id = m.away_id
      WHERE m.league_id = $1
      ORDER BY m.round ASC, m.date ASC NULLS LAST, m.time ASC NULLS LAST
    `, [league.id]);
    const rounds = {};
    for (const m of rows) (rounds[m.round] ||= []).push(m);
    res.render('fixtures', { league, rounds });
  } catch (err) { next(err); }
});

app.get('/matches/:id/result', requireAdmin, async (req, res, next) => {
  try {
    const { rows } = await db.query(`
      SELECT m.id, m.round, m.home_score AS "homeScore", m.away_score AS "awayScore",
             json_build_object('id', ht.id, 'name', ht.name) AS home,
             json_build_object('id', at.id, 'name', at.name) AS away
      FROM matches m
      JOIN teams ht ON ht.id = m.home_id
      JOIN teams at ON at.id = m.away_id
      WHERE m.id = $1
    `, [Number(req.params.id)]);
    if (!rows[0]) return res.status(404).send('Match not found');
    res.render('result', { match: rows[0], error: null });
  } catch (err) { next(err); }
});

app.post('/matches/:id/result', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const matchResult = await db.query(`
      SELECT m.id,
             json_build_object('id', ht.id, 'name', ht.name) AS home,
             json_build_object('id', at.id, 'name', at.name) AS away
      FROM matches m
      JOIN teams ht ON ht.id = m.home_id
      JOIN teams at ON at.id = m.away_id
      WHERE m.id = $1
    `, [id]);
    if (!matchResult.rows[0]) return res.status(404).send('Match not found');

    const homeScore = Number.parseInt(req.body.homeScore, 10);
    const awayScore = Number.parseInt(req.body.awayScore, 10);
    const valid = s => Number.isInteger(s) && s >= 0 && s <= 300;

    if (!valid(homeScore) || !valid(awayScore)) {
      return res.status(400).render('result', { match: matchResult.rows[0], error: 'Enter whole-number scores between 0 and 300.' });
    }
    if (homeScore === awayScore) {
      return res.status(400).render('result', { match: matchResult.rows[0], error: 'Scores cannot be tied.' });
    }

    await db.query('UPDATE matches SET home_score = $1, away_score = $2 WHERE id = $3', [homeScore, awayScore, id]);
    res.redirect('/fixtures');
  } catch (err) { next(err); }
});

app.get('/login', (req, res) => res.render('login', { error: null }));

app.post('/login', loginLimiter, (req, res, next) => {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return res.status(500).send('Admin password is not configured.');

  if (!req.body.password || !safeEqual(req.body.password, expected)) {
    return res.status(401).render('login', { error: 'Wrong password.' });
  }
  // New session id on login prevents session fixation.
  req.session.regenerate(err => {
    if (err) return next(err);
    req.session.isAdmin = true;
    res.redirect('/fixtures');
  });
});

app.post('/logout', (req, res) => req.session.destroy(() => res.redirect('/')));

app.use((req, res) => res.status(404).send('Page not found'));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Something went wrong');
});

module.exports = app;
