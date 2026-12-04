# Go / Gin Architecture & Layering Reference

This guide details the Clean / Layered module architecture and boundary separation used in Go / Gin backend applications.

---

## 🏗️ Layer Interaction Diagram

```text
HTTP Request (Client)
       │
       ▼
┌────────────────────────────────────────────────────────┐
│ Router (`internal/<module>.router.go`)                 │
│ - Defines route endpoints                              │
│ - Attaches ValidateRequestBody[DTO]() middleware       │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│ Presenter (`internal/<module>.presenter.go`)           │
│ - Reads validated payload via pkg.MustGetBody[DTO](c)  │
│ - Calls Use Case                                       │
│ - Emits errors with c.Error(err)                       │
│ - Returns JSON response on success                     │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│ Use Cases (`internal/use-cases/<use-case>.go`)         │
│ - Executes business operations                         │
│ - Wraps mutations in Transaction.Execute(...)          │
│ - Builds new entities with entity.New<X>(...)          │
│ - Calls Repository interfaces (domain.IUserRepository) │
└──────────────┬──────────────────────────┬──────────────┘
               │                          │
               ▼                          ▼
┌───────────────────────────┐ ┌───────────────────────────┐
│ Domain Entities           │ │ Domain Repositories       │
│ (`domain/entity/`)        │ │ (`domain/<name>.repo.go`) │
│ - Pure business structs   │ │ - Context-aware interface │
└───────────────────────────┘ └─────────────┬─────────────┘
                                            │
                                            ▼
┌────────────────────────────────────────────────────────┐
│ Infrastructure (`infrastructure/persistence/...`)      │
│ - Implements IRepository interface                     │
│ - Resolves GORM DB via database.GetDBFromContext(ctx)  │
│ - Maps between GORM Models (app/models) and Entities   │
└────────────────────────────────────────────────────────┘
```

---

## 📦 Layer Implementations

### 1. Domain Entity (`app/modules/<module>/domain/entity/`)
Plain struct: no `gorm` or `json` tags. The first two lines name the entities and value objects in the file.

```go
// app/modules/users/domain/entity/user.entity.go
// Entities: UserEntity.
// Value objects: none.

package entity

type UserEntity struct {
	ID        string
	Username  string
	Email     string
	Password  string // bcrypt hash, never the raw password
	IsActive  bool
	CreatedAt time.Time
	UpdatedAt time.Time
}

// NewUser is the only way to create a user: it applies the creation rules
// (normalized email and username, active by default). ID and timestamps come from the database.
func NewUser(username, email, passwordHash string) *UserEntity {
	return &UserEntity{
		Username: rules.NormalizeUsername(username),
		Email:    rules.NormalizeEmail(email),
		Password: passwordHash,
		IsActive: true,
	}
}
```

### 2. GORM Table Model (`app/models/`)
Persistence only: `gorm` tags that mirror the SQL migration, and no `json` tags (models never reach the client).

```go
// app/models/user.model.go
type User struct {
	ID        string    `gorm:"primaryKey;type:uuid;default:gen_random_uuid()"`
	Username  string    `gorm:"type:varchar(32);uniqueIndex;not null"`
	Email     string    `gorm:"type:varchar(255);uniqueIndex;not null"`
	Password  string    `gorm:"type:varchar(255);not null"`
	IsActive  bool      `gorm:"default:true;not null"`
	CreatedAt time.Time `gorm:"autoCreateTime"`
	UpdatedAt time.Time `gorm:"autoUpdateTime"`
}
```

### 3. Domain Repository Interface (`app/modules/<module>/domain/`)

```go
// app/modules/users/domain/user.repository.go
package domain

// IUserRepository is implemented in infrastructure/persistence.
// Finders return (nil, nil) when nothing matches; the use case decides whether that is an error.
type IUserRepository interface {
	CreateUser(ctx context.Context, user *entity.UserEntity) (*entity.UserEntity, error)
	GetUserByID(ctx context.Context, id string) (*entity.UserEntity, error)
	FindByEmail(ctx context.Context, email string) (*entity.UserEntity, error)
}
```

### 4. Infrastructure Repository (`app/modules/<module>/infrastructure/persistence/`)

Each adapter technology has its own sub-package under `infrastructure/`: `persistence/` (GORM repositories),
`jwt/` (token provider in the auth module), and one folder per external service (`google/`, `payment/`, `mailer/`, `s3/`, …).
Never put files directly in `infrastructure/`.

