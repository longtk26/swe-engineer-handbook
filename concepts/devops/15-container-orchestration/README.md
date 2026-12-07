---
title: 15 Container Orchestration
track: devops
roadmap: https://roadmap.sh/devops
---

# 15 Container Orchestration

Once a system runs many containers on many machines, someone has to decide where each one runs, restart the ones that fail, add copies under load and roll out new versions safely. A container orchestrator does that work. This section explains the ideas every orchestrator shares, then the basics of Kubernetes, the one you're most likely to meet. It comes after monitoring and logs because a cluster is only manageable when you can see what it's doing.

![You declare the desired state; the orchestrator compares it with what the machines report and starts, stops or moves containers to close the gap](diagrams/desired-state-loop.drawio.svg)

Every orchestrator runs this loop: you describe what should run, and it keeps the cluster matching that description.

## Concepts

Grouped as on the roadmap.

### Container Orchestration

| Concept | Status | In one line |
|---|---|---|
| [Container orchestration](container-orchestration.md) | ✅ approved | What every orchestrator does (scheduling, capacity, isolation, scaling, rollouts) and how Kubernetes, ECS, Cloud Run, Nomad and Swarm compare |
| [Kubernetes basics](kubernetes-basics.md) | ✅ approved | The parts of a cluster, the objects you use most, what happens on a deploy, and kubectl |

Suggested reading order: container orchestration → Kubernetes basics.

## Before this section

- 14 Logs Management (not written yet): collecting and searching what the containers print.
- Containers (section 04, not written yet): what a container is and how images are built.

## After this section

- 16 Observability (not written yet): metrics, traces and logs across the services you run.
