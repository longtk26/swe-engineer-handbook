---
title: OAuth and OpenID Connect
track: backend
section: 03-authentication
group: Authentication
roadmap: https://roadmap.sh/backend
status: approved
last_reviewed: 2026-12-07
---

# OAuth and OpenID Connect

> **TL;DR:** OAuth 2.0 is a protocol for **delegation**: it lets an app (the client) get a short-lived, limited **access token** to call an API on a user's behalf, or on its own behalf, without ever seeing the user's password. **OpenID Connect (OIDC)** is a thin layer on top that adds **login**: an **ID token**, a signed JWT that tells the app who the user is. OAuth answers "what may this client do, and where?"; OIDC answers "who just logged in?". Today's defaults are the authorization code flow with PKCE when a user is involved, and the client credentials grant for service-to-service calls.

## What OAuth and OpenID Connect are

**OAuth 2.0** is a standard way for an app to get permission to use an API for a user without ever getting the user's password. The user logs in at the system that owns their account (the **authorization server**), approves what the app asks for, and the app receives an **access token**: a key that opens only certain doors (the **scopes**), at one API, for a short time.

A hotel key card is a good picture. The front desk checks who you are once and gives you a card. The card opens your room and the gym but no other rooms, and it stops working at checkout. The doors check the card, not your passport. In OAuth the authorization server is the front desk, the access token is the card, and the API is the door.

OAuth is about **access**, not identity. An access token tells the API what its holder may do; it doesn't tell the app who the user is, just as a key card doesn't carry your name. **OpenID Connect (OIDC)** fills that gap. It is OAuth plus one more token: the **ID token**, a signed JWT (JSON Web Token) from the provider to the app that says "this is user 248289761001, they logged in at 10:05, here is their email". "Sign in with Google" is OIDC.

![The user logs in at the authorization server, which gives the app an access token for the API and an ID token for itself](diagrams/oauth-oidc-overview.drawio.svg)

The password goes only to the authorization server, and the app gets two different tokens: the access token travels on to the API, the ID token stays in the app.

| | OAuth 2.0 | OpenID Connect |
|---|---|---|
| Question it answers | What may this app do, and at which API? | Who just logged in? |
| What the app gets | An access token (often a refresh token too) | An ID token, on top of OAuth's tokens |
| Who reads the token | The API | The app itself |
| Typical use | "Let this app read my Google Drive" | "Sign in with Google" |
| Spec | RFC 6749 (2012) | OpenID Connect Core 1.0 (2014) |

## Why it matters

Before OAuth, an app that wanted your calendar asked for your password. It then had full access to everything, forever, and you couldn't take it back without changing the password everywhere. OAuth replaces that with a separate credential per app: limited to certain actions (scopes), valid at certain APIs (audience), short-lived, and revocable.

A backend engineer meets it from several sides:

- **As an API (resource server):** every request carries a token, and the API must check it correctly.
- **As a client:** calling GitHub, Google or an internal API on a user's behalf.
- **As a login system:** "Sign in with Google" or a company login (Okta, Entra ID, Auth0, Keycloak) is OIDC.
- **Between services and agents:** background jobs, microservices and AI agents calling tools all need credentials that are narrow, short-lived and never shared with whatever doesn't need them.

## How it works

### The four roles

| Role | What it is | Example |
|---|---|---|
| Resource owner | Whoever can grant access, usually the user | You |
| Client | The app that wants access | A photo-printing site, a CLI, an AI agent's tool layer |
| Authorization server (AS) | Logs the user in, asks for consent, issues tokens | Google's accounts server, Okta, Keycloak |
| Resource server (RS) | The API that holds the data and accepts tokens | Google Drive API, your own backend |

OIDC uses its own names for two of them: the authorization server is the **OpenID Provider (OP)** and the client is the **Relying Party (RP)**.

Clients come in two kinds. A **confidential client** runs on a server and can keep a secret (a client secret or a private key). A **public client** can't: a single-page app, a mobile app or a CLI ships its code to the user, so any secret inside it is readable.

### The tokens

| Token | Who gets it | Who reads it | Lifetime | Purpose |
|---|---|---|---|---|
| Authorization code | Client, through the browser | Authorization server only | Seconds to a minute, one use | Swapped for tokens on a direct server call |
| Access token | Client | Resource server | Minutes to an hour | Sent to the API as `Authorization: Bearer <token>` |
| Refresh token | Client | Authorization server only | Hours to months | Gets a new access token without asking the user again |
| ID token (OIDC) | Client | Client only | Minutes | Proves who logged in, and when |

