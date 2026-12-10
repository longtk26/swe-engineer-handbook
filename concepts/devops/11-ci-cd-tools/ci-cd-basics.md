---
title: CI/CD basics
track: devops
section: 11-ci-cd-tools
group: CI / CD Tools
roadmap: https://roadmap.sh/devops
status: draft
last_reviewed:
---

# CI/CD basics

> **TL;DR:** **Continuous Integration (CI)** automatically builds and tests every code change merged into a shared mainline so integration bugs are caught in minutes. **Continuous Delivery (CD)** extends that pipeline to package an immutable artifact once and keep it ready to deploy to production at any time (with **Continuous Deployment** removing the final manual approval). On a production backend, safe CI/CD depends on three habits: promote the exact same container image digest across environments, make database migrations backward-compatible with expand-and-contract, and pair gradual rollouts (rolling, blue-green or canary) with health checks and metrics so bad releases roll back in seconds.

## Why it matters

When teams build binaries by hand, deploy over SSH, or save up weeks of changes for one big Friday release, every deploy becomes risky. A small bug hides inside a hundred commits, staging drifts from production, and nobody is sure whether rolling back will break the database.

An automated CI/CD pipeline turns shipping into a routine, repeatable step. Small changes merge often, run through the same automated tests and security scans every time, produce one immutable artifact, and roll out through a container orchestrator with clear health checks. For a backend engineer who owns a service in production, CI/CD is not just YAML someone else maintains: you design the test gates, write zero-downtime schema migrations, wire up readiness probes and graceful shutdown, and decide how a broken release is detected and reverted.

## How it works

### CI, Continuous Delivery and Continuous Deployment

People often say "CI/CD" as one phrase, but the three practices stop at different points:

| Practice | Trigger | What runs automatically | Human gate | Typical fit |
|---|---|---|---|---|
| **Continuous Integration (CI)** | Pull request or push to mainline | Lint, compile, unit and integration tests, security scans | Code review before merge | Every active codebase |
| **Continuous Delivery (CD)** | Merge to `main` (or a release tag) | Build and publish immutable artifact, run migrations and deploy to staging, run smoke tests | Manual approval before production (or a release window) | Regulated, high-stakes or customer-scheduled backends (payments, banking, B2B) |
| **Continuous Deployment** | Merge to `main` | Everything above *plus* automated progressive rollout to production and automated rollback on metric alerts | None after merge | High-velocity SaaS services with strong automated tests, canary analysis and observability |

Continuous Delivery means production is *always deployable*, so releasing is a business decision rather than an engineering fire drill. Continuous Deployment goes one step further and deploys every passing commit automatically.

### Stages of a backend pipeline

A typical backend pipeline runs as a sequence of gates; failing any stage stops the release before it reaches users:

1. **Fast PR checks (CI, target < 10 minutes).** On every pull request, run formatting, linting, type checks, static analysis, secret scanning, and unit tests. Keep this fast so developers fix breaks right away instead of context-switching or batching huge PRs.
2. **Integration and contract tests.** Spin up ephemeral dependencies (such as a fresh PostgreSQL and Redis container) to test real SQL queries, migrations, and HTTP/gRPC handlers. In multi-service systems, run consumer-driven contract tests to verify API and event schemas haven't broken callers.
3. **Build once, publish an immutable artifact.** On merge to `main`, compile the service once and package a container image tagged with the Git commit SHA (for example `api:9f3c2a1`). Push it to a container registry and record its immutable **image digest** (`@sha256:...`), along with a vulnerability scan and build provenance. Never rebuild from source for each environment.
4. **Deploy to staging and verify.** Apply database migrations against staging, deploy the exact artifact digest, and run smoke or end-to-end checks against live endpoints. Staging uses the same image as production; only environment variables and secrets differ (the twelve-factor *Build, Release, Run* split).
5. **Promote to production.** Run migrations safely, roll out the same digest gradually through the container orchestrator, watch error rates and latency, and revert immediately if signals degrade.

### How CI/CD connects to container orchestration

