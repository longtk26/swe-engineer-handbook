---
title: Container orchestration
track: devops
section: 15-container-orchestration
group: Container Orchestration
roadmap: https://roadmap.sh/devops
status: approved
last_reviewed: 2026-12-07
---

# Container orchestration

> **TL;DR:** A container orchestrator runs containers across a group of machines (a *cluster*) for you. You declare the state you want ("3 copies of the API, version 1.4, half a CPU each"), and the orchestrator keeps the cluster matching it: it picks a machine for each container (*scheduling*), restarts or replaces the ones that fail, adds copies under load, connects them to the network and rolls out new versions. Kubernetes is the most common orchestrator; Amazon ECS, Google Cloud Run, HashiCorp Nomad and Docker Swarm do the same job with fewer moving parts.

## Why it matters

One container on one server is easy: start it and you're done. The trouble starts with many containers on many servers:

- Which server has room for the next container?
- What happens when a server dies at 3 a.m.?
- How do you ship a new version without downtime, or go back when it's broken?
- How do you add copies when traffic grows, and remove them when it drops?
- How do you stop one noisy job from starving everything else on the machine?

Without an orchestrator, every team answers these questions with its own scripts. An orchestrator answers them once, for every service on the cluster. Whatever tool you end up using, the ideas below are the same, so learning them once makes any orchestrator easy to pick up.

## How it works

### Desired state and the control loop

You don't give an orchestrator a list of commands ("start container A on server 3"). You give it a description of what should be running, and it works out the commands itself.

![You declare the desired state; the orchestrator compares it with what the machines report and starts, stops or moves containers to close the gap](diagrams/desired-state-loop.drawio.svg)

The loop never stops: when a machine dies and takes a copy with it, the orchestrator sees 2 copies instead of 3 and starts a new one somewhere else, without anyone being paged.

This style is called *declarative*: you state the goal, not the steps. It has two big benefits. The description can live in a file in Git, reviewed and versioned like code. And the system *heals itself*, because the loop keeps repairing whatever drifts away from the goal.

### What an orchestrator does

| Job | What it means |
|---|---|
| Scheduling | Pick a machine for each container, based on what it needs and the rules you set |
| Self-healing | Restart crashed containers; replace containers lost with a machine |
| Scaling | Run more or fewer copies as load changes; add or remove machines |
| Service discovery and load balancing | Give a set of copies one stable name and address, and spread requests across the healthy ones |
| Rollouts and rollbacks | Replace old copies with new ones a few at a time, and go back if the new version fails |
| Configuration and secrets | Hand settings and credentials to containers at start-up, outside the image |
| Storage | Attach disks that outlive a container, for the services that need them |

### Scheduling: where a container runs

When a new container needs a home, the scheduler:

1. **Filters** out every machine that can't take it: not enough free CPU or memory, the wrong kind of hardware (no GPU), or a rule that forbids it.
2. **Scores** the machines that are left, for example to pack work tightly (fewer machines, lower cost) or to spread copies apart (one failure takes out fewer of them).
3. **Places** it on the best machine, whose agent then starts the container.

If no machine passes the filter, the container waits (Kubernetes calls this *Pending*) until room appears.

Two points trip people up:

- Schedulers place containers by what they **reserve**, not by what they actually use. A machine full of containers that reserve a lot but use little looks full.
- You steer placement with **rules**: "only on GPU machines", "keep copies in different zones", "nothing else on these machines". Dedicated machines are how you keep expensive hardware for the work that needs it, or keep untrusted code away from everything else.

### Capacity: reservations and caps

Every orchestrator lets you give a container two numbers per resource (the names differ: Kubernetes says *requests* and *limits*, ECS says *reservation* and *limit*):

| | Reservation | Cap |
|---|---|---|
| Meaning | What the container is promised | The most it may use |
| Used by | The scheduler, to pick a machine | The Linux kernel (through cgroups), while it runs |
| CPU above it | Allowed when the machine has spare CPU | **Slowed down** (throttled), never killed |
| Memory above it | Allowed when the machine has spare memory | **Killed** (out of memory, "OOM-killed") and restarted |

CPU and memory behave differently because CPU time can be shared and slowed down, while memory already in use can't be taken back without stopping the process.

Setting caps above reservations is *overcommitting*: you bet that not every container peaks at the same time, so you fit more work on each machine. When the bet loses, containers get throttled or killed. On a cluster shared by several teams, a per-team **quota** caps the total each team may reserve, so one team can't take the whole cluster.

### Isolation: what keeps containers apart

Containers on the same machine share one Linux kernel. Linux *namespaces* give each container its own view of processes, network and files, and *cgroups* limit what it can use. That is enough to keep your own services from stepping on each other, but it isn't a strong security boundary: one kernel bug can let code escape to the machine.

For code you don't trust, such as code your users submit, add layers. Every major orchestrator supports most of them:

