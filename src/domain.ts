export type Survey = {
  id: string;
  vehicle: string;
  score: number;
  submittedAt: string;
};

export function validateSurvey(value: unknown): Pick<Survey, 'vehicle' | 'score'> | null {
  if (!value || typeof value !== 'object') return null;
  const { vehicle, score } = value as Record<string, unknown>;
  if (typeof vehicle !== 'string' || !vehicle.trim() || vehicle.trim().length > 80) return null;
  if (typeof score !== 'number' || !Number.isInteger(score) || score < 1 || score > 5) return null;
  return { vehicle: vehicle.trim(), score };
}

export function summarize(surveys: Survey[]) {
  const count = surveys.length;
  return { count, average: count ? surveys.reduce((sum, row) => sum + row.score, 0) / count : null };
}
