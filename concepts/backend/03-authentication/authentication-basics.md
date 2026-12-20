---
title: "Authentication basics: passwords, sessions and tokens"
track: backend
section: 03-authentication
group: Authentication
roadmap: https://roadmap.sh/backend
status: approved
last_reviewed: 2026-12-10
---

# Authentication basics: passwords, sessions and tokens

> **TL;DR:** **Authentication** proves *who* sent a request (`401 Unauthorized` when missing or invalid); **authorization** decides *what* they may do (`403 Forbidden` when denied). Because HTTP remembers nothing between requests, backends keep users signed in either with **stateful server-side sessions** (a random session ID stored in Redis or a database and sent in an `HttpOnly`, `Secure`, `SameSite` cookie) or **stateless tokens** (usually a short-lived signed JWT paired with a revocable refresh token). Sessions give instant logout and fresh permissions at the cost of a store lookup per request; stateless tokens verify locally without a lookup, but stay valid until they expire unless you combine short lifetimes, refresh-token rotation or a revocation check.

## Why it matters

HTTP is stateless: once a server sends a response, it forgets the client. Every protected endpoint therefore has to verify who is calling on every request. The mechanism you pick shapes how your backend scales across replicas, how browsers and mobile apps stay signed in, and how fast you can lock out a stolen credential or a banned account.

In a mid-level backend interview, authentication basics come up both as direct questions and inside system design: "what is the difference between `401` and `403`?", "stateful sessions vs stateless JWTs — how do you scale each?", "what do `HttpOnly`, `Secure`, `SameSite` and `__Host-` actually stop?", "why not put tokens in `localStorage`?", and "if you use JWTs, how do you log a user out immediately when their laptop is stolen?"

## How it works

### Authentication vs authorization (`401` vs `403`)

Every protected request goes through two separate checks:

| Check | Question | HTTP status on failure | Example |
|---|---|---|---|
| **Authentication (AuthN)** | Who is calling? | `401 Unauthorized` (with a `WWW-Authenticate` header) | Missing cookie, expired token, bad signature, wrong password |
| **Authorization (AuthZ)** | May this caller perform this action on this resource? | `403 Forbidden` (or `404 Not Found` to hide whether an object exists) | Regular user calling `/admin/*`, or user A reading user B's invoice |

The RFC 9110 name `401 Unauthorized` is famously misleading: it means *unauthenticated*. Clients rely on that distinction—many frontends automatically refresh tokens or redirect to `/login` on `401`, and show a permission error on `403`.

### Password login and verifying credentials

Passwords are still the most common first step to establish identity, before a session or token is issued:

1. **Require HTTPS.** Sending a password over plain HTTP exposes it to anyone on the network.
2. **Look up the account and hash-verify.** Never store plaintext passwords, reversible encryption or fast hashes like MD5 or SHA-256. Store passwords with a slow, salted, memory-hard algorithm—**Argon2id** (preferred), **scrypt** or **bcrypt**—which embeds a unique random salt per user so identical passwords produce different hashes and offline GPU cracking is expensive.
3. **Avoid account enumeration.** Return the same generic error (`"invalid email or password"`) whether the email doesn't exist or the password is wrong. When the email isn't found, still run a dummy hash verification so attackers can't tell valid accounts apart by response timing.
4. **Throttle attempts.** Rate-limit login, signup and password-reset endpoints by both client IP and account identifier to slow down brute force and credential stuffing.
5. **Layer MFA where risk warrants it.** Passwords leak across breaches; adding a second factor (a TOTP authenticator app or a WebAuthn passkey) stops stolen passwords alone from logging in.

### HTTP Basic Authentication

Defined in RFC 7617, **Basic Authentication** sends `username:password` encoded in Base64 on every request:

```http
GET /metrics HTTP/1.1
Host: internal.example.com
Authorization: Basic YWxpY2U6c2VjcmV0
```

When credentials are missing or invalid, the server responds with `401 Unauthorized` and `WWW-Authenticate: Basic realm="internal", charset="UTF-8"`.

