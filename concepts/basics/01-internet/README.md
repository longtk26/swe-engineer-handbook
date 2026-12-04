---
title: 01 Internet
track: basics
roadmap: https://roadmap.sh/frontend
---

# 01 Internet

How a page gets from a server to your screen: the network that carries the data, the protocol browsers speak (HTTP), how names become addresses (DNS), where sites live (hosting), and what the browser does with what it receives. It comes first because every frontend decision about speed, caching, security and deployment builds on it.

![What happens between typing a URL and seeing the page](diagrams/open-a-url.drawio.svg)

Every page load repeats these steps unless a cache can skip them, and each step adds waiting time that the user feels.

The Backend track's 01 Internet section points here, so these pages serve both tracks.

## Concepts

### Internet

| Concept | Status | In one line |
|---|---|---|
| [How the internet works](how-the-internet-works.md) | 📝 draft | A network of networks moving small packets between IP addresses |
| [HTTP](http.md) | 📝 draft | The request and response protocol between browsers and servers |
| [Domain names and DNS](domain-names-and-dns.md) | 📝 draft | Human-friendly names, and the system that turns them into IP addresses |
| [Hosting](hosting.md) | 📝 draft | Where a site runs so that anyone can reach it |
| [How browsers work](how-browsers-work.md) | 📝 draft | From bytes to pixels: parsing, layout, paint and the main thread |

Suggested reading order: how the internet works → domain names and DNS → HTTP → hosting → how browsers work.

## Before this section

Nothing. This is the start of the handbook.

## After this section

- [02 Version Control](../02-version-control/): tracking and sharing code with Git.