| Layer | What it does |
|---|---|
| Restricted settings | No root user, no extra Linux privileges, a filter on system calls |
| Sandboxed runtime | Puts another kernel between the code and the machine: gVisor (a kernel written in user space), Kata Containers or Firecracker (each container in a tiny virtual machine) |
| Dedicated machines | Untrusted containers never share a machine with trusted ones |
| Network rules | Deny all traffic by default; allow only what the job needs |
| No credentials | The container gets no token for the orchestrator's API or the cloud account |
| Caps and deadlines | CPU, memory and disk caps, and a time limit, so one job can't starve the machine or run forever |

Each layer costs something: sandboxed runtimes add overhead and start-up time, dedicated machines cost money. Pick the layers by how much you trust the code.

### Scaling

Scaling happens at two levels:

- **More copies.** An autoscaler watches a metric (CPU use, requests per second, queue length) and changes the number of copies to keep it near a target.
- **More machines.** When new copies have nowhere to go, a cluster autoscaler adds machines; when machines sit mostly empty, it removes them.

The two chain together: load rises, the autoscaler adds copies, they don't fit, a new machine is added, and they start. The whole chain can take minutes, so services with sudden bursts keep some spare capacity ready.

### Health checks, rollouts and shutdown

The orchestrator asks each container two different questions:

| Check | Question | On failure |
|---|---|---|
| Liveness | Is the process stuck? | Restart the container |
| Readiness | Can it take traffic right now? | Stop sending it requests, without restarting it |

A **rolling update** starts new copies and stops old ones a few at a time. New copies only get traffic once they pass readiness, so a broken version stalls the rollout instead of taking the service down. Going back means rolling out the previous version the same way.

Stopping a container is polite at first: the orchestrator stops sending it traffic, sends the `SIGTERM` signal, waits a grace period (often 30 seconds), then kills it with `SIGKILL`. An app should catch `SIGTERM`, stop taking new work, finish what's in progress and exit.

## In practice

### Orchestrators compared

| Option | What it is | Good for |
|---|---|---|
| Docker Compose | Several containers on **one** machine from one file; not a real orchestrator | Local development, small single-server apps |
| [Kubernetes](kubernetes-basics.md) | The open-source standard, with a huge ecosystem of tools | Many services, custom scheduling needs, running the same way on any cloud or on your own machines |
| GKE, EKS, AKS | Kubernetes where Google, AWS or Azure runs the control plane for you | Kubernetes without operating its core parts yourself |
| Red Hat OpenShift | Kubernetes with extra tooling and stricter security defaults, sold with support | Enterprises that want one supported platform, often in their own data centres |
| Amazon ECS (on EC2 or Fargate) | AWS's own orchestrator; with Fargate, AWS also runs the machines | Teams fully on AWS that want fewer knobs than Kubernetes |
| Google Cloud Run | Run a container per request, scaled to zero when idle | Web services and jobs with uneven traffic |
| Docker Swarm | Orchestration built into Docker, using Compose-like files | Small clusters where simplicity matters most |
| HashiCorp Nomad | A single-binary scheduler for containers, plain programs and VMs | Smaller teams, mixed workloads |

How to choose, roughly: one machine, use Compose. A handful of services on one cloud, start with the cloud's own service (ECS, Cloud Run). Many services, several teams, or a need to run the same way everywhere, use Kubernetes, usually a managed one.

### Same ideas, different names

| Idea | Kubernetes | Amazon ECS | Nomad |
|---|---|---|---|
| Containers scheduled together | Pod | Task | Task group |
| The description of what to run | Pod template in a Deployment | Task definition | Job file |
| Keep N copies running | Deployment | Service | Job of type `service` |
| Run to completion | Job | Standalone task | Job of type `batch` |
| One stable address for the copies | Service | Load balancer target group or Service Connect | Consul service |
| A worker machine | Node | Container instance (or Fargate) | Client |

### What makes an app easy to orchestrate

These habits work on every orchestrator (most come from the twelve-factor app method):

- **Stateless copies.** Keep sessions and files in a database, cache or object store, so any copy can serve any request and copies can come and go.
- **Health endpoints.** One for liveness that checks only the process, one for readiness that checks whether it can serve.
- **Clean shutdown.** Handle `SIGTERM` and finish in-flight work within the grace period.
- **Settings from the environment.** The same image runs in every environment; only its configuration changes.
- **Logs to standard output.** The platform collects them; the container doesn't manage log files.
- **Fixed image versions.** Deploy `api:1.4.2` or an image digest, never `:latest`.

## Pitfalls

- **No reservations.** The scheduler packs machines blindly, and the container is the first to go when a machine runs short. Set CPU and memory reservations on every container.
- **Memory cap below real peak use.** The container is killed under load, often only in production. Measure peak memory and leave headroom.
- **Liveness checks that test dependencies.** If the liveness check calls the database, a database blip restarts every copy at once and turns a small outage into a big one. Liveness checks only the process; readiness may check dependencies.
- **Ignoring `SIGTERM`.** Requests fail on every deploy because copies are killed mid-request.
- **Treating containers as a security boundary.** They share one kernel. For untrusted code, add a sandboxed runtime, dedicated machines, default-deny networking and no credentials.
- **Kubernetes for three services.** A full Kubernetes cluster brings real operating work. For a few services, a simpler managed option is often enough.

