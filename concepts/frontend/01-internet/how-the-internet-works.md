---
title: How the internet works
track: frontend
section: 01-internet
group: Internet
roadmap: https://roadmap.sh/frontend
status: draft
last_reviewed:
---

# How the internet works

> **TL;DR:** The internet is a global network of networks. Data travels in small *packets*, each labelled with the IP address it's going to, and routers pass them hop by hop until they arrive. Protocols stacked in layers make this work: IP moves packets, TCP or UDP deliver them between programs, and application protocols such as HTTP and DNS run on top.

## Why it matters

Every page load and every API call from a frontend rides on this network. Its properties explain things you'll fight with daily: why requests take time even when the server is fast, why they sometimes fail, why users far away see a slower site, and why fewer round trips make apps feel quicker.

## How it works

1. **Packets.** Data isn't sent as one big stream. It's cut into packets, usually up to about 1,500 bytes each on ordinary networks. Each packet carries the sender's and receiver's addresses plus a piece of the data.
2. **IP addresses.** Every device reachable on the internet has an IP address. IPv4 addresses look like `203.0.113.10` (about 4.3 billion possible); IPv6 addresses look like `2001:db8::10` and have a far larger range.
3. **Routers.** Your device sends packets to your router, which passes them to your internet service provider (ISP). Each router along the way looks at the destination address and forwards the packet one step closer. Packets from the same message can take different paths and arrive out of order.
4. **Networks connecting networks.** ISPs, cloud providers and large companies connect to each other at *internet exchange points* and through private links. Between continents, data crosses undersea fibre-optic cables.
5. **Reassembly.** At the destination, the packets are put back in order and handed to the right program, identified by a *port* number (for example 443 for HTTPS).

### The layers

| Layer | Job | Examples |
|---|---|---|
| Application | What the programs are saying | HTTP, DNS, SMTP (email), WebSocket |
| Transport | Delivering data between two programs | TCP, UDP, QUIC (built on UDP) |
| Internet | Addressing and routing packets across networks | IP (IPv4, IPv6) |
| Link | Moving bits over one physical connection | Ethernet, Wi-Fi, fibre, mobile networks |

Each layer only talks to the layers next to it, so HTTP doesn't care whether your packets travel over Wi-Fi or fibre.

### TCP and UDP

| | TCP | UDP |
|---|---|---|
| Connection | Set up first with a handshake (one round trip) | None, just send |
| Delivery | Guaranteed and in order; lost packets are resent | Best effort; packets may be lost or reordered |
| Used for | HTTP/1.1 and HTTP/2, most traditional protocols | DNS lookups, video calls, games, and QUIC (which HTTP/3 uses) |

QUIC adds reliability and encryption on top of UDP itself, which lets HTTP/3 set up connections faster than TCP plus TLS.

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

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **Assuming the network is reliable.** Requests fail, time out and arrive late. Handle errors, show loading states, and decide what happens offline.
- **Ignoring latency.** Ten requests that each wait for the previous one cost ten round trips. Run independent requests in parallel and combine small ones.
- **Testing only on a fast connection.** Your office network hides problems that users on mobile data will see. Use DevTools throttling.
- **Mixing up "the internet" and "the web".** The web is one application on the internet; WebSockets, DNS and email are others.

## Self-check

1. Why is data split into packets instead of being sent as one stream?
2. When would you choose UDP over TCP?
3. A page makes 8 requests in a row to a server with a 150 ms round-trip time. Roughly how long is spent just waiting on the network, and how could you reduce it?

<details>
<summary>Answers</summary>

1. Small packets can share network links with everyone else's traffic, take different routes around congestion or failures, and be resent individually if lost, instead of resending everything.
2. When speed matters more than getting every packet, such as live video, voice calls and games, or when the protocol handles reliability itself, like QUIC for HTTP/3. DNS lookups also use UDP because they're tiny.
3. At least 8 × 150 ms = 1.2 seconds, before connection setup. Run independent requests in parallel, combine requests, cache responses, or serve content from a CDN closer to the user.

</details>

## Related

- [HTTP](http.md): the application protocol the web runs on.
- [Domain names and DNS](domain-names-and-dns.md): how a name becomes an IP address.
- [Hosting](hosting.md): where the servers you're talking to live.
- [How browsers work](how-browsers-work.md): what the browser does with the data once it arrives.

## References

- [How does the Internet work? (MDN)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/How_does_the_Internet_work): a short beginner's explanation.
- [How the web works (MDN)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/How_the_web_works): what happens when you load a web page.
- [TCP (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/TCP) and [Packet (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Packet): short definitions.
- [IP address (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/IP_Address) and [IPv6 (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/IPv6): IPv4 and IPv6 addresses.
- [Round Trip Time (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Round_Trip_Time): what RTT is and how to measure it.
- [Submarine Cable Map](https://www.submarinecablemap.com/): an interactive map of the undersea cables that carry traffic between continents.