**Base64 is encoding, not encryption.** Anyone who intercepts `YWxpY2U6c2VjcmV0` decodes it back to `alice:secret` in one command, so Basic auth must only ever run over HTTPS.

Even over HTTPS, Basic auth is a poor fit for interactive user logins: the password travels on every single request (raising exposure in logs and proxies), there are no scopes or expiry times, and browsers cache the credentials with no clean logout mechanism. Where it still shows up legitimately is simple internal tooling, scraping metrics endpoints, or sending a static API key or OAuth client credentials on a direct server-to-server call.

### Stateful sessions (cookie-based authentication)

In session-based authentication, the server owns the login state and hands the browser only a random identifier:

1. The user authenticates (password, MFA or OIDC).
2. The server generates a fresh, unpredictable **session ID** with at least 128 bits of entropy (commonly 256 bits / 32 bytes) from a cryptographically secure random generator (`crypto/rand`).
3. The server saves a session record—`user_id`, roles or tenant, `created_at`, `last_seen_at`, `expires_at`—in a shared store such as **Redis** or PostgreSQL. Many backends store only the **SHA-256 hash** of the session ID in the store so a read-only database dump doesn't hand out live sessions.
4. The server sends the raw session ID to the browser in a `Set-Cookie` header with security flags.
5. On every later request to that host, the browser attaches the `Cookie` header automatically.
6. Auth middleware hashes the cookie value, looks up the session in the store, checks idle and absolute expiry, and attaches the verified `user_id` to the request context.
7. On logout, password change or account suspension, the server deletes the session record(s) from the store and instructs the browser to clear the cookie (`Max-Age=0`).

Two details interviewers check right away:

- **Scaling across multiple servers.** Storing sessions in one backend process's RAM breaks as soon as you run two replicas: requests routed to the other replica look logged out, and every deploy drops all users. Sticky sessions on the load balancer are a brittle workaround (a crashed pod still logs users out). Store sessions in a shared store—**Redis** for sub-millisecond reads and automatic TTL expiry, or PostgreSQL when request volume is modest and you don't want another component to operate.
- **Session rotation and timeouts.** Always generate a **new session ID** and discard the old one right after login or privilege elevation (like entering an admin area). Otherwise an attacker who planted a known session ID in a victim's browser beforehand (**session fixation**) inherits the authenticated session once the victim signs in. Enforce both an **idle timeout** (expires after inactivity, e.g. 30 minutes to 24 hours) and an **absolute timeout** (forces re-login after a hard cap, e.g. 7 to 30 days, even if active).

### Cookie security flags and CSRF

Browsers decide when to send cookies and whether JavaScript can read them based on attributes in `Set-Cookie` (RFC 6265 and RFC 6265bis):

```http
Set-Cookie: __Host-sid=9kL2...; Path=/; Max-Age=86400; Secure; HttpOnly; SameSite=Lax
```

| Attribute | What it does | What it stops |
|---|---|---|
| `HttpOnly` | Hides the cookie from `document.cookie` and client-side JavaScript | Prevents an XSS payload from reading and exfiltrating the session ID (XSS can still issue requests while running on the page, but cannot steal the raw token for offline reuse) |
| `Secure` | Browser sends the cookie only over HTTPS (plus `localhost` in dev) | Stops plaintext network sniffing and HTTP downgrade leaks |
| `SameSite=Strict` | Never sent on cross-site requests, even when following a link from another site | Strongest CSRF protection, but clicking a link to your app from an email or search result appears logged out |
| `SameSite=Lax` | Withheld on cross-site `POST` forms, `fetch`/XHR and embeds, but sent on top-level safe navigations (clicking a link) | Blocks most CSRF while keeping external links working; the modern browser default when omitted |
| `SameSite=None` | Sent on all cross-site requests; requires `Secure` or the browser rejects it | Needed for cross-site embeds or third-party flows; provides no CSRF protection on its own |
| `Path=/` & no `Domain` | Scopes the cookie to the whole app on the **exact** issuing host only | Omitting `Domain` prevents sibling subdomains (`blog.example.com`) from reading or overwriting `app.example.com`'s session cookie |
| `__Host-` prefix | Browser enforces `Secure`, `Path=/` and **no `Domain`** attribute | Guarantees host-only scoping and stops subdomain cookie-tossing attacks |
| `__Secure-` prefix | Browser enforces `Secure` (allows `Domain` and custom `Path`) | Prevents an insecure HTTP origin from setting a cookie with the same name |
| `Max-Age` / `Expires` | Sets cookie lifetime; omitting both makes a transient browser-session cookie | Limits how long the browser keeps the cookie (always enforce real expiry on the server too) |

