import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { loadSurveys } from '../src/reporting.ts';
import { fixture, start } from './harness.ts';

test('DAT-01 API batches reconcile in Postgres across replay, accuracy and freshness', async t => {
  const submittedAt = new Date('2030-01-01T12:00:00Z');
  const app = await start({ clock: () => submittedAt });
  t.after(app.close);
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(await readFile(new URL('../sql/reporting.sql', import.meta.url), 'utf8'));

  const first = await app.post({ ...fixture, score: 1 }, 'one');
  const second = await app.post({ ...fixture, score: 5 }, 'two');
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  const batch = [await first.json(), await second.json()];
  const loadedAt = new Date('2030-01-01T12:04:00Z');
  await loadSurveys(db, batch, loadedAt);
  await loadSurveys(db, batch, new Date('2030-01-01T12:10:00Z'));

  const report = await db.query('SELECT * FROM vehicle_quality');
  assert.deepEqual(report.rows, [{ vehicle: fixture.vehicle, submissions: 2, average_score: 3 }]);
  const quality = await db.query<{ ids: string[]; late: number }>(`
    SELECT array_agg(id::text ORDER BY id::text) AS ids,
           count(*) FILTER (WHERE loaded_at - submitted_at > interval '5 minutes'
                            OR loaded_at < submitted_at)::integer AS late
    FROM survey_facts`);
  assert.deepEqual(quality.rows, [{ ids: batch.map(row => row.id).sort(), late: 0 }]);

  const invalidBatch = [
    { ...batch[0], id: '00000000-0000-4000-8000-000000000001' },
    { ...batch[1], id: '00000000-0000-4000-8000-000000000002', score: 7 },
  ];
  await assert.rejects(loadSurveys(db, invalidBatch, loadedAt), { code: '23514' });
  assert.deepEqual((await db.query('SELECT count(*)::int AS count FROM survey_facts')).rows, [{ count: 2 }]);
});
