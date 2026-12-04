package usecases

import (
	"context"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/dto"
	contentout "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/ports/out"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/database"
	"github.com/rs/zerolog"
)

// IContentUseCases is what the presenter and the startup hook depend on.
type IContentUseCases interface {
	SyncContent(ctx context.Context) error
	ListTracks(ctx context.Context) (dto.TrackListResponseDto, error)
	GetTrack(ctx context.Context, params dto.TrackParamsDto) (dto.TrackResponseDto, error)
	GetSectionPage(ctx context.Context, params dto.SectionParamsDto) (dto.PageResponseDto, error)
	GetConceptPage(ctx context.Context, params dto.ConceptParamsDto) (dto.PageResponseDto, error)
	OpenAsset(ctx context.Context, path string) (*contentout.Asset, error)
}

var _ IContentUseCases = (*ContentUseCases)(nil)

// ContentUseCases holds every content use case, one per file. There is no service layer.
type ContentUseCases struct {
	repo        domain.IContentRepository
	source      contentout.IContentSource
	transaction *database.TransactionStruct
	logger      zerolog.Logger
}

func NewContentUseCases(
	repo domain.IContentRepository,
	source contentout.IContentSource,
	transaction *database.TransactionStruct,
	logger zerolog.Logger,
) *ContentUseCases {
	return &ContentUseCases{repo: repo, source: source, transaction: transaction, logger: logger}
}
