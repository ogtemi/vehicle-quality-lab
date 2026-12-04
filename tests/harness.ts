import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { buildServer } from '../src/server.ts';

export const fixture = { vehicle: '2022 Honda Civic', score: 4 };

export async function start(options: Parameters<typeof buildServer>[0] = {}) {
  const events: object[] = [];
  const server = buildServer({ log: event => events.push(event), ...options });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  return {
    events,
    get: (path: string, headers?: HeadersInit) => fetch(url + path, { headers }),
    post: (body: unknown, key = 'test-key') => fetch(url + '/api/surveys', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'idempotency-key': key },
      body: JSON.stringify(body),
    }),
    close: () => new Promise<void>(resolve => server.close(() => resolve())),
  };
}