An access token is a **bearer token**: whoever holds it can use it, like cash. That is why it is short-lived and why it never goes in a URL, where it ends up in logs and browser history.

Access tokens come in two formats:

- **Opaque:** a random string. The API asks the authorization server what it means through the **introspection** endpoint (RFC 7662), which answers `{"active": true, "scope": "...", "sub": "...", ...}`. Revocation is instant, but every check is a network call (often cached for a few seconds).
- **JWT:** a signed token the API can check locally with the issuer's public keys (RFC 9068 defines the standard claims: `iss`, `sub`, `aud`, `exp`, `iat`, `client_id`, `jti`). Fast, but a token stays valid until it expires, so lifetimes must be short.

The client should treat the access token as opaque either way: it's a message for the API, not for the client.

### Scopes and audience: what and where

- A **scope** names an action: `files:read`, `labels:write`. The client asks for scopes; the user consents; the authorization server may grant fewer than asked.
- The **audience** (`aud` claim) names the API the token is for. A client asks for it with the `resource` parameter (RFC 8707), and the API rejects any token whose `aud` isn't itself.

Scopes are a ceiling, not the whole decision. What a request may actually do is the overlap of three layers:

1. What the **user** is allowed to do in the system.
2. What the **token** allows: its scopes and audience.
3. What the **API's own rules** allow for this specific object, such as "this user owns this project".

A token with `files:write` still must not write another user's file. The API checks scopes first, then its own authorization rules.

### The authorization code flow with PKCE

This is the flow for any client acting for a user: web apps, single-page apps, mobile apps, CLIs and agent hosts. **PKCE** (Proof Key for Code Exchange, said "pixie", RFC 7636) binds the code to the client that asked for it.

![Authorization code flow with PKCE: the browser carries only the code, the client swaps it for tokens on a direct call, then calls the API with the access token](diagrams/authorization-code-pkce-flow.drawio.svg)

Look at the three bands: the browser only ever carries the code, the tokens come back on the direct server-to-server call, and only the access token goes on to the API.

1. **Client prepares.** It makes a random `code_verifier`, hashes it into `code_challenge = BASE64URL(SHA256(code_verifier))`, and makes a random `state` (plus a `nonce` for OIDC). It keeps all three for this login only.
2. **Client redirects the browser** to the authorization server:

   ```http
   GET /authorize?response_type=code
       &client_id=photo-app
       &redirect_uri=https://app.example.com/auth/callback
       &scope=openid email files:read
       &state=af0ifjsldkj
       &nonce=n-0S6_WzA2Mj
       &code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
       &code_challenge_method=S256 HTTP/1.1
   Host: auth.example.com
   ```

3. **The user logs in and consents** on the authorization server's own page. The client never sees the password.
4. **The authorization server redirects back** to the exact registered `redirect_uri` with `?code=SplxlOBeZQQYbYS6WxSbIA&state=af0ifjsldkj`.
5. **Client checks `state`** matches what it stored. If not, it stops: someone else started this login (CSRF).
6. **Client swaps the code** on a direct, server-to-server call:

   ```http
   POST /token HTTP/1.1
   Host: auth.example.com
   Content-Type: application/x-www-form-urlencoded
   Authorization: Basic cGhvdG8tYXBwOnNlY3JldA==

   grant_type=authorization_code
   &code=SplxlOBeZQQYbYS6WxSbIA
   &redirect_uri=https://app.example.com/auth/callback
   &code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
   ```

   A public client leaves out the `Authorization` header; PKCE is its protection.
7. **The authorization server checks** that `SHA256(code_verifier)` equals the stored challenge, then returns tokens:

   ```json
   {
     "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6ImF0K2p3dCJ9...",
     "token_type": "Bearer",
     "expires_in": 900,
     "refresh_token": "8xLOxBtZp8",
     "id_token": "eyJhbGciOiJSUzI1NiJ9...",
     "scope": "openid email files:read"
   }
   ```

8. **Client calls the API** with `Authorization: Bearer <access_token>`, and the API validates it (see below).

