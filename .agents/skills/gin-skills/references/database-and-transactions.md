# Go / Gin Database & Transactions Reference

GORM setup, context-propagated transactions, repository conventions, and how to test them.

---

## 🗄️ Database Module Provider (`app/modules/database/module.go`)

```go
func NewDatabaseModule() fx.Option {
	return fx.Options(
		fx.Provide(NewGormDB, NewTransaction),
		fx.Invoke(registerLifecycle), // closes sql.DB on shutdown
	)
}

// NewGormDB opens and pings the connection; startup fails if the database is unreachable.
func NewGormDB(cfg *configs.Config, logger zerolog.Logger) (*gorm.DB, error) {
	dsn := fmt.Sprintf(
		"host=%s user=%s password=%s dbname=%s port=%s sslmode=disable TimeZone=UTC",
		cfg.Database.Host, cfg.Database.User, cfg.Database.Password, cfg.Database.DBName, cfg.Database.Port,
	)
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		TranslateError: true, // unique violations become gorm.ErrDuplicatedKey
		Logger: gormlogger.New(log.New(os.Stdout, "\r\n", log.LstdFlags), gormlogger.Config{
			SlowThreshold:             200 * time.Millisecond,
			LogLevel:                  gormlogger.Warn,
			IgnoreRecordNotFoundError: true,                // a miss is a normal result: finders return nil, nil
			ParameterizedQueries:      cfg.IsProduction(),  // keep user data out of production logs
			Colorful:                  !cfg.IsProduction(),
		}),
	})
	if err != nil {
		return nil, fmt.Errorf("connect database: %w", err)
	}
	return db, nil
}
```

- `TranslateError: true` is required: repositories detect unique violations with `errors.Is(err, gorm.ErrDuplicatedKey)`.
- The schema comes from SQL migrations only. Never call `AutoMigrate`.

---

## 🔄 Transaction Helper (`app/modules/database/transaction.go`)

```go
type txContextKey struct{}

type TransactionStruct struct {
	db     *gorm.DB
	logger zerolog.Logger
}

func NewTransaction(db *gorm.DB, logger zerolog.Logger) *TransactionStruct {
	return &TransactionStruct{db: db, logger: logger}
}

// NewNoopTransaction runs callbacks without a database transaction.
// Only for unit tests with in-memory repositories.
func NewNoopTransaction() *TransactionStruct {
	return &TransactionStruct{logger: zerolog.Nop()}
}

// Execute runs fc inside one database transaction: commit when fc returns nil, rollback on error or panic.
// A call made while a transaction is already in ctx joins it instead of opening a new one.
func (ts *TransactionStruct) Execute(ctx context.Context, fc func(ctx context.Context) error) error {
	if ts.db == nil {
		return fc(ctx)
	}
	if tx, ok := ctx.Value(txContextKey{}).(*gorm.DB); ok && tx != nil {
		return fc(ctx)
	}

	tx := ts.db.WithContext(ctx).Begin()
	if err := tx.Error; err != nil {
		return err
	}
	txCtx := context.WithValue(ctx, txContextKey{}, tx)

	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
			panic(r)
		}
	}()

	if err := fc(txCtx); err != nil {
		if rbErr := tx.Rollback().Error; rbErr != nil {
			ts.logger.Error().Err(rbErr).Msg("transaction rollback failed")
		}
		return err
	}
	return tx.Commit().Error
}

// GetDBFromContext returns the transaction stored in ctx, or fallback (bound to ctx) when there is none.
func GetDBFromContext(ctx context.Context, fallback *gorm.DB) *gorm.DB {
	if ctx == nil {
		return fallback
	}
	if tx, ok := ctx.Value(txContextKey{}).(*gorm.DB); ok && tx != nil {
		return tx
	}
	return fallback.WithContext(ctx)
}
```

Behaviour to rely on:
- **Nested calls join.** A use case that wraps its work in `Execute` can call another module's port, which may call `Execute` again; everything commits or rolls back together. A nested `Execute` never opens a savepoint.
- **Outside `Execute`**, `GetDBFromContext` returns the pool bound to `ctx`, so request cancellation still cancels the query and every statement autocommits.
- **Inside the callback, always pass the callback's `txCtx`** to repositories and ports. Passing the outer `ctx` silently writes outside the transaction.

---

## 🎯 Usage in Repositories and Use Cases

### Repositories: `GetDBFromContext`, translate errors, `nil, nil` on miss

```go
func (r *UserRepository) CreateUser(ctx context.Context, user *entity.UserEntity) (*entity.UserEntity, error) {
	model := toModel(user)
	db := database.GetDBFromContext(ctx, r.db)

	if err := db.Create(model).Error; err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return nil, exceptions.ErrConflict("User already exists", err)
		}
		return nil, exceptions.ErrInternalServerError("Failed to create user", err)
	}
	return toEntity(model), nil // DB-generated id and timestamps
}

func (r *UserRepository) findOne(ctx context.Context, query string, arg any) (*entity.UserEntity, error) {
	var model models.User
	if err := database.GetDBFromContext(ctx, r.db).Where(query, arg).First(&model).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil // the use case decides whether "missing" is a 404
		}
		return nil, exceptions.ErrInternalServerError("Failed to load user", err)
	}
	return toEntity(&model), nil
}
```

- Repositories return `*exceptions.AppError` and never raw GORM errors.
- Finders return `(nil, nil)` when no row matches. Turning that into `ErrNotFound`, `ErrUnauthorized` or "create it" is a business decision, so it belongs to the use case.
- Return the entity mapped back from the model after `Create`, so callers see generated ids and timestamps.

### Use cases: wrap every multi-write flow in `Execute`

```go
// app/modules/users/internal/use-cases/create-user.go: user was built with entity.NewUser
func (uc *UserUseCases) CreateUser(ctx context.Context, user *entity.UserEntity) (*entity.UserEntity, error) {
	var created *entity.UserEntity
	err := uc.transaction.Execute(ctx, func(txCtx context.Context) error {
		existing, err := uc.repo.FindByEmail(txCtx, user.Email)
		if err != nil {
			return err
		}
		if existing != nil {
			return exceptions.ErrConflict("Email is already registered", nil)
		}
		created, err = uc.repo.CreateUser(txCtx, user)
		return err
	})
	return created, err
}

// app/modules/auth/internal/use-cases/sign-up.go: the users port joins this transaction
err = uc.transaction.Execute(ctx, func(txCtx context.Context) error {
	user, err = uc.users.CreateUser(txCtx, payload.ToEntity(hash))
	return err
})
```

The pre-check gives a friendly message. The unique index plus `ErrDuplicatedKey → ErrConflict` in the repository still covers the race between two concurrent requests.

---

## 🧪 Testing

**Unit tests (use cases)** use an in-memory repository and `database.NewNoopTransaction()`. No database is needed (`make test`):

```go
func newUseCases() *UserUseCases {
	return NewUserUseCases(newInMemoryUserRepository(), database.NewNoopTransaction(), zerolog.Nop())
}
```

**Integration tests (transactions, repositories)** carry the `//go:build integration` tag and read `DATABASE_URL`. Run them with `make test-db` against a **disposable** database, because they create and drop tables. `app/modules/database/transaction_integration_test.go` covers commit, rollback, nested join, and autocommit outside `Execute`; keep those four passing when touching `transaction.go`.
