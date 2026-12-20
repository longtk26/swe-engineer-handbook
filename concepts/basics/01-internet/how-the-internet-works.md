---
title: How the internet works
track: basics
section: 01-internet
group: Internet
roadmap: https://roadmap.sh/frontend
status: approved
last_reviewed: 2026-12-04
---

# How the internet works

> **TL;DR:** The internet is a global network of networks. Data travels in small *packets*, each labelled with the IP address it's going to, and routers pass them hop by hop until they arrive. Protocols stacked in layers make this work: IP moves packets, TCP or UDP deliver them between programs, and application protocols such as HTTP and DNS run on top.

## Why it matters

Every page load and every API call rides on this network. Its properties explain things you'll fight with daily: why requests take time even when the server is fast, why they sometimes fail, why users far away see a slower site, and why fewer round trips make apps feel quicker.

## How it works

1. **Packets.** Data isn't sent as one big stream. It's cut into packets, usually up to about 1,500 bytes each on ordinary networks. Each packet carries the sender's and receiver's addresses plus a piece of the data.
2. **IP addresses.** Every device reachable on the internet has an IP address. IPv4 addresses look like `203.0.113.10` (about 4.3 billion possible); IPv6 addresses look like `2001:db8::10` and have a far larger range.
3. **Routers.** Your device sends packets to your router, which passes them to your internet service provider (ISP). Each router along the way looks at the destination address and forwards the packet one step closer. Packets from the same message can take different paths and arrive out of order.
4. **Networks connecting networks.** ISPs, cloud providers and large companies connect to each other at *internet exchange points* and through private links. Between continents, data crosses undersea fibre-optic cables.
5. **Reassembly.** At the destination, the packets are put back in order and handed to the right program, identified by a *port* number (for example 443 for HTTPS).

### The layers: the OSI and TCP/IP models

Networking is split into layers. Each layer does one job and relies on the layer below it, so HTTP doesn't care whether your packets travel over Wi-Fi or fibre. Two models describe the layers.

![The seven OSI layers next to the four TCP/IP layers they map to, with example protocols](diagrams/osi-vs-tcp-ip.drawio.svg)

Notice how each TCP/IP layer lines up with the OSI layers it covers. When you send data, it goes down the stack: each layer wraps the data from the layer above, and the receiver unwraps it in reverse order.

The **OSI model** (Open Systems Interconnection, standardised by ISO and ITU-T) has seven layers. It is a reference model: real protocols don't fit it exactly, but its layer numbers are the shared vocabulary of networking.

| # | OSI layer | Job | Examples |
|---|---|---|---|
| 7 | Application | What programs say to each other | HTTP, DNS, SMTP (email) |
| 6 | Presentation | How data is represented: encoding, compression, encryption | Character encodings, compression; TLS is often placed here |
| 5 | Session | Opening, keeping and closing a conversation | Usually handled by the application and TLS today |
| 4 | Transport | Delivering data between two programs, identified by port | TCP, UDP, QUIC |
| 3 | Network | Addressing and routing packets across networks | IP (IPv4, IPv6), routers |
| 2 | Data link | Moving frames between devices on the same network, by MAC address | Ethernet, Wi-Fi, switches |
| 1 | Physical | Sending bits as signals | Copper cable, fibre, radio |

The **TCP/IP model** is the one the internet is actually built on. It has four layers: its application layer covers OSI layers 5 to 7, and its link layer covers layers 1 and 2.

| TCP/IP layer | OSI layers | Examples |
|---|---|---|
| Application | 7, 6, 5 | HTTP, DNS, TLS, WebSocket |
| Transport | 4 | TCP, UDP, QUIC (built on UDP) |
| Internet | 3 | IP |
| Link | 2, 1 | Ethernet, Wi-Fi, fibre, mobile networks |

You meet the OSI numbers in everyday engineering talk:

- A **layer 4** load balancer routes by IP address and port without reading the request. A **layer 7** load balancer reads the HTTP request and can route by path, header or cookie.
- A **layer 3** device (a router) forwards by IP address; a **layer 2** device (a switch) forwards by MAC address inside one network.
- A **layer 7** attack floods a site with valid-looking HTTP requests, while a **layer 3 or 4** attack floods it with raw packets or connections.

### TCP and UDP

