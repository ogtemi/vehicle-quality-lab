import assert from 'node:assert/strict';
import test from 'node:test';
import { fixture, start } from './harness.ts';

test('PERF-01 completes a burst of 30 survey requests within the smoke budget', async t => {
  const app = await start();
  t.after(app.close);
  const results = await Promise.all(Array.from({ length: 30 }, async (_, index) => {
    const startTime = performance.now();
    const response = await app.post(fixture, 'burst-' + index);
    assert.equal(response.status, 201);
    await response.json();
    return performance.now() - startTime;
  }));
  const sorted = results.sort((a, b) => a - b);
  const p95 = sorted[Math.ceil(sorted.length * 0.95) - 1];
  t.diagnostic('In-process p95: ' + p95.toFixed(1) + ' ms');
  assert.ok(p95 < 2000);
});
