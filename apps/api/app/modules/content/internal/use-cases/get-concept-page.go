package usecases

import (
	"context"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/rules"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/dto"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg/exceptions"
)

// GetConceptPage returns a written page, or a not-started concept with no body.
// A ↪ row is not a page of its own: it returns 404.
func (uc *ContentUseCases) GetConceptPage(ctx context.Context, params dto.ConceptParamsDto) (dto.PageResponseDto, error) {
	track, err := uc.loadTrack(ctx, params.Track)
	if err != nil {
		return dto.PageResponseDto{}, err
	}
	section, err := findSection(track, params.Section)
	if err != nil {
		return dto.PageResponseDto{}, err
	}
	concept, err := uc.repo.GetConcept(ctx, params.Track, params.Section, params.Slug)
	if err != nil {
		return dto.PageResponseDto{}, err
	}
	if concept == nil || concept.Status == entity.StatusCovered {
		return dto.PageResponseDto{}, exceptions.ErrNotFound("Page not found", nil)
	}
	previous, next := rules.Neighbours(rules.ReadingOrder(*track), section.Slug, concept.Slug)
	return dto.NewConceptPage(*track, *section, *concept, previous, next), nil
}
