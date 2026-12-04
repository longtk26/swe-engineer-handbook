---
name: gin-skills
description: Comprehensive guide for building Go backend applications using Gin. Covers project bootstrap from template repo branch (feat/go-gin), hexagonal module architecture (domain, ports in/out, infrastructure adapters, one use case per file, no service layer), Uber Fx dependency injection, GORM with context-propagated transactions that join nested calls, Zerolog structured logging, generic validation middlewares (ValidateRequestBody with Normalize, MustGetBody), per-IP rate limiting, JWT auth via RequireAuth and a token-verifier port, AppError exceptions with stable error codes, SQL migrations with golang-migrate, and unit/integration testing.
---

# Go / Gin Backend Development Skill Guide

This skill guides agents when creating, bootstrapping, refactoring, or reviewing backend applications built with **Go** and **Gin** in this project.

---

## ⚡ Project Initialization & Branch Cloning Guide

To start a new Go / Gin backend project without writing boilerplate code from scratch, **always clone the template branch directly**:

```bash
# 1. Clone the dedicated Go Gin branch from template repo
git clone -b feat/go-gin --single-branch https://github.com/longtk26/template-frameworks.git <project_name>

# 2. Enter project directory & initialize fresh git repository
cd <project_name>
rm -rf .git
git init

# 3. Configure environment variables (JWT_SECRET is required, 32+ chars: openssl rand -base64 48)
cp .env.example .env

# 4. Rename the Go module path in go.mod and every import, then tidy
go mod tidy

# 5. Start Postgres, apply SQL migrations, start the server
make db
make mgup     # needs the golang-migrate CLI
make run      # GET http://localhost:8080/health → ok

# 6. Verify
make lint && make test
```

The template ships a working `users` + `auth` (JWT sign-up / sign-in / `GET /api/v1/users/me`) implementation. Use it as the reference when adding modules, and delete what the project does not need.

---

## 🛡️ Mandatory Core Capabilities & Verification Requirements

Every Go / Gin backend created or maintained must verify and ensure the following **6 Core Pillars**:

1. **DTO Validation**:
   - Define DTO structs with `binding` tags (e.g. `binding:"required,email"`) in `app/modules/<module>/dto/`.
   - Routes attach `middlewares.ValidateRequestBody[T]()` or `middlewares.ValidateQueryParams[T]()`. DTOs with free-text fields implement `Normalize()` (trim), which runs before validation.
   - Handlers safely extract validated data via `pkg.MustGetBody[T](c)`.
   - Failures return `400 {"code":"VALIDATION_ERROR","message":"Validation failed","errors":[{"field","message"}]}` with JSON field names. JSON fields are camelCase.
2. **Rate Limiting**:
   - Per-IP token buckets (`golang.org/x/time/rate`): `RateLimitMiddleware()` globally on the engine (100/s), `ShortTermRateLimitMiddleware()` on expensive groups (10/s), `MediumTermRateLimitMiddleware()` on credential groups (1/s, burst 5). Rejections return `429 TOO_MANY_REQUESTS`.
