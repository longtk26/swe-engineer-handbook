# Go / Gin Error Handling & DTOs Reference

The `AppError` type, the central error middleware, the response shapes clients can rely on, and how DTOs are written.

---

## 🛑 Application Errors (`pkg/exceptions/exception.go`)

```go
var (
	ErrBadRequest          = func(message string, err error) *AppError { return NewException(http.StatusBadRequest, "BAD_REQUEST", message, err) }
	ErrUnauthorized        = func(message string, err error) *AppError { return NewException(http.StatusUnauthorized, "UNAUTHORIZED", message, err) }
	ErrForbidden           = func(message string, err error) *AppError { return NewException(http.StatusForbidden, "FORBIDDEN", message, err) }
	ErrNotFound            = func(message string, err error) *AppError { return NewException(http.StatusNotFound, "NOT_FOUND", message, err) }
	ErrConflict            = func(message string, err error) *AppError { return NewException(http.StatusConflict, "CONFLICT", message, err) }
	ErrInternalServerError = func(message string, err error) *AppError { return NewException(http.StatusInternalServerError, "INTERNAL_SERVER_ERROR", message, err) }
)

type AppError struct {
	Message string `json:"message"`
	Status  int    `json:"status"`
	Code    string `json:"code"`
	Err     error  `json:"-"` // root cause: logged for 5xx, never sent to the client
}

func (e *AppError) Error() string { return e.Message }
func (e *AppError) Unwrap() error { return e.Err } // errors.Is / errors.As see the cause
```

| Situation | Constructor |
|---|---|
| Input passes validation but breaks a business precondition | `ErrBadRequest` |
| Missing, invalid, or expired token; wrong credentials | `ErrUnauthorized` |
| Authenticated, but not allowed (inactive account, not the owner) | `ErrForbidden` |
| The resource does not exist (decided in the use case) | `ErrNotFound` |
| Unique violation or state conflict | `ErrConflict` |
| Database, network, or other unexpected failure (wrap the cause) | `ErrInternalServerError("Failed to ...", err)` |

Add a new constructor here (e.g. `ErrTooManyRequests`, `ErrUnprocessable`) instead of building `AppError` inline in a use case.

**Do not leak information:** sign-in returns the same `ErrUnauthorized("Invalid email or password")` for an unknown email and for a wrong password.

---

## 🌐 Central Error Middleware (`app/middlewares/errors.middleware.go`)

```go
// ErrorMiddleware converts the last error passed to c.Error(err) into a JSON response:
// { "code": "...", "message": "..." }. 5xx errors are logged with their cause and never leak details.
func ErrorMiddleware(logger zerolog.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Next()

		if len(c.Errors) == 0 {
			return
		}
		err := c.Errors.Last().Err

		var appErr *exceptions.AppError
		if errors.As(err, &appErr) {
			if appErr.Status >= http.StatusInternalServerError {
				logger.Error().Err(appErr.Err).Str("path", c.FullPath()).Msg(appErr.Message)
			}
			c.JSON(appErr.Status, gin.H{"code": appErr.Code, "message": appErr.Message})
			return
		}

		logger.Error().Err(err).Str("path", c.FullPath()).Msg("unhandled error")
		c.JSON(http.StatusInternalServerError, gin.H{"code": "INTERNAL_SERVER_ERROR", "message": "Internal server error"})
	}
}
```

The flow is: the presenter calls `_ = c.Error(err)` and returns, and the middleware writes the response. Middlewares that reject a request (`RequireAuth`) do the same, then call `c.Abort()`.

### Response shapes (the API contract)

```jsonc
// Any AppError
{ "code": "CONFLICT", "message": "Email is already registered" }

// Validation failure (ValidateRequestBody / ValidateQueryParams), 400
{ "code": "VALIDATION_ERROR", "message": "Validation failed",
  "errors": [ { "field": "email", "message": "must be a valid email" } ] }

// Malformed JSON, 400
{ "code": "VALIDATION_ERROR", "message": "Validation failed",
  "errors": [ { "field": "body", "message": "invalid character ..." } ] }

// Rate limited, 429
{ "code": "TOO_MANY_REQUESTS", "message": "Too many requests" }
```

Clients switch on `code`, not on `message`.

---

## 📋 DTOs (`app/modules/<module>/dto/`)

```go
// app/modules/auth/dto/sign-up.dto.go
type SignUpRequestDto struct {
	Email    string `json:"email" binding:"required,email"`
	Username string `json:"username" binding:"required,min=3,max=32"`
	Password string `json:"password" binding:"required,min=8,max=128"`
}

// Normalize runs before validation (see middlewares.ValidateRequestBody).
func (d *SignUpRequestDto) Normalize() {
	d.Email = strings.TrimSpace(d.Email)
	d.Username = strings.TrimSpace(d.Username)
}

// app/modules/auth/dto/auth-response.dto.go
type AuthResponseDto struct {
	AccessToken string `json:"accessToken"`
	TokenType   string `json:"tokenType"`
	ExpiresIn   int64  `json:"expiresIn"` // seconds
}
```

DTO rules:
- JSON field names are **camelCase** (`accessToken`, `isActive`, `createdAt`).
- Every string field has a `max` length. Passwords have `max=128`, because bcrypt ignores bytes past 72 and unbounded input invites DoS.
- Request DTOs only trim. Business normalization (lowercasing an email) is a domain rule in `domain/rules/`, applied by the use case, so it also applies when another module calls the port.
- Response DTOs never include password hashes or internal fields. Entities and GORM models carry no `json` tags.

---

## 🧾 Validation Messages (`pkg/format-validator-error.go`)

```go
type FieldError struct {
	Field   string `json:"field"`
	Message string `json:"message"`
}

// RegisterJSONTagNames makes validation errors report JSON field names ("email") instead of Go names ("Email").
func RegisterJSONTagNames() { /* binding.Validator.Engine().RegisterTagNameFunc(json tag) */ }

func FormatValidationErrors(err error) []FieldError {
	var errors []FieldError
	if ve, ok := err.(validator.ValidationErrors); ok {
		for _, fe := range ve {
			errors = append(errors, FieldError{Field: fe.Field(), Message: mapValidationMessage(fe)})
		}
		return errors
	}
	return append(errors, FieldError{Field: "body", Message: err.Error()}) // malformed JSON
}
```

`mapValidationMessage` covers `required`, `email`, `min`, and `max`. Add a case whenever a DTO uses a new tag (`oneof`, `uuid`, `url`, `gte`, ...), so clients never see `failed on X validation`. `RegisterJSONTagNames()` is called once in `NewGinEngine`.