| | TCP | UDP |
|---|---|---|
| Connection | Set up first with a handshake (one round trip) | None, just send |
| Delivery | Guaranteed and in order; lost packets are resent | Best effort; packets may be lost or reordered |
| Used for | HTTP/1.1 and HTTP/2, most traditional protocols | DNS lookups, video calls, games, and QUIC (which HTTP/3 uses) |

QUIC adds reliability and encryption on top of UDP itself, which lets HTTP/3 set up connections faster than TCP plus TLS ([HTTP versions](http-versions.md)).

### The internet and the web

The **internet** is the network. The **web** is one service that runs on it: pages and resources linked by URLs and fetched with HTTP. Email, video calls and online games use the internet too, without being part of the web.

### Distance means waiting

Light in fibre travels at roughly two thirds of its speed in a vacuum, about 200,000 km per second. A round trip between continents commonly takes 100 to 300 ms before the server does any work. A page that needs several sequential requests to a far-away server pays that cost each time, which is why CDNs, caching and fewer round trips matter so much.

## In practice

`curl` can show how long each phase of a request takes. A real request to `https://example.com`:

```bash
curl -s -o /dev/null -w "dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} first_byte=%{time_starttransfer}\n" https://example.com
# dns=0.002 connect=0.053 tls=0.108 first_byte=0.169   (seconds)
```

Here the DNS answer was already cached (2 ms), the TCP connection took about 50 ms, the TLS handshake another 55 ms, and the first byte of the response arrived after 169 ms. The server's own work was a small part of that.

Other tools worth knowing:

- `ping example.com`: measures the round-trip time to a host.
- `traceroute example.com` (`tracert` on Windows): lists the routers your packets pass through.
- Browser DevTools, **Network** tab: the *Timing* view of any request shows the same phases, and *throttling* simulates a slow mobile connection.

## Self-check

1. Why is data split into packets instead of being sent as one stream?
2. When would you choose UDP over TCP?
3. A page makes 8 requests in a row to a server with a 150 ms round-trip time. Roughly how long is spent just waiting on the network, and how could you reduce it?
4. What can a layer 7 load balancer do that a layer 4 one can't?

<details>
<summary>Answers</summary>

1. Small packets can share network links with everyone else's traffic, take different routes around congestion or failures, and be resent individually if lost, instead of resending everything.
2. When speed matters more than getting every packet, such as live video, voice calls and games, or when the protocol handles reliability itself, like QUIC for HTTP/3. DNS lookups also use UDP because they're tiny.
3. At least 8 × 150 ms = 1.2 seconds, before connection setup. Run independent requests in parallel, combine requests, cache responses, or serve content from a CDN closer to the user.
4. It reads the HTTP request, so it can route by URL path, header or cookie (for example `/api` to one service and everything else to another). A layer 4 balancer only sees IP addresses and ports.

</details>

## Related

- [HTTP](http.md): the application protocol the web runs on.
- [HTTP versions](http-versions.md): how HTTP/1.1, HTTP/2 and HTTP/3 use TCP, UDP and QUIC.
- [Domain names and DNS](domain-names-and-dns.md): how a name becomes an IP address.
- [Hosting](hosting.md): where the servers you're talking to live.
- [How browsers work](how-browsers-work.md): what the browser does with the data once it arrives.
- [Fresher basics mid-level engineers forget](../../backend/19-interview-questions/fresher-basics-mid-engineers-forget.md): interview warm-ups on TCP flow control vs congestion control and `TIME_WAIT`.

## References

- [How does the Internet work? (MDN)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/How_does_the_Internet_work): a short beginner's explanation.
- [How the web works (MDN)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works): what happens when you load a web page.
- [TCP (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/TCP) and [Packet (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Packet): short definitions.
- [IP address (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/IP_Address) and [IPv6 (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/IPv6): IPv4 and IPv6 addresses.
- [What is the OSI model? (IBM)](https://www.ibm.com/think/topics/osi-model): the seven layers, each explained.
- [ITU-T X.200: OSI Basic Reference Model](https://www.itu.int/rec/T-REC-X.200-199407-I/en): the standard that defines the OSI model.
- [RFC 1122: Requirements for Internet Hosts](https://www.rfc-editor.org/rfc/rfc1122): defines the link, internet, transport and application layers of TCP/IP.
- [Round Trip Time (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Round_Trip_Time): what RTT is and how to measure it.
- [Submarine Cable Map](https://www.submarinecablemap.com/): an interactive map of the undersea cables that carry traffic between continents.
