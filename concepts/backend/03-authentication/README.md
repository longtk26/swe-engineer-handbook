---
title: 03 Authentication
track: backend
roadmap: https://roadmap.sh/backend
---

# 03 Authentication

Once an API is public, it has to know who is calling and what they may do. This section covers how a backend recognises users and other services: passwords, sessions and tokens first, then JWT as a token format, OAuth and OpenID Connect for delegated access and login, and SAML for older enterprise single sign-on.

## Concepts

Grouped as on the roadmap.

### Authentication

| Concept | Status | In one line |
|---|---|---|
| [Authentication basics: passwords, sessions and tokens](authentication-basics.md) | ✅ approved | How a server knows who sent a request: basic auth, session cookies and bearer tokens |
| JWT | ⬜ not-started | A signed token that carries claims an API can check without a database lookup |
| [OAuth and OpenID Connect](oauth-and-openid-connect.md) | ✅ approved | Delegated, scoped, short-lived access tokens, plus ID tokens for login |
| SAML | ⬜ not-started | XML-based single sign-on between a company's identity provider and its apps |

Suggested reading order: authentication basics → JWT → OAuth and OpenID Connect → SAML.

## Before this section

- [02 APIs](../02-apis/): the APIs these mechanisms protect.

## After this section

- [04 Caching](../04-caching/): making those APIs fast.
