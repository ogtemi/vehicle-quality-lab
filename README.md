# Vehicle Quality Lab

An independent QA automation portfolio project. A driver rates a vehicle in a React form, a TypeScript REST API accepts the survey, and a PostgreSQL reporting test reconciles accepted API records with the analytics output. All data is synthetic.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npx playwright install chromium
npm test
npm run test:data
npm run test:e2e
npm start
```

Open http://127.0.0.1:3000. The browser suite starts and stops its own server. To use that suite, leave port 3000 free.

| Evidence | Where to look |
|---|---|
| Requirements, risk and release decisions | [QA strategy](docs/qa-strategy.md) |
| Unit, REST contract, authorization and fault-injection checks | [Core suite](tests/core.test.ts) |
| React keyboard workflow, retry behavior and axe scan | [Browser suite](tests/survey.spec.ts) |
| PostgreSQL completeness, accuracy, freshness and rollback | [Data suite](tests/data.test.ts) |
| Thirty-request latency smoke check | [Performance suite](tests/load.test.ts) |
| Fixture-based AI triage evaluation | [Evaluation suite](tests/eval.test.ts) |
| Pull request and merge request workflows | [GitHub Actions](.github/workflows/quality.yml) · [GitLab CI](.gitlab-ci.yml) |

## Demo boundaries

The server holds survey submissions in memory. The data suite runs PostgreSQL via PGlite and drives a batch loader with real API responses. The catalog lookup is injectable for outage tests. The analyst route uses a single local-demo bearer token. Run the app on loopback and use synthetic data. The AI evaluation exercises fixtures and needs no model key.

The repository includes a container recipe. Live cloud infrastructure, Snowflake, hosted observability and organization-level delivery metrics are future exercises. See the [QA strategy](docs/qa-strategy.md) for planned coverage and release criteria.
