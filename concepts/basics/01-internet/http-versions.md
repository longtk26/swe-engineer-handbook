---
title: HTTP versions
track: basics
section: 01-internet
group: Internet
roadmap: https://roadmap.sh/frontend
status: approved
last_reviewed: 2026-12-04
---

# HTTP versions

> **TL;DR:** Methods, status codes and headers mean the same in every HTTP version; what changed is how the messages travel. HTTP/1.1 sends text, one request at a time per TCP connection. HTTP/2 interleaves many requests as binary frames over one TCP connection. HTTP/3 does the same over QUIC, a transport built on UDP that connects faster and doesn't let one lost packet stall every request. gRPC is not an HTTP version: it is a way for services to call each other, and it runs on HTTP/2.

## Why it matters

A page loads dozens of files and an app makes many API calls, often over slow or lossy mobile networks. The HTTP version decides how many of those requests can travel at once, how long a new connection takes, and how badly a lost packet hurts. Knowing the differences also explains choices you'll meet: why bundling files mattered less after HTTP/2, why CDNs advertise HTTP/3, and why gRPC needs HTTP/2.

## How it works

![HTTP/1.1, HTTP/2 and HTTP/3 as stacks of layers: the same meaning on top, different framing and transport below](diagrams/http-versions-stacks.drawio.svg)

Notice that only the lower part changes: HTTP/2 keeps TCP and changes the framing, while HTTP/3 also replaces TCP with QUIC on UDP.

| | HTTP/1.1 | HTTP/2 | HTTP/3 |
|---|---|---|---|
| Standardised | 1997 | 2015 | 2022 |
| Runs on | TCP (plus TLS for HTTPS) | TCP plus TLS | QUIC, on UDP, with TLS 1.3 built in |
| Messages | Text | Binary frames | Binary frames |
| Several requests at once | No: one at a time per connection, so browsers open about six connections per host | Yes: many streams on one connection (*multiplexing*) | Yes: many streams on one connection |
| Header compression | None | HPACK | QPACK |

### Head-of-line blocking

*Head-of-line blocking* means one slow or lost item holds up everything queued behind it. Each version moved the problem further down:

1. **HTTP/1.1:** a connection carries one response at a time, so a slow response blocks the next request on that connection.
2. **HTTP/2:** many streams share one connection, so a slow response no longer blocks the others. But TCP delivers bytes strictly in order: when one packet is lost, every stream on the connection waits until it is resent.
3. **HTTP/3:** QUIC keeps each stream separate at the transport level, so a lost packet only delays the stream it belonged to.

### Connection setup

Before the first byte of an HTTPS request, the client and server must agree on a connection:

| Version | Round trips before the request can be sent |
|---|---|
| HTTP/1.1 and HTTP/2 (TCP + TLS 1.3) | 2: one for the TCP handshake, one for the TLS handshake |
| HTTP/3 (QUIC) | 1: QUIC combines the transport and encryption handshakes |
| HTTP/3, returning to a known server | 0: the client can send data in its very first packet (*0-RTT*) |

On a mobile network with a 150 ms round-trip time, one saved round trip is 150 ms off every new connection.

QUIC also identifies a connection by an ID rather than by IP address and port, so a phone that switches from Wi-Fi to mobile data can keep its connection instead of starting over (*connection migration*).

### How a browser picks a version

- During the TLS handshake, client and server agree on HTTP/2 or HTTP/1.1 (a TLS extension called ALPN).
- A server advertises HTTP/3 with the `Alt-Svc` response header, for example `Alt-Svc: h3=":443"`. The browser then tries QUIC for later requests and falls back to TCP if UDP is blocked.
- The application code doesn't change: `fetch` and your server framework speak the same methods and headers whatever the version.

HTTP/2 also introduced *server push* (the server sends files before the browser asks), but it was rarely a win, and Chrome turned it off in 2022. Preload hints and the `103 Early Hints` status do the job instead.

### Where gRPC fits

gRPC is a framework for *remote procedure calls*: you describe services and messages in Protocol Buffers, generate client and server code, and call a remote method as if it were a local function. It is not a new HTTP version. Each call travels as an HTTP/2 request (a `POST` with `content-type: application/grpc`), and gRPC uses HTTP/2 streams for its four call types:

| Call type | Client sends | Server sends |
|---|---|---|
| Unary | One message | One message |
| Server streaming | One message | A stream of messages |
| Client streaming | A stream of messages | One message |
| Bidirectional streaming | A stream | A stream, at the same time |

Browsers don't give JavaScript the low-level control of HTTP/2 that gRPC needs, so web apps use *gRPC-Web*, usually through a proxy that translates to gRPC. That is one reason gRPC is mostly used between backend services, while browsers talk to REST or GraphQL APIs.

## In practice

`curl` shows which version a server answers with:

```bash
curl -sI --http2 https://example.com | head -1
# HTTP/2 200

curl -sI https://www.google.com | grep -i alt-svc
# alt-svc: h3=":443"; ma=2592000,h3-29=":443"; ma=2592000   (HTTP/3 is available on port 443)

curl -sI --http3 https://www.google.com   # needs a curl built with HTTP/3 support
```

In the browser, open DevTools, go to the **Network** tab, right-click the column headers and turn on **Protocol**. Each request shows `http/1.1`, `h2` or `h3`.

Most of the time you don't choose a version in code. You turn HTTP/2 and HTTP/3 on in your CDN, load balancer or web server, and clients pick the best version both sides support.

## Self-check

1. HTTP/2 already sends many requests over one connection. What problem does HTTP/3 still solve?
2. Why can an HTTP/3 connection start sending a request sooner than an HTTP/2 one?
3. How does a browser find out that a server supports HTTP/3?
4. A teammate says "we use gRPC instead of HTTP". What's wrong with that sentence?

<details>
<summary>Answers</summary>

1. TCP head-of-line blocking: with HTTP/2, one lost packet stalls every stream on the TCP connection until it is resent. QUIC keeps streams independent, so a loss only delays its own stream.
2. QUIC combines the transport handshake and the TLS handshake into one round trip, where TCP plus TLS needs two. A returning client can even send data immediately (0-RTT).
3. From the `Alt-Svc` response header (for example `h3=":443"`) on an earlier response over HTTP/1.1 or HTTP/2. The browser then tries QUIC on later requests.
4. gRPC runs on HTTP: every gRPC call is an HTTP/2 request. They chose gRPC instead of REST-style JSON APIs, not instead of HTTP.

</details>

## Related

- [HTTP](http.md): the methods, status codes and headers that every version carries.
- [How the internet works](how-the-internet-works.md): TCP, UDP and the layers below HTTP.
- [Hosting](hosting.md): CDNs and hosts are where HTTP/2 and HTTP/3 are usually turned on.
- gRPC, REST and GraphQL compared (not written yet): choosing an API style.
- [Networking, OS and production reliability](../../backend/19-interview-questions/networking-os-and-production-reliability.md): senior interview traps on HTTP/2 TCP head-of-line blocking and why HTTP/3 uses QUIC.

## References

- [Evolution of HTTP (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Evolution_of_HTTP): from HTTP/0.9 to HTTP/3, with dates.
- [RFC 9113: HTTP/2](https://www.rfc-editor.org/rfc/rfc9113): streams, multiplexing and HPACK.
- [RFC 9114: HTTP/3](https://www.rfc-editor.org/rfc/rfc9114): HTTP over QUIC, QPACK, and advertising HTTP/3 with `Alt-Svc`.
- [RFC 9000: QUIC](https://www.rfc-editor.org/rfc/rfc9000): the UDP-based transport, its combined handshake, 0-RTT and connection migration.
- [QUIC (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/QUIC): a short definition.
- [Alt-Svc header (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Alt-Svc): how a server points clients to an alternative protocol.
- [Removing HTTP/2 Server Push from Chrome](https://developer.chrome.com/blog/removing-push): why push was dropped, and what to use instead.
- [Introduction to gRPC](https://grpc.io/docs/what-is-grpc/introduction/) and [Core concepts](https://grpc.io/docs/what-is-grpc/core-concepts/): services, Protocol Buffers and the four call types.
- [gRPC over HTTP2](https://github.com/grpc/grpc/blob/master/doc/PROTOCOL-HTTP2.md): how gRPC calls map onto HTTP/2 requests.
- [gRPC-Web basics](https://grpc.io/docs/platforms/web/basics/): calling gRPC services from a browser through a proxy.