**Cross-Site Request Forgery (CSRF).** Because browsers attach cookies automatically, a malicious page at `evil.example` can submit a hidden HTML form to `POST https://bank.example/transfer` and the browser will send the user's session cookie along with it. Defend cookie-authenticated endpoints in layers:

1. Set `SameSite=Lax` (or `Strict` for high-sensitivity apps) and ensure `GET` endpoints never change state.
2. Add a **CSRF token** (synchronizer token tied to the session, sent in a custom header like `X-CSRF-Token` or hidden form field) or verify the browser's `Origin` / `Sec-Fetch-Site` headers on every state-changing request (`POST`, `PUT`, `PATCH`, `DELETE`). Relying on `SameSite=Lax` alone still leaves gaps if a sibling subdomain is compromised (subdomains count as "same-site") or if an endpoint accepts state changes via `GET`.

### Token-based authentication (opaque tokens, JWTs and API keys)

In token-based authentication, the client sends the credential explicitly on each request—usually in the `Authorization` header using the `Bearer` scheme (RFC 6750):

```http
GET /v1/orders HTTP/1.1
Host: api.example.com
Authorization: Bearer <token>
```

A **bearer token** works like cash: whoever holds it can spend it. Because the browser doesn't attach `Authorization` headers automatically, bearer tokens aren't vulnerable to classic cookie CSRF—but they must never be put in URL query strings (where they leak into proxy logs, browser history and `Referer` headers) or unredacted server logs.

Tokens come in two architectural forms:

- **Opaque tokens:** random high-entropy strings with no embedded meaning. The server looks up the token's hash in Redis, a database, or an auth service (introspection). This is how **API keys**, **personal access tokens** and **opaque OAuth tokens** work—revocation is immediate, and the server controls every check.
- **Stateless (self-contained) tokens:** cryptographically signed payloads—most commonly a **JWT (JSON Web Token)**—carrying claims such as `sub` (user ID), `exp` (expiry), `iat` (issued at), `jti` (unique token ID) and roles or scopes. Any backend service with the issuer's public key can verify the signature and expiry locally without hitting a database.

**API keys** for machine-to-machine or developer integrations are long-lived opaque bearer tokens: give them a clear prefix (`sk_live_...`) so secret scanners recognize leaked keys, show the full secret only once at creation, store only its SHA-256 hash in the database, compare in constant time, attach minimal scopes, and allow two active keys at once for zero-downtime rotation.

### Stateful sessions vs stateless tokens

This comparison is one of the most common mid-level backend interview topics:

| Dimension | Stateful session (cookie or opaque token) | Stateless token (signed JWT) |
|---|---|---|
| **Where state lives** | Server-side store (Redis / database) | Inside the signed token held by the client |
| **Per-request cost** | One fast network lookup (~0.5–1 ms in Redis) | Local cryptographic signature check (microseconds, no store hit) |
| **Revocation (logout / ban)** | Immediate: delete the key in the store | Valid until `exp` unless you add a revocation check |
| **Data freshness** | Roles, plan tier and bans are always current | Claims can go stale until the next token is issued |
| **Header / payload size** | Tiny (a 32-byte ID) | Larger (hundreds of bytes to >1 KB if packed with claims) |
| **Horizontal scaling** | Needs a shared session store (Redis cluster / DB) | Any service only needs the signing public key (JWKS) |
| **Best client fit** | Browser web apps, BFFs, single-backend APIs | Mobile apps, CLIs, microservices and third-party API gateways |
| **Primary browser risk** | CSRF (mitigated by `SameSite` + CSRF token / `Origin` check) | XSS theft if stored in `localStorage` |