A CI/CD pipeline and a [container orchestrator](../15-container-orchestration/container-orchestration.md) split the job cleanly:

- **The pipeline** tests the code, builds and pushes the immutable container image, runs one-off pre-deploy tasks (like schema migrations), and updates the cluster's *desired state* to point at the new image digest.
- **The orchestrator** (Kubernetes, Amazon ECS, Cloud Run, Nomad) pulls the image, schedules new copies, waits for **readiness probes** to pass before routing traffic, drains old copies cleanly on `SIGTERM`, and stops or reverts the rollout if new copies crash.

That handoff happens in one of two ways:

| Model | How the desired state updates | Pros | Cons |
|---|---|---|---|
| **Push-based CD** | The CI runner authenticates to the cluster (e.g., `kubectl set image` or Helm upgrade) and waits for rollout status | Simple to start; one tool shows build and deploy logs together | The CI runner needs write credentials to production clusters; manual cluster edits can drift undetected |
| **Pull-based CD (GitOps)** | CI builds the image and commits the new digest to a config repo; an agent inside the cluster (Argo CD, Flux) pulls and reconciles | No cluster write credentials in CI; Git is the single source of truth; drift self-heals | Extra moving parts to operate and debug; slightly more latency between merge and deploy |

### Deployment strategies

Choosing a strategy trades infrastructure cost and complexity against blast radius and rollback speed:

| Strategy | How it shifts traffic | Old and new run together? | Rollback speed | Extra compute needed | When to use |
|---|---|---|---|---|---|
| **Recreate** | Stop all old instances, then start new ones | No (causes downtime) | Slow (redeploy old) | None | Dev/staging or rare singletons that cannot share state |
| **Rolling update** | Replace instances in small batches (`maxSurge`, `maxUnavailable`) | Yes, throughout the rollout | Fast (roll back in batches) | Small (e.g. +1 pod or +25%) | Default for stateless HTTP/gRPC APIs and workers |
| **Blue-green** | Run a full new fleet (*green*) alongside *blue*; test *green*; flip load balancer all at once | Briefly during switch; *blue* stays warm as fallback | Instant (flip traffic back to *blue*) | 2× during deploy | When you need an instant all-or-nothing switch and can afford temporary double capacity |
| **Canary** | Route a small slice of live traffic (1% → 5% → 25% → 100%) to the new version while comparing metrics against the baseline | Yes, for the duration of the canary | Instant (route 0% to canary) | Small (canary replicas) | High-traffic or risky backend changes where synthetic tests can't catch every real-world edge case |
| **Shadow (dark launch)** | Mirror live requests asynchronously to the new version and discard its responses | Yes (new version is off the user path) | Not needed (users never saw it) | Up to 2× | Load-testing or validating read-heavy rewrites (be careful not to duplicate writes or external calls) |

Even with blue-green or canary, the **database is almost always shared** between old and new instances. Switching application traffic back to *blue* only works cleanly if *green* didn't change the schema in a way *blue* can no longer read or write.

### Decoupling deployment from release with feature flags

**Deployment** puts new code onto production servers. **Release** turns a new behaviour on for users. Separating the two lowers risk dramatically:

- Engineers can merge incomplete features to `main` behind a disabled flag (*trunk-based development*), avoiding long-lived feature branches and painful merge conflicts.
- You can enable a feature for internal staff first, then 5% of tenants, then 100%.
- If a feature causes latency spikes or wrong billing numbers, you flip the flag off in seconds without rebuilding an image or waiting for a rollout.

Keep **release flags** short-lived: once a feature is at 100% and stable, delete the flag and the old code path. Long-lived flags should be limited to deliberate operational controls (like kill switches for expensive optional features or paid-plan entitlements).

### Zero-downtime database migrations: Expand and Contract

During a rolling update, canary, or blue-green rollback, **version N and version N+1 talk to the same database at the same time**. A destructive migration shipped in one deploy (`RENAME COLUMN`, `DROP COLUMN`, changing a column type, or adding `NOT NULL` without a safe default) immediately crashes either the old pods (before the rollout finishes) or the new pods (if you run the migration after the rollout).

