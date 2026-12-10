---
title: 11 CI/CD Tools
track: devops
roadmap: https://roadmap.sh/devops
---

# 11 CI/CD Tools

Shipping code reliably means every change goes through the same automated steps: build, test, scan, package once, then roll out safely. This section covers how those pipelines work (CI vs delivery vs deployment, immutable artifacts, rollout strategies and zero-downtime database migrations), then compares the tools that run them.

<!-- Section diagram: to be added. -->

## Concepts

Grouped as on the roadmap.

### CI / CD Tools

| Concept | Status | In one line |
|---|---|---|
| [CI/CD basics](ci-cd-basics.md) | 📝 draft | CI vs delivery vs deployment, immutable artifacts, rollout strategies, feature flags, expand-and-contract migrations, pipeline security and DORA metrics |
| CI/CD tools compared | ⬜ not-started | GitHub Actions, GitLab CI, Jenkins, CircleCI and other pipeline tools side by side |

Suggested reading order: CI/CD basics → CI/CD tools compared.

## Before this section

- 10 Configuration Management (not written yet): keeping servers in a known state, which pipelines often apply.
- [Backend 06 Web Security](../../backend/06-web-security/): security checks, dependency hygiene and credential rules that pipelines enforce automatically.

## After this section

- 12 Secret Management (not written yet): giving pipelines and services credentials without putting them in code.
- [15 Container Orchestration](../15-container-orchestration/): the cluster layer that runs readiness probes, rolling updates and rollbacks.