**What most production backends actually choose:**

- **Web apps served to browsers:** **stateful sessions in Redis with an `HttpOnly`, `Secure`, `SameSite=Lax` cookie**. Even a single-page app often sits behind a **Backend for Frontend (BFF)** that keeps tokens on the server and gives the browser only a hardened session cookie.
- **Mobile apps, CLIs and multi-service APIs:** a **hybrid**—a **short-lived stateless access token** (JWT, 5–15 minutes) for fast API calls, paired with a **long-lived stateful refresh token** (opaque random string, 7–30 days, stored hashed in the database) used only at the auth server to mint fresh access tokens.

### Token revocation and refresh-token rotation

Stateless tokens trade away instant revocation. Interviewers almost always follow up with: *"You issue JWTs. A user clicks 'Log out of all devices', changes their password, or gets banned. How do you revoke access right away?"*

Deleting the token in the browser or mobile app only affects the honest client—an attacker who already copied the token can keep sending it with `curl` until `exp`. Backends handle this with four patterns, often combined:

1. **Short access-token lifetime + revocable refresh token (baseline).** Set access token TTL to **5–15 minutes**. When the user logs out or is banned, delete their refresh token in the database. No new access tokens can be minted, and the worst-case exposure window is bounded to a few minutes with zero per-request store lookups.
2. **Refresh-token rotation with reuse detection.** Every call to `POST /auth/refresh` marks the presented refresh token as used and returns a brand-new refresh token belonging to the same **token family** (representing one login session). If an already-used refresh token is ever presented again, either an attacker replayed an old token or the legitimate user used theirs after an attacker already rotated it—the server **revokes the entire token family immediately**, forcing a fresh login.
3. **Short-lived denylist (blocklist) in Redis by `jti`.** When immediate cut-off is required (logout, compromise, admin ban), write the access token's `jti` into Redis with `TTL = exp - now`. Because keys expire automatically when the token would have expired anyway, the set stays tiny. The trade-off: every API request now queries Redis, which brings back the store dependency of stateful sessions.
4. **Per-user `revoked_before` timestamp (or `token_version`).** On password reset, ban or "log out all devices", store `revoked_before = now` for that `user_id` (cached in Redis or checked on sensitive routes). Any access token with `iat < revoked_before` is rejected. This revokes every device with one write instead of tracking hundreds of individual `jti`s.

Notice the underlying rule: **strict, immediate revocation always requires shared server-side state**. If your application must enforce instant logout and live permission checks on every single request, stateful sessions (or opaque tokens backed by Redis) are simpler and less error-prone than recreating state on top of JWTs.

### Where browsers should store credentials

| Storage | Survives reload? | Readable by JS (XSS theft)? | Sent automatically (CSRF risk)? | Verdict |
|---|---|---|---|---|
| `localStorage` / `sessionStorage` | `localStorage`: yes; `sessionStorage`: tab only | **Yes** — any script on the page can read and send it away | No | Avoid for auth tokens |
| `HttpOnly` + `Secure` + `SameSite` cookie | Yes (until `Max-Age`) | **No** (`document.cookie` cannot see it) | **Yes** — pair with `SameSite=Lax` + CSRF protection | Recommended default for browsers |
| In-memory JS variable (access token) + `HttpOnly` refresh cookie | Access token: no (re-fetched on load via refresh cookie) | Only while the page is open; refresh token stays hidden | Refresh endpoint needs CSRF protection | Common SPA pattern when calling a separate API domain |

## In practice

### Issuing a hardened session cookie on login (Go / Gin)