The fix is the **Expand and Contract** (parallel change) pattern. Suppose you want to rename `users.full_name` to `users.display_name` in PostgreSQL with zero downtime:

1. **Expand (Deploy 1).** Run a backward-compatible migration that adds nullable `display_name`. Deploy code that writes *both* `full_name` and `display_name` on every insert/update, and reads `COALESCE(display_name, full_name)`. Old pods still work because `full_name` is untouched.
2. **Backfill (background job).** Copy `full_name` into `display_name` for older rows in small, throttled batches (e.g., 1,000 rows per transaction with short pauses) so you don't lock the table, bloat the WAL, or spike replication lag.
3. **Switch reads and tighten constraints (Deploy 2).** Deploy code that reads `display_name` directly (still keeping `full_name` populated if you want rollback headroom to Deploy 1). In PostgreSQL, add the `NOT NULL` constraint without blocking reads and writes for a full table scan: add a `CHECK (display_name IS NOT NULL) NOT VALID` constraint (brief lock), then run `ALTER TABLE ... VALIDATE CONSTRAINT` (scans with a weaker lock that allows reads and writes).
4. **Contract (Deploy 3).** Once Deploy 2 is stable and you no longer need to roll back to Deploy 1, deploy code that stops reading or writing `full_name`, then run a final migration to drop `full_name`.

Two operational rules for migrations in CI/CD:

- **Run migrations as a dedicated pre-deploy step, never on app startup.** If 12 pods start at once and each runs migrations inside `main()`, they race for the schema lock, fail readiness probes, and crash-loop—and every replica needs DDL privileges it shouldn't have at runtime. Run migrations in a separate one-off job (a CI step or Kubernetes Job/pre-upgrade hook) with its own migration role, before updating the Deployment.
- **Guard against long locks.** In PostgreSQL, operations like `ALTER TABLE` take an `ACCESS EXCLUSIVE` lock. Even if the DDL itself is fast, waiting behind one slow analytics query queues every incoming `SELECT` and `INSERT` behind the migration and causes an outage. Always set a short `lock_timeout` (for example `SET lock_timeout = '3s'`) so the migration fails fast and retries safely, and build indexes with `CREATE INDEX CONCURRENTLY`.

### Rollbacks and roll-forwards

When a deploy breaks production, recover user traffic first and debug second:

- **Prefer fast rollback** when you have immutable image digests, backward-compatible schemas, and a known-good previous revision (`kubectl rollout undo` or flipping traffic back to blue / 0% canary).
- **Never run a destructive "down" migration during an incident.** Running `DROP COLUMN` or `DROP TABLE` to "undo" a migration destroys data written while the new version was live. With expand-and-contract, rolling back the application code to version N-1 works cleanly against the expanded schema without touching the database.
- **Roll forward** only when rolling back isn't possible (for example, a broken data backfill or a tiny config typo) — and push the fix through the normal automated pipeline, never by editing a running container by hand.

### Pipeline security and supply chain

A CI/CD system often has permission to build code and push to production, making it a high-value target:

- **No static cloud keys in CI secrets.** Use **OpenID Connect (OIDC)**: the CI provider issues a short-lived signed JWT describing the exact repository, branch and environment, and your cloud IAM role (AWS, GCP, Azure) exchanges it for temporary credentials scoped only to that job. Restrict the trust policy's `sub` claim to the exact repo and `main` branch or `production` environment.
- **Least-privilege tokens and protected environments.** Default workflow tokens to read-only (`contents: read`), grant `id-token: write` only on the deploy job, enforce branch protection (required reviews + passing status checks on `main`), and gate production environments with required reviewers.
- **Guard against Poisoned Pipeline Execution (PPE).** Never expose production secrets or write-privileged runners to pull requests from untrusted branches or external forks, because an attacker can edit the workflow or test script to print or exfiltrate secrets.
- **Pin dependencies and third-party steps.** Commit lockfiles (`go.sum`, `package-lock.json`), scan dependencies and container images for known vulnerabilities, and pin third-party CI actions by full commit SHA rather than a mutable tag like `@v4`.

