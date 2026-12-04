# Uber Fx Dependency Injection Reference

How Uber Fx wires the application, and how the HTTP server starts and stops.

---

## 📦 Container Composition (`app/container.go`)

The root container is the composition root. It provides config, logger, and the HTTP server, then registers every module:

```go
// app/container.go
package app

func BuildContainer() *fx.App {
	return fx.New(
		fx.Provide(
			configs.LoadConfig,       // (*Config, error): startup fails on bad config
			configs.InitLoggerConfig, // zerolog.Logger, injected everywhere
			NewGinEngine,
			NewHTTPServer,
		),
		database.NewDatabaseModule(),
		users.NewUserModule(),
		auth.NewAuthModule(),
		fx.Invoke(RunHTTPServer),
		fx.NopLogger,
	)
}
```

- A constructor may return `(T, error)`. Fx aborts startup with that error, which is how the template rejects a missing `JWT_SECRET` or an unreachable database.
- Module order does not matter: Fx resolves the graph by type.
- New feature modules are added here and nowhere else.

---

## 🧩 Feature Module Definition (`app/modules/<module>/module.go`)

Each module exports a constructor returning `fx.Option`:

```go
// app/modules/users/module.go
package users

func NewUserModule() fx.Option {
	return fx.Options(
		fx.Provide(
			usersInternal.NewUserRouter,
			usersInternal.NewUserPresenter,
			usecases.NewUserUseCases,
			// One struct, two views: presenters and other modules (port). No service layer.
			func(uc *usecases.UserUseCases) usecases.IUserUseCases { return uc },
			func(uc *usecases.UserUseCases) usersin.IUserService { return uc },
			persistence.NewUserRepository, // returns domain.IUserRepository
		),
		fx.Invoke(
			usersInternal.RegisterRoutes,
		),
	)
}
```

Binding rules:
- **Constructors return the interface** when there is exactly one implementation: `NewUserRepository(...) domain.IUserRepository`, `jwt.NewJWTTokenProvider(cfg) authout.ITokenProvider`.
- **One concrete struct, several interfaces**: provide the concrete `*UserUseCases` once, then add one small `func(uc *X) I { return uc }` per interface. Fx builds the struct only once.
- Router constructors receive only what they use (`NewUserRouter(presenter, verifier)`). They do not take `*gin.Engine`; `RegisterRoutes(engine, router)` is the invoked function that attaches them.
- Cross-module dependencies go through ports: `users` routes need `authin.ITokenVerifier`, which the `auth` module provides.

---

## ⏱️ Lifecycle Management (`app/app.go`)

```go
// app/app.go
func NewGinEngine(cfg *configs.Config, logger zerolog.Logger) *gin.Engine {
	if cfg.IsProduction() {
		gin.SetMode(gin.ReleaseMode)
	}
	pkg.RegisterJSONTagNames() // validation errors use JSON field names

	engine := gin.New()
	engine.Use(
		gin.Recovery(),
		middlewares.RequestLogger(logger),
		middlewares.ErrorMiddleware(logger),
		middlewares.RateLimitMiddleware(),
	)
	engine.GET("/health", func(c *gin.Context) { c.String(http.StatusOK, "ok") })
	return engine
}

func NewHTTPServer(cfg *configs.Config, engine *gin.Engine) *http.Server {
	return &http.Server{Addr: ":" + cfg.Server.Port, Handler: engine, ReadHeaderTimeout: 10 * time.Second}
}

func RunHTTPServer(lifecycle fx.Lifecycle, server *http.Server, logger zerolog.Logger) {
	lifecycle.Append(fx.Hook{
		OnStart: func(ctx context.Context) error {
			// Bind here so a busy port fails startup instead of failing silently in the goroutine.
			listener, err := net.Listen("tcp", server.Addr)
			if err != nil {
				return err
			}
			go func() {
				if err := server.Serve(listener); err != nil && !errors.Is(err, http.ErrServerClosed) {
					logger.Error().Err(err).Msg("HTTP server stopped unexpectedly")
				}
			}()
			return nil
		},
		OnStop: func(ctx context.Context) error {
			return server.Shutdown(ctx)
		},
	})
}
```

`App.Run()` calls `fxApp.Run()`, which runs every `OnStart` and blocks until SIGINT or SIGTERM. It then runs every `OnStop` in reverse order: the HTTP server shuts down gracefully, then the database module's hook closes the connection pool.

Resources that need cleanup register their own hook in their module (`database.registerLifecycle` closes `sql.DB`).
