package content

import (
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/infrastructure/markdown"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/infrastructure/persistence"
	contentInternal "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/internal"
	usecases "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/internal/use-cases"
	"go.uber.org/fx"
)

func NewContentModule() fx.Option {
	return fx.Options(
		fx.Provide(
			contentInternal.NewContentRouter,
			contentInternal.NewContentPresenter,
			usecases.NewContentUseCases,
			func(uc *usecases.ContentUseCases) usecases.IContentUseCases { return uc },
			persistence.NewContentRepository,
			markdown.NewFileSource,
		),
		fx.Invoke(
			contentInternal.RegisterRoutes,
			contentInternal.RegisterStartupSync,
		),
	)
}