```go
// app/modules/users/infrastructure/persistence/user.repository.go
package persistence

var _ domain.IUserRepository = &UserRepository{}

type UserRepository struct {
	db     *gorm.DB
	logger zerolog.Logger
}

func NewUserRepository(db *gorm.DB, logger zerolog.Logger) domain.IUserRepository {
	return &UserRepository{db: db, logger: logger}
}

func (r *UserRepository) CreateUser(ctx context.Context, user *entity.UserEntity) (*entity.UserEntity, error) {
	model := toModel(user)
	db := database.GetDBFromContext(ctx, r.db)

	if err := db.Create(model).Error; err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return nil, exceptions.ErrConflict("User already exists", err)
		}
		return nil, exceptions.ErrInternalServerError("Failed to create user", err)
	}
	return toEntity(model), nil
}

func (r *UserRepository) GetUserByID(ctx context.Context, id string) (*entity.UserEntity, error) {
	return r.findOne(ctx, "id = ?", id) // (nil, nil) when missing; see database-and-transactions.md
}

// Private to the adapter: nothing outside persistence knows the GORM model exists.
func toModel(e *entity.UserEntity) *models.User { ... }
func toEntity(m *models.User) *entity.UserEntity { ... } // copies id + timestamps
```

### 5. Conversions (no mapper package)

There is no mapper package and nothing is injected for conversions. Each conversion lives in the **outer** layer of the two it connects, because outer layers may import inner ones and the domain imports neither models nor DTOs:

| Conversion | Where | Form |
|---|---|---|
| Request → **new** entity | `domain/entity/` | Constructor `entity.NewUser(...)`: the only code that builds a new entity, so its defaults and rules hold for every caller (HTTP, other modules via ports, CLI, tests). |
| Request DTO → new entity (optional) | `dto/` | `func (d SignUpRequestDto) ToEntity(passwordHash string) *userentity.UserEntity { return userentity.NewUser(d.Username, d.Email, passwordHash) }`. Always delegates to the constructor; never fills fields itself. Extra inputs the DTO lacks (hash, owner id from the token, path ids) are parameters. |
| Entity ↔ GORM model | `infrastructure/persistence/<name>.repository.go` | Unexported `toModel` / `toEntity` functions in the repository file. |
| Entity → response DTO | `dto/` | `dto.NewUserResponse(e)`; never copies secrets (password hash). |

```go
// app/modules/auth/internal/use-cases/sign-up.go
user, err = uc.users.CreateUser(txCtx, payload.ToEntity(hash))

// app/modules/users/internal/use-cases/get-me.go
return dto.NewUserResponse(user), nil
```

Never add `entity.ToModel()` or `entity.ToResponse()`: that makes the domain import GORM models or DTOs.

### 6. Use Cases (`app/modules/<module>/internal/use-cases/`, package `usecases`)
One use case per file, all methods on the module's single `<Module>UseCases` struct:

```text
internal/use-cases/
├── use-cases.go           # UserUseCases struct, NewUserUseCases, IUserUseCases, compile-time checks
├── create-user.go         # func (uc *UserUseCases) CreateUser(...)   (also part of the usersin port)
├── find-by-email.go       # func (uc *UserUseCases) FindByEmail(...)  (also part of the usersin port)
├── get-me.go              # func (uc *UserUseCases) GetMe(...)
└── use-cases_test.go      # in-memory repository + database.NewNoopTransaction()
```

```go
// use-cases.go
type IUserUseCases interface { // what the presenter depends on
	GetMe(ctx context.Context, userID string) (dto.UserResponseDto, error)
}

var (
	_ IUserUseCases        = (*UserUseCases)(nil)
	_ usersin.IUserService = (*UserUseCases)(nil)
)

type UserUseCases struct {
	repo        domain.IUserRepository
	transaction *database.TransactionStruct
	logger      zerolog.Logger
}
```

There is **no service layer** (`<module>.service.go`). Business rules exist in exactly one place.

### 7. Ports: `ports/in` and `ports/out`

A module's interfaces to the outside world are split by direction. Repository interfaces stay in `domain/`.

| Folder | Package | Contains | Implemented by |
|---|---|---|---|
| `ports/in/` | `in` | What this module **offers** to other modules (e.g. `IUserService`, `IOrderService`) | the module's `<Module>UseCases` (or the adapter, for shared infrastructure modules, §8) |
| `ports/out/` | `out` | External services this module **needs** (e.g. `IGoogleIdentityProvider`, `IPaymentGateway`, `IMailer`), plus the errors that are part of that contract | an adapter in `infrastructure/<adapter>/` |

