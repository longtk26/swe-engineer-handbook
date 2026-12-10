---
title: DevOps track
track: devops
roadmap: https://roadmap.sh/devops
---

# DevOps track

How to run software reliably: the operating system and terminal, containers and the network around them, the cloud, infrastructure as code, delivery pipelines, secrets, monitoring and logs, then container orchestration, GitOps, service meshes and the design patterns that keep cloud systems up.

The order follows the [DevOps roadmap](https://roadmap.sh/devops). Read the sections in order the first time; later, jump to any page. Start with the [Basics](../basics/): how the internet works, which every role needs, is explained there and not repeated here. Version control (Git and repository hosting) is left out.

**Progress:** 2 approved · 1 draft · 0 needs-rewrite · 31 not-started (34 pages)

Status legend: ⬜ not-started · 📝 draft · 🔁 needs-rewrite · ✅ approved · ↪ covered on a page in another section or track. The **Covers** column lists the roadmap topics a page includes when it combines several of them.

## Sections

| # | Section | Pages | What it's about |
|---|---|---|---|
| 01 | Programming Language | 1 | Which languages DevOps work uses, and for what |
| 02 | Operating Systems | 1 | Linux distributions, the BSDs and Windows as servers |
| 03 | Terminal Knowledge | 5 | Shell scripting, editors, and the tools for processes, performance, networks and text |
| 04 | Containers | 1 | What a container is, Docker and LXC |
| 05 | Proxies, Load Balancers and Web Servers | 4 | Forward and reverse proxies, caching servers, load balancers and firewalls |
| 06 | Networking and Protocols | 2 | SSH, file transfer and email protocols; the web protocols are covered in Basics and Backend |
| 07 | Cloud Providers | 1 | AWS, Azure, Google Cloud and the smaller providers |
| 08 | Serverless | 1 | Function and edge platforms compared |
| 09 | Provisioning | 2 | Infrastructure as code, and Terraform, Pulumi, CloudFormation and CDK |
| 10 | Configuration Management | 1 | Ansible, Chef, Puppet and Salt |
| 11 | [CI/CD Tools](11-ci-cd-tools/) | 2 | How pipelines build, test and deploy, and GitHub Actions, GitLab CI, Jenkins and other pipeline tools |
| 12 | Secret Management | 1 | Vault, Sealed Secrets, SOPS and cloud secret stores |
| 13 | Infrastructure Monitoring | 1 | Metrics and alerts for machines and services |
| 14 | Logs Management | 1 | Collecting, storing and searching logs |
| 15 | [Container Orchestration](15-container-orchestration/) | 2 | Running containers across a cluster, and Kubernetes basics |
| 16 | Observability | 1 | Tracing and monitoring tools; the concept is covered in Backend |
| 17 | Artifact Management | 1 | Storing build outputs and images: Artifactory, Nexus, Cloudsmith |
| 18 | GitOps | 1 | Deploying from Git with Argo CD and Flux |
| 19 | Service Mesh | 1 | Istio, Linkerd, Consul and Envoy compared |
| 20 | Cloud Design Patterns | 4 | Patterns for availability, data, design and operations in the cloud |

## Concepts by section

### 01 Programming Language

| Concept | Group | Covers | Status |
|---|---|---|---|
| Programming languages for DevOps | Learn a Programming Language | Learn a Programming Language, Python, Go, Ruby, Rust, JavaScript / Node.js | ⬜ not-started |

### 02 Operating Systems

| Concept | Group | Covers | Status |
|---|---|---|---|
| Server operating systems compared | Operating System | Operating System, Ubuntu / Debian, RHEL / Derivatives, SUSE Linux, FreeBSD, OpenBSD, NetBSD, Windows | ⬜ not-started |

### 03 Terminal Knowledge

| Concept | Group | Covers | Status |
|---|---|---|---|
| Shell scripting: Bash and PowerShell | Scripting | Bash, Power Shell | ⬜ not-started |
| Terminal editors | Editors | Vim / Nano / Emacs | ⬜ not-started |
| Process and performance monitoring | Terminal Knowledge | Process Monitoring, Performance Monitoring | ⬜ not-started |
| Networking tools | Terminal Knowledge | Networking Tools | ⬜ not-started |
| Text manipulation | Terminal Knowledge | Text Manipulation | ⬜ not-started |

### 04 Containers

| Concept | Group | Covers | Status |
|---|---|---|---|
| Containers | Containers | Containers, Docker, LXC | ⬜ not-started |

### 05 Proxies, Load Balancers and Web Servers

| Concept | Group | Covers | Status |
|---|---|---|---|
| Forward and reverse proxies | What is and how to setup X? | Forward Proxy, Reverse Proxy | ⬜ not-started |
| Caching servers | What is and how to setup X? | Caching Server | ⬜ not-started |
| Load balancers | What is and how to setup X? | Load Balancer | ⬜ not-started |
| Firewalls | What is and how to setup X? | Firewall | ⬜ not-started |
| Web servers compared | Web Server | Nginx, Apache, Caddy, Tomcat, IIS | ↪ Backend 05 Web servers compared |

### 06 Networking and Protocols

| Concept | Group | Covers | Status |
|---|---|---|---|
| OSI model | Networking & Protocols | OSI Model | ↪ Basics 01 How the internet works |
| DNS | Networking & Protocols | DNS | ↪ Basics 01 Domain names and DNS |
| HTTP | Networking & Protocols | HTTP | ↪ Basics 01 HTTP |
| HTTPS and TLS | Networking & Protocols | HTTPS, SSL / TLS | ↪ Backend 06 HTTPS and TLS |
| SSH and SFTP | Networking & Protocols | SSH, FTP / SFTP | ⬜ not-started |
| Email protocols and sender authentication | Email Protocols | SMTP, IMAP, POP3S, SPF, Domain Keys, DMARC, White / Grey Listing | ⬜ not-started |

### 07 Cloud Providers

| Concept | Group | Covers | Status |
|---|---|---|---|
| Cloud providers compared | Cloud Providers | Cloud Providers, AWS, Azure, Google Cloud, Digital Ocean, Hetzner, Alibaba Cloud, Heroku, Render | ⬜ not-started |

### 08 Serverless

| Concept | Group | Covers | Status |
|---|---|---|---|
| Serverless | Serverless | Serverless | ↪ Backend 13 Serverless |
| Serverless platforms compared | Serverless | AWS Lambda, Azure Functions, GCP Functions, Cloudflare, Vercel, Netlify | ⬜ not-started |

### 09 Provisioning

| Concept | Group | Covers | Status |
|---|---|---|---|
| Infrastructure as code | Provisioning | Provisioning | ⬜ not-started |
| Infrastructure as code tools compared | Provisioning | Terraform, Pulumi, CloudFormation, AWS CDK | ⬜ not-started |

### 10 Configuration Management

| Concept | Group | Covers | Status |
|---|---|---|---|
| Configuration management | Configuration Management | Configuration Management, Ansible, Chef, Puppet, Salt | ⬜ not-started |

### 11 CI/CD Tools

| Concept | Group | Covers | Status |
|---|---|---|---|
| [CI/CD basics](11-ci-cd-tools/ci-cd-basics.md) | CI / CD Tools | | 📝 draft |
| CI/CD tools compared | CI / CD Tools | CI / CD Tools, GitHub Actions, GitLab CI, Jenkins, Circle CI, TeamCity, Buildkite, Octopus Deploy, Railway | ⬜ not-started |

### 12 Secret Management

| Concept | Group | Covers | Status |
|---|---|---|---|
| Secret management | Secret Management | Secret Management, Vault, Sealed Secrets, SOPs, ESO, Cloud Specific Tools | ⬜ not-started |

### 13 Infrastructure Monitoring

| Concept | Group | Covers | Status |
|---|---|---|---|
| Infrastructure monitoring | Infrastructure Monitoring | Infrastructure Monitoring, Prometheus, Grafana, Zabbix, Datadog | ⬜ not-started |

### 14 Logs Management

| Concept | Group | Covers | Status |
|---|---|---|---|
| Log management | Logs Management | Logs Management, Elastic Stack, Loki, Graylog, Splunk, Papertrail | ⬜ not-started |

### 15 Container Orchestration

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Container orchestration](15-container-orchestration/container-orchestration.md) | Container Orchestration | Container Orchestration, GKE / EKS / AKS, AWS ECS / Fargate, Docker Swarm, OpenShift | ✅ approved |
| [Kubernetes basics](15-container-orchestration/kubernetes-basics.md) | Container Orchestration | Kubernetes | ✅ approved |