**Why the detour through a code?** The browser leg (the "front channel") is easy to observe: redirects, history, logs, other apps on a phone. Only the code travels there, and the code is useless without the `code_verifier`, which never left the client. The tokens travel only on the direct TLS call (the "back channel").

### The other grants

| Grant | When | Notes |
|---|---|---|
| Authorization code + PKCE | A user is present | The default for every kind of client |
| Client credentials | Service to service, no user | The client authenticates with its own secret or key; the token represents the service itself |
| Refresh token | Renewing an access token | Public clients must rotate refresh tokens (each use returns a new one) or bind them to a key |
| Device authorization (RFC 8628) | TVs, CLIs on remote machines | The device shows a short code; the user approves on a phone; the device polls the token endpoint |
| Token exchange (RFC 8693) | A service swaps one token for another | Used to narrow a token before calling the next service, or to act for a user while keeping both identities |
| ~~Implicit~~ | Removed | Returned the access token in the URL; replaced by code + PKCE |
| ~~Resource owner password~~ | Removed | The client collects the user's password, which is what OAuth exists to avoid |

**OAuth 2.1**, still an IETF draft, folds these lessons into one document: PKCE required, implicit and password grants gone, exact redirect URI matching. RFC 9700 (OAuth 2.0 Security Best Current Practice, January 2025) says the same for OAuth 2.0 today.

### OpenID Connect: login on top of OAuth

OAuth alone doesn't say who the user is. An access token is for an API, and a client that accepts "I got a token, so this must be the user" can be fooled by a token issued to a different app. OIDC fixes this:

- The client adds the `openid` scope (plus `profile`, `email` if it needs them).
- The token response then includes an **ID token**, a JWT addressed to the client:

  ```json
  {
    "iss": "https://auth.example.com",
    "sub": "248289761001",
    "aud": "photo-app",
    "exp": 1765021800,
    "iat": 1765021500,
    "nonce": "n-0S6_WzA2Mj",
    "email": "user@example.com"
  }
  ```

- The client **validates** it: signature with the provider's keys, `iss` equals the expected issuer, `aud` contains its own `client_id`, not expired, and `nonce` equals the one it sent (which stops a stolen ID token from being replayed into a new login).
- The user's stable identity is the pair **(`iss`, `sub`)**. Email can change and can be reused; `sub` doesn't.

Two more pieces make OIDC easy to plug in:

- **Discovery:** `https://<issuer>/.well-known/openid-configuration` lists the provider's endpoints (`authorization_endpoint`, `token_endpoint`, `userinfo_endpoint`) and its `jwks_uri`, the public keys that sign its tokens. Libraries read it so you configure only the issuer URL.
- **UserInfo endpoint:** an API that returns more claims about the user when called with the access token.

| | ID token | Access token |
|---|---|---|
| Comes from | OIDC | OAuth |
| Audience | The client | The API |
| Answers | Who logged in | What the bearer may do |
| Sent to APIs? | Never | Yes, as a bearer token |

After login, a web app usually starts its **own** session (a cookie), rather than keeping the ID token around.

### Validating an access token in an API

When a request arrives with `Authorization: Bearer <JWT>`:

1. Parse the header; pick the key by `kid` from the issuer's JWKS (cached, refreshed when an unknown `kid` appears).
2. Check the signature, with an allowlist of algorithms. Reject `alg: none` and anything unexpected.
3. Check `iss` is the expected issuer and `aud` is **this** API.
4. Check `exp` (and `nbf`) with a small clock-skew allowance.
5. Check the scope covers this operation.
6. Run your own authorization rules on the object being touched.

Failures follow RFC 6750:

```http
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer error="invalid_token", error_description="token expired"
```

```http
HTTP/1.1 403 Forbidden
WWW-Authenticate: Bearer error="insufficient_scope", scope="files:write"
```

`401` means "no valid token: get one"; `403` means "valid token, not enough rights".

### Delegating to services and AI agents

The same building blocks keep credentials away from code that shouldn't hold them, which matters most when the caller is an LLM agent whose actions are hard to predict.

