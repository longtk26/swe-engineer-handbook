package app

import (
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/database"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review"
	"github.com/longtk26/swe-engineer-handbook/apps/api/configs"
	"go.uber.org/fx"
)

func BuildContainer() *fx.App {
	return fx.New(
		fx.Provide(
			configs.LoadConfig,
			configs.InitLoggerConfig,
			NewGinEngine,
			NewHTTPServer,
		),
		database.NewDatabaseModule(),
		// Invoked before RunHTTPServer, so the index is rebuilt before the port opens.
		content.NewContentModule(),
		// Local review (F10): no routes and no watcher unless REVIEW_ENABLED is on.
		review.NewReviewModule(),
		fx.Invoke(RunHTTPServer),
		fx.NopLogger,
	)
}