### 16 Observability

| Concept | Group | Covers | Status |
|---|---|---|---|
| Observability | Observability | Observability | ↪ Backend 18 Observability: instrumentation, monitoring and telemetry |
| Observability tools compared | Observability | OpenTelemetry, Jaeger, Prometheus, Datadog, New Relic, Dynatrace | ⬜ not-started |

### 17 Artifact Management

| Concept | Group | Covers | Status |
|---|---|---|---|
| Artifact repositories | Artifact Management | Artifact Management, Artifactory, Nexus, Cloud Smith | ⬜ not-started |

### 18 GitOps

| Concept | Group | Covers | Status |
|---|---|---|---|
| GitOps | GitOps | GitOps, ArgoCD, FluxCD | ⬜ not-started |

### 19 Service Mesh

| Concept | Group | Covers | Status |
|---|---|---|---|
| Service mesh | Service Mesh | Service Mesh | ↪ Backend 13 Service mesh |
| Service meshes compared | Service Mesh | Istio, Linkerd, Consul, Envoy | ⬜ not-started |

### 20 Cloud Design Patterns

| Concept | Group | Covers | Status |
|---|---|---|---|
| Availability patterns | Cloud Design Patterns | Availability | ⬜ not-started |
| Data management patterns | Cloud Design Patterns | Data Management | ⬜ not-started |
| Design and implementation patterns | Cloud Design Patterns | Design and Implementation | ⬜ not-started |
| Management and monitoring patterns | Cloud Design Patterns | Management and Monitoring | ⬜ not-started |