- **Least privilege per token.** Give each agent or job its own token with the fewest scopes, one audience, and a lifetime of minutes. A leaked token then does little harm.
- **Keep secrets out of the model's reach.** The agent decides *which* tool to call; the tool layer or a credential broker attaches the token outside the model's context. The model never sees a client secret, refresh token or the user's password, so a prompt injection can't print or forward them.
- **One audience per hop.** A tool server must accept only tokens issued for itself, and must not forward the token it received to the next API ("token passthrough"). For the next hop it gets its own token, for example by token exchange with a narrower scope. Otherwise a token meant for one service works at all of them.
- **Keep both identities.** In token exchange, **delegation** records the acting party in an `act` claim alongside the user in `sub`, so logs show "agent X acting for user Y". **Impersonation** drops that, so prefer delegation where audit matters.
- **Bind tokens to a key.** DPoP (RFC 9449) or mutual TLS ties a token to a key the client holds, so a stolen token alone is useless.

The **Model Context Protocol (MCP)** builds its HTTP authorization on exactly this. An MCP server is an OAuth resource server. When a client calls it without a token, it answers `401` with a `WWW-Authenticate` header pointing to its protected-resource metadata, which names the authorization server. The client then runs the code flow with PKCE, sends a `resource` parameter naming the MCP server, and the server must check the token's audience and must not pass tokens through to other APIs. When a tool needs more rights, the server answers `403 insufficient_scope` with the extra scope, and the client asks the user again (step-up authorization).

A classic risk here is the **confused deputy**: a server with powerful credentials (the deputy) is tricked into using them for someone who shouldn't have that power. For example, a proxy uses one fixed OAuth client for a third-party API; the third-party server remembers the user's earlier consent and skips the screen; an attacker's client then gets a code redirected to itself. The fixes are per-client consent at the proxy, exact redirect URI matching and strict `state` checks.

## In practice

**Logging users in with OIDC from a Go (Gin) backend.** This is a confidential client: the client secret and all tokens stay on the server. It uses `golang.org/x/oauth2` for the flow and `github.com/coreos/go-oidc/v3/oidc` for discovery and ID token checks.

```go
func newAuth(ctx context.Context) (*oauth2.Config, *oidc.IDTokenVerifier, error) {
	// Reads https://auth.example.com/.well-known/openid-configuration.
	provider, err := oidc.NewProvider(ctx, "https://auth.example.com")
	if err != nil {
		return nil, nil, err
	}
	cfg := &oauth2.Config{
		ClientID:     os.Getenv("OIDC_CLIENT_ID"),
		ClientSecret: os.Getenv("OIDC_CLIENT_SECRET"),
		Endpoint:     provider.Endpoint(),
		RedirectURL:  "https://app.example.com/auth/callback",
		Scopes:       []string{oidc.ScopeOpenID, "email"},
	}
	return cfg, provider.Verifier(&oidc.Config{ClientID: cfg.ClientID}), nil
}

func login(cfg *oauth2.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		// GenerateVerifier returns 32 random bytes, base64url-encoded: fine for state and nonce too.
		state, nonce, pkce := oauth2.GenerateVerifier(), oauth2.GenerateVerifier(), oauth2.GenerateVerifier()
		c.SetSameSite(http.SameSiteLaxMode)
		for name, v := range map[string]string{"state": state, "nonce": nonce, "pkce": pkce} {
			c.SetCookie(name, v, 600, "/auth", "", true, true) // 10 min, Secure, HttpOnly
		}
		c.Redirect(http.StatusFound, cfg.AuthCodeURL(state,
			oauth2.S256ChallengeOption(pkce), oidc.Nonce(nonce)))
	}
}

func callback(cfg *oauth2.Config, verifier *oidc.IDTokenVerifier) gin.HandlerFunc {
	return func(c *gin.Context) {
		ctx := c.Request.Context()
		state, _ := c.Cookie("state")
		if state == "" || c.Query("state") != state {
			c.AbortWithStatus(http.StatusBadRequest) // CSRF, or an old tab
			return
		}
		pkce, _ := c.Cookie("pkce")
		tok, err := cfg.Exchange(ctx, c.Query("code"), oauth2.VerifierOption(pkce))
		if err != nil {
			c.AbortWithStatus(http.StatusUnauthorized)
			return
		}
		rawID, _ := tok.Extra("id_token").(string)
		idToken, err := verifier.Verify(ctx, rawID) // signature, iss, aud, exp
		nonce, _ := c.Cookie("nonce")
		if err != nil || idToken.Nonce != nonce { // go-oidc leaves the nonce check to you
			c.AbortWithStatus(http.StatusUnauthorized)
			return
		}
		// The user is (idToken.Issuer, idToken.Subject): find or create the local user,
		// start your own session cookie, then redirect to the app.
	}
}
```

