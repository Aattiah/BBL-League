const test = require('node:test');
const assert = require('node:assert');

process.env.ADMIN_PASSWORD = 'test-password';
const app = require('./app');

async function withServer(t) {
  const server = app.listen(0);
  t.after(() => server.close());
  return `http://127.0.0.1:${server.address().port}`;
}

test('anonymous users are redirected to login when entering a result', async t => {
  const base = await withServer(t);
  const res = await fetch(`${base}/matches/1/result`, { redirect: 'manual' });
  assert.strictEqual(res.status, 302);
  assert.match(res.headers.get('location'), /\/login$/);
});

test('anonymous users cannot post a result', async t => {
  const base = await withServer(t);
  const res = await fetch(`${base}/matches/1/result`, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'homeScore=50&awayScore=40',
  });
  assert.strictEqual(res.status, 302);
  assert.match(res.headers.get('location'), /\/login$/);
});

test('wrong password is rejected', async t => {
  const base = await withServer(t);
  const res = await fetch(`${base}/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'password=nope',
  });
  assert.strictEqual(res.status, 401);
});