### Measuring delivery health: DORA metrics

Rather than guessing whether a pipeline is "good", engineering teams track the four **DORA metrics** — two for speed and two for stability:

| Metric | Category | What it measures |
|---|---|---|
| **Deployment frequency** | Throughput | How often code reaches production |
| **Lead time for changes** | Throughput | Time from commit to running in production |
| **Change failure rate** | Stability | Percentage of production deploys that cause an incident, rollback or hotfix |
| **Time to restore service (MTTR)** | Stability | How quickly the team recovers when production degrades |

DORA's research shows speed and stability are not opposites: smaller, frequent, automated deploys fail *less* often and recover *faster* than big, infrequent manual releases.

## In practice

### A backend CI/CD pipeline (GitHub Actions + Kubernetes)

A compact workflow for a Go API backed by PostgreSQL. Pull requests run only `test`; merges to `main` build one immutable image, run migrations, and roll out by digest:

```yaml
name: Backend CI/CD
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read # least privilege by default

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env: { POSTGRES_PASSWORD: test, POSTGRES_DB: app_test }
        ports: ["5432:5432"]
        options: --health-cmd pg_isready --health-interval 5s --health-retries 5
    steps:
      - uses: actions/checkout@<pinned-commit-sha>
      - uses: actions/setup-go@<pinned-commit-sha>
        with: { go-version-file: go.mod }
      - run: go vet ./... && go test -race ./...
        env:
          DATABASE_URL: postgres://postgres:test@localhost:5432/app_test?sslmode=disable

  build:
    needs: test
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    outputs:
      image_digest: ${{ steps.push.outputs.digest }}
    steps:
      - uses: actions/checkout@<pinned-commit-sha>
      - id: push
        name: Build and push immutable image
        run: |
          IMAGE="ghcr.io/org/orders-api:${{ github.sha }}"
          docker build -t "$IMAGE" .
          docker push "$IMAGE"
          DIGEST=$(docker inspect --format='{{index .RepoDigests 0}}' "$IMAGE")
          echo "digest=$DIGEST" >> "$GITHUB_OUTPUT"

  deploy-prod:
    needs: build
    environment: production # protected with required reviewers in repo settings
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write # short-lived OIDC token for cloud IAM
    steps:
      - uses: actions/checkout@<pinned-commit-sha>
      # 1. Exchange OIDC token for temporary cloud/cluster credentials (no static keys)
      # 2. Run expand-only DB migrations as a one-off job with lock_timeout set
      - name: Run database migrations
        run: ./scripts/run-migrations.sh --image "${{ needs.build.outputs.image_digest }}"
      # 3. Roll out the exact digest and wait for readiness probes
      - name: Roll out and verify
        run: |
          kubectl set image deployment/orders-api api="${{ needs.build.outputs.image_digest }}"
          kubectl rollout status deployment/orders-api --timeout=5m
```

Notice what keeps this safe: `cancel-in-progress` cancels stale PR runs without cancelling an active production deploy on `main`; `build` outputs the exact `@sha256:...` digest so production runs the exact bytes tested in staging; migrations run once before the rollout; and `kubectl rollout status` fails the job if new pods fail readiness probes within 5 minutes.

### Pairing the pipeline with Kubernetes rollout settings

On the cluster side, configure the Deployment so capacity never drops and in-flight requests finish cleanly:

```yaml
spec:
  replicas: 4
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1       # start 1 new pod before terminating an old one
      maxUnavailable: 0 # keep at least 4 ready pods throughout the rollout
  template:
    spec:
      terminationGracePeriodSeconds: 30
      containers:
        - name: api
          readinessProbe:
            httpGet: { path: /readyz, port: 8080 }
          lifecycle:
            preStop:
              exec: { command: ["sh", "-c", "sleep 5"] } # let load balancer endpoints drain
```

### What happens when a broken release slips past tests

