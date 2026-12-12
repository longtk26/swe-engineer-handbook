---
title: OWASP Top 10 for backends
track: backend
section: 06-web-security
group: Web Security
roadmap: https://roadmap.sh/backend
status: draft
last_reviewed:
---

# OWASP Top 10 for backends

> **TL;DR:** The OWASP Top 10 is the standard list of the highest-impact web application security risks (currently the 2025 edition, paired with the OWASP API Security Top 10 for APIs). On a backend, most severe bugs come down to a few habits: enforce authorization on every endpoint and every object, separate untrusted input from queries and commands with parameterized queries and allowlists, store passwords and secrets with proper cryptography, validate outbound URLs against internal networks to block SSRF, and fail closed without leaking internals.

## Why it matters

Most backend breaches are not clever zero-day exploits. They happen when an endpoint checks that a user is logged in but forgets to check whether they own the record, when a developer concatenates a query parameter into SQL, when passwords are stored with a fast hash, or when a server fetches a user-supplied URL that points at cloud metadata. A firewall or API gateway in front of the service can't fix logic flaws inside your handlers.

In a mid-level backend interview, security comes up both directly and inside design questions: "how do you prevent SQL injection, including dynamic sorting?", "what is IDOR / BOLA and how do you stop it?", "how do you store passwords and verify webhooks?", "how do you guard against SSRF?", and "what should your error handler log vs return?".

## How it works

### The OWASP Top 10:2025 at a glance

OWASP (the Open Worldwide Application Security Project) updates the Top 10 every few years from real vulnerability data and industry surveys. The **2025 edition** is the current list. Compared with the widely known 2021 list, Server-Side Request Forgery (SSRF) was folded into Broken Access Control, Vulnerable Components expanded into Software Supply Chain Failures, and Mishandling of Exceptional Conditions joined as a new category.

| # | Category (2025) | What goes wrong on a backend | Main defence |
|---|---|---|---|
| A01 | Broken Access Control | Caller reads or edits another user's record (IDOR/BOLA), hits admin routes, edits restricted fields, or tricks the server into calling internal URLs (SSRF) | Deny by default; check ownership and role on every request; use explicit DTOs; restrict outbound URLs at connect time |
| A02 | Security Misconfiguration | Debug mode or stack traces left on, default credentials, over-broad CORS, public buckets, DB app user with superuser rights | Hardened defaults, least-privilege roles, automated config checks, strip debug features in production |
| A03 | Software Supply Chain Failures | Vulnerable libraries, compromised packages, unpinned builds or tampered CI/CD pipelines | Pin versions with lockfiles and checksums, scan dependencies, keep packages patched, sign and restrict build pipelines |
| A04 | Cryptographic Failures | Plaintext or fast-hashed passwords, missing TLS, weak ciphers, hardcoded keys, sensitive data cached or logged unencrypted | TLS everywhere, Argon2id/scrypt/bcrypt for passwords, authenticated encryption (AES-GCM) with keys in a KMS |
| A05 | Injection | Untrusted input changes the structure of a SQL query, shell command, NoSQL filter or log line | Parameterized queries, strict allowlists for identifiers, shell-free exec calls, structured logging |
| A06 | Insecure Design | Missing security controls in the architecture itself: no rate limit on OTPs, client-trusted prices, double-spend race conditions | Threat-model workflows early; enforce business invariants and limits on the server |
| A07 | Authentication Failures | Weak password rules, credential stuffing, session fixation, predictable tokens, broken JWT validation | Rate-limit auth endpoints, generic login errors, `crypto/rand` tokens, short-lived properly validated JWTs, rotate session IDs on login |
| A08 | Software or Data Integrity Failures | Trusting unsigned webhooks, unsafe deserialization of untrusted payloads, unverified updates or plugins | Verify HMAC signatures, parse strict typed schemas (JSON/Protobuf) instead of native object deserializers |
| A09 | Security Logging and Alerting Failures | No audit trail for failed logins or permission denials, or logging passwords, tokens and PII | Log security events with user/request IDs and alert on spikes; redact secrets and tokens |
| A10 | Mishandling of Exceptional Conditions | Failing open when an auth check errors, returning stack traces or SQL errors, leaving half-finished writes on crash | Fail closed on errors, central error middleware with safe messages, wrap multi-step writes in transactions |