What to notice: the browser only ever carries the `code`; `state`, `nonce` and the PKCE verifier are single-use and expire in ten minutes; the ID token is fully checked before anyone is logged in.

**Service to service with client credentials.** A nightly job that calls an internal API:

```http
POST /token HTTP/1.1
Host: auth.example.com
Authorization: Basic am9iLXJlcG9ydHM6c2VjcmV0
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&scope=reports:read&resource=https://reports.internal.example.com
```

The token's `sub` is the job's own client ID, not a user. In Go, `golang.org/x/oauth2/clientcredentials` fetches and renews such tokens for you.

**Single-page apps.** Tokens kept in `localStorage` can be read by any script that runs on the page, so one XSS bug leaks them. A common pattern is a **backend for frontend (BFF)**: a small server runs the code flow as a confidential client, keeps the tokens, and gives the browser only an `HttpOnly`, `Secure`, `SameSite` session cookie.

**Typical settings.** Access tokens of 5 to 60 minutes; refresh tokens rotated on every use; clock skew of a minute or less; JWKS cached and refreshed on an unknown `kid`.

## Pitfalls

- **Using OAuth alone for login.** An access token proves the client may call an API, not who is at the keyboard, and a token issued to another app can be replayed at yours. Use OIDC and check the ID token's `aud`.
- **Not checking `aud` in the API.** Then a token for any service from the same issuer works on yours. Always reject tokens not addressed to this API.
- **Passing a received token on to another API.** Get a new, narrower token for each hop instead.
- **Sending the ID token to APIs, or parsing the access token in the client.** Each token has one reader.
- **Skipping `state`, `nonce` or PKCE.** Each blocks a different attack: CSRF on the callback, ID token replay, and code interception.
- **Loose redirect URIs.** Wildcards or prefix matching let an attacker steer the code to their own page. Register exact URIs.
- **Treating scopes as the whole authorization.** `files:write` doesn't mean "may write any file". Check ownership too.
- **Long-lived, broad tokens.** Tokens with every scope for days turn one leak into full access. Ask for the minimum and add more with step-up when needed.
- **Tokens in URLs or logs.** Send them only in the `Authorization` header, and redact them from logs and traces.
- **Keying users by email.** Use (`iss`, `sub`).

## Self-check

1. What's the difference between OAuth and OpenID Connect? Why is "log in with an OAuth access token" unsafe?
2. Why does the authorization code flow return a code instead of the token directly, and what extra protection does PKCE add?
3. A background job must call an internal API every night, with no user involved. Which grant do you use, and whose identity is in the token?
4. Your API receives a JWT access token. List the checks you run, and the status code for each kind of failure.
5. Compare JWT access tokens with opaque tokens plus introspection. Which would you pick if you need to cut off a user immediately?
6. An AI agent must read a user's files through a tool server that calls a storage API. Design the auth so the agent never holds the user's credentials and can only read.
7. What is token passthrough, and how does checking the audience prevent it?
8. A single-page app keeps its access token in `localStorage`. What's the risk, and what's a common alternative?

<details>
<summary>Answers</summary>