1. The pipeline runs an expand-only migration and starts rolling out `v2` (or shifts 5% canary traffic to `v2`).
2. If `v2` crashes on startup or fails `/readyz`, Kubernetes stalls the rolling update automatically while all old `v1` pods keep serving traffic; `kubectl rollout status` times out and triggers `kubectl rollout undo deployment/orders-api`.
3. If `v2` passes `/readyz` but triggers elevated `5xx` errors or p99 latency under real traffic, an SLO burn-rate alert (or automated canary controller) fires within minutes and rolls back to `v1`'s immutable digest — or flips the feature flag off immediately.
4. Because the migration was backward-compatible, `v1` resumes serving cleanly with zero lost data while the team investigates traces and logs.

### Typical production pipeline defaults

| Area | Practical default | Why |
|---|---|---|
| PR CI runtime | Under 10 minutes (parallel jobs + dependency caching) | Slow CI pushes teams to batch large PRs and stop trusting checks |
| Artifact reference | Git SHA tag + immutable `@sha256:` digest | Guarantees staging and production run identical bytes; makes rollbacks exact |
| Rolling update settings | `maxUnavailable: 0`, `maxSurge: 1` (or `25%`) | Preserves full capacity while new pods warm up and pass readiness |
| Migration safety | Dedicated pre-deploy job + `SET lock_timeout = '3s'` + `CREATE INDEX CONCURRENTLY` | Avoids multi-pod races and prevents DDL from stalling live traffic |
| Production auth | OIDC short-lived credentials scoped to `main` + `production` environment | Eliminates leaked long-lived cloud keys |
| Rollback trigger | Failed rollout deadline or SLO error-rate / latency alert | Cuts MTTR from tens of minutes to seconds |

## Pitfalls

- **Running migrations inside container startup (`main()`).** Ten replicas booting together race to apply DDL, stall readiness checks, and force your runtime service account to hold `ALTER TABLE` privileges. Run migrations once in a dedicated pre-deploy job.
- **Shipping breaking schema changes in one deploy.** Renaming or dropping a column breaks every old pod still serving during a rolling update and makes rollback impossible. Always split breaking schema changes with expand-and-contract.
- **Unbounded DDL locks.** Running `ALTER TABLE` or `CREATE INDEX` (without `CONCURRENTLY`) on a busy PostgreSQL table without `lock_timeout` queues every normal query behind the lock and causes a full outage.
- **Deploying `:latest` or rebuilding per environment.** Rebuilding in prod can pull a different transitive dependency or base image layer than what passed staging, and rolling back `:latest` doesn't roll back anything. Build once and promote the immutable digest.
- **Running "down" migrations on rollback.** Dropping new columns or tables during an incident permanently deletes customer data written during the rollout. Keep migrations forward-only and backward-compatible so code rollback needs no schema revert.
- **Tolerating flaky tests or 45-minute pipelines.** When CI fails randomly or takes an hour, engineers hit "re-run" blindly, merge huge batches, or bypass checks — which drives up change failure rate. Quarantine and fix flaky tests immediately, and parallelize slow suites.
- **Static cloud credentials or untrusted PR access to secrets.** A leaked long-lived IAM key or a PR workflow from a fork that can read production secrets turns a single compromised pull request into a full production breach. Use OIDC with strict subject claims and protected environments.
- **Permanent feature flags.** Leaving old release flags in code multiplies untested code paths and hides dead logic. Set an owner and removal ticket for every release flag.

## Self-check

1. What is the difference between **Continuous Integration**, **Continuous Delivery** and **Continuous Deployment**, and why might a payments backend choose Continuous Delivery over Continuous Deployment?
2. You need to rename `users.full_name` to `users.display_name` on a live 50-million-row PostgreSQL table while Kubernetes performs zero-downtime rolling updates. Walk through the steps and deployments required.
3. Why shouldn't your API pods run database schema migrations automatically when `main()` starts? Where should migrations run instead?
4. Compare **rolling update**, **blue-green** and **canary** deployments. A team wants to roll out a risky rewrite of its pricing calculator behind 12 stateless API pods sharing one PostgreSQL database — which strategy fits best, and why doesn't blue-green alone protect you from a bad database migration?
5. Why should a pipeline build one container image and promote its immutable digest (`@sha256:...`) from staging to production instead of rebuilding from Git for each environment?
6. A new release passes unit tests and `/readyz`, rolls out to 100%, and three minutes later p99 latency and `5xx` errors spike. How do you recover, and why shouldn't you run a destructive down-migration?
7. How do **feature flags** separate deployment from release, and what problem appears if a team never cleans them up?
8. A teammate suggests storing an AWS admin access key in repository CI secrets so any branch can deploy to dev and `main` can deploy to prod. What are the security risks, and how would you redesign authentication?
9. Your PR test suite takes 45 minutes and flakes 20% of the time. How does that hurt production reliability, and how would you fix it?