Generate high-entropy bytes with `crypto/rand`, store only the SHA-256 hash in the session store, delete any prior session ID to stop session fixation, and set the cookie with `__Host-`, `Secure`, `HttpOnly` and `SameSite=Lax`:

```go
func hashToken(raw string) string {
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:])
}

func newRandomToken() (string, error) {
	b := make([]byte, 32) // 256 bits of entropy
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(b), nil
}

func (h *AuthHandler) issueSession(c *gin.Context, userID string) error {
	// Rotate: if the client already had a session cookie, invalidate it first (stops session fixation).
	if oldRaw, err := c.Cookie("__Host-sid"); err == nil && oldRaw != "" {
		_ = h.sessions.Delete(c.Request.Context(), hashToken(oldRaw))
	}

	rawID, err := newRandomToken()
	if err != nil {
		return err
	}
	now := time.Now().UTC()
	sess := Session{
		UserID:     userID,
		CreatedAt:  now,
		IdleUntil:  now.Add(24 * time.Hour),
		AbsoluteTo: now.Add(14 * 24 * time.Hour),
	}
	if err := h.sessions.Save(c.Request.Context(), hashToken(rawID), sess); err != nil {
		return err
	}

	http.SetCookie(c.Writer, &http.Cookie{
		Name:     "__Host-sid", // requires Secure, Path="/", and empty Domain
		Value:    rawID,
		Path:     "/",
		MaxAge:   int((14 * 24 * time.Hour).Seconds()),
		Secure:   true,
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	})
	return nil
}
```

On logout, delete `hashToken(rawID)` from the store and overwrite `__Host-sid` with `MaxAge: -1` using the same `Path`, `Secure` and `HttpOnly` attributes.

### Refresh-token rotation with reuse detection (SQL + logic)

Keep refresh tokens in a table keyed by their SHA-256 hash, grouped by `family_id` (one family per login):

```sql
CREATE TABLE refresh_tokens (
  token_hash  text        PRIMARY KEY,
  family_id   uuid        NOT NULL,
  user_id     uuid        NOT NULL,
  expires_at  timestamptz NOT NULL,
  used_at     timestamptz,
  revoked_at  timestamptz
);
CREATE INDEX idx_refresh_tokens_family ON refresh_tokens (family_id);
```

When `POST /auth/refresh` arrives, run the rotation inside a single database transaction:

1. Lock the matching row (`SELECT ... FROM refresh_tokens WHERE token_hash = $1 FOR UPDATE`). If missing, expired, or `revoked_at IS NOT NULL`, return `401`.
2. **Reuse check:** if `used_at IS NOT NULL`, someone replayed an already-rotated token. Run `UPDATE refresh_tokens SET revoked_at = NOW() WHERE family_id = $1`, commit, and return `401` (log a security alert).
3. **Normal rotation:** set `used_at = NOW()` on the current row, insert a new row with the same `family_id` and a new random token's hash, commit, and return a fresh short-lived access token plus the new refresh token.

### Bearer auth middleware with immediate revocation check (Go / Gin)

When an API uses short-lived JWTs and still needs immediate logout or ban enforcement, check a lightweight Redis key (`user:<id>:revoked_before` or `denylist:<jti>`) after verifying the signature:

```go
func RequireAuth(verifier TokenVerifier, revocations RevocationStore) gin.HandlerFunc {
	return func(c *gin.Context) {
		raw, ok := strings.CutPrefix(c.GetHeader("Authorization"), "Bearer ")
		if !ok || raw == "" {
			c.Header("WWW-Authenticate", `Bearer realm="api"`)
			c.AbortWithStatus(http.StatusUnauthorized)
			return
		}

		claims, err := verifier.Verify(raw) // checks signature, alg allowlist, iss, aud, exp
		if err != nil {
			c.Header("WWW-Authenticate", `Bearer error="invalid_token"`)
			c.AbortWithStatus(http.StatusUnauthorized)
			return
		}

		// Optional immediate-revocation check: fail closed if the revocation store errors.
		revoked, err := revocations.IsRevoked(c.Request.Context(), claims.UserID, claims.JTI, claims.IssuedAt)
		if err != nil {
			c.AbortWithStatus(http.StatusServiceUnavailable)
			return
		}
		if revoked {
			c.Header("WWW-Authenticate", `Bearer error="invalid_token"`)
			c.AbortWithStatus(http.StatusUnauthorized)
			return
		}

		c.Set("userID", claims.UserID)
		c.Next()
	}
}
```

