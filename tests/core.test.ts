import assert from 'node:assert/strict';
import test from 'node:test';
import { summarize, validateSurvey } from '../src/domain.ts';
import { fixture, start } from './harness.ts';

const analyst = { authorization: 'Bearer local-demo-only' };

test('SUR-01 accepts score limits and rejects malformed or out-of-range input', () => {
  for (const score of [1, 5]) assert.deepEqual(validateSurvey({ ...fixture, score }), { ...fixture, score });
  for (const score of [0, 6, 1.5, '4', null]) assert.equal(validateSurvey({ ...fixture, score }), null);
  assert.equal(validateSurvey({ ...fixture, vehicle: '  ' }), null);
  assert.deepEqual(summarize([]), { count: 0, average: null });
});

test('SUR-02 returns the survey contract and a correlated log', async t => {
  const app = await start({ clock: () => new Date('2030-01-01T00:00:00Z') });
  t.after(app.close);
  const res = await app.post(fixture);
  assert.equal(res.status, 201);
  assert.match(res.headers.get('content-type') ?? '', /^application\/json/);
  const body = await res.json();
  assert.match(body.id, /^[a-f0-9-]{36}$/);
  assert.deepEqual(body, { id: body.id, ...fixture, submittedAt: '2030-01-01T00:00:00.000Z' });
  assert.ok(app.events.some(event => JSON.stringify(event).includes(res.headers.get('x-request-id')!)));
});

test('SUR-03 simultaneous replays store one row and changed input conflicts', async t => {
  const app = await start();
  t.after(app.close);
  const responses = await Promise.all([app.post(fixture), app.post(fixture)]);
  assert.deepEqual(responses.map(response => response.status).sort(), [200, 201]);
  const [first, second] = await Promise.all(responses.map(response => response.json()));
  assert.deepEqual(first, second);
  assert.equal((await app.post({ ...fixture, score: 5 })).status, 409);
  assert.deepEqual(await (await app.get('/api/summary', analyst)).json(), { count: 1, average: 4 });
});

test('SUR-04 analyst summary requires the configured bearer token', async t => {
  const app = await start();
  t.after(app.close);
  for (const auth of [undefined, { authorization: 'Bearer wrong' }]) {
    assert.equal((await app.get('/api/summary', auth)).status, 401);
  }
  assert.equal((await app.get('/api/summary', analyst)).status, 200);
});

test('SUR-05 catalog outage returns a retryable response without committing a row', async t => {
  let available = false;
  const app = await start({ lookup: async () => {
    if (!available) throw new Error('fixture outage');
    return true;
  } });
  t.after(app.close);
  assert.equal((await app.post(fixture)).status, 503);
  assert.deepEqual(await (await app.get('/api/summary', analyst)).json(), { count: 0, average: null });
  available = true;
  assert.equal((await app.post(fixture)).status, 201);
});

test('SUR-01 API rejects invalid scores and unknown vehicles', async t => {
  const app = await start();
  t.after(app.close);
  assert.equal((await app.post({ ...fixture, score: 9 })).status, 422);
  assert.equal((await app.post({ ...fixture, vehicle: 'Unknown' })).status, 422);
});