<details>
<summary>Answers</summary>

1. **CI** automatically builds and tests every change merged to the shared mainline. **Continuous Delivery** keeps every passing build packaged and verified in staging so production can be deployed at any time, with a human approval gate before prod. **Continuous Deployment** removes that manual gate and ships every passing commit straight to production. A payments backend often prefers Continuous Delivery to align releases with on-call staffing, compliance change approvals or low-traffic windows while still keeping releases small and fully automated.
2. Use **expand and contract** across multiple deploys: (1) **Expand**: run a migration adding nullable `display_name` (with a short `lock_timeout`), and deploy app code that writes both `full_name` and `display_name` while reading `COALESCE(display_name, full_name)`. (2) **Backfill**: copy existing rows from `full_name` to `display_name` in small, throttled batches to avoid lock contention and replication lag. (3) **Switch reads & tighten**: deploy code that reads `display_name` directly, and add a PostgreSQL `CHECK (display_name IS NOT NULL) NOT VALID` constraint followed by `VALIDATE CONSTRAINT` so reads and writes stay unblocked. (4) **Contract**: once no old pods run and rollback isn't needed, deploy code that stops referencing `full_name`, then run a final migration dropping `full_name`.
3. Multiple pods starting concurrently race to run the same DDL, causing lock contention, failed readiness probes and crash loops; a slow migration delays pod startup past probe timeouts; and running DDL from app containers forces the runtime DB user to have schema-altering privileges. Run migrations once in a dedicated pre-deploy job (a CI step or Kubernetes Job) using a separate migration role before updating the Deployment.
4. A **rolling update** replaces pods in small batches with low extra compute; **blue-green** runs two full fleets and flips traffic at once for instant rollback at 2× temporary compute; **canary** routes a small percentage of live traffic (e.g., 1% → 5% → 25%) to the new version while comparing real metrics against the baseline. For a risky pricing rewrite, **canary** (or a shadow launch followed by canary) fits best because it limits real user blast radius to 1% while validating live metrics. Blue-green alone doesn't protect against a breaking schema migration because both blue and green share the same live PostgreSQL database — if green dropped or altered a column blue expects, flipping traffic back to blue still fails.
5. Rebuilding for each environment can pull newer base image patches or unpinned transitive dependencies, meaning production runs different bytes than what passed tests in staging. Deploying by immutable `@sha256:` digest guarantees identical binaries across environments (only config and secrets change) and makes rollbacks deterministic — unlike mutable tags such as `:latest`.
6. Mitigate user impact immediately: if the change is behind a feature flag, flip the flag off; otherwise roll back the Deployment to the previous known-good immutable image digest (`kubectl rollout undo` or revert the GitOps commit). Do **not** run a destructive down-migration (`DROP COLUMN`/`DROP TABLE`), because it destroys production data written while the new version was live. Because forward migrations follow expand-and-contract, the previous code version still works safely against the expanded schema while you diagnose the bug from traces and logs.
7. Deployment puts code onto servers; release turns the behaviour on for users. Feature flags let you merge and deploy code turned off, roll it out to internal users or 5% of tenants, and disable a broken feature in seconds without redeploying. If teams never clean up old release flags, the codebase accumulates dead branches, untested combinations of flags, and subtle bugs when someone toggles an old flag unexpectedly.
8. Static admin keys violate least privilege, never expire automatically, are hard to rotate, and can be exfiltrated if any PR branch or compromised dependency runs with access to repository secrets (Poisoned Pipeline Execution). Redesign with **OIDC**: configure the CI job to request a short-lived JWT (`id-token: write`) and bind separate least-privilege cloud IAM roles per environment — restricting the production role's trust policy strictly to `main` and a protected `production` environment with required reviewers, while untrusted PRs get zero deploy credentials.
9. Slow, flaky CI destroys trust: engineers bundle days of changes into huge, risky PRs to avoid waiting, stop reading failures and blindly click "re-run" (letting real regressions slip in), and bypass checks during urgent fixes — raising both lead time and change failure rate. Fix it by splitting fast PR gates (lint + unit tests under 5–10 minutes) from heavier nightly/post-merge suites, caching dependencies and build layers, parallelizing test shards, and quarantining flaky tests with strict ownership until fixed.

