# Go / Gin Routing & Middlewares Reference

The middleware stack, request validation, rate limiting, authentication, and how routers and presenters use them.

---

## 🧱 Global Middleware Order (`app/app.go`)

```go
engine := gin.New()
engine.Use(
	gin.Recovery(),                      // panic → 500
	middlewares.RequestLogger(logger),   // one structured line per request: method, path, status, latency, ip
	middlewares.ErrorMiddleware(logger), // c.Error(err) → JSON (see error-handling-and-dtos.md)
	middlewares.RateLimitMiddleware(),   // global per-IP limit
)
```

Use `gin.New()`, never `gin.Default()`, so the logger is zerolog and not Gin's own.

---

## 🛡️ Validation Middleware (`app/middlewares/validate-input.middleware.go`)

```go
// Normalizer is implemented by DTOs that clean input (e.g. trim spaces) before validation.
type Normalizer interface {
	Normalize()
}

// ValidateRequestBody decodes the JSON body into T, calls Normalize() when T implements it,
// validates the `binding` tags, and stores the result for pkg.MustGetBody[T](c).
func ValidateRequestBody[T any]() gin.HandlerFunc {
	return func(c *gin.Context) {
		var obj T
		if err := json.NewDecoder(c.Request.Body).Decode(&obj); err != nil {
			abortWithValidationErrors(c, err)
			return
		}
		if normalizer, ok := any(&obj).(Normalizer); ok {
			normalizer.Normalize()
		}
		if err := binding.Validator.ValidateStruct(obj); err != nil {
			abortWithValidationErrors(c, err)
			return
		}
		c.Set("body", obj)
		c.Next()
	}
}

// ValidateQueryParams binds and validates query parameters into T for pkg.GetQuery[T](c).
func ValidateQueryParams[T any]() gin.HandlerFunc { /* c.ShouldBindQuery, then c.Set("query", obj) */ }

func abortWithValidationErrors(c *gin.Context, err error) {
	c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{
		"code":    "VALIDATION_ERROR",
		"message": "Validation failed",
		"errors":  pkg.FormatValidationErrors(err),
	})
}
```

Decode, normalize, then validate. That order lets `" alice@example.com "` pass the `email` rule after trimming. Implement `Normalize()` on a pointer receiver for any DTO with free-text fields.

---

## 📥 Context Helpers (`pkg/handle-dto.go`)

```go
const UserIDKey = "userID" // set by middlewares.RequireAuth

func MustGetBody[T any](c *gin.Context) T      // panics if the route forgot ValidateRequestBody[T]
func GetQuery[T any](c *gin.Context) (T, bool) // value set by ValidateQueryParams[T]
func MustGetUserID(c *gin.Context) string      // only on routes behind RequireAuth
```

`MustGetBody` panics on purpose. A missing middleware is a programming error, `gin.Recovery` turns the panic into a 500, and the bug shows up the first time the route is called.

---

## 🚦 Rate Limiting (`app/middlewares/rate-limit.middleware.go`)

Each preset keeps **one token bucket per client IP** (`c.ClientIP()`), uses `golang.org/x/time/rate`, and evicts IPs idle for 3 minutes:

| Middleware | Rate / burst per IP | Use for |
|---|---|---|
| `RateLimitMiddleware()` | 100/s, burst 100 | Global, on the engine |
| `ShortTermRateLimitMiddleware()` | 10/s, burst 10 | Expensive endpoints (search, exports, LLM calls) |
| `MediumTermRateLimitMiddleware()` | 1/s, burst 5 | Credential endpoints (sign-in, sign-up, password reset, OTP) |

Rejected requests get `429 {"code":"TOO_MANY_REQUESTS","message":"Too many requests"}`.

- Each call to a preset creates a **new** bucket set, so attach it once per group. A group limit is shared by every route in the group.
- Behind a reverse proxy, configure `engine.SetTrustedProxies(...)`, or every client shares the proxy's IP.
- The limiter is in memory per process. When running several replicas, move it to Redis or the gateway.

---

## 🔐 Authentication (`app/middlewares/auth.middleware.go`)

```go
// RequireAuth verifies the Bearer token with the auth module's in-port and stores the user id
// for pkg.MustGetUserID(c). Rejects with 401 through ErrorMiddleware.
func RequireAuth(verifier authin.ITokenVerifier) gin.HandlerFunc {
	return func(c *gin.Context) {
		token, ok := strings.CutPrefix(c.GetHeader("Authorization"), "Bearer ")
		if !ok || token == "" {
			_ = c.Error(exceptions.ErrUnauthorized("Missing bearer token", nil))
			c.Abort()
			return
		}
		userID, err := verifier.VerifyAccessToken(token)
		if err != nil {
			_ = c.Error(err)
			c.Abort()
			return
		}
		c.Set(pkg.UserIDKey, userID)
		c.Next()
	}
}
```

The middleware depends on the `authin.ITokenVerifier` port, never on the JWT library. A protected module's router asks Fx for the verifier and attaches `RequireAuth` to its group.

---

## 🧭 Routers and Presenters

### Router (`internal/<module>.router.go`)

```go
type AuthRouter struct {
	presenter *AuthPresenter
}

func RegisterRoutes(router *gin.Engine, ar *AuthRouter) { // fx.Invoke target
	ar.Register(router)
}

func NewAuthRouter(presenter *AuthPresenter) *AuthRouter {
	return &AuthRouter{presenter: presenter}
}

func (ar *AuthRouter) Register(router *gin.Engine) {
	// Credential endpoints get the strict medium-term limit.
	authGroup := router.Group("api/v1/auth", middlewares.MediumTermRateLimitMiddleware())
	{
		authGroup.POST("/signup", middlewares.ValidateRequestBody[dto.SignUpRequestDto](), ar.presenter.SignUp)
		authGroup.POST("/signin", middlewares.ValidateRequestBody[dto.SignInRequestDto](), ar.presenter.SignIn)
	}
}

// Protected module:
func NewUserRouter(presenter *UserPresenter, verifier authin.ITokenVerifier) *UserRouter { ... }

func (ur *UserRouter) Register(router *gin.Engine) {
	userGroup := router.Group("api/v1/users", middlewares.RequireAuth(ur.verifier))
	{
		userGroup.GET("/me", ur.presenter.GetMe)
	}
}
```

### Presenter (`internal/<module>.presenter.go`)

```go
type AuthPresenter struct {
	uc usecases.IAuthUseCases
}

func (p *AuthPresenter) SignUp(c *gin.Context) {
	req := pkg.MustGetBody[dto.SignUpRequestDto](c)

	response, err := p.uc.SignUp(c.Request.Context(), req)
	if err != nil {
		_ = c.Error(err)
		return
	}
	c.JSON(http.StatusCreated, response)
}
```

Presenter rules:
- Pass `c.Request.Context()` to the use case, never `c` itself.
- Return `201` for creation and `200` otherwise. Return only DTOs, never entities or GORM models.
- No business logic and no direct repository access.
