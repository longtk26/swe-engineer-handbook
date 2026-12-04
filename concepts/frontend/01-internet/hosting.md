---
title: Hosting
track: frontend
section: 01-internet
group: Internet
roadmap: https://roadmap.sh/frontend
status: draft
last_reviewed:
---

# Hosting

> **TL;DR:** Hosting means running your site on computers that are always on and reachable from the internet, so anyone can load it. The options range from static hosting and CDNs for plain files, through platforms that build and run your app for you, to servers you manage yourself. The main question is whether your site needs code running on a server for each request.

## Why it matters

A site isn't finished until people can reach it. The hosting choice decides how fast pages load around the world, what it costs, how much you have to maintain, and which framework features you can use: server-side rendering, API routes and background jobs all need a server; a static site doesn't.

## How it works

### What a host provides

- **A machine or service with a public address** that receives requests.
- **Software that answers them:** a web server for files, or your app's own server code.
- **Storage and bandwidth** for your files and the traffic to them.
- **An HTTPS certificate**, now usually created and renewed automatically (often through Let's Encrypt).
- **A domain pointing to it** through DNS records.

### Static and dynamic sites

| | Static site | Dynamic site |
|---|---|---|
| What's on the server | Ready-made HTML, CSS, JavaScript and images | Code that builds each response when a request arrives |
| Examples | A portfolio, documentation, a single-page app (SPA) that calls APIs | Server-side rendered pages, an API, a site with logins handled on the server |
| Hosting needs | Any file host or CDN | A server, container or serverless functions |
| Cost and upkeep | Very low | Higher: servers to run, scale and secure |

A single-page app is static from the host's point of view: its data comes from APIs that are hosted somewhere else.

### Kinds of hosting

| Kind | What you do | Good for | Examples |
|---|---|---|---|
| Static hosting and CDNs | Upload files, or push to Git and let the platform build them | Static sites and SPAs | GitHub Pages, Cloudflare Pages, object storage plus a CDN |
| Frontend platforms | Connect a Git repository; each push builds and deploys | Frameworks with server rendering and small API routes | Vercel, Netlify, Cloudflare |
| Serverless functions | Write functions that run on each request; the platform scales them, even to zero | APIs and backends with uneven traffic | AWS Lambda, Cloudflare Workers, platform functions |
| App platforms (PaaS) | Give it your app or a container; it runs and restarts it | Full backends with a database | Render, Railway, Fly.io |
| Virtual private servers (VPS) and cloud VMs | Rent a machine and set up everything yourself | Full control, custom software | DigitalOcean, Hetzner, AWS EC2 |
| Containers and orchestration | Package apps in containers and run them on a cluster | Many services at scale | Kubernetes on any cloud |

The further down the table, the more control you get and the more work you take on.

### CDNs

A *content delivery network* keeps copies of your files on servers in many cities. A user in Hanoi gets files from a nearby server instead of one in Virginia, which cuts round-trip time a lot. Most static hosts and frontend platforms include a CDN automatically.

## In practice

Putting a typical frontend live on a frontend platform:

1. **Build.** `pnpm build` produces the output folder (for example `dist/` for Vite, `.next/` for Next.js).
2. **Connect the repository** to the platform and set the build command, output folder and environment variables.
3. **Deploy.** Every push to the main branch deploys to production; other branches get preview URLs.
4. **Add the domain.** Create the DNS records the platform asks for, and it issues the HTTPS certificate.

For a purely static site, GitHub Pages can serve files straight from a repository. Frontend 15 Deployment (not written yet) compares the platforms in detail.

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **Paying for a server you don't need.** If every page can be built ahead of time, static hosting is faster, cheaper and safer.
- **Putting secrets in frontend code.** Everything sent to the browser, including environment variables baked into the bundle, is public. Keep secret keys on a server.
- **404s when refreshing an SPA page.** `/orders/42` exists only in the JavaScript router, not as a file. Configure the host to serve `index.html` for unknown paths.
- **Hosting far from users.** A server on another continent adds hundreds of milliseconds to every uncached request. Use a CDN, or a region near your users.
- **Forgetting HTTPS or renewals.** Use a host that issues and renews certificates automatically.

## Self-check

1. Your app is built with a JavaScript framework and all its data comes from an existing API. What kind of hosting does it need, and why?
2. What does a CDN do, and why does it make a site faster?
3. Users get a 404 when they refresh `/settings` in your single-page app, but clicking to it works. What's wrong?

<details>
<summary>Answers</summary>

1. Static hosting (or a frontend platform's static mode). The built app is just files; the dynamic part is the API, which is hosted elsewhere.
2. It keeps copies of your files on servers close to users and serves them from there, so each request travels a shorter distance and skips your origin server.
3. The host looks for a file at `/settings`, which doesn't exist; the route only exists in the app's router. Configure a fallback that serves `index.html` for unknown paths so the router can handle them.

</details>

## Related

- [Domain names and DNS](domain-names-and-dns.md): pointing a domain at your host.
- [HTTP](http.md): the requests your host answers.
- [How the internet works](how-the-internet-works.md): why distance to the server matters.
- [How browsers work](how-browsers-work.md): what happens after the host sends the files.

## References

- [What is a web server? (MDN)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_web_server): static and dynamic web servers explained.
- [Client-server overview (MDN)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Server-side/First_steps/Client-Server_overview): how static and dynamic sites handle requests.
- [Publishing your website (MDN)](https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Your_first_website/Publishing_your_website): options for putting a first site online.
- [CDN (MDN glossary)](https://developer.mozilla.org/en-US/docs/Glossary/CDN): what a content delivery network is.
- [GitHub Pages documentation](https://docs.github.com/en/pages): hosting a static site from a GitHub repository.
