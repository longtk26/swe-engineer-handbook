---
title: 06 Web Security
track: backend
roadmap: https://roadmap.sh/backend
---

# 06 Web Security

Once an API is live behind a web server and handling user credentials, it becomes a target. This section covers how a backend defends its data and users: hashing passwords safely, preventing the highest-impact OWASP web and API risks, encrypting traffic with HTTPS and TLS, and hardening the server itself.

## Concepts

Grouped as on the roadmap.

### Hashing Algorithms

| Concept | Status | In one line |
|---|---|---|
| Hashing passwords | ⬜ not-started | Why fast hashes fail for passwords, and how Argon2id, scrypt and bcrypt protect credentials |

### Web Security

| Concept | Status | In one line |
|---|---|---|
| [OWASP Top 10 for backends](owasp-top-10-for-backends.md) | 📝 draft | Access control, SQL injection, SSRF, credential handling, safe errors and the highest-impact backend risks |
| HTTPS and TLS | ⬜ not-started | Encrypting traffic in transit, certificates and the TLS handshake |
| Server security | ⬜ not-started | Hardening hosts, secrets management, least privilege and response headers |
| CORS | ↪ Frontend 11 CORS | Cross-origin browser rules configured by server headers |
| Content Security Policy (CSP) | ↪ Frontend 11 Content Security Policy | Restricting which scripts and resources a browser may load |

Suggested reading order: hashing passwords → OWASP Top 10 for backends → HTTPS and TLS → server security.

## Before this section

- [03 Authentication](../03-authentication/): proving who is calling and issuing scoped tokens.
- 05 Web Servers (not written yet): the reverse proxy and server layer sitting in front of your backend.

## After this section

- 08 CI/CD (not written yet): automating builds, tests, security scans and deployments.
- [09 More about Databases](../09-more-about-databases/): transactions, isolation and keeping data consistent under concurrent writes.
