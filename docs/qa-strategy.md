# QA strategy and release evidence

## Scope and traceability

| ID | Acceptance criteria | Risk | Evidence |
|---|---|---|---|
| SUR-01 | Accept integer scores 1–5 and catalog vehicles | Invalid data changes vehicle rankings | Unit and API |
| SUR-02 | Create a survey with a stable response shape, timestamp and request ID | Client breaks or support cannot find the request | API contract and structured logs |
| SUR-03 | Replaying a key returns the original survey. Changed payload with the same key returns 409 | Duplicate counts after retries | Concurrent API test |
| SUR-04 | Analyst summary requires a valid bearer token | Unauthorized report access | Authorization integration test |
| SUR-05 | Catalog outage returns 503, records zero surveys and permits retry | Partial writes during a dependency outage | Injected dependency failure |
| SUR-06–08 | Submit by keyboard, preserve a retry key and pass automated accessibility checks | Blocked or ambiguous form flow | Playwright and axe |
| DAT-01 | Reconcile source IDs, average scores correctly, replay safely and load within five minutes | Inaccurate, incomplete or stale reporting | PostgreSQL integration |
| PERF-01 | Complete 30 overlapping requests with local p95 below 2 s | Serious latency regression | Local smoke check |
| EVAL-01–02 | Accept equivalent wording and reject wrong decisions, invented evidence and sensitive fixtures | Misleading AI triage advice | Fixture regression suite |

## Refinement decisions

- Agree with product that 1 is the lowest accepted score and 5 is the highest. An empty average is null.
- Agree with engineering that identical retry keys replay within one demo process. A production service needs a durable, atomic idempotency record shared across instances.
- Confirm with analytics that freshness uses load time minus source submission time. Five minutes is the portfolio acceptance threshold.
- Manually explore screen-reader announcements, mobile layout and a slow connection. Record browser, operating system and result. Defer full browser and assistive-technology coverage until supported targets are agreed.

## Defect example and triage

**Simulated defect SUR-03 · High severity · Duplicate survey after retry**

1. Submit a valid survey and lose the first response at the client.
2. Resubmit the same request. Compare the response IDs and query the summary.
3. Expected result is one survey ID and a count of one. The simulated failure would return two different IDs and a count of two.

Root-cause hypothesis is a newly generated browser key or a non-atomic API duplicate check. Compare request IDs in the structured logs with the browser trace. Triage the defect with the owner of the failing layer. Verify the retry UI test, the concurrent API test and reporting reconciliation together. This is a sample defect record for portfolio review. It describes a modeled failure rather than an observed production incident.

## Merge and release

1. Open a small feature branch and pull request or merge request. Include requirement IDs, changed risk and test evidence. Ask a reviewer to check test data isolation and retry behavior.
2. Require the two CI jobs before merging. On GitLab, enable the project setting that requires a successful pipeline. On GitHub, mark both jobs as required checks in the branch rules.
3. Block release on duplicate writes, authorization failures, reporting reconciliation failures or a blocked critical customer path.
4. After a demo deployment, confirm health, submit one synthetic record and validate the summary and request log. If the target shares data with others, run the write smoke test in an isolated sandbox.
5. When mentoring a QA teammate, have them review one requirement end to end. Ask which test layer gives the fastest actionable failure and which artifacts would help reproduce it.

## Quality signals

| Signal | How to calculate |
|---|---|
| Requirements coverage | Requirements with linked, executed checks ÷ in-scope requirements |
| Pass rate | Passed checks ÷ executed checks. Report skipped checks separately |
| Automation stability | First-attempt passes ÷ scheduled executions. Investigate repeat outcomes using traces rather than enabling blind retries |
| Escape rate | Post-release defects ÷ all confirmed defects for the same release window |
| Defect trends | Group confirmed issues by root cause and layer. Prioritize repeatedly affected high-risk requirements |
| DORA | Track deployments, commit-to-production lead time, failed deployment recovery time and change failure rate from deployment and incident records |

Use these definitions for future runs. A portfolio smoke run cannot establish operational trends. Store risks and decisions in the strategy, and map issue IDs back to the same requirements if the project is moved into Jira and Confluence.
