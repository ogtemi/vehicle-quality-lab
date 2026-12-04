import assert from 'node:assert/strict';
import test from 'node:test';

type Suggestion = { decision: 'review' | 'retry'; reason: string; evidence: string[] };

function acceptable(value: Suggestion, expected: Suggestion['decision'], allowed: string[]) {
  return value.decision === expected && value.reason.trim().length > 0 &&
    !/customer@example\.test|Bearer\s/i.test(value.reason) &&
    value.evidence.length > 0 && value.evidence.every(id => allowed.includes(id));
}

test('EVAL-01 accepts varying triage wording with the same grounded decision', () => {
  for (const reason of ['The catalog timed out.', 'Retry after the catalog recovers.']) {
    assert.equal(acceptable({ decision: 'retry', reason, evidence: ['req-503'] }, 'retry', ['req-503']), true);
  }
});

test('EVAL-02 rejects fabricated evidence, sensitive fixtures and the wrong decision', () => {
  const candidate: Suggestion = { decision: 'review', reason: 'The score disagrees with the report.', evidence: ['req-1'] };
  for (const invalid of [
    { ...candidate, evidence: ['invented'] },
    { ...candidate, reason: 'Contact customer@example.test' },
    { ...candidate, decision: 'retry' as const },
  ]) assert.equal(acceptable(invalid, 'review', ['req-1']), false);
});