</details>

## Related

- [Container orchestration](../15-container-orchestration/container-orchestration.md): readiness probes, graceful shutdown (`SIGTERM`), rolling updates and the desired-state control loop that CI/CD hands off to.
- [Kubernetes basics](../15-container-orchestration/kubernetes-basics.md): Deployments, ReplicaSets, `maxSurge` / `maxUnavailable`, Jobs for migrations and `kubectl rollout undo`.
- [Observability: instrumentation, monitoring and telemetry](../../backend/18-building-for-scale/observability.md): RED metrics, SLO burn-rate alerts and release markers that detect bad rollouts and drive canary or automated rollbacks.
- [OWASP Top 10 for backends](../../backend/06-web-security/owasp-top-10-for-backends.md): software supply chain security (A03), secret hygiene, dependency pinning and failing closed.
- [Monoliths, SOA and microservices](../../backend/13-architectural-patterns/monoliths-soa-and-microservices.md): why automated CI/CD is a prerequisite for microservices, and using expand-and-contract across service contracts.
- [REST](../../backend/02-apis/rest.md): backward-compatible API changes and versioning so rolling updates don't break active clients.
- [Transactions and ACID](../../backend/09-more-about-databases/transactions-and-acid.md): database locks and why DDL migrations without `lock_timeout` block concurrent transactions.
- Unit testing, Integration testing and Functional testing (Backend section 10, not written yet): the automated test layers that gate every merge in CI.
- Twelve-factor apps (Backend section 13, not written yet): separating build, release and run stages and injecting config through the environment.
- Containers, CI/CD tools compared, Secret management, Artifact repositories and GitOps (sections 04, 11, 12, 17 and 18, not written yet): container builds, comparing GitHub Actions/GitLab CI/Jenkins, managing pipeline secrets, artifact registries and pull-based delivery with Argo CD or Flux.

## References

- Martin Fowler: [Continuous Integration](https://martinfowler.com/articles/continuousIntegration.html), [Continuous Delivery](https://martinfowler.com/bliki/ContinuousDelivery.html), [Blue-Green Deployment](https://martinfowler.com/bliki/BlueGreenDeployment.html), [Canary Release](https://martinfowler.com/bliki/CanaryRelease.html) and [Parallel Change (Expand and Contract)](https://martinfowler.com/bliki/ParallelChange.html).
- [Build, release, run (The Twelve-Factor App)](https://12factor.net/build-release-run): separating immutable build artifacts from environment-specific releases and runtime processes.
- [Deployments (Kubernetes docs)](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/): rolling updates, `maxSurge`, `maxUnavailable`, revision history and rollbacks.
- [About security hardening with OpenID Connect (GitHub Docs)](https://docs.github.com/en/actions/deployment/security-hardening-your-deployments/about-security-hardening-with-openid-connect): replacing long-lived cloud secrets with short-lived OIDC tokens and strict subject-claim trust policies.
- [OWASP Top 10 CI/CD Security Risks](https://owasp.org/www-project-top-10-ci-cd-security-risks/): flow control, poisoned pipeline execution (PPE), credential hygiene, third-party actions and artifact integrity.
- [DORA's software delivery performance metrics](https://dora.dev/guides/dora-metrics/): deployment frequency, lead time for changes, change failure rate and time to restore service.
