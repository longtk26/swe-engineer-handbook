---
title: Container orchestration
track: backend
section: 11-containers
group: Container Orchestration
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Container orchestration

> **TL;DR:** A container orchestrator runs containers across a group of machines (a *cluster*) for you: it picks a machine for each one (*scheduling*), keeps the right number running, restarts or replaces the ones that fail, and connects them to the network. You describe the state you want, and the orchestrator keeps working to make the cluster match it. Kubernetes is the standard; to use it well you need to understand how it places work (requests), how it limits work (limits, quotas) and how it keeps workloads apart (isolation).

## Why it matters

One container on one server is easy: `docker run` and you're done. Problems start with many containers on many servers. Which server has room for the next one? What happens when a server dies at 3 a.m.? How do you ship a new version without downtime, add copies when traffic grows, or stop one noisy job from starving the others? An orchestrator answers these questions in one place, so each service doesn't solve them in its own scripts.

This matters most on platforms that run many short jobs for many users, such as a service that runs code or evaluations in sandboxes. There, three questions decide whether the platform works: where each job runs (scheduling), how much of the machine it may use (capacity), and what it can touch (isolation).

## How it works

### Desired state and control loops

You don't tell Kubernetes "start container A, then B". You store a description of what you want, such as "3 copies of the API, version 1.4, each with 0.5 CPU". Small programs called *controllers* each watch one kind of object, compare what you asked for with what actually runs, and act to close the gap. If a machine dies and takes a copy with it, the controller sees 2 instead of 3 and starts a new one. This loop runs all the time, which is why the system heals itself.

| Part | Where it runs | What it does |
|---|---|---|
| API server (`kube-apiserver`) | Control plane | The front door: every tool and component reads and writes cluster state through its HTTP API |
| etcd | Control plane | A consistent key-value store that holds all cluster state |
| Scheduler (`kube-scheduler`) | Control plane | Finds Pods that have no node yet and assigns each one to a node |
| Controller manager | Control plane | Runs the controllers (Deployments, Jobs, nodes, and more) |
| kubelet | Every node | Makes sure the Pods assigned to its node are running and reports their status |
| Container runtime | Every node | Actually starts and stops containers (for example containerd or CRI-O) |
| kube-proxy | Every node (optional) | Sets up network rules so a Service's address reaches its Pods |

A *node* is one machine (physical or virtual) in the cluster. The *control plane* is the set of components that make decisions for the whole cluster.

### The building blocks

| Object | What it is | Use it for |
|---|---|---|
| Pod | One or more containers that share a network address and storage, scheduled together | The smallest unit Kubernetes runs; you rarely create one by hand |
| Deployment | Keeps N identical Pods running and replaces them gradually on updates | Stateless services such as an HTTP API |
| StatefulSet | Like a Deployment, but each Pod has a stable name and its own storage | Databases and other stateful systems |
| DaemonSet | One Pod on every node (or every matching node) | Log collectors, monitoring agents |
| Job | Runs Pods until a given number finish successfully | Batch work: a migration, an evaluation run, one sandboxed task |
| Service | A stable name and address in front of a changing set of Pods, with load balancing | Letting other code reach your Pods |
| Namespace | A named group of objects inside one cluster | Separating teams, environments or tenants; quotas and access rules apply per namespace |

### Scheduling: where a Pod runs

When a new Pod appears, it has no node. The scheduler places it in three steps:

1. **Filter.** Drop every node the Pod can't run on: not enough unreserved CPU or memory for its *requests*, a taint the Pod doesn't tolerate, a label the Pod requires but the node lacks.
2. **Score.** Rank the nodes that are left, for example by how well the Pod fits or how spread out copies of a service are. The highest score wins; ties are broken at random.
3. **Bind.** Tell the API server which node was chosen. The kubelet on that node then starts the containers.

If no node passes the filter, the Pod stays **Pending** with a `FailedScheduling` event that says why ("0/5 nodes are available: 3 Insufficient memory, 2 node(s) had untolerated taint…").

The scheduler places Pods by what they **ask for (requests)**, not by what they actually use. A node full of Pods that request a lot but use little looks full to the scheduler.

Ways to steer placement:

