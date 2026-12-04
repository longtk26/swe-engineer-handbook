---
title: Domain names and DNS
track: frontend
section: 01-internet
group: Internet
roadmap: https://roadmap.sh/frontend
status: draft
last_reviewed:
---

# Domain names and DNS

> **TL;DR:** A domain name such as `example.com` is a human-friendly name for something on the internet. DNS (the Domain Name System) is the worldwide, distributed directory that turns those names into IP addresses and holds other records about a domain. A lookup walks a hierarchy, from the root servers to the servers for `.com` to the domain's own servers, and every answer is cached for a set time, its TTL.

## Why it matters

Before a browser can fetch anything, it has to find the server's IP address. DNS is involved every time you put a site live, move it to a new host, add a subdomain, set up email or verify a domain with a service. Many "the site is down for some people but not others" problems are DNS caching.

## How it works

### The parts of a domain name

Read a domain from right to left:

| Part | In `www.shop.example.com` | Who controls it |
|---|---|---|
| Root | the invisible `.` at the end | The DNS root, coordinated by IANA |
| Top-level domain (TLD) | `com` | A registry (for `.com`, Verisign); there are also country TLDs like `.vn` or `.uk` |
| Second-level domain | `example` | Whoever registered `example.com` |
| Subdomains | `shop`, `www` | The domain owner, freely, as many as they like |

You rent a domain for a period (usually a year at a time) through a **registrar**, which records it with the TLD's registry. ICANN coordinates the whole system.

### Resolving a name

![How a recursive resolver finds the IP address for www.example.com](diagrams/dns-resolution.drawio.svg)

The resolver does the legwork; each server only knows who to ask next, until the domain's own server gives the answer.

1. The browser checks its own cache, then asks the operating system, which checks its cache.
2. If nobody has it, the OS asks a **recursive resolver**: usually your ISP's, or a public one such as `1.1.1.1` or `8.8.8.8`.
3. The resolver asks a **root server**, which replies with the servers for `.com`.
4. It asks a **`.com` TLD server**, which replies with the name servers for `example.com`.
5. It asks the domain's **authoritative name server**, which has the actual records and answers with the IP address.
6. The resolver returns the answer and caches it for the record's **TTL** (time to live). Later lookups skip straight to the cached answer until it expires.

### Record types

| Type | Holds | Example |
|---|---|---|
| `A` | An IPv4 address | `example.com → 203.0.113.10` |
| `AAAA` | An IPv6 address | `example.com → 2001:db8::10` |
| `CNAME` | An alias pointing to another name | `www.example.com → example.netlify.app` |
| `MX` | The mail servers for the domain | `example.com → 10 mail.example.com` |
| `TXT` | Free text, often for verification or email security (SPF, DKIM) | `"google-site-verification=..."` |
| `NS` | Which servers are authoritative for the domain | `example.com → ns1.dnsprovider.com` |
| `CAA` | Which certificate authorities may issue HTTPS certificates | `example.com → 0 issue "letsencrypt.org"` |

A `CNAME` can't share its name with other records, so you can't put one on the bare domain (`example.com`), which always has `NS` records. Many DNS providers offer a workaround called `ALIAS`, `ANAME` or CNAME flattening.

### TTL and "propagation"

A TTL of 300 means resolvers may keep the answer for 5 minutes. When you change a record, users whose resolver cached the old one keep getting it until their copy expires. This delay is often called *DNS propagation*, though nothing is actually being pushed out; old caches are simply expiring.

## In practice

Look up records with `dig` (real output, trimmed):

```bash
dig example.com A +noall +answer
# example.com.  300  IN  A  104.20.23.154
# example.com.  300  IN  A  172.66.147.243

dig example.com NS +short
# hera.ns.cloudflare.com.
# elliott.ns.cloudflare.com.
```

`example.com` has two IPv4 addresses (the browser can use either), a TTL of 300 seconds, and its DNS is hosted by Cloudflare. `dig +trace example.com` shows every step of the lookup from the root down. On Windows, `nslookup example.com` does a basic lookup.

Connecting a domain to a hosting platform usually means:

1. The platform tells you which record to create, for example an `A` record for `example.com` and a `CNAME` for `www`.
2. You add them at your DNS provider (often your registrar).
3. You check with `dig` that the new values are returned, then wait for old caches to expire.

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **A long TTL right before a move.** If records have a TTL of a day, a change can take a day to reach everyone. Lower the TTL a day or two before a migration, then raise it again afterwards.
- **A `CNAME` on the bare domain.** It isn't allowed; use your provider's `ALIAS` or flattening option, or an `A` record.
- **Testing through your own cache.** You may still see old results after a change. Query the authoritative server directly (`dig @ns1.yourprovider.com example.com`) or a public resolver.
- **Leftover records.** A `CNAME` still pointing to a service you no longer use can let someone else claim that name on the service (*subdomain takeover*). Remove records you don't need.
- **Letting the domain expire.** Turn on auto-renew; an expired domain takes your site and email down and may be bought by someone else.

## Self-check

1. What does a recursive resolver do that an authoritative server doesn't?
2. When would you use a `CNAME` instead of an `A` record?
3. You changed your `A` record an hour ago. You see the new site, but a colleague still sees the old one. What's happening?
4. Why can't you put a `CNAME` on `example.com` itself?

<details>
<summary>Answers</summary>

1. The resolver does the whole search for the client: it asks the root, TLD and authoritative servers in turn and caches the results. An authoritative server only answers for the domains it holds records for.
2. When the name should follow another name that may change its addresses, such as pointing `www.example.com` to a hosting platform's hostname. An `A` record pins a fixed IP address.
3. Their resolver (or browser, or OS) still has the old record cached and will keep using it until its TTL expires.
4. A `CNAME` must be the only record at its name, but the bare domain always needs other records (at least `NS` and `SOA`). Providers offer `ALIAS`, `ANAME` or CNAME flattening instead.

</details>

## Related

- [How the internet works](how-the-internet-works.md): IP addresses, the thing DNS looks up.
- [HTTP](http.md): what the browser sends once it has the address.
- [Hosting](hosting.md): connecting a domain to where the site runs.
- [How browsers work](how-browsers-work.md): DNS is the first step of loading a page.

## References

- [What is a domain name? (MDN)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_domain_name): the structure of names, registrars and buying a domain.
- [DNS (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/DNS) and [Domain name (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Domain_name): short definitions.
- [What is DNS? (AWS)](https://aws.amazon.com/route53/what-is-dns/): resolution steps and resolver types explained.
- [How DNS works](https://howdns.works/): a short illustrated story of a DNS lookup.
- [Mess With DNS](https://messwithdns.net/): a playground where you create real DNS records and watch the lookups.
- [Root Servers (IANA)](https://www.iana.org/domains/root/servers) and [Top-Level Domains (IANA)](https://www.iana.org/domains/root/db): the root of the system and the list of every TLD.
- [RFC 1035: Domain names, implementation and specification](https://www.rfc-editor.org/rfc/rfc1035): the original DNS standard.