Notice the failure mode: if the revocation store times out on a security-critical check, the middleware **fails closed** (`503`) rather than silently accepting a potentially revoked token.

### Typical production defaults

| Setting | Common default | Why |
|---|---|---|
| Password hashing | Argon2id (or scrypt / bcrypt cost ≥ 10–12) | Slow and memory-hard; resists offline GPU cracking |
| Session ID / opaque token entropy | 256 bits (32 random bytes from `crypto/rand`) | Unguessable; immune to brute-force token prediction |
| Session cookie flags | `__Host-sid`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain` | Protects against XSS token exfiltration, sniffing, CSRF and subdomain tossing |
| Session timeouts | 30 min–24 h idle, 7–30 days absolute | Limits damage from an abandoned or stolen device |
| Access token (JWT) TTL | 5–15 minutes | Keeps the exposure window short without per-request lookups |
| Refresh token storage & TTL | 7–30 days, SHA-256 hashed in DB, rotated on use with reuse detection | Survives read-only DB leaks and catches stolen refresh tokens |
| Logout / password change | Clear cookie, delete sessions / revoke token family, set `revoked_before` | Cuts off active sessions and blocks new token refreshes across devices |

## Pitfalls

- **Storing auth tokens in `localStorage`.** Any XSS bug or compromised frontend dependency can read `localStorage` and ship tokens to an attacker's server. Prefer `HttpOnly`, `Secure`, `SameSite` cookies (or a BFF for SPAs).
- **Skipping session rotation on login.** Reusing a pre-authentication session ID enables session fixation. Always generate a fresh session ID and delete the old one right after login or privilege changes.
- **Issuing long-lived stateless JWTs with no revocation plan.** A 7-day JWT with no denylist or short refresh cycle means you cannot kick out a banned user or compromised laptop for a week.
- **Assuming `SameSite=Lax` alone solves all CSRF.** `SameSite=Lax` still sends cookies on top-level `GET` requests (never mutate state on `GET`), and subdomains share the same "site". Layer CSRF tokens or `Origin` / `Sec-Fetch-Site` checks on state-changing routes.
- **Setting `Domain=example.com` or omitting `Secure` / `HttpOnly`.** A broad `Domain` shares the session cookie with every subdomain; missing `Secure` leaks it over HTTP; missing `HttpOnly` exposes it to scripts. Use host-only cookies and the `__Host-` prefix where possible.
- **Storing sessions in app-server memory.** Breaks horizontal scaling, forces sticky sessions and drops logins on every restart or deploy. Use Redis or a shared database.
- **Storing raw session IDs, refresh tokens or API keys in the database.** A read-only SQL injection or leaked backup immediately hands out active credentials. Store their SHA-256 hashes and compare in constant time.
- **Putting tokens in URL query strings or unredacted logs.** Query strings land in proxy logs, browser history and `Referer` headers; raw `Authorization` or `Cookie` headers logged for debugging expose live sessions to anyone with log access.
- **Confusing `401` and `403`, or stopping at authentication.** Returning `401` when a signed-in user lacks permission breaks client refresh loops; verifying a session without checking object ownership causes broken access control (IDOR / BOLA).
- **Using HTTP Basic Auth for browser logins or without TLS.** Base64 is trivial to decode, and browsers cache Basic credentials with no clean logout.

## Self-check

1. What is the difference between authentication and authorization? When should an API return `401`, `403`, or `404`?
2. Compare stateful server-side sessions and stateless JWTs across scaling, latency, immediate revocation and permission freshness. Which would you choose for (a) a browser web app and (b) a mobile app calling several microservices?
3. What do `HttpOnly`, `Secure`, `SameSite=Lax`, `SameSite=Strict` and the `__Host-` prefix each protect against? Does `HttpOnly` completely stop XSS from abusing a session?
4. Your API uses 1-hour stateless JWT access tokens, and a user's laptop is stolen. Why isn't "clear the token in the frontend" enough, and what are three server-side ways to handle revocation?
5. How does refresh-token rotation with reuse detection work, and why does reuse trigger revoking the whole token family?
6. Compare storing tokens in `localStorage` vs an `HttpOnly` cookie: which attack does each reduce, and which attack does each expose you to?
7. What is session fixation, and how does your login handler prevent it?
8. Why is HTTP Basic Auth unsafe without HTTPS, and why is it still a poor choice for interactive user login even over HTTPS?
9. Why is SHA-256 unsafe for storing user passwords, yet completely appropriate for storing session IDs, refresh tokens and API keys in the database?

<details>
<summary>Answers</summary>

1. **Authentication** proves who the caller is; **authorization** decides whether that caller is allowed to act on the target resource. Return `401 Unauthorized` (with `WWW-Authenticate`) when credentials are missing, malformed, expired or invalid. Return `403 Forbidden` when the caller is authenticated but lacks the role or permission. Return `404 Not Found` when hiding whether a resource owned by another user exists.
2. **Stateful sessions** store state in Redis/DB: every request does a quick lookup (~0.5–1 ms), revocation is instant (delete the key), roles/bans are always fresh, and the cookie payload is tiny, though every service depends on the session store. **Stateless JWTs** verify locally with a public key (no store call, easy to scale across independent services), but stay valid until `exp` and carry claims that can go stale. For (a) a browser web app, prefer stateful sessions in Redis with an `HttpOnly`, `Secure`, `SameSite=Lax` cookie (or a BFF). For (b) a mobile app calling multiple microservices, use a hybrid: short-lived stateless JWT access tokens (5–15 min) paired with stateful, rotated refresh tokens stored hashed at the auth service.
3. `HttpOnly` blocks `document.cookie` so scripts can't read or exfiltrate the session ID. `Secure` restricts the cookie to HTTPS. `SameSite=Lax` blocks cookies on cross-site `POST`/subrequests while allowing top-level link navigations; `SameSite=Strict` blocks cookies on all cross-site requests including incoming links. `__Host-` forces `Secure`, `Path=/` and no `Domain` so sibling subdomains can't read or overwrite the cookie. `HttpOnly` does **not** make a site immune to XSS: an injected script running inside the origin can still call your API with `fetch()` (the browser attaches the cookie automatically); it just can't steal the raw cookie for offline use later.
4. Clearing the client only affects the honest browser; the attacker already has a copy of the JWT and can send it directly until `exp`. Three server-side approaches: (1) shorten access-token TTL to 5–15 minutes and revoke the stateful refresh token so no new tokens can be minted; (2) add the compromised token's `jti` to a Redis denylist with `TTL = exp - now` and check it in auth middleware; (3) store a per-user `revoked_before` timestamp (or `token_version`) in Redis and reject any token with `iat < revoked_before`, which handles "log out all devices" and password resets in one write.
5. Each refresh call marks the submitted refresh token as used and issues a new token in the same `family_id`. If an already-used token is submitted again, either an attacker replayed a stolen older token or the victim's client used its token after an attacker already rotated it. Because the server can't tell which party holds the latest valid token, it revokes the entire `family_id` immediately so both are forced to re-authenticate.
6. `localStorage` is immune to classic cookie CSRF because the browser never sends it automatically, **but** any XSS vulnerability lets an attacker read and steal the token permanently. An `HttpOnly` cookie protects the raw token from being read by XSS scripts, **but** because browsers attach cookies automatically, it introduces CSRF risk—which you mitigate with `SameSite=Lax`/`Strict` plus CSRF tokens or `Origin` / `Sec-Fetch-Site` checks.
7. In session fixation, an attacker sets or tricks a victim into using a known session ID before login; if the server keeps that same ID after authenticating the user, the attacker's ID is now logged in as the victim. Fix it by generating a brand-new random session ID on login (and privilege escalation) and deleting the previous session.
8. Basic Auth only Base64-encodes `username:password`—it is not encrypted, so anyone on an unencrypted network can decode the password immediately. Even over HTTPS, it sends the user's raw password on every single request, has no expiry or scoping, and browsers cache the credentials with no reliable logout.
9. User passwords have low entropy and predictable patterns, so an attacker with a leaked database can brute-force billions of SHA-256 hashes per second on GPUs; passwords need a slow, salted, memory-hard hash (Argon2id, scrypt or bcrypt). Session IDs, refresh tokens and API keys are generated with 128–256 bits of cryptographic randomness (`crypto/rand`), so brute-forcing them is infeasible—a fast SHA-256 hash protects them from a read-only database leak without adding latency to every API request.

</details>

## Related

- [OAuth and OpenID Connect](oauth-and-openid-connect.md): delegated access tokens and federated login built on top of these fundamentals.
- [OWASP Top 10 for backends](../06-web-security/owasp-top-10-for-backends.md): broken access control, authentication failures, password storage and session hardening.
- [REST](../02-apis/rest.md): stateless API design, `401`/`403` status codes and bearer tokens in `Authorization` headers.
- [Throttling and rate limiting](../18-building-for-scale/throttling-and-rate-limiting.md): protecting login and token refresh endpoints against brute force and credential stuffing.
- JWT (this section, not written yet): header, payload, signing algorithms, claims and JWT-specific vulnerabilities.
- SAML (this section, not written yet): XML-based enterprise single sign-on.
- Hashing passwords (section 06, not written yet): how Argon2id, scrypt and bcrypt work inside, salts and tuning parameters.
- HTTPS and TLS (section 06, not written yet): transport encryption that passwords, cookies and bearer tokens all depend on.
- Server-side caching: Redis and Memcached (section 04, not written yet): storing sessions, TTLs and revocation lists in Redis.
- [Fresher basics mid-level engineers forget](../19-interview-questions/fresher-basics-mid-engineers-forget.md): interview traps mixing up hashing, encryption, encoding and password salting.

## References

- [RFC 6265: HTTP State Management Mechanism](https://www.rfc-editor.org/info/rfc6265): the `Cookie` and `Set-Cookie` headers, `HttpOnly`, `Secure`, `Domain` and `Path`.
- [RFC 6265bis: Cookies: HTTP State Management Mechanism (IETF draft)](https://datatracker.ietf.org/doc/draft-ietf-httpbis-rfc6265bis/): standardizes `SameSite` (`Strict`, `Lax`, `None`) and the `__Host-` and `__Secure-` cookie prefixes.
- [RFC 7617: The 'Basic' HTTP Authentication Scheme](https://www.rfc-editor.org/info/rfc7617): `Authorization: Basic`, Base64 encoding, `charset=UTF-8` and why TLS is required.
- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110): `401 Unauthorized`, `403 Forbidden`, `Authorization` and `WWW-Authenticate` challenges.
- [RFC 6750: Bearer Token Usage](https://www.rfc-editor.org/rfc/rfc6750): sending bearer tokens in `Authorization: Bearer` and standard `401`/`403` error responses.
- [Session Management Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html): session ID entropy, cookie flags, idle/absolute timeouts, rotation and logout.
- [Authentication Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html): generic login errors, brute-force protection, MFA and credential handling.
- [Password Storage Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html): Argon2id, scrypt and bcrypt recommendations and salting.
- [Cross-Site Request Forgery Prevention Cheat Sheet (OWASP)](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html): `SameSite`, synchronizer tokens and `Origin` header validation.
- [Set-Cookie (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie): browser rules for cookie attributes, prefixes and `SameSite` defaults.