Data structs exchanged through a port (`ChargeRequest`, `EmailMessage`, …) are value objects and live in `domain/entity/`;
the port files hold only interfaces and contract errors.

Import ports with a module-prefixed alias, so the direction is visible and `in`/`out` never clash with variables:

```go
import (
	usersin "github.com/longtk26/template-frameworks.git/app/modules/users/ports/in" // offered by users
	authout "github.com/longtk26/template-frameworks.git/app/modules/auth/ports/out" // needed by auth
)
```

`module.go` binds an in-port to the use cases: `func(uc *usecases.UserUseCases) usersin.IUserService { return uc }`,
and provides out-port adapters directly: `google.NewGoogleIdentityProvider` returns `authout.IGoogleIdentityProvider`.

```go
// app/modules/users/ports/in/user-service.port.go
package in

// IUserService is what the users module offers to other modules (used by auth).
// Implemented by usecases.UserUseCases.
type IUserService interface {
	CreateUser(ctx context.Context, user *entity.UserEntity) (*entity.UserEntity, error)
	FindByEmail(ctx context.Context, email string) (*entity.UserEntity, error)
}

// app/modules/auth/ports/in/token-verifier.port.go: used by middlewares.RequireAuth
type ITokenVerifier interface {
	VerifyAccessToken(token string) (string, error) // user id, or an Unauthorized AppError
}

// app/modules/auth/ports/out/token-provider.port.go: implemented by auth/infrastructure/jwt
type ITokenProvider interface {
	Issue(userID string) (*entity.AccessToken, error)
	Verify(token string) (string, error)
}
```

A `ports/out/` folder with no interfaces yet keeps a `doc.go` that says so, so the shape is the same in every module.

### 8. Shared infrastructure modules (`database`, `storage`, `llm`)

Technical capabilities used by several feature modules are modules of their own, with no routes and no use cases,
e.g. `storage` (S3: `storage/ports/in.IObjectStorage`) or `llm` (language-model clients: `llm/ports/in.IJSONModel`).
Their in-port is implemented by the adapter itself. Feature modules depend on those in-ports, never on another
module's infrastructure. Feature-specific details (prompts, schemas, file layouts) stay in the feature module's own
adapter (`<module>/infrastructure/<adapter>/`), which calls the shared in-port.

### 9. The `domain/` folder

```text
domain/
├── entity/                 # entities AND value objects (package entity)
├── rules/                  # domain services: pure business rules (package rules)
└── <module>.repository.go  # repository interfaces (+ their query shapes); nothing else at the root
```

- **`entity/`**: plain structs, no database tags.
  - **Entities** have an identity (an ID): `User`, `Order`, `Product`.
  - **Value objects** are defined only by their values: `Money`, `Address`, `DateRange`, `OrderLine`.
  - They live together; each file starts with a two-line comment naming which types are entities and which are value objects.
  - Enumerations of entity fields (`OrderStatusPaid`) and the data sent through `ports/out` (`ChargeRequest`) are value objects too.
- **`rules/`**: domain services, i.e. business rules with no I/O.
  - Examples: price and discount calculation, a scheduling algorithm, input normalisation, eligibility checks, scoring.
  - Stateless functions, or small structs built once from config (e.g. `rules.NewScheduler(cfg)`).
  - Unit-tested with plain inputs (`rules/*_test.go`), no database and no mocks.
  - Not an application "service layer": that role belongs to the use cases. Never name these files `*.service.go`.
- **Root**: only `<module>.repository.go`.

**Use case or rule?**
- A **use case** (`internal/use-cases/`) is the flow of one user action: load, check ownership and limits, call ports, save in a transaction, return the response or error.
- A **rule** (`domain/rules/`) answers what is true or allowed given some data.

Put code in `rules/` when:
- it needs no database, API, config loader or logger;
- a domain expert would recognise it as a rule;
- it would be the same in a CLI or another front end;
- more than one use case needs it.

Warning signs:
- a `domain/` file importing `gorm`, `net/http`, `configs` or a logger;
- a use case containing a long calculation (a rule hiding in the flow);
- the same `if` written in two use cases.

If another module needs the same rule, extract it into `pkg/<name>` as a pure library. Do not make it a module.

**Not in `domain/`:**
- interfaces to external services (`ports/out`);
- HTTP or SDK code (`infrastructure/<adapter>/`).