| Tool | Effect | Typical use |
|---|---|---|
| `nodeSelector` / node affinity | The Pod must (or prefers to) run on nodes with certain labels | GPU jobs on GPU nodes, work in one zone |
| Pod affinity / anti-affinity | Place Pods near or away from other Pods | Spread copies of a service across zones so one failure doesn't take all of them |
| Taints and tolerations | A taint on a node pushes away every Pod that doesn't tolerate it | Keep ordinary Pods off expensive GPU nodes, or keep untrusted sandboxes on their own nodes |
| Priority and preemption | A pending high-priority Pod can evict lower-priority Pods to make room | Let production traffic win over batch jobs when the cluster is full |

Taints and affinity work together: a taint keeps other Pods *off* a node, and affinity pulls the right Pods *onto* it. A toleration alone only allows a Pod onto the tainted node; it doesn't send it there.

### Capacity: requests, limits and quotas

Each container can declare two numbers per resource:

| | Request | Limit |
|---|---|---|
| Meaning | What the container is guaranteed; reserved on the node | The most it may use |
| Used by | The scheduler, to choose a node; the autoscaler, to compute utilization | The kernel (through cgroups), at runtime |
| CPU above it | Allowed if the node has spare CPU | **Throttled**: the container is slowed down, never killed |
| Memory above it | Allowed if the node has spare memory, but the Pod becomes an early target when the node runs short | **OOM-killed**: the kernel kills the container, and its status shows `OOMKilled` |

CPU is measured in cores (`500m` is half a core); memory in bytes (`512Mi`). CPU can be shared and slowed down; memory can't be taken back without killing something. That's why the two behave so differently at their limits.

From requests and limits, Kubernetes gives each Pod a **quality of service (QoS) class**, which decides who goes first when a node runs out of memory or disk:

| QoS class | When | Evicted |
|---|---|---|
| Guaranteed | Every container sets CPU and memory requests equal to its limits | Last |
| Burstable | At least one request or limit is set, but not Guaranteed | Second |
| BestEffort | No requests or limits at all | First |

When a node runs short, the kubelet *evicts* Pods (stops them so the controller can start them somewhere else), starting with those that use more than they requested.

Setting limits higher than requests is *overcommitting*: the node promises less than it might be asked for, betting that not every Pod peaks at once. It packs more work onto each machine, at the risk of throttling and OOM kills when the bet loses.

For shared clusters, two namespace-level objects keep tenants in check:

- **ResourceQuota** caps the total a namespace may use: total CPU and memory requests and limits, number of Pods, number of GPUs. A Pod that would go over is rejected.
- **LimitRange** sets default requests and limits for containers that don't set their own, and min and max values per container.

GPUs and other special hardware appear as *extended resources* (for example `nvidia.com/gpu`), added to each node by a device plugin. A Pod asks for whole units, and they are never overcommitted.

### Isolation: what keeps workloads apart

Containers on the same node share one Linux kernel. Linux *namespaces* give each container its own view of processes, network and files, and *cgroups* limit how much CPU and memory it can use. That's good enough to keep your own services from stepping on each other, but it isn't a strong security boundary: one kernel bug can let code escape to the host. For untrusted code, add layers:

| Layer | What it does | How in Kubernetes |
|---|---|---|
| Restricted security settings | No root, no privilege escalation, no extra Linux capabilities, a syscall filter (seccomp) | `securityContext`, enforced per namespace by Pod Security Admission with the `restricted` profile |
| Sandboxed runtime | Puts another kernel between the code and the host | `runtimeClassName` pointing to gVisor (a user-space kernel that handles the container's system calls) or Kata Containers (each Pod in a lightweight virtual machine) |
| Separate nodes | Untrusted Pods never share a machine with trusted ones | Taint a node pool, add the toleration and node affinity only to sandbox Pods |
| Network rules | Pods accept and make only the connections you allow | NetworkPolicy, starting from default deny; needs a network plugin that enforces it, such as Calico or Cilium |
| No cluster credentials | The code can't call the Kubernetes API | `automountServiceAccountToken: false`, and tight RBAC (role-based access control) on the namespace |
| Limits on everything | One job can't starve the node | CPU, memory and ephemeral-storage limits, plus a deadline on the Job |

Each layer has a cost. gVisor adds overhead to every system call and doesn't support every Linux feature; Kata adds VM start-up time and memory. Pick the layers by how much you trust the code.

### Scaling

Two autoscalers work at different levels:

- **Horizontal Pod Autoscaler (HPA)** changes the number of Pods in a Deployment. Every 15 seconds by default it compares a metric with a target and computes `desired = ceil(current × currentValue / targetValue)`. With 4 Pods at 90% CPU and a 60% target, it asks for `ceil(4 × 90 / 60) = 6`. CPU utilization is measured *against requests*, so without requests the HPA can't scale on CPU. Queue length or requests per second, through custom metrics, often track load better than CPU.
- **Node autoscaling** (Cluster Autoscaler or Karpenter) adds nodes when Pods are Pending because nothing fits, and removes nodes that are underused. It also decides by requests, not real usage.

They chain together: load rises, the HPA adds Pods, the new Pods don't fit, they go Pending, the node autoscaler adds a machine, and the Pods start. The full chain can take minutes, so workloads with sudden bursts often keep some spare capacity warm.

### Self-healing, rollouts and shutdown

Health checks (*probes*) tell the kubelet how a container is doing:

| Probe | Question | On failure |
|---|---|---|
| Startup | Has the app finished starting? | Restart the container; the other probes wait until this one passes |
| Liveness | Is the process stuck? | Restart the container |
| Readiness | Can it take traffic right now? | Remove the Pod from its Services; **no restart** |

A container that keeps crashing is restarted with a growing delay (10 s, 20 s, 40 s…, up to 5 minutes); its status shows `CrashLoopBackOff`.

A Deployment rolls out a new version by starting new Pods and stopping old ones a few at a time. By default up to 25% extra Pods may exist and up to 25% may be unavailable during the update. `kubectl rollout undo` goes back to the previous version.

Shutting a Pod down: Kubernetes removes it from its Services, sends `SIGTERM` to the main process, waits up to the grace period (30 seconds by default), then sends `SIGKILL`. An app should catch `SIGTERM`, stop taking new work, finish what's in progress and exit.

## In practice

### A web API

A Deployment for an HTTP API with the settings that matter most:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 3
  selector:
    matchLabels: { app: api }
  template:
    metadata:
      labels: { app: api }
    spec:
      containers:
        - name: api
          image: registry.example.com/api:1.4.2   # a fixed version, not :latest
          ports:
            - containerPort: 8080
          resources:
            requests: { cpu: 250m, memory: 256Mi }  # what the scheduler reserves
            limits:   { memory: 512Mi }             # memory cap; no CPU limit, to avoid throttling
          readinessProbe:
            httpGet: { path: /ready, port: 8080 }   # can it serve now?
          livenessProbe:
            httpGet: { path: /healthz, port: 8080 } # is the process alive? checks nothing outside the app
```

Leaving out the CPU limit while keeping a CPU request is a common choice for latency-sensitive services: the request still guarantees a share, and the Pod may use idle CPU instead of being throttled. Some teams keep CPU limits for predictability or strict multi-tenant fairness; it's a trade-off, not a rule.

### A sandbox for untrusted code

One Job per task, in its own namespace, on its own tainted nodes, under gVisor, with no network and a hard deadline:

```yaml
apiVersion: node.k8s.io/v1
kind: RuntimeClass
metadata:
  name: gvisor
handler: runsc            # gVisor's runtime, configured on the sandbox nodes
---
apiVersion: batch/v1
kind: Job
metadata:
  name: task-7f3a
  namespace: sandboxes
spec:
  backoffLimit: 0                 # don't retry user code automatically
  activeDeadlineSeconds: 300      # kill it after 5 minutes, whatever it's doing
  ttlSecondsAfterFinished: 600    # clean up the Job and its Pod 10 minutes later
  template:
    spec:
      runtimeClassName: gvisor
      restartPolicy: Never
      automountServiceAccountToken: false
      nodeSelector: { pool: sandbox }
      tolerations:
        - { key: sandbox, operator: Exists, effect: NoSchedule }
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        seccompProfile: { type: RuntimeDefault }
      containers:
        - name: runner
          image: registry.example.com/runner:2.1.0
          resources:
            requests: { cpu: "1", memory: 1Gi, ephemeral-storage: 1Gi }
            limits:   { cpu: "1", memory: 1Gi, ephemeral-storage: 1Gi }  # equal: Guaranteed QoS
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities: { drop: ["ALL"] }
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: deny-all
  namespace: sandboxes
spec:
  podSelector: {}                 # every Pod in the namespace
  policyTypes: [Ingress, Egress]  # no rules listed, so nothing in or out
```

A ResourceQuota on the `sandboxes` namespace then caps how many of these run at once, so a flood of tasks queues up instead of taking the whole cluster. At high volume, creating one Job per task puts load on the API server and adds start-up time; platforms often keep a pool of warm sandboxes, or put a queue and their own dispatcher in front of the cluster.

### Debugging

| Symptom | First command | What to look for |
|---|---|---|
| Pod stuck in `Pending` | `kubectl describe pod <name>` | A `FailedScheduling` event: not enough CPU or memory, untolerated taint, quota exceeded |
| Pod restarting | `kubectl describe pod <name>`, `kubectl logs <name> --previous` | `OOMKilled` (raise the memory limit or fix a leak), a failing liveness probe, or the app crashing |
| Slow but not crashing | `kubectl top pod` | CPU at its limit: throttling |
| Rollout stuck | `kubectl rollout status deployment/<name>` | New Pods never pass readiness |

### Orchestrators compared

| Option | What it is | Good for |
|---|---|---|
| Docker Compose | Several containers on **one** host from one file | Local development, small single-server apps |
| Kubernetes | The standard cluster orchestrator, with a large ecosystem | Most production platforms, especially with many services or custom scheduling needs |
| Managed Kubernetes (EKS, GKE, AKS) | Kubernetes where the cloud runs the control plane | Kubernetes without operating etcd and the API server yourself |
| Amazon ECS, Google Cloud Run | Cloud-specific container services with fewer knobs | Teams that want containers without running Kubernetes |
| HashiCorp Nomad | A simpler scheduler for containers and plain processes | Smaller teams, mixed workloads |

## Pitfalls

- **No requests.** The Pod becomes BestEffort (evicted first), the scheduler packs nodes blindly, and the HPA can't scale on CPU. Set requests on every container, and a LimitRange to catch the ones that forget.
- **Memory limit below real peak usage.** The container is OOM-killed under load, often only in production. Measure peak memory and leave headroom.
- **Liveness probes that check dependencies.** If `/healthz` checks the database, a database blip restarts every Pod at once and turns a small outage into a big one. Liveness checks only the process itself; readiness may check whether it can serve.
- **Ignoring `SIGTERM`.** The app is killed mid-request on every deploy. Handle the signal and drain in-flight work within the grace period.
- **Treating containers as a security boundary.** Namespaces and cgroups share one kernel. For untrusted code, add a sandboxed runtime, separate nodes, a default-deny NetworkPolicy and no service account token.
- **Default-deny egress that breaks DNS.** Once egress is denied, Pods can't even look up names. If a workload needs outbound access, allow DNS and the specific hosts explicitly.
- **Mutable image tags.** `:latest` makes rollbacks meaningless and nodes may run different code. Use a fixed version or an image digest.

## Self-check

1. A Pod has been `Pending` for ten minutes. Walk through how you'd find out why, and name three likely causes.
2. A container with a CPU limit of `1` and a memory limit of `1Gi` tries to use 2 CPUs and 2 GiB. What happens in each case, and why the difference?
3. Nodes show 30% real CPU usage, yet new Pods can't be scheduled. How is that possible?
4. You run untrusted code submitted by users on Kubernetes. Which layers of isolation do you add, and what does each protect against?
5. An HPA has a 50% CPU target. Three Pods average 80%. How many Pods will it ask for, and what has to be true for that to work?
6. Ten GPU nodes are shared by a few teams. How do you keep other workloads off the GPU nodes and stop one team from taking all the GPUs?
7. During each deploy, a few requests fail with connection errors. What's the likely cause and the fix?

<details>
<summary>Answers</summary>

1. Run `kubectl describe pod` and read the `FailedScheduling` event, which lists why each node was rejected. Likely causes: no node has enough unreserved CPU or memory for the requests; the nodes that fit carry a taint the Pod doesn't tolerate, or none matches its node selector; the namespace's ResourceQuota is used up (that one shows as a failed create on the Job or ReplicaSet). If the node autoscaler is on, also check why it didn't add a node.
2. CPU: the kernel throttles the container to 1 CPU; it runs slower but keeps running. Memory: once it goes over 1 GiB and the kernel needs the memory back, the container is OOM-killed and restarted. CPU time can be shared and slowed down; memory already in use can't be taken back without killing the process.
3. The scheduler counts requests, not usage. If Pods request much more than they use, the nodes look full on paper. Fix the requests to match measured usage, which also makes node autoscaling and costs line up with reality.
4. A restricted security context (non-root, no privilege escalation, drop all capabilities, seccomp) to shrink what the code can do; a sandboxed runtime such as gVisor or Kata so a kernel exploit doesn't reach the host kernel; dedicated tainted nodes so an escape doesn't land next to trusted workloads; a default-deny NetworkPolicy so it can't reach internal services or the internet; no service account token so it can't call the cluster API; resource limits and a Job deadline so it can't starve the node or run forever; a namespace quota so many tasks at once can't take the whole cluster.
5. `ceil(3 × 80 / 50) = ceil(4.8) = 5` Pods. The containers must have CPU requests (utilization is measured against them), a metrics source such as Metrics Server must be installed, and `maxReplicas` must allow 5. If the new Pods don't fit on the nodes, node autoscaling has to add capacity.
6. Taint the GPU nodes (for example `gpu=true:NoSchedule`) so only Pods with the matching toleration can land there, and give GPU Pods node affinity so they go there. Give each team a namespace with a ResourceQuota on `requests.nvidia.com/gpu`. Optionally use priority classes so important jobs can preempt less important ones.
7. Old Pods are stopped while they still get traffic, or new Pods get traffic before they're ready. Add a readiness probe so new Pods only join when ready; make the app handle `SIGTERM` by finishing in-flight requests before exiting; and, because removal from load balancing takes a moment to spread, a short `preStop` sleep is common.

</details>

## Related

- Containers (this section, not written yet): what a container is and how images are built.
- [Hosting](../../basics/01-internet/hosting.md): where orchestration sits among the ways to run an app.
- CI/CD basics (section 08, not written yet): building images and deploying them to the cluster.
- Monoliths, SOA and microservices (section 13, not written yet): the many small services that make orchestration worth it.
- Service mesh (section 13, not written yet): traffic, retries and encryption between services in a cluster.
- Twelve-factor apps (section 13, not written yet): app habits (config in the environment, fast start-up, clean shutdown) that suit orchestrators.
- Building for scale (section 18, not written yet): scaling and keeping services up under load.
- Backpressure and load shifting (section 18, not written yet): queueing work when the cluster is full.

## References

- [Overview (Kubernetes docs)](https://kubernetes.io/docs/concepts/overview/): what Kubernetes does and doesn't do.
- [Kubernetes Components](https://kubernetes.io/docs/concepts/overview/components/): the control plane and node components.
- [Kubernetes Scheduler](https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/): filtering, scoring and binding.
- [Taints and Tolerations](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/): keeping Pods off nodes, and the three taint effects.
- [Pod Priority and Preemption](https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/): priority classes and evicting lower-priority Pods.
- [Resource Management for Pods and Containers](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/): requests, limits, throttling and OOM kills.
- [Pod Quality of Service Classes](https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/): Guaranteed, Burstable, BestEffort and eviction order.
- [Node-pressure Eviction](https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/): how the kubelet frees resources on a full node.
- [Resource Quotas](https://kubernetes.io/docs/concepts/policy/resource-quotas/): capping what a namespace may use, including GPUs.
- [Horizontal Pod Autoscaling](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/): the scaling formula and metrics.
- [Node Autoscaling](https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/): adding and removing nodes, Cluster Autoscaler and Karpenter.
- [Pod Lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/): probes, restart back-off and termination.
- [Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/): rolling updates and rollbacks.
- [Jobs](https://kubernetes.io/docs/concepts/workloads/controllers/job/): batch work, deadlines and clean-up.
- [Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/): the Privileged, Baseline and Restricted profiles.
- [Runtime Class](https://kubernetes.io/docs/concepts/containers/runtime-class/): choosing a container runtime per Pod.
- [Network Policies](https://kubernetes.io/docs/concepts/services-networking/network-policies/): controlling traffic between Pods.
- [gVisor documentation](https://gvisor.dev/docs/): how gVisor sandboxes containers, and its trade-offs.