3. **Transaction Handling**:
   - Atomic multi-step writes run inside `transaction.Execute(ctx, func(txCtx context.Context) error { ... })`, passing `txCtx` to every call inside. A nested `Execute` (e.g. through another module's port) joins the outer transaction.
   - Repositories extract the active transaction connection from context using `database.GetDBFromContext(ctx, r.db)`.
   - Unit tests use `database.NewNoopTransaction()`; `make test-db` runs the integration tests against a disposable database.
4. **Database Migrations (SQL)**:
   - Raw SQL migration pairs stored in `migrations/<timestamp>_<name>.up.sql` and `.down.sql`.
   - Created with `make newmg name=<name>`, applied with `make mgup`, rolled back one step with `make mgdown`. Migrations are the only schema source (no `AutoMigrate`).
5. **Centralized Error Handling**:
   - `*exceptions.AppError` built with `ErrBadRequest`, `ErrUnauthorized`, `ErrForbidden`, `ErrNotFound`, `ErrConflict`, `ErrInternalServerError` (wrap the cause).
   - Handlers pass errors to `_ = c.Error(err)` and return; `middlewares.ErrorMiddleware(logger)` writes `{"code","message"}` and logs 5xx causes without leaking them.
6. **Structured Logging**:
   - `zerolog.Logger` built by `configs.InitLoggerConfig(cfg)` (`LOG_LEVEL`, `LOG_FORMAT=console|json`), provided by Fx and injected into use cases and repositories. `middlewares.RequestLogger` logs one line per request. GORM logs only slow queries and errors, with parameters hidden in production.

---

## 🧭 Modular Reference Guides

For deep-dive explanations and code implementations, read the specialized reference documents:

| Topic / Task | Reference Guide | Summary / Focus |
|---|---|---|
| **Architecture & Structure** | [references/architecture-and-structure.md](references/architecture-and-structure.md) | Module directory structure (`domain/`, `infrastructure/`, `internal/`, `ports/`, `dto/`), where conversions live, entity constructors, separation |
| **Uber Fx Dependency Injection** | [references/uber-fx-dependency-injection.md](references/uber-fx-dependency-injection.md) | `BuildContainer()`, `fx.Provide`, `fx.Invoke`, `fx.Lifecycle` startup/shutdown hooks, module options |
| **Database & Transactions** | [references/database-and-transactions.md](references/database-and-transactions.md) | GORM setup, `TransactionStruct.Execute` (joins nested calls), `GetDBFromContext`, repository conventions, unit vs integration tests |
| **Routing & Middlewares** | [references/routing-and-middlewares.md](references/routing-and-middlewares.md) | Middleware order, `ValidateRequestBody[T]()` + `Normalizer`, `MustGetBody[T]()`, per-IP rate limit presets, `RequireAuth`, routers & presenters |
| **Error Handling & DTOs** | [references/error-handling-and-dtos.md](references/error-handling-and-dtos.md) | `AppError` constructors and when to use each, `ErrorMiddleware(logger)`, response shapes, DTO rules, validation messages |
| **Migrations & Scripts** | [references/migrations-and-scripts.md](references/migrations-and-scripts.md) | SQL migrations, migration scripts (`DB_URL` precedence), Makefile targets, `.env` configuration |

---

## ⚡ Core Rules Summary

1. **Clean Layered Module Architecture**:
   - **Domain Entities** (`app/modules/<module>/domain/entity/`): Core business entity structs.
   - **Domain Repository Interface** (`app/modules/<module>/domain/<name>.repository.go`): Interface `I<Name>Repository` defining database contracts with `context.Context`. The `domain/` root holds only repository interfaces; entities and value objects go in `domain/entity/`, pure business rules (domain services) in `domain/rules/` (see `references/architecture-and-structure.md` §9).
   - **Infrastructure** (`app/modules/<module>/infrastructure/<adapter>/`): one sub-package per technology, never loose files. `persistence/<name>.repository.go` is the GORM implementation using `database.GetDBFromContext(ctx, r.db)`; external services get their own folder (`google/`, `payment/`, `mailer/`, `s3/`).
   - **Entity constructors** (`domain/entity/`): `entity.New<Name>(...)` is the only way to build a new entity; it applies the creation rules and defaults.
   - **Conversions, no mapper package**: each conversion lives in the outer layer of the two it connects. Unexported `toModel` / `toEntity` in the repository file; `dto.New<Name>Response(e)` for responses; optionally `func (d <Action>RequestDto) ToEntity(...)` in `dto/`, which must call the entity constructor. The domain never imports models or DTOs.
   - **Use Cases** (`app/modules/<module>/internal/use-cases/`, package `usecases`): **one use case per file** (`create-deck.go`, `update-profile.go`, ...), each a method on the module's single `<Module>UseCases` struct. `use-cases.go` holds the struct, constructor, the `I<Module>UseCases` interface used by presenters, and shared helpers/errors. Orchestrates business transactions using `TransactionStruct.Execute` and repositories.
   - **No separate service layer.** Do not add `<module>.service.go`: business rules live only in use cases. When other modules need this module, the same `<Module>UseCases` struct implements the port interface (see below), so a rule is never written twice.
   - **Presenters / Handlers** (`app/modules/<module>/internal/<name>.presenter.go`): Gin HTTP handlers extracting validated DTOs with `pkg.MustGetBody[DTO](c)` (and `pkg.MustGetUserID(c)` on protected routes), calling the use case with `c.Request.Context()`, and reporting errors via `_ = c.Error(err)`.
   - **Routers** (`app/modules/<module>/internal/<name>.router.go`): `New<Name>Router(presenter, ...)` (no `*gin.Engine` parameter) plus `RegisterRoutes(engine, router)` for `fx.Invoke`. Attaches route groups, rate limit presets, `middlewares.RequireAuth(verifier)`, and validation middlewares (`middlewares.ValidateRequestBody[DTO]()`).
   - **Repositories** return `*exceptions.AppError` (never raw GORM errors), translate `gorm.ErrDuplicatedKey` to `ErrConflict`, and return `(nil, nil)` when a finder matches nothing; the use case decides if that is a 404.
   - **Ports in** (`app/modules/<module>/ports/in/`, package `in`): what the module offers to other modules (e.g. `IUserService` used by `auth`), implemented by `<Module>UseCases` and bound in `module.go` with `func(uc *usecases.UserUseCases) usersin.IUserService { return uc }`.
   - **Ports out** (`app/modules/<module>/ports/out/`, package `out`): external services the module needs (e.g. `IGoogleIdentityProvider`, `IPaymentGateway`), implemented by an adapter in `infrastructure/<adapter>/`. Import ports with module-prefixed aliases (`usersin`, `authout`).
   - **Shared infrastructure modules** (e.g. `database`, `storage`, `llm`): no routes or use cases; their `ports/in` is implemented by the adapter and used by feature modules. See `references/architecture-and-structure.md` §7–9.
2. **Dependency Injection with Uber Fx**:
   - Every module provides a `New<Module>Module() fx.Option` providing all routers, presenters, use cases and repositories (plus port bindings), and invoking route registration.
   - Root container in `app/container.go` bundles all module options.
3. **Database Transactions**:
   - Wrap multi-step mutations inside `transaction.Execute(ctx, func(txCtx context.Context) error { ... })`.
   - Repositories extract the active transaction from context via `database.GetDBFromContext(ctx, r.db)`.
4. **Validation & Middlewares**:
   - Routes bind and validate JSON requests using `middlewares.ValidateRequestBody[T]()`.
   - Presenters read validated structs safely via `pkg.MustGetBody[T](c)` or `pkg.GetQuery[T](c)`.
5. **Central Error Handling**:
   - Return `exceptions.Err*(message, cause)`; clients rely on the `code` field.
   - Handlers emit `_ = c.Error(err)` and return; `ErrorMiddleware(logger)` intercepts errors and writes JSON responses.
6. **Authentication**:
   - Protected groups attach `middlewares.RequireAuth(verifier)`, where `verifier` is the auth module's `authin.ITokenVerifier` port. The JWT library is used only in `auth/infrastructure/jwt`, behind `authout.ITokenProvider`.

---

## 📁 Project File Structure

```text
.
├── cmd/
│   └── main.go                      # Entry point (calls app.NewApp().Run())
│
├── configs/
│   ├── config.go                    # LoadConfig() (*Config, error): env + optional .env
│   ├── types.go                     # Config structs + IsProduction()
│   └── logger.go                    # Zerolog initialization
│
├── app/
│   ├── app.go                       # Gin engine, HTTP server, fx lifecycle hooks
│   ├── container.go                 # Uber Fx container assembly (BuildContainer)
│   ├── middlewares/
│   │   ├── auth.middleware.go       # RequireAuth(authin.ITokenVerifier)
│   │   ├── errors.middleware.go     # ErrorMiddleware(logger): AppError → {"code","message"}
│   │   ├── logger.middleware.go     # RequestLogger(logger)
│   │   ├── rate-limit.middleware.go # Per-IP rate limit presets
│   │   └── validate-input.middleware.go # ValidateRequestBody[T] / ValidateQueryParams[T], Normalizer
│   ├── models/
│   │   └── user.model.go            # Shared GORM table models
│   │
│   └── modules/
│       ├── database/
│       │   ├── module.go            # GORM DB provider
│       │   ├── transaction.go       # TransactionStruct (joins nested calls), NewNoopTransaction, GetDBFromContext
│       │   └── transaction_integration_test.go # //go:build integration
│       │
│       ├── auth/                    # Auth module: same shape as below
│       │   ├── domain/entity/       # AccessToken value object
│       │   ├── dto/                 # sign-up, sign-in, auth-response
│       │   ├── infrastructure/jwt/  # JWT adapter implementing ports/out.ITokenProvider
│       │   ├── ports/in/            # ITokenVerifier (used by RequireAuth)
│       │   ├── ports/out/           # ITokenProvider
│       │   ├── internal/            # router, presenter, use-cases/
│       │   └── module.go
│       │
│       └── <module>/                # Feature module (e.g., users)
│           ├── module.go            # Fx Module definition (Provides & Invokes)
│           ├── dto/                 # Request & Response DTOs
│           ├── domain/
│           │   ├── entity/          # Entities and value objects (plain structs)
│           │   ├── rules/           # Domain services: pure business rules, unit-tested (no I/O)
│           │   └── <module>.repository.go # I<Module>Repository interface (only file at the root)
│           ├── infrastructure/      # One sub-package per adapter, no loose files
│           │   ├── persistence/     # GORM repositories
│           │   └── <service>/       # External service adapters (google/, payment/, s3/, ...)
│           ├── ports/
│           │   ├── in/              # Offered to other modules (implemented by the use cases)
│           │   └── out/             # External services this module needs (implemented by infrastructure)
│           └── internal/            # Module-private components
│               ├── use-cases/       # package usecases: one use case per file
│               │   ├── use-cases.go # <Module>UseCases struct, constructor, interface, shared helpers
│               │   ├── create-<thing>.go
│               │   └── update-<thing>.go
│               ├── <module>.presenter.go
│               └── <module>.router.go
│
├── pkg/
│   ├── exceptions/
│   │   └── exception.go             # AppError & standard error constructors
│   ├── passwords/
│   │   └── passwords.go             # Bcrypt hashing helpers
│   ├── format-validator-error.go    # FieldError, FormatValidationErrors, RegisterJSONTagNames
│   └── handle-dto.go                # MustGetBody[T], GetQuery[T], MustGetUserID, UserIDKey
│
├── migrations/                      # Raw SQL migrations (.up.sql, .down.sql)
├── scripts/                         # Migration runner scripts (DB_URL env wins over .env)
├── docker-compose.yml               # Local Postgres 17 (make db)
├── .env.example                     # Every variable the app reads; .env is gitignored
└── Makefile                         # run, test, test-db, lint, db, newmg, mgup, mgdown, mgupto, mgdownto
```

---

## 🛠️ Step-by-Step: Adding a New Feature Module

When creating a new feature module (e.g. `products`):

1. **Create SQL Migration**:
   - `make newmg name=init_products_table`, then write the `.up.sql` and a `.down.sql` that fully reverses it.
   - Apply with `make mgup`; check the reversal with `make mgdown && make mgup`.
2. **Define GORM Model**:
   - Create `app/models/product.model.go` with `gorm` tags mirroring the migration (no `json` tags).
3. **Define Domain Entity & Repository Interface**:
   - Create `app/modules/products/domain/entity/product.entity.go`.
   - Create `app/modules/products/domain/product.repository.go` with `IProductRepository` interface.
4. **Implement Infrastructure Repository**:
   - Create `app/modules/products/infrastructure/persistence/product.repository.go` (package `persistence`).
   - Extract DB using `database.GetDBFromContext(ctx, r.db)` and convert with unexported `toModel` / `toEntity` in the same file. Translate `gorm.ErrDuplicatedKey` → `ErrConflict`; finders return `(nil, nil)` on a miss.
5. **Create Entity Constructor & DTOs**:
   - Create `app/modules/products/dto/create-product.dto.go` with `binding` tags (every string has a `max`), camelCase `json` tags, and a `Normalize()` method if it has free-text fields.
   - Add `entity.NewProduct(...)` in `domain/entity/product.entity.go` with the creation rules and defaults.
   - Add `dto.NewProductResponse(e)` and, if the request maps cleanly, `func (d CreateProductRequestDto) ToEntity(ownerID string) *entity.ProductEntity` calling `entity.NewProduct`.
6. **Implement Use Cases** (one file per use case):
   - Create `app/modules/products/internal/use-cases/use-cases.go` with the `ProductUseCases` struct (repository, `TransactionStruct`, logger), `NewProductUseCases`, the `IProductUseCases` interface and shared helpers.
   - Add one file per use case, e.g. `use-cases/create-product.go` containing only `func (uc *ProductUseCases) CreateProduct(...)`.
   - Never add a `product.service.go`; if other modules need products, define a port in `ports/in/` and let `ProductUseCases` implement it. External services the module calls get an interface in `ports/out/` and an adapter in `infrastructure/<service>/`.
   - Add `use-cases/use-cases_test.go` with an in-memory repository and `database.NewNoopTransaction()`; pure rules get `domain/rules/*_test.go`.
7. **Create Presenter & Router**:
   - Create `app/modules/products/internal/product.presenter.go` using `pkg.MustGetBody[DTO](c)`.
   - Create `app/modules/products/internal/product.router.go` with `NewProductRouter(presenter, verifier authin.ITokenVerifier)` and `RegisterRoutes(engine, router)`; attach `middlewares.RequireAuth(verifier)` and `middlewares.ValidateRequestBody[DTO]()`.
8. **Assemble Fx Module**:
   - Create `app/modules/products/module.go`:
     ```go
     func NewProductModule() fx.Option {
         return fx.Options(
             fx.Provide(
                 internal.NewProductRouter,
                 internal.NewProductPresenter,
                 usecases.NewProductUseCases,
                 func(uc *usecases.ProductUseCases) usecases.IProductUseCases { return uc },
                 persistence.NewProductRepository, // returns domain.IProductRepository
             ),
             fx.Invoke(internal.RegisterRoutes),
         )
     }
     ```
   - Register `products.NewProductModule()` in `app/container.go`.
9. **Verify**: `make lint && make test`, plus `make test-db` if repositories or transactions changed.

---

## ✅ PR & Review Checklist (6 Pillars Verified)

Before finishing tasks or opening a PR, verify:

- [ ] **Bootstrap**: Project bootstrapped from `feat/go-gin` template branch.
- [ ] **1. DTO Validation**: Routes apply `middlewares.ValidateRequestBody[DTO]()` or `ValidateQueryParams[DTO]()`; handlers use `pkg.MustGetBody[DTO](c)`; every string field has a `max`; JSON is camelCase; new validator tags have a message in `mapValidationMessage`.
- [ ] **2. Rate Limiting**: Global `RateLimitMiddleware()` stays on the engine; credential endpoints use `MediumTermRateLimitMiddleware()`, expensive ones `ShortTermRateLimitMiddleware()`.
- [ ] **3. Transactions**: Multi-step writes run inside `transaction.Execute(...)` and pass `txCtx` to every call; repositories call `database.GetDBFromContext(ctx, r.db)`.
- [ ] **4. Migrations**: Up/down pairs created with `make newmg`; `make mgup && make mgdown && make mgup` works; uniqueness the code relies on is a DB constraint.
- [ ] **5. Error Handling**: Errors built with `exceptions.Err*` and passed to `c.Error(err)` for `ErrorMiddleware(logger)`; repositories never return raw GORM errors; no information leaks (same message for unknown user and wrong password).
- [ ] **6. Logger**: `zerolog.Logger` injected into use cases and repositories; no passwords, tokens or secrets in logs.
- [ ] **Auth**: Protected routes sit behind `middlewares.RequireAuth(verifier)` and read the user with `pkg.MustGetUserID(c)`.
- [ ] **Tests**: Use cases have unit tests (in-memory repo + `NewNoopTransaction`); `make lint && make test` pass.
- [ ] **Uber Fx Integration**: `New<Module>Module()` provided in `app/container.go`.
- [ ] **Conversions**: New entities come only from `entity.New<Name>(...)` (a DTO `ToEntity` must call it); no mapper package; domain imports neither models nor DTOs.
- [ ] **Repository Interfaces**: Interfaces live in `domain/` and accept `context.Context`.
