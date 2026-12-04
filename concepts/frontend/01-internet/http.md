---
title: HTTP
track: frontend
section: 01-internet
group: Internet
roadmap: https://roadmap.sh/frontend
status: draft
last_reviewed:
---

# HTTP

> **TL;DR:** HTTP is the request and response protocol of the web. A client sends a request (a method, a path, headers and sometimes a body), and the server sends back a response (a status code, headers and usually a body). Each request stands alone; cookies and tokens add memory between them. HTTPS is HTTP sent through an encrypted TLS connection, and HTTP/2 and HTTP/3 are faster ways of carrying the same messages.

## Why it matters

Every page, image, script and API call in a frontend is an HTTP request. Reading status codes and headers is how you debug failed requests, caching problems, CORS errors and slow pages. The browser's `fetch` API is a thin layer over it.

## How it works

### A request and a response

A request asks for something:

```http
GET /products/42 HTTP/1.1
Host: shop.example.com
Accept: application/json
Cookie: session=abc123
```

The response answers it:

```http
HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: max-age=60

{"id": 42, "name": "Coffee mug", "price": 12.5}
```

The first line of the request has the **method** (`GET`), the **path** and the protocol version. Then come **headers** (name and value pairs), an empty line, and an optional **body**. The response starts with a **status code** (`200`) and a short reason, then its own headers and body.

### Methods

| Method | Used to | Safe (no changes) | Idempotent (repeating it has the same effect) |
|---|---|---|---|
| `GET` | Read a resource | Yes | Yes |
| `HEAD` | Like `GET`, headers only | Yes | Yes |
| `POST` | Create something or trigger an action | No | No |
| `PUT` | Replace a resource completely | No | Yes |
| `PATCH` | Change part of a resource | No | Not guaranteed |
| `DELETE` | Remove a resource | No | Yes |
| `OPTIONS` | Ask what's allowed (used by CORS preflight) | Yes | Yes |

Safe and idempotent matter because browsers, proxies and retry logic assume them: a `GET` may be repeated or cached at any time, so it must never change data.

### Status codes

| Range | Meaning | Common codes |
|---|---|---|
| 1xx | Informational | `101` switching protocols (e.g. to WebSocket) |
| 2xx | Success | `200` OK, `201` created, `204` no content |
| 3xx | Redirection | `301` moved permanently, `302` found, `304` not modified (use your cached copy), `307` and `308` redirects that keep the method |
| 4xx | The client's mistake | `400` bad request, `401` not authenticated, `403` forbidden, `404` not found, `409` conflict, `422` invalid content, `429` too many requests |
| 5xx | The server's failure | `500` internal error, `502` bad gateway, `503` unavailable, `504` gateway timeout |

`401` means "I don't know who you are" (log in); `403` means "I know who you are, and you're not allowed".

### Common headers

| Header | Direction | Purpose |
|---|---|---|
| `Content-Type` | Both | Format of the body, e.g. `application/json`, `text/html` |
| `Accept` | Request | Formats the client can handle |
| `Authorization` | Request | Credentials, e.g. `Bearer <token>` |
| `Cookie` / `Set-Cookie` | Request / response | Send and set cookies |
| `Cache-Control` | Both | How long and where a response may be cached |
| `Location` | Response | Where to go, for redirects and newly created resources |

### Stateless, with cookies on top

HTTP itself remembers nothing between requests. To keep a user logged in, the server sets a cookie (`Set-Cookie: session=abc123`), and the browser sends it back with every later request to that site. Tokens in an `Authorization` header do the same job for APIs.

### HTTPS

HTTPS is HTTP inside a TLS connection, normally on port 443 (plain HTTP uses port 80). TLS encrypts the traffic so others on the network can't read or change it, and the server's certificate proves you're talking to the real `shop.example.com`. Browsers now treat plain HTTP as insecure, and many features only work over HTTPS.

### Versions

| Version | Year | How it works | What it improved |
|---|---|---|---|
| HTTP/1.1 | 1997 | Text messages over TCP, one request at a time per connection | Persistent connections; browsers open about six connections per host to work in parallel |
| HTTP/2 | 2015 | Binary frames over one TCP connection, many requests interleaved | Multiplexing and header compression; no need for many connections |
| HTTP/3 | 2022 | The same ideas over QUIC, which runs on UDP | Faster connection setup, and one lost packet no longer stalls every request on the connection |

