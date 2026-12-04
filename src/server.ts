import { createServer } from 'node:http';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { summarize, validateSurvey, type Survey } from './domain.ts';
import { lookupVehicle } from './vehicle.ts';

const page = readFileSync(new URL('./index.html', import.meta.url));

export function buildServer({
  analystToken = 'local-demo-only',
  lookup = lookupVehicle,
  clock = () => new Date(),
  log = (event: object) => console.log(JSON.stringify(event)),
} = {}) {
  const surveys: Survey[] = [];
  const submissions = new Map<string, { fingerprint: string; survey: Survey }>();
  return createServer(async (req, res) => {
    const requestId = randomUUID();
    const started = performance.now();
    const route = req.url?.split('?')[0];
    res.setHeader('x-request-id', requestId);
    res.on('finish', () => log({ requestId, route: ['/', '/health', '/api/surveys', '/api/summary'].includes(route ?? '') ? route : 'other', method: req.method, status: res.statusCode, durationMs: Math.round(performance.now() - started) }));
    const json = (status: number, data: object) => {
      res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      res.end(JSON.stringify(data));
    };

    if (req.method === 'GET' && route === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(page);
    }
    if (req.method === 'GET' && route === '/assets/ui.js') {
      try {
        const script = readFileSync(new URL('../dist/ui.js', import.meta.url));
        res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
        return res.end(script);
      } catch {
        return json(503, { error: 'Build the frontend first' });
      }
    }
    if (req.method === 'GET' && route === '/health') return json(200, { status: 'ok' });

    if (req.method === 'GET' && route === '/api/summary') {
      const provided = Buffer.from(req.headers.authorization ?? '');
      const expected = Buffer.from('Bearer ' + analystToken);
      if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
        return json(401, { error: 'Analyst authorization required' });
      }
      return json(200, summarize(surveys));
    }

    if (req.method !== 'POST' || route !== '/api/surveys') return json(404, { error: 'Route missing' });
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return json(415, { error: 'Send JSON' });
    }
    const key = req.headers['idempotency-key'];
    if (typeof key !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(key)) {
      return json(400, { error: 'Supply an idempotency key' });
    }

    let payload: unknown;
    try {
      const chunks: Buffer[] = [];
      let bytes = 0;
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        bytes += chunk.length;
        if (bytes > 4096) {
          req.resume();
          return json(413, { error: 'Request too large' });
        }
        chunks.push(chunk);
      }
      payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      return json(400, { error: 'Invalid JSON' });
    }

    const input = validateSurvey(payload);
    if (!input) return json(422, { error: 'Enter a vehicle and an integer score from 1 to 5' });
    const fingerprint = JSON.stringify(input);
    const replay = () => {
      const previous = submissions.get(key);
      if (!previous) return false;
      if (previous.fingerprint === fingerprint) json(200, previous.survey);
      else json(409, { error: 'Idempotency key already used for a different survey' });
      return true;
    };
    if (replay()) return;

    try {
      if (!await lookup(input.vehicle)) return json(422, { error: 'Vehicle is outside the demo catalog' });
    } catch {
      return json(503, { error: 'Vehicle catalog unavailable. Try again.' });
    }

    if (replay()) return;
    const survey = { id: randomUUID(), ...input, submittedAt: clock().toISOString() };
    surveys.push(survey);
    submissions.set(key, { fingerprint, survey });
    return json(201, survey);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildServer({ analystToken: process.env.ANALYST_TOKEN }).listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '127.0.0.1');
}
