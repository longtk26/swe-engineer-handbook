---
title: Choosing a backend language
track: backend
section: 03-backend-languages
group: Pick a Backend Language
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# Choosing a backend language

> **TL;DR:** Any popular language can run a solid backend. JavaScript (Node.js), Go, Python, Ruby, Java, C#, PHP and Rust differ in speed, type safety, how they handle many requests at once, and the libraries around them. Pick one that fits your team and goals, learn it well by building real projects, and only then add a second: the backend ideas carry over.

## Why it matters

The language decides the frameworks, libraries and hosting you'll use, how easy it is to hire for, and some of the performance you get for free. But beginners often lose months switching languages instead of learning the concepts that matter in all of them.

## How it works

### The languages side by side

| Language | Typing | How it runs | Strengths | Trade-offs | Common frameworks |
|---|---|---|---|---|---|
| JavaScript / TypeScript | Dynamic; TypeScript adds static types | Node.js (or Bun, Deno) runtime with an event loop and async I/O | Same language as the frontend, huge package ecosystem, great for I/O-heavy APIs | One main thread per process, so CPU-heavy work needs workers; plain JavaScript catches type errors only at run time | Express, Fastify, NestJS |
| Go | Static | Compiled to a single native binary; goroutines for concurrency | Simple language, fast, low memory, easy deployment, strong standard library for HTTP | Fewer high-level frameworks; deliberately small feature set can feel verbose | `net/http`, Gin, Echo |
| Python | Dynamic, with optional type hints | Interpreted (CPython) | Very readable, fastest to prototype, the main language for data and ML | Slower for CPU-bound work; threads in the standard build don't run Python code in parallel | Django, FastAPI, Flask |
| Ruby | Dynamic | Interpreted | Expressive, very productive with Rails conventions | Smaller job market than the others; slower than compiled languages | Ruby on Rails, Sinatra |
| Java | Static | Compiled to bytecode, run on the JVM | Mature, fast after warm-up, huge enterprise ecosystem, strong tooling | More code and configuration for small projects; higher memory use | Spring Boot, Quarkus |
| C# | Static | Compiled to bytecode, run on .NET (also ahead-of-time compiled) | Fast, modern language features, excellent tooling, strong on Microsoft platforms | Ecosystem centred on .NET and Azure, though it runs well on Linux | ASP.NET Core |
| PHP | Dynamic, with optional type declarations | Interpreted, traditionally one short-lived process per request | Runs a large part of the web, cheap hosting, quick to start | Older codebases can be messy; long-running servers are less common | Laravel, Symfony |
| Rust | Static | Compiled to native code, no garbage collector | Top speed and memory safety without a garbage collector | Steep learning curve; slower to write at first | Axum, Actix Web |

### How to choose

1. **Your goal.** Joining a company or a team? Learn what they use. Working with data or ML? Python fits. Building high-performance services? Go, Rust, Java or C#.
2. **What you already know.** Coming from the frontend, Node.js with TypeScript lets you reuse your skills.
3. **The libraries you need.** Check that the integrations you rely on (payments, cloud SDKs, ML libraries) are well supported.
4. **How you'll deploy.** Go and Rust produce one binary; JVM and .NET apps need a runtime; PHP and Python have many cheap hosting options.
5. **The job market where you live.** Look at local job ads, not global rankings.

### What carries over between languages

HTTP and APIs, SQL and databases, authentication, caching, testing, logging, and design patterns all work the same way. Once you know them in one language, a second one mostly means learning new syntax and libraries.

## In practice

The same endpoint, `GET /health` returning `ok`, in Go with the standard library:

```go
package main

import "net/http"

func main() {
	http.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("ok"))
	})
	http.ListenAndServe(":8080", nil)
}
```

And in Python with FastAPI:

```python
from fastapi import FastAPI

app = FastAPI()

@app.get("/health")
def health():
    return "ok"
```

The shape is the same in every language: register a route, handle the request, return a response. What differs is the tooling around it.

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **Language hopping.** Switching languages every few weeks feels like progress but delays learning the concepts that matter.
- **Choosing only for speed.** Most backends spend their time waiting on the database or the network; developer speed and the ecosystem often matter more than raw performance.
- **Following rankings blindly.** Popularity lists change and differ by region. Local jobs and your goals are a better guide.
- **Ignoring types in dynamic languages.** TypeScript, Python type hints and PHP type declarations catch many bugs early on larger codebases.

## Self-check

1. Name two things that carry over unchanged when you switch backend languages.
2. Why might a team choose Go or Rust for a service, and what do they give up?
3. You're a frontend developer who wants to start building APIs. Which language would make the move easiest, and why?

<details>
<summary>Answers</summary>

1. Any two of: HTTP and APIs, SQL and databases, authentication, caching, testing, logging, design patterns.
2. For speed, low memory use and single-binary deployment. Go gives up some high-level features and expressiveness; Rust costs a steep learning curve and slower development at first.
3. JavaScript or TypeScript on Node.js, because it's the language they already use in the browser, and many tools and packages are shared.

</details>

## Related

- [Git](../04-version-control/git.md): the first tool you'll use alongside any language.
- [Relational databases and SQL](../05-relational-databases/relational-databases-and-sql.md): what most backend code talks to.

## References

- [Backend Developer roadmap](https://roadmap.sh/backend): the roadmap this track follows.
- [Go documentation](https://go.dev/doc/)
- [Learn Node.js](https://nodejs.org/en/learn)
- [Python documentation](https://docs.python.org/3/)
- [Ruby documentation](https://www.ruby-lang.org/en/documentation/)
- [Dev.java tutorials](https://dev.java/learn/)
- [C# guide (Microsoft Learn)](https://learn.microsoft.com/en-us/dotnet/csharp/)
- [PHP manual](https://www.php.net/manual/en/)
- [The Rust Programming Language](https://doc.rust-lang.org/book/): the official Rust book.
- [Stack Overflow Developer Survey](https://survey.stackoverflow.co/): yearly data on which languages developers use and like.