For REST and GraphQL backends, OWASP also publishes the **OWASP API Security Top 10 (2023)**. It zooms in on API-specific forms of these same risks: **BOLA** (API1, broken object-level authorization), **Broken Object Property Level Authorization** (API3, combining mass assignment and excessive data exposure), **Unrestricted Resource Consumption** (API4, missing rate limits, page size caps or payload size limits), **Broken Function Level Authorization** (API5), and **SSRF** (API7).

### 1. Broken Access Control (A01)

Authentication answers **who** is calling; authorization answers **what they may do to this specific resource**. A valid login token only proves the first part. Every endpoint still has to enforce three levels of access control:

- **Function-level authorization:** can this role call this endpoint at all? Regular users must not reach `/admin/*` or staff-only mutations. Hiding a button in the UI is not authorization; enforce roles or permissions in backend middleware and handlers, and **deny by default** so a forgotten check blocks access instead of granting it.
- **Object-level authorization (IDOR / BOLA):** Insecure Direct Object Reference (called Broken Object Level Authorization in the API Top 10) happens when a handler takes an ID from the URL or body—like `GET /orders/1042`—and fetches that row without checking that the authenticated caller owns it or belongs to the same tenant.
  - **Fix:** derive the caller's `user_id` (and `tenant_id`) from the verified token or session—never from a request field—and include it in the query (`WHERE id = $1 AND user_id = $2`).
  - **403 vs 404:** returning `404 Not Found` instead of `403 Forbidden` when an object belongs to someone else avoids confirming that the ID exists.
  - **UUIDs don't fix IDOR:** random UUIDs stop trivial `1, 2, 3` guessing, but IDs still leak in browser history, shared links, logs and API responses. Ownership checks are always required.
- **Property-level authorization (mass assignment and excessive data exposure):**
  - **Mass assignment** happens when a handler binds raw JSON directly onto a database model, so an attacker sending `{"name": "Ada", "role": "admin", "emailVerified": true}` overwrites protected columns. Fix it with a dedicated request DTO containing only the fields the caller is allowed to change.
  - **Excessive data exposure** is the reverse: serializing a database model straight to JSON and leaking fields like `passwordHash`, `internalNotes` or another user's email. Always map entities to an explicit response DTO.

#### Server-Side Request Forgery (SSRF)

SSRF (folded into A01 in 2025, previously A10:2021) happens whenever the backend makes an outbound network request to a URL influenced by a user: webhooks, link previews, importing an avatar from a URL, or rendering a page to PDF.

If the backend fetches that URL directly, an attacker can point it at places they could never reach from the internet:

- Cloud instance metadata (`http://169.254.169.254/latest/meta-data/`) to steal temporary IAM credentials.
- Loopback services (`http://127.0.0.1:6379/` or admin ports bound to `localhost`).
- Internal microservices and databases on private RFC 1918 networks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`).

How to stop it:

1. **Allowlist when you can.** If the feature only talks to known hosts (for example, specific image CDNs), allow only `https` and exact hostnames from an allowlist.
2. **Validate the resolved IP at connect time.** Checking the URL string up front isn't enough: an attacker's domain can pass the check by resolving to a public IP, then switch to `127.0.0.1` on the second lookup (**DNS rebinding**), or return an HTTP `302` redirect to `169.254.169.254`. Resolve and inspect the IP inside the HTTP client's dialer right before opening the socket, rejecting loopback, private, link-local (`169.254.0.0/16`), multicast and IPv6 unique-local/link-local addresses.
3. **Disable redirects (or re-validate every hop)**, enforce short timeouts and maximum response sizes, and don't return raw upstream response bodies to the caller.
4. **Lock down the network too.** Put outbound webhook fetchers in an isolated subnet or egress proxy with no route to internal services, and require IMDSv2 (token-authenticated metadata) on cloud instances.

### 2. Injection (A05)

Injection happens when untrusted input is glued into a command string so an interpreter treats user data as syntax.

#### SQL injection

Suppose a handler builds a query by string formatting:

```sql
-- Vulnerable: built with fmt.Sprintf("SELECT id, email FROM users WHERE email = '%s'", input)
SELECT id, email FROM users WHERE email = '' OR '1'='1' --'
```

The quote ends the string literal, `OR '1'='1'` matches every row, and `--` comments out the rest of the query. With `UNION SELECT`, an attacker can read other tables; with stacked queries or write endpoints, they can modify or drop data.

**The primary fix is parameterized queries (prepared statements).** The application sends the SQL statement with placeholders (`$1` in PostgreSQL, `?` in MySQL, `:1` in Oracle) and passes the user values separately. The database parses and plans the query structure first, then binds the values strictly as data—quotes and SQL keywords inside a parameter can never alter the syntax.

**Where placeholders don't work:** SQL placeholders only work for *values*, not for table names, column names or sort directions (`ORDER BY` / `ASC` / `DESC`). If an endpoint accepts `?sort=price&dir=desc`, map the input through an explicit **allowlist** to hardcoded SQL fragments and reject anything else.

**ORMs are not a blanket shield.** Query builders like GORM, Prisma or SQLAlchemy parameterize standard calls (`Where("email = ?", email)`), but they also expose escape hatches (`Raw`, `Exec`, `Order(userInput)`, `Where(fmt.Sprintf(...))`). Any string concatenation passed into those methods is still SQL injection.

**Defence in depth:** run the application with a least-privilege database user (no `DROP`, no `SUPERUSER`, access only to the tables it needs) so any bug has a smaller blast radius.

#### Other injections on a backend

| Type | Vulnerable pattern | Safe pattern |
|---|---|---|
| OS command injection | Running a shell: `exec.Command("sh", "-c", "convert " + filename)` where `filename` is `a.png; rm -rf /` | Call the binary directly with an argument list (`exec.Command("convert", filename)`), never through `sh -c`; validate filenames with an allowlist |
| NoSQL operator injection | Passing raw JSON objects into a MongoDB filter: `{"email": {"$ne": ""}}` matches any user | Bind input to typed fields (strings, ints) before querying, so an object with `$ne` or `$gt` is rejected |
| Log injection | Writing raw user strings containing `\n` into plain-text logs to forge fake entries | Use structured JSON logging (like Zerolog) so control characters are escaped as data |

### 3. Cryptographic Failures (A04) and Authentication Failures (A07)

Credential bugs show up in almost every backend security review.

#### Password storage

Never store passwords in plaintext, and never use reversible encryption (if the app can decrypt passwords, so can an attacker who gets the database and key). Never use fast general-purpose hashes like MD5, SHA-1 or SHA-256—even with a salt, modern GPUs compute billions of SHA-256 hashes per second.

Use a **slow, salted, memory-hard password hashing algorithm**:

| Algorithm | Recommendation | Notes |
|---|---|---|
| **Argon2id** | Preferred default (OWASP) | Tunable memory, iterations and parallelism; resists GPU and ASIC cracking |
| **scrypt** | Good alternative | Memory-hard; widely supported in standard libraries |
| **bcrypt** | Widely used, still acceptable | Watch the **72-byte input limit** (bytes beyond 72 are silently ignored) and use a cost factor of at least 10–12 |

Each algorithm generates a unique random **salt** per password and stores the salt and parameters alongside the hash, so identical passwords produce different hashes and rainbow tables don't work.

#### Secrets, tokens and transport

- **TLS everywhere:** encrypt traffic between clients and your backend (HTTPS) and across untrusted internal hops. Redirect plain HTTP to HTTPS and set `Strict-Transport-Security` (HSTS).
- **Secrets management:** keep database passwords, JWT signing keys and third-party API keys in environment variables backed by a secrets manager (Vault, AWS Secrets Manager, KMS), never committed to Git or baked into container images. Rotate them without downtime (for example, JWT `kid` key rotation).
- **Cryptographic randomness:** generate session IDs, API keys, password-reset tokens and CSRF tokens with a CSPRNG (`crypto/rand` in Go, `secrets` in Python, `crypto.randomBytes` in Node), never a non-cryptographic generator like `math/rand`.
- **Constant-time comparison:** compare API keys, webhook HMACs and reset tokens with constant-time equality (`crypto/subtle.ConstantTimeCompare`) so response timing doesn't leak how many leading bytes matched.
- **Store reset tokens and API keys hashed:** like passwords, store a SHA-256 hash (or HMAC) of high-entropy random tokens in the database so a read-only DB leak doesn't hand out live API keys. (High-entropy random tokens don't need Argon2id; user-chosen passwords do.)

#### Authentication and session hardening

- **Rate-limit credential endpoints** (login, signup, password reset, OTP verification) by IP and by account identifier to slow down brute force and **credential stuffing** (replaying leaked email/password pairs from other breaches).
- **Prevent account enumeration:** return the same generic message ("invalid email or password") and similar timing whether the email exists or the password is wrong.
- **Protect session cookies:** set `HttpOnly` (scripts can't read it via XSS), `Secure` (HTTPS only) and `SameSite=Lax` or `Strict` (blocks most CSRF). Rotate the session ID right after login to stop **session fixation**, and invalidate server-side sessions on logout and password change.
- **Validate JWTs strictly:** enforce an allowlist of signing algorithms (reject `alg: none` and asymmetric/symmetric confusion), verify the signature, and check `iss`, `aud` and `exp`.

### 4. Configuration, Supply Chain, Design, Logging and Error Handling

The remaining OWASP categories are where production incidents often start even when SQL and auth are solid:

- **Security Misconfiguration (A02):** disable debug routes, stack traces and profiling endpoints (`pprof`) on public interfaces; never ship default admin passwords; avoid `Access-Control-Allow-Origin: *` paired with credentials; set request body size limits (`http.MaxBytesReader`) so a single 2 GB upload can't exhaust memory.
- **Software Supply Chain Failures (A03) & Data Integrity Failures (A08):** commit lockfiles (`go.sum`, `package-lock.json`), run automated vulnerability scans in CI (`govulncheck`, `npm audit`, Dependabot/Renovate), pin container base image digests, verify HMAC signatures on incoming webhooks (with a timestamp tolerance to block replay), and avoid unsafe native deserialization (Java `ObjectInputStream`, Python `pickle`, PHP `unserialize`) on untrusted input.
- **Insecure Design (A06):** security rules belong in the domain logic, not only in validation tags. Never trust client-sent prices, discounts or user IDs—look up prices on the server. Guard state-changing flows against race conditions (for example, applying a single-use coupon twice in parallel) using database constraints, transactions or row locks.
- **Security Logging and Alerting Failures (A09):** log authentication failures, permission denials (`403`), password resets, API key creation and admin actions as structured records with timestamp, actor ID, IP and request ID—and wire alerts on unusual spikes. At the same time, **never log** raw passwords, `Authorization` headers, cookies, session tokens or sensitive PII.
- **Mishandling of Exceptional Conditions (A10):**
  - **Fail closed, never fail open.** If a token verifier, permission service or rate limiter returns an error or times out, deny the request (`401`/`403`/`503`)—never fall through to `allow`.
  - **Hide internals from clients.** Catch errors in one central middleware: log the full underlying error internally, and send the client a stable error code and generic message (never a raw SQL error, file path or stack trace).
  - **Keep state consistent.** Roll back database transactions on error so a mid-request failure doesn't leave half-updated records (like a debited balance with no order).

## In practice

### Parameterized SQL and allowlisted sorting (A05)

```go
// Vulnerable: string formatting lets input break out of the SQL literal or ORDER BY clause.
// query := fmt.Sprintf("SELECT id, title, price FROM products WHERE category = '%s' ORDER BY %s", cat, sortBy)

