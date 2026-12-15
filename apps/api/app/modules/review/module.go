package review

import (
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/infrastructure/files"
	reviewInternal "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/internal"
	usecases "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/internal/use-cases"
	"go.uber.org/fx"
)

// NewReviewModule is local review (F10): approve pages and comment on them from the website.
// Its routes and watcher exist only when REVIEW_ENABLED is on.
func NewReviewModule() fx.Option {
	return fx.Options(
		fx.Provide(
			reviewInternal.NewReviewRouter,
			reviewInternal.NewReviewPresenter,
			usecases.NewReviewUseCases,
			func(uc *usecases.ReviewUseCases) usecases.IReviewUseCases { return uc },
			files.NewStore,
		),
		fx.Invoke(
			reviewInternal.RegisterRoutes,
			reviewInternal.RegisterWatcher,
		),
	)
}
