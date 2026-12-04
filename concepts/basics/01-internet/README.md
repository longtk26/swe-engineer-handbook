---
title: 01 Internet
track: basics
roadmap: https://roadmap.sh/frontend
---

# 01 Internet

How a page gets from a server to your screen: the network that carries the data, the protocol browsers speak (HTTP), how names become addresses (DNS), where sites live (hosting), and what the browser does with what it receives. Every decision about speed, caching, security and deployment builds on it, whether you write frontends, backends or infrastructure.

![What happens between typing a URL and seeing the page](diagrams/open-a-url.drawio.svg)

Every page load repeats these steps unless a cache can skip them, and each step adds waiting time that the user feels.

## Concepts

### Internet

| Concept | Status | In one line |
|---|---|---|
| [How the internet works](how-the-internet-works.md) | ✅ approved | A network of networks moving small packets between IP addresses |
| [HTTP](http.md) | ✅ approved | The request and response protocol between browsers and servers |
| [HTTP versions](http-versions.md) | ✅ approved | HTTP/1.1, HTTP/2 and HTTP/3 compared, and where gRPC fits |
| [Domain names and DNS](domain-names-and-dns.md) | ✅ approved | Human-friendly names, and the system that turns them into IP addresses |
| [Hosting](hosting.md) | ✅ approved | Where a site runs so that anyone can reach it |
| [How browsers work](how-browsers-work.md) | ✅ approved | From bytes to pixels: parsing, layout, paint and the main thread |

Suggested reading order: how the internet works → domain names and DNS → HTTP → HTTP versions → hosting → how browsers work.

## Before this section

Nothing: this is where to start.

## After this section

Go on with what you build: [Frontend](../../frontend/), [Backend](../../backend/) or [AI Engineer](../../ai/).
