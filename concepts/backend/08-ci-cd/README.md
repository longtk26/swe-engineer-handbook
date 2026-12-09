---
title: 08 CI/CD
track: backend
roadmap: https://roadmap.sh/backend
---

# 08 CI/CD

Writing secure backend code is only half the job; shipping it reliably without taking production down is the other half. This section covers how automated pipelines build, test and verify every change, promote immutable artifacts across environments, run zero-downtime database migrations and roll out safely alongside a container orchestrator.

<!-- Section diagram: to be added. -->

## Concepts

Grouped as on the roadmap.

### CI / CD

| Concept | Status | In one line |
|---|---|---|
| [CI/CD basics](ci-cd-basics.md) | 📝 draft | CI vs delivery vs deployment, immutable artifacts, rollout strategies, feature flags, expand-and-contract migrations, pipeline security and DORA metrics |

## Before this section

- [06 Web Security](../06-web-security/): security checks, dependency hygiene and credential rules that pipelines enforce automatically.

## After this section

- [09 More about Databases](../09-more-about-databases/): transactions, locks and keeping concurrent data changes consistent.
- 10 Testing (not written yet): the unit, integration and functional test suites that gate a CI pipeline.
- [DevOps 15 Container Orchestration](../../devops/15-container-orchestration/): the cluster layer that runs readiness probes, rolling updates and rollbacks.
