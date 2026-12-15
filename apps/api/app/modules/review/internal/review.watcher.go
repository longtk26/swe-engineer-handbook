package internal

import (
	"context"
	"sync"
	"time"

	usecases "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/internal/use-cases"
	"github.com/longtk26/swe-engineer-handbook/apps/api/configs"
	"github.com/rs/zerolog"
	"go.uber.org/fx"
)

// watchEvery is how often the watcher looks for pages and comments changed on disk.
const watchEvery = 2 * time.Second

// RegisterWatcher starts, in review mode only, a loop that notices files changed outside the API
// (a page fixed by claude or agy, a comment they resolved) and reloads them. It stops with the app.
func RegisterWatcher(lifecycle fx.Lifecycle, cfg *configs.Config, uc usecases.IReviewUseCases, logger zerolog.Logger) {
	if !cfg.Review.Enabled {
		return
	}
	ctx, cancel := context.WithCancel(context.Background())
	var wg sync.WaitGroup
	lifecycle.Append(fx.Hook{
		OnStart: func(context.Context) error {
			if err := uc.CheckForChanges(ctx); err != nil { // the first scan records the files
				logger.Warn().Err(err).Msg("review watcher: first scan failed")
			}
			wg.Go(func() {
				ticker := time.NewTicker(watchEvery)
				defer ticker.Stop()
				for {
					select {
					case <-ctx.Done():
						return
					case <-ticker.C:
						if err := uc.CheckForChanges(ctx); err != nil && ctx.Err() == nil {
							logger.Warn().Err(err).Msg("review watcher: reload failed")
						}
					}
				}
			})
			return nil
		},
		OnStop: func(context.Context) error {
			cancel()
			wg.Wait()
			return nil
		},
	})
}
