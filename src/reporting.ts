import type { PGlite } from '@electric-sql/pglite';
import type { Survey } from './domain.ts';

export async function loadSurveys(db: PGlite, batch: Survey[], loadedAt: Date) {
  await db.transaction(async tx => {
    for (const survey of batch) {
      await tx.query(
        `INSERT INTO survey_facts (id, vehicle, score, submitted_at, loaded_at)
         VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING`,
        [survey.id, survey.vehicle, survey.score, survey.submittedAt, loadedAt.toISOString()],
      );
    }
  });
}