The messages mean the same thing in every version: methods, status codes and headers don't change. Servers advertise HTTP/3 with an `Alt-Svc` header, and the browser switches to it on later requests.

## In practice

See the raw response headers with `curl` (real output, trimmed):

```bash
curl -I https://example.com
# HTTP/2 200
# content-type: text/html; charset=utf-8
# server: cloudflare
# age: 8
# alt-svc: h3=":443"; ma=86400
```

The response came over HTTP/2, was served from a cache that had held it for 8 seconds (`age`), and offers HTTP/3 for next time (`alt-svc`).

From JavaScript, with `fetch`:

```js
const res = await fetch("/api/orders", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ productId: 42, quantity: 1 }),
});

if (!res.ok) {
  // fetch only rejects on network failure; 4xx and 5xx land here
  throw new Error(`Order failed with status ${res.status}`);
}
const order = await res.json();
```

In DevTools, the **Network** tab shows every request with its method, status, size and timing; right-click the column headers to add **Protocol** and see which HTTP version was used.

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **Expecting `fetch` to throw on errors.** It only rejects when the network fails. Always check `res.ok` or `res.status`.
- **Changing data with `GET`.** Prefetching, crawlers and retries can trigger it by accident. Use `POST`, `PUT`, `PATCH` or `DELETE`.
- **Returning `200` with an error in the body.** Clients, caches and monitoring rely on the status code. Use the right 4xx or 5xx code.
- **Mixing up `401` and `403`.** One means log in; the other means you're logged in but not allowed.
- **Forgetting `Content-Type`.** A JSON body sent without `Content-Type: application/json` may not be parsed by the server.

## Self-check

1. What's the difference between a safe method and an idempotent one? Give an example of each.
2. A user is logged in but tries to open another user's invoice. Which status code fits, and why?
3. Why doesn't `fetch` throw on a `500` response, and how should your code handle it?
4. What does HTTP/2 improve over HTTP/1.1, and what does HTTP/3 add?

<details>
<summary>Answers</summary>

1. A safe method doesn't change anything on the server (`GET`). An idempotent method can be repeated with the same final result as doing it once (`PUT` or `DELETE`); every safe method is also idempotent, but `DELETE` is idempotent without being safe.
2. `403 Forbidden` (or `404` if you don't want to reveal that the invoice exists). The user is authenticated, so `401` is wrong; they just lack permission.
3. For `fetch`, a `500` is a successful exchange: the server answered. It only rejects when no response arrives. Check `res.ok` (true for 200 to 299) and handle other statuses yourself.
4. HTTP/2 sends many requests at once over one connection (multiplexing) and compresses headers. HTTP/3 runs the same model over QUIC on UDP, so connections start faster and one lost packet doesn't hold up all the others.

</details>

## Related

- [How the internet works](how-the-internet-works.md): the TCP, UDP and QUIC layers HTTP runs on.
- [Domain names and DNS](domain-names-and-dns.md): how the `Host` in a URL becomes an IP address.
- [Hosting](hosting.md): the servers that answer HTTP requests.
- [How browsers work](how-browsers-work.md): what the browser does with the responses.
- HTTP caching, HTTPS and TLS (Backend track, not written yet): caching headers and the encryption layer in depth.

## References

- [Overview of HTTP (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview): how clients, servers and proxies use HTTP.
- [HTTP messages (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Messages): the structure of requests and responses.
- [HTTP request methods (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods), [HTTP response status codes (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status) and [HTTP headers (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers): reference lists.
- [Evolution of HTTP (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Evolution_of_HTTP): from HTTP/0.9 to HTTP/3.
- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110): the standard for methods, status codes and headers.
- [RFC 9113: HTTP/2](https://www.rfc-editor.org/rfc/rfc9113) and [RFC 9114: HTTP/3](https://www.rfc-editor.org/rfc/rfc9114): the standards for the newer versions.
- [Using the Fetch API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch): making HTTP requests from JavaScript.