var allowedSortColumns = map[string]string{
	"price":     "price ASC",
	"priceDesc": "price DESC",
	"newest":    "created_at DESC",
}

func (r *ProductRepository) ListByCategory(ctx context.Context, category, sortKey string, limit int) ([]Product, error) {
	orderBy, ok := allowedSortColumns[sortKey]
	if !ok {
		orderBy = "created_at DESC" // safe default; never interpolate raw sortKey
	}

	// Parameterized value ($1, $2) + allowlisted identifier fragment.
	query := "SELECT id, title, price FROM products WHERE category = $1 ORDER BY " + orderBy + " LIMIT $2"
	rows, err := r.db.QueryContext(ctx, query, category, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	// scan rows...
	return nil, nil
}
```

### Stopping BOLA and mass assignment in a Gin handler (A01)

```go
// Request DTO exposes ONLY fields the caller is allowed to edit (no role, status or totalCents).
type UpdateOrderRequestDto struct {
	ShippingAddress string `json:"shippingAddress" binding:"required,max=300"`
	Note            string `json:"note" binding:"max=500"`
}

func (p *OrderPresenter) UpdateOrder(c *gin.Context) {
	userID := pkg.MustGetUserID(c) // comes from verified JWT middleware, never from body or query
	body := pkg.MustGetBody[UpdateOrderRequestDto](c)

	order, err := p.useCases.UpdateOrder(c.Request.Context(), userID, c.Param("id"), body)
	if err != nil {
		_ = c.Error(err) // central error middleware maps AppError and hides internal causes
		return
	}
	c.JSON(http.StatusOK, dto.NewOrderResponse(order)) // explicit response DTO
}
```

Inside the repository, scope the query by both IDs so one user can never read or modify another user's row:

```sql
UPDATE orders
SET shipping_address = $1, note = $2, updated_at = NOW()
WHERE id = $3 AND user_id = $4
RETURNING id, shipping_address, note, status, total_cents;
```

If zero rows match, return `404 Not Found`—which handles both "doesn't exist" and "belongs to someone else" without leaking valid IDs.

### SSRF-safe HTTP client in Go (A01)

Validating the IP inside `DialContext` checks the actual address right before the TCP connection opens, blocking DNS rebinding, and rejecting redirects prevents hopping to an internal host:

```go
func isBlockedIP(ip net.IP) bool {
	return ip.IsLoopback() ||
		ip.IsPrivate() ||
		ip.IsLinkLocalUnicast() ||
		ip.IsLinkLocalMulticast() ||
		ip.IsMulticast() ||
		ip.IsUnspecified()
}

func newSafeWebhookClient() *http.Client {
	dialer := &net.Dialer{Timeout: 3 * time.Second}
	transport := &http.Transport{
		DialContext: func(ctx context.Context, network, addr string) (net.Conn, error) {
			host, port, err := net.SplitHostPort(addr)
			if err != nil {
				return nil, err
			}
			ips, err := net.DefaultResolver.LookupIPAddr(ctx, host)
			if err != nil {
				return nil, err
			}
			for _, ip := range ips {
				if isBlockedIP(ip.IP) {
					return nil, fmt.Errorf("blocked destination IP")
				}
			}
			// Dial the already-checked IP directly so DNS isn't resolved a second time.
			return dialer.DialContext(ctx, network, net.JoinHostPort(ips[0].IP.String(), port))
		},
	}
	return &http.Client{
		Transport: transport,
		Timeout:   5 * time.Second,
		CheckRedirect: func(*http.Request, []*http.Request) error {
			return http.ErrUseLastResponse // refuse redirects; or re-validate each target URL
		},
	}
}
```

Before calling the client, also verify the URL scheme is `https` and cap the response body with `io.LimitReader(resp.Body, 64<<10)`.

### Verifying an incoming webhook signature (A08)

```go
func verifyWebhookSignature(secret, headerSig string, body []byte) bool {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write(body)
	expected := hex.EncodeToString(mac.Sum(nil))
	// Constant-time comparison prevents timing attacks.
	return subtle.ConstantTimeCompare([]byte(expected), []byte(headerSig)) == 1
}
```

Include a signed timestamp header and reject requests older than a few minutes so a captured webhook can't be replayed later.

### Backend security review checklist

When designing an endpoint or reviewing a pull request:

1. **Auth & ownership:** is authentication enforced, and is every read/write scoped to the authenticated user or tenant?
2. **Input & output boundaries:** are request fields validated with max lengths and mapped through explicit request/response DTOs?
3. **Queries & commands:** are all SQL values parameterized, dynamic column names allowlisted, and OS calls shell-free?
4. **Outbound calls:** if the server calls a user-supplied URL, are scheme, resolved IP, redirects, timeouts and response size locked down?
5. **Secrets & credentials:** are passwords hashed with Argon2id/scrypt/bcrypt, tokens generated with `crypto/rand`, and secrets kept out of code and logs?
6. **Abuse & failure paths:** are login and expensive endpoints rate-limited, and do errors fail closed without leaking internals?

## Pitfalls

- **Treating UUIDs as access control.** Unguessable IDs reduce scraping, not authorization bugs; IDs still leak in logs, emails and URLs. Always check ownership in the backend.
- **Assuming an ORM makes SQL injection impossible.** Raw queries, string-built `WHERE` fragments and unvalidated `ORDER BY` clauses bypass ORM parameterization.
- **Checking SSRF URLs only before calling `http.Get`.** DNS rebinding and `302` redirects easily slip past a pre-check. Validate resolved IPs at dial time and restrict redirects.
- **Hashing passwords with SHA-256 (even salted).** General-purpose hashes are built to be fast, so offline attackers crack leaked hashes quickly on GPUs. Use Argon2id, scrypt or bcrypt.
- **Binding JSON directly into database models.** That invites mass assignment on writes (`role: "admin"`) and leaks sensitive columns (`password_hash`) on reads. Use separate DTOs.
- **Failing open in middleware or permission checks.** Catching a timeout from an auth service and returning `allow` turns a brief outage into a security breach. Always fail closed.
- **Logging sensitive headers or returning raw database errors.** Logging `Authorization` headers or request bodies puts live tokens and passwords into log storage; returning SQL errors exposes table names and query structure to attackers.
- **Forgetting rate limits on non-login flows.** Password reset, OTP verification, email sending and search endpoints are prime targets for brute force, spam and resource exhaustion.
- **Using `math/rand` for security tokens.** Non-cryptographic random generators are predictable from a few outputs or the seed. Always use a CSPRNG (`crypto/rand`).
- **Validating business rules only on the client.** Attackers send requests straight to the API with `curl`, bypassing frontend checks, hidden fields and disabled buttons.

## Self-check

1. An endpoint `GET /api/v1/invoices/:id` requires a valid JWT and uses random UUIDv4 invoice IDs. Is it safe from broken access control? How would you fix it?
2. A product search endpoint accepts `?category=books&sort=price&dir=desc`. How do you prevent SQL injection in both the filter and the `ORDER BY` clause?
3. Why is salted SHA-256 still unsafe for storing user passwords, and why is it fine for storing high-entropy random API keys?
4. Your backend lets users configure a webhook URL that your server calls with `POST`. An attacker registers `http://169.254.169.254/latest/meta-data/` or a domain they control that resolves to `127.0.0.1`. What attack is this, why isn't checking the hostname string enough, and how do you defend against it?
5. What is mass assignment, and how do you prevent it on `PATCH /api/v1/users/me`?
6. On `POST /api/v1/auth/login`, why should the response look the same for "email not found" and "wrong password", and what else protects that endpoint from credential stuffing?
7. Your authorization check calls an internal policy service that times out. A developer catches the error and lets the request through "to avoid downtime". What OWASP risk is this, and what should the code do instead?
8. Your team uses an ORM everywhere. Name two realistic ways SQL injection can still end up in production.
9. A payment provider sends events to your `POST /webhooks/payments` endpoint to mark orders paid. What security checks must that handler run?

<details>
<summary>Answers</summary>

1. No. A valid JWT only proves who the caller is, not that they own that invoice, and UUIDs leak in logs, emails, browser history and shared links (IDOR / BOLA). Fix it by reading `userID` from the verified JWT and scoping the lookup (`WHERE id = $1 AND user_id = $2`), returning `404` when no row matches.
2. Pass `category` as a bound parameter (`WHERE category = $1`). Placeholders can't parameterize column names or `ASC`/`DESC`, so map `sort` and `dir` through a strict allowlist (a `map` or `switch`) to hardcoded SQL fragments and reject or default unknown values.
3. User passwords have low entropy and follow patterns, so an attacker who steals the database can run billions of SHA-256 guesses per second on GPUs—even with per-user salts. Password hashing needs a slow, memory-hard algorithm (Argon2id, scrypt or bcrypt). A 256-bit random API key has too much entropy to brute-force, so hashing it with SHA-256 (or HMAC) before storing is fast and safe.
4. Server-Side Request Forgery (SSRF). Checking the hostname string misses IP encodings, HTTP `302` redirects to internal addresses, and DNS rebinding (returning a public IP during validation and `127.0.0.1` on the actual connection). Defend in layers: require `https`, resolve and block private/loopback/link-local IPs inside the dialer and dial that checked IP directly, disable redirects (or re-validate each hop), set strict timeouts and response size limits, isolate egress traffic, and enforce IMDSv2 on cloud instances.
5. Mass assignment (part of broken object property level authorization) happens when a handler binds an entire JSON payload onto a database model, letting a caller set fields they shouldn't touch (like `role`, `isAdmin`, or `balance`). Prevent it by binding into a dedicated request DTO that lists only editable fields (such as `displayName`), and copying those fields explicitly onto the entity.
6. Different messages let attackers probe which emails have accounts (account enumeration), which aids phishing and targeted credential stuffing. Return one generic `401` ("invalid email or password") with similar timing, enforce per-IP and per-account rate limits (plus lockout or backoff), support MFA, and alert on spikes in failed logins.
7. Mishandling of Exceptional Conditions (A10:2025) — specifically **failing open** — which also causes Broken Access Control (A01). An attacker who can trigger timeouts or overload the policy service would bypass authorization completely. Security checks must **fail closed**: log the error and return `503 Service Unavailable` (or `403`/`500`) without running the protected action.
8. Passing user input into ORM escape hatches such as raw SQL (`db.Raw("SELECT ... " + input)`), string-formatted `Where` clauses (`db.Where(fmt.Sprintf("email = '%s'", email))`), or passing raw query params directly into `db.Order(c.Query("sort"))`.
9. Verify the provider's HMAC signature over the raw request body using constant-time comparison (`subtle.ConstantTimeCompare`), check the signed timestamp is recent to prevent replay attacks, make processing idempotent using the event ID so duplicate deliveries don't credit an order twice, and parse only the expected fields with strict types.

</details>

## Related

- [OAuth and OpenID Connect](../03-authentication/oauth-and-openid-connect.md): delegated authorization, token validation, and why scopes alone don't replace object-level checks.
- [REST](../02-apis/rest.md): status codes, consistent error bodies without internal leaks, rate limiting, and keeping database models separate from API responses.
- [Observability: instrumentation, monitoring and telemetry](../18-building-for-scale/observability.md): structured logging, scrubbing secrets and PII, and alerting on anomalies.
- [CI/CD basics](../../devops/11-ci-cd-tools/ci-cd-basics.md): hardening build and deploy pipelines with OIDC, pinned dependencies, protected environments and supply chain checks (A03).
- [Throttling and rate limiting](../18-building-for-scale/throttling-and-rate-limiting.md): protecting login, OTP and expensive endpoints from brute force, credential stuffing and resource exhaustion.
- [Prompt injection](../../ai/12-ai-safety-and-ethics/prompt-injection.md): how LLM prompt injection differs from SQL and OS command injection, and why agent harnesses enforce boundaries outside the model.
- Hashing passwords (this section, not written yet): how Argon2id, scrypt and bcrypt work inside, salts and work factors.
- HTTPS and TLS (this section, not written yet): encrypting traffic in transit and verifying server identity.
- Server security (this section, not written yet): hardening hosts, secrets management, headers and least privilege at the OS and network layer.
- [Authentication basics: passwords, sessions and tokens](../03-authentication/authentication-basics.md): stateful sessions vs stateless tokens, cookie security flags and revocation.
- JWT (section 03, not written yet): signing algorithms, claims and common token pitfalls.
- CORS and Content Security Policy (Frontend track, section 11, not written yet): browser-side rules configured by backend response headers.

## References

- [OWASP Top 10:2025](https://owasp.org/Top10/2025/): the current ten web application security risk categories, including the move of SSRF into A01 and the new A10 Mishandling of Exceptional Conditions.
- [OWASP API Security Top 10 (2023)](https://owasp.org/API-Security/editions/2023/en/0x11-t10/): API-focused risks including BOLA, broken object property level authorization, unrestricted resource consumption and SSRF.
- [SQL Injection Prevention Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html): parameterized queries, allowlisting dynamic identifiers and least-privilege database accounts.
- [Authorization Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) and [Insecure Direct Object Reference Prevention Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html): deny by default, per-request checks and object-level ownership enforcement.
- [Mass Assignment Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html): preventing unauthorized field updates with explicit DTO allowlists.
- [Server-Side Request Forgery Prevention Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html): allowlists, connect-time IP checks, redirect rules and network egress isolation.
- [Password Storage Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) and [Authentication Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html): Argon2id, scrypt, bcrypt, generic login errors and brute-force protection.
- [Logging Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) and [Error Handling Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html): security event logging, secret redaction and failing closed without exposing internals.