1. OAuth delegates access: it gives a client a token to call an API. OIDC adds authentication: an ID token, addressed to the client, that says who logged in. An access token isn't addressed to your app, so an attacker who has a token issued to some other app could present it to yours and be "logged in" as that user. The ID token's `aud` and `nonce` checks stop that.
2. The browser redirect is easy to observe, so only a short-lived, one-use code goes through it; the tokens come back on a direct server call. PKCE makes a stolen code useless: redeeming it needs the `code_verifier`, which only the client that started the flow knows. It also protects public clients that have no secret.
3. Client credentials. The token represents the job itself (`sub` is its client ID), scoped to what the job needs and with the reports API as its audience.
4. Signature against the issuer's JWKS with an allowed algorithm, `iss`, `aud` equals this API, `exp`/`nbf` with small skew: on failure `401` with `error="invalid_token"`. Then the scope for this operation: on failure `403` with `error="insufficient_scope"`. Then your own rules on the object, such as ownership: `403` (or `404` to hide that it exists). A missing token is `401` with no error code.
5. JWTs are checked locally, so they're fast and the API doesn't depend on the authorization server per request, but they stay valid until `exp`. Opaque tokens need an introspection call (usually cached briefly), but revocation takes effect at once. For an immediate cut-off, use opaque tokens with introspection, or very short JWT lifetimes plus a revocation list.
6. The user authorizes once with the code flow and PKCE; the tool server (not the model) holds the resulting tokens, with only `files:read` and the tool server as audience. The agent only picks the tool and its arguments; the tool layer attaches credentials outside the model's context. To call storage, the tool server gets its own token for the storage API (for example through token exchange, narrowed to read-only, with an `act` claim recording it), and storage still checks the user owns the files. Tokens are short-lived and, ideally, bound to a key with DPoP.
7. Token passthrough is when a service accepts a token that wasn't issued for it and forwards it to another API. Then a token meant for one service works at others, logs show the wrong caller, and the downstream API may trust checks that never happened. If every API rejects tokens whose `aud` isn't itself, a passed-through token is simply refused, and each hop must get its own token.
8. Any script on the page, including one injected through an XSS bug, can read `localStorage` and send the token away. A backend for frontend keeps the tokens on the server and gives the browser only an `HttpOnly`, `Secure`, `SameSite` session cookie, which scripts can't read.

</details>

## Related

- [Authentication basics: passwords, sessions and tokens](authentication-basics.md): sessions, cookie flags, bearer tokens and revocation before OAuth.
- JWT (not written yet): the token format behind ID tokens and most access tokens.
- SAML (not written yet): the older, XML-based way to do enterprise single sign-on.
- [OWASP Top 10 for backends](../06-web-security/owasp-top-10-for-backends.md): broken access control, authentication failures, SSRF and other backend security risks.
- HTTPS and TLS (section 06, not written yet): every OAuth call depends on it.
- [What is MCP](../../ai/11-model-context-protocol/what-is-mcp.md): tool servers that use this authorization model.

## References

- [RFC 6749: The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749): roles, grants, scopes and refresh tokens.
- [RFC 6750: Bearer Token Usage](https://www.rfc-editor.org/rfc/rfc6750): the `Authorization: Bearer` header and the `WWW-Authenticate` error codes.
- [RFC 7636: Proof Key for Code Exchange (PKCE)](https://www.rfc-editor.org/rfc/rfc7636): the code verifier and challenge.
- [RFC 9700: OAuth 2.0 Security Best Current Practice](https://www.rfc-editor.org/rfc/rfc9700): today's security rules (no implicit or password grant, PKCE, exact redirect URIs, audience-restricted tokens).
- [The OAuth 2.1 Authorization Framework (IETF draft)](https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/): OAuth 2.0 plus those lessons in one document.
- [RFC 7662: Token Introspection](https://www.rfc-editor.org/rfc/rfc7662): how an API asks about an opaque token.
- [RFC 9068: JWT Profile for OAuth 2.0 Access Tokens](https://www.rfc-editor.org/rfc/rfc9068): standard claims and validation for JWT access tokens.
- [RFC 8707: Resource Indicators for OAuth 2.0](https://www.rfc-editor.org/rfc/rfc8707): the `resource` parameter and audience-restricted tokens.
- [RFC 8628: Device Authorization Grant](https://www.rfc-editor.org/rfc/rfc8628): login on devices without a good browser.
- [RFC 8693: Token Exchange](https://www.rfc-editor.org/rfc/rfc8693): swapping tokens, delegation and the `act` claim.
- [RFC 9449: DPoP](https://www.rfc-editor.org/rfc/rfc9449): binding tokens to a key the client holds.
- [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html): ID tokens, their claims and validation, UserInfo.
- [OpenID Connect Discovery 1.0](https://openid.net/specs/openid-connect-discovery-1_0.html): the `.well-known/openid-configuration` document.
- [MCP Authorization](https://modelcontextprotocol.io/specification/latest/basic/authorization): how MCP servers and clients use OAuth.
- [MCP Security Best Practices](https://modelcontextprotocol.io/docs/tutorials/security/security_best_practices): confused deputy, token passthrough and scope minimization.
- [golang.org/x/oauth2](https://pkg.go.dev/golang.org/x/oauth2) and [go-oidc](https://pkg.go.dev/github.com/coreos/go-oidc/v3/oidc): the Go libraries in the example.
