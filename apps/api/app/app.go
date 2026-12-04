package app

import (
	"context"
	"errors"
	"net"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/middlewares"
	"github.com/longtk26/swe-engineer-handbook/apps/api/configs"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg"
	"github.com/rs/zerolog"
	"go.uber.org/fx"
)

type App struct {
	fxApp *fx.App
}

func NewApp() *App {
	return &App{fxApp: BuildContainer()}
}

// Run starts every fx lifecycle hook and blocks until SIGINT / SIGTERM, then shuts down gracefully.
func (a *App) Run() {
	a.fxApp.Run()
}

func NewGinEngine(cfg *configs.Config, logger zerolog.Logger) *gin.Engine {
	if cfg.IsProduction() {
		gin.SetMode(gin.ReleaseMode)
	}
	pkg.RegisterJSONTagNames()
	pkg.RegisterValidators()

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
	return &http.Server{
		Addr:              ":" + cfg.Server.Port,
		Handler:           engine,
		ReadHeaderTimeout: 10 * time.Second,
	}
}

func RunHTTPServer(lifecycle fx.Lifecycle, server *http.Server, logger zerolog.Logger) {
	lifecycle.Append(fx.Hook{
		OnStart: func(ctx context.Context) error {
			// Bind here so a busy port fails startup instead of failing silently in the goroutine.
			listener, err := net.Listen("tcp", server.Addr)
			if err != nil {
				return err
			}
			logger.Info().Str("addr", server.Addr).Msg("HTTP server listening")
			go func() {
				if err := server.Serve(listener); err != nil && !errors.Is(err, http.ErrServerClosed) {
					logger.Error().Err(err).Msg("HTTP server stopped unexpectedly")
				}
			}()
			return nil
		},
		OnStop: func(ctx context.Context) error {
			logger.Info().Msg("shutting down HTTP server")
			return server.Shutdown(ctx)
		},
	})
}
