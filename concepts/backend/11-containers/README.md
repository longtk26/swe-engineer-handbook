---
title: 11 Containers
track: backend
roadmap: https://roadmap.sh/backend
---

# 11 Containers

A container packs an app with everything it needs to run, so it behaves the same on a laptop, in CI and in production. Once a system has many containers on many machines, an orchestrator such as Kubernetes decides where each one runs, how much of the machine it may use, and what happens when it fails. This section comes after testing because containers are how tested code is usually shipped and run.

## Concepts

Grouped as on the roadmap.

### Containerization

| Concept | Status | In one line |
|---|---|---|
| Containers | ⬜ not-started | What a container is, how it differs from a virtual machine, and how images are built |

### Container Orchestration

| Concept | Status | In one line |
|---|---|---|
| [Container orchestration](container-orchestration.md) | 📝 draft | Running containers across a cluster: scheduling, resource requests and limits, isolation and scaling with Kubernetes |

Suggested reading order: containers → container orchestration.

## Before this section

- 10 Testing (not written yet): checking the code before it's packaged and shipped.

## After this section

- [12 Message Brokers](../12-message-brokers/): passing work between services through queues and event streams.
