package internal

import (
	"context"

	usecases "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/internal/use-cases"
	"go.uber.org/fx"
)

// RegisterStartupSync rebuilds the page index before the server starts listening,
// so the API never serves an index older than the Markdown in its image.
func RegisterStartupSync(lifecycle fx.Lifecycle, uc usecases.IContentUseCases) {
	lifecycle.Append(fx.Hook{
		OnStart: func(ctx context.Context) error {
			return uc.SyncContent(ctx)
		},
	})
}