## Self-check

1. In your own words, what does "declarative" mean for an orchestrator, and why does it make the system heal itself?
2. Machines show 30% real CPU use, yet new containers can't be placed. How is that possible, and how do you fix it?
3. A container with a 1-CPU cap and a 1 GB memory cap tries to use 2 CPUs and 2 GB. What happens in each case, and why the difference?
4. You must run code submitted by users on a shared cluster. Which layers of isolation do you add, and what does each one protect against?
5. During every deploy, a few requests fail with connection errors. What's the likely cause and the fix?
6. A team runs four services, all on AWS, and asks whether to adopt Kubernetes. What questions would you ask, and what might you suggest instead?

<details>
<summary>Answers</summary>

1. You describe the result you want, not the steps. The orchestrator compares that description with what is actually running, all the time, and acts on any difference. A crash or a lost machine is just another difference, so it gets repaired the same way, without a person stepping in.
2. Schedulers place containers by their reservations, not their real use. If containers reserve far more than they use, machines look full on paper. Set reservations close to measured use, which also makes autoscaling and costs match reality.
3. CPU: the container is throttled to 1 CPU; it runs slower but keeps running. Memory: once it goes over 1 GB, the kernel kills it and the orchestrator restarts it. CPU time can be shared and slowed down; memory in use can't be taken back without stopping the process.
4. Restricted settings (no root, no extra privileges, system call filter) shrink what the code can do. A sandboxed runtime (gVisor, Kata, Firecracker) stops a kernel exploit from reaching the machine's kernel. Dedicated machines mean an escape doesn't land next to trusted workloads. Default-deny networking stops it from reaching internal services or the internet. No credentials means it can't call the orchestrator or cloud APIs. Caps, deadlines and a quota stop it from starving the machine, running forever, or taking the whole cluster.
5. Old copies are stopped while they still get traffic, or new copies get traffic before they're ready. Add a readiness check so new copies only join when ready, and make the app handle `SIGTERM` by finishing in-flight requests before exiting.
6. Ask how many services and teams are coming, whether they need anything Kubernetes offers that AWS's own services don't, who will operate the cluster, and whether running outside AWS matters. For four services on AWS, ECS on Fargate is often simpler: no control plane or machines to manage. Kubernetes (EKS) makes sense when the number of services and teams grows, or when portability matters.

</details>

## Related

- [Kubernetes basics](kubernetes-basics.md): how the most common orchestrator implements these ideas.
- Containers (section 04, not written yet): what a container is and how images are built.
- [Hosting](../../basics/01-internet/hosting.md): where orchestration sits among the ways to run an app.
- [CI/CD basics](../../backend/08-ci-cd/ci-cd-basics.md): building immutable images, running migrations and deploying them safely to the cluster.
- GitOps (section 18, not written yet): keeping the desired state in Git and syncing it to the cluster.
- [Monoliths, SOA and microservices](../../backend/13-architectural-patterns/monoliths-soa-and-microservices.md): when splitting a monolith into independent services justifies the operational overhead of an orchestrator.
- Service mesh (Backend 13, not written yet): traffic, retries and encryption between services in a cluster.
- Twelve-factor apps (Backend 13, not written yet): app habits that suit orchestrators.
- Serverless (Backend 13, not written yet): the next step up, where the platform also hides the containers.

## References

- [Large-scale cluster management at Google with Borg](https://research.google/pubs/large-scale-cluster-management-at-google-with-borg/): the paper on Google's internal orchestrator, which Kubernetes grew out of.
- [Kubernetes overview](https://kubernetes.io/docs/concepts/overview/): what Kubernetes does and doesn't do.
- [Controllers (Kubernetes docs)](https://kubernetes.io/docs/concepts/architecture/controller/): the control loop and desired state.
- [What is Amazon ECS?](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/Welcome.html) and [AWS Fargate for Amazon ECS](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/AWS_Fargate.html): AWS's own orchestrator, with and without managing machines.
- [What is Cloud Run](https://cloud.google.com/run/docs/overview/what-is-cloud-run): Google's request-driven container service.
- [Nomad documentation](https://developer.hashicorp.com/nomad/docs): HashiCorp's scheduler.
- [Swarm mode (Docker docs)](https://docs.docker.com/engine/swarm/): orchestration built into Docker.
- [Docker Compose](https://docs.docker.com/compose/): multi-container apps on one machine.
- [GKE overview](https://cloud.google.com/kubernetes-engine/docs/concepts/kubernetes-engine-overview), [What is Amazon EKS?](https://docs.aws.amazon.com/eks/latest/userguide/what-is-eks.html) and [What is AKS?](https://learn.microsoft.com/en-us/azure/aks/what-is-aks): the three big managed Kubernetes services.
- [gVisor documentation](https://gvisor.dev/docs/), [Kata Containers](https://katacontainers.io/) and [Firecracker](https://firecracker-microvm.github.io/): sandboxed runtimes for untrusted code.
- [The Twelve-Factor App](https://12factor.net/): app habits that suit orchestrated platforms.
