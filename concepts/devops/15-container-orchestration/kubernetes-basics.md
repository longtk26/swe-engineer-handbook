---
title: Kubernetes basics
track: devops
section: 15-container-orchestration
group: Container Orchestration
roadmap: https://roadmap.sh/devops
status: approved
last_reviewed: 2026-12-07
---

# Kubernetes basics

> **TL;DR:** Kubernetes (often "K8s") is an open-source container orchestrator. You describe what should run as *objects* in YAML files (a Deployment for "3 copies of this image", a Service for "one stable address in front of them") and send them to the cluster's **API server**. Controllers on the **control plane** keep comparing those objects with reality and fix any difference, and an agent on each **node** (the kubelet) starts the containers. Day to day you work with a handful of objects and one command-line tool, `kubectl`.

## Why it matters

Kubernetes is the orchestrator you're most likely to meet: every big cloud offers it as a managed service (GKE, EKS, AKS), and most tools for deploying, monitoring and securing containers assume it. Even when a team uses something else, job postings, docs and incident write-ups speak its vocabulary: Pods, Deployments, Services, `CrashLoopBackOff`. Knowing the basics lets you read a manifest, deploy a service, and find out why it isn't running.

## How it works

### The parts of a cluster

![kubectl sends YAML to the API server; the scheduler and controllers watch the API server; each node's kubelet starts its Pods through the container runtime](diagrams/kubernetes-architecture.drawio.svg)

Everything goes through the API server: no component talks to another directly, they all read and write objects there and react to changes.

| Part | Where | What it does |
|---|---|---|
| API server | Control plane | The front door: every tool and component reads and writes cluster state through its HTTP API |
| etcd | Control plane | A consistent key-value store that holds all cluster state |
| Scheduler | Control plane | Picks a node for each new Pod |
| Controller manager | Control plane | Runs the controllers that keep objects such as Deployments and Jobs in their desired state |
| kubelet | Every node | Starts the Pods assigned to its node, runs their health checks, reports their status |
| Container runtime | Every node | Actually runs the containers (containerd or CRI-O) |
| kube-proxy | Every node | Sets up network rules so a Service's address reaches its Pods (some network plugins replace it) |

A **node** is one machine, physical or virtual. With a managed service such as GKE, EKS or AKS, the cloud runs the control plane and you only deal with the nodes, or not even those in modes like GKE Autopilot.

### The objects you'll use most

| Object | What it is | Use it for |
|---|---|---|
| Pod | One or more containers that share a network address and storage, always on the same node | The smallest thing Kubernetes runs; you rarely create one by hand |
| Deployment | Keeps N identical Pods running and replaces them gradually on updates | Stateless services such as an HTTP API |
| Service | A stable name and IP address in front of a changing set of Pods, with load balancing | Letting other code reach your Pods |
| Ingress or Gateway | HTTP routing from outside the cluster to Services, by host name and path | Exposing web apps and APIs |
| ConfigMap and Secret | Settings and credentials handed to Pods as environment variables or files | Keeping configuration out of the image |
| Namespace | A named group of objects inside one cluster | Separating teams or environments; access rules and quotas apply per namespace |
| Job and CronJob | Pods that run until they finish, once or on a schedule | Migrations, batch work, nightly reports |
| StatefulSet | Like a Deployment, but each Pod keeps a stable name and its own disk | Databases and other stateful systems |
| DaemonSet | One Pod on every node | Log collectors and monitoring agents |

Objects find each other through **labels**, small key-value tags such as `app: api`. A Deployment manages the Pods labelled `app: api`, and a Service sends traffic to Pods with that label. A typo in a label is a classic reason a Service reaches nothing.

### What happens when you deploy

When you run `kubectl apply -f api.yaml` with a Deployment inside:

1. `kubectl` sends the object to the **API server**, which checks it and saves it in **etcd**.
2. The **Deployment controller** sees a new Deployment and creates a *ReplicaSet*, the object that keeps a fixed number of identical Pods.
3. The **ReplicaSet controller** sees it wants 3 Pods and has 0, so it creates 3 Pod objects. They have no node yet.
4. The **scheduler** sees Pods without a node, picks a node for each, and records the choice.
5. The **kubelet** on each chosen node sees a Pod assigned to it and tells the **container runtime** to pull the image and start the containers.
6. Once a Pod passes its readiness check, it's added to the matching **Service**, and traffic starts reaching it.

No step calls the next one. Each component watches the API server and reacts, which is the control loop from [container orchestration](container-orchestration.md) in action.

### Resources: requests and limits

Each container can set two numbers for CPU and memory:

- **Requests**: what the container is guaranteed. The scheduler uses them to choose a node.
- **Limits**: the most it may use. Above its CPU limit a container is slowed down (throttled); above its memory limit it's killed, and its status shows `OOMKilled`.

CPU is counted in cores (`250m` is a quarter of a core), memory in bytes (`256Mi`). From these numbers Kubernetes also decides which Pods to evict first when a node runs out of memory: Pods with no requests at all go first.

### Health checks (probes)

| Probe | Question | On failure |
|---|---|---|
| Startup | Has the app finished starting? | Restart the container; the other probes wait until this one passes |
| Liveness | Is the process stuck? | Restart the container |
| Readiness | Can it take traffic right now? | Remove the Pod from its Services, without restarting it |

A container that keeps crashing is restarted with a growing delay, up to 5 minutes; its status shows `CrashLoopBackOff`.

### Updates and scaling

- **Rolling updates.** Change the image in a Deployment and it starts new Pods and stops old ones a few at a time (by default, up to 25% extra and 25% unavailable). `kubectl rollout undo` goes back to the previous version.
- **Scaling by hand.** `kubectl scale deployment/api --replicas=5`, or better, change `replicas` in the file.
- **Autoscaling.** A HorizontalPodAutoscaler changes the number of Pods to keep a metric, such as CPU use against requests, near a target. Adding nodes when Pods don't fit is a separate tool: Cluster Autoscaler or Karpenter.

### Steering where Pods run

- **Labels on nodes and `nodeSelector`** send a Pod only to matching nodes, such as `gpu: "true"`.
- **Taints and tolerations** work the other way: a taint on a node keeps away every Pod that doesn't tolerate it, which reserves the node for special work.

## In practice

### A web service in two objects

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 3
  selector:
    matchLabels: { app: api }          # which Pods this Deployment owns
  template:                            # the Pods it creates
    metadata:
      labels: { app: api }
    spec:
      containers:
        - name: api
          image: registry.example.com/api:1.4.2   # a fixed version, not :latest
          ports:
            - containerPort: 8080
          env:
            - name: DATABASE_URL
              valueFrom:
                secretKeyRef: { name: api-secrets, key: database-url }
          resources:
            requests: { cpu: 250m, memory: 256Mi }
            limits:   { memory: 512Mi }
          readinessProbe:
            httpGet: { path: /ready, port: 8080 }
          livenessProbe:
            httpGet: { path: /healthz, port: 8080 }
---
apiVersion: v1
kind: Service
metadata:
  name: api
spec:
  selector: { app: api }               # send traffic to Pods with this label
  ports:
    - port: 80                         # other Pods call http://api
      targetPort: 8080                 # the container's port
```

Other Pods in the same namespace now reach the API at `http://api`, and Kubernetes spreads the requests across the ready copies.

### kubectl essentials

| Command | What it does |
|---|---|
| `kubectl apply -f file.yaml` | Create or update the objects in a file |
| `kubectl get pods` | List Pods and their status (add `-o wide` to see nodes) |
| `kubectl describe pod <name>` | Details and recent events: the first stop when something is wrong |
| `kubectl logs <pod>` | The container's output; `--previous` for the run that crashed |
| `kubectl exec -it <pod> -- sh` | Open a shell inside a running container |
| `kubectl port-forward svc/api 8080:80` | Reach a Service from your laptop |
| `kubectl rollout status deployment/api` | Watch a rollout; `rollout undo` reverts it |
| `kubectl top pod` | Current CPU and memory use (needs Metrics Server) |

To try it locally, kind (Kubernetes in Docker) or minikube starts a small cluster on your laptop in a minute.

### Common statuses and what they mean

| Status | Usually means | Look at |
|---|---|---|
| `Pending` | No node has room for the requests, or none matches the Pod's rules | `kubectl describe pod`: the `FailedScheduling` event says why |
| `ImagePullBackOff` | Wrong image name or tag, or no permission to pull it | The image name, and the registry credentials |
| `CrashLoopBackOff` | The app keeps exiting right after start | `kubectl logs --previous` |
| `OOMKilled` | The container went over its memory limit | Peak memory use; raise the limit or fix a leak |
| Running but not `Ready` | The readiness probe fails | The probe's path and port, and the app's logs |

## Pitfalls

- **No requests.** The scheduler packs nodes blindly, the HorizontalPodAutoscaler can't scale on CPU, and the Pod is evicted first. Set requests on every container.
- **Changing the cluster by hand.** `kubectl edit` fixes things now, but the next `apply` from Git undoes it, and nobody knows what's really running. Change the files and apply them, or let a GitOps tool do it.
- **Thinking Secrets are encrypted.** By default a Secret is only base64-encoded, which anyone can decode. Limit who can read Secrets, turn on encryption at rest, or keep secrets in a dedicated secret manager.
- **Liveness probes that check dependencies.** A database blip then restarts every Pod at once. Liveness checks only the process.
- **`:latest` image tags.** Nodes may run different code, and rollbacks don't roll back anything. Use fixed versions.

## Self-check

1. Walk through what happens, component by component, between `kubectl apply` of a Deployment and its first request being served.
2. What's the difference between a Deployment, a ReplicaSet and a Pod?
3. A Service exists, but requests to it get no answer. Name two likely causes.
4. A Pod shows `CrashLoopBackOff`. What do you run first, and what are you looking for?
5. Why is it a problem to fix a broken Deployment with `kubectl edit`?
6. Your liveness probe calls the database. What can go wrong?

<details>
<summary>Answers</summary>

1. The API server checks the Deployment and saves it in etcd. The Deployment controller creates a ReplicaSet; the ReplicaSet controller creates the Pods. The scheduler assigns each Pod to a node. The kubelet on that node has the container runtime pull the image and start the containers. When a Pod passes readiness, it's added to the matching Service, and traffic reaches it.
2. A Pod is one running instance: one or more containers on one node. A ReplicaSet keeps a fixed number of identical Pods running. A Deployment manages ReplicaSets: on an update it creates a new ReplicaSet and shifts Pods from the old one to the new one, which gives rolling updates and rollbacks. You normally create only the Deployment.
3. The Service's selector doesn't match the Pods' labels (so it has no endpoints), or the Pods aren't ready because their readiness probe fails. A wrong `targetPort` is a third common cause.
4. `kubectl logs <pod> --previous` to see why the last run exited, and `kubectl describe pod` for the exit code, events and whether it was `OOMKilled`.
5. The live object no longer matches the files in Git. The next deploy from Git silently undoes the fix, and nobody can tell from the repository what is really running.
6. When the database has a short problem, every Pod fails liveness at the same moment and Kubernetes restarts them all, so a small database blip becomes a full outage. Liveness should check only that the process itself works.

</details>

## Related

- [Container orchestration](container-orchestration.md): the ideas behind Kubernetes, and how it compares with ECS, Cloud Run, Nomad and Swarm.
- [CI/CD basics](../../backend/08-ci-cd/ci-cd-basics.md): pipelines that build immutable image digests, run pre-deploy migration Jobs and trigger Deployment rollouts or rollbacks.
- Containers (section 04, not written yet): the images and containers that Pods run.
- Secret management (section 12, not written yet): keeping credentials safer than plain Kubernetes Secrets.
- GitOps (section 18, not written yet): Argo CD and Flux apply the cluster's YAML from Git.
- Service mesh (Backend 13, not written yet): traffic control and encryption between Pods.

## References

- [Kubernetes Components](https://kubernetes.io/docs/concepts/overview/components/): the control plane and node components.
- [Pods](https://kubernetes.io/docs/concepts/workloads/pods/): the smallest unit Kubernetes runs.
- [Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/): rolling updates, rollbacks and ReplicaSets.
- [Service](https://kubernetes.io/docs/concepts/services-networking/service/): stable addresses and label selectors.
- [Kubernetes Scheduler](https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/): how a node is picked for each Pod.
- [Resource Management for Pods and Containers](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/): requests, limits, throttling and OOM kills.
- [Pod Quality of Service Classes](https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/): which Pods are evicted first.
- [Pod Lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/): statuses, probes and restart back-off.
- [Horizontal Pod Autoscaling](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/): scaling the number of Pods on a metric.
- [Taints and Tolerations](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/): keeping Pods off nodes.
- [Secrets](https://kubernetes.io/docs/concepts/configuration/secret/): what Secrets are and how to keep them safe.
- [kubectl reference](https://kubernetes.io/docs/reference/kubectl/): the command-line tool.
- [kind](https://kind.sigs.k8s.io/) and [minikube](https://minikube.sigs.k8s.io/docs/): local clusters for learning and testing.
