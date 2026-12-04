package usecases

import (
	"context"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/rules"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/dto"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg/exceptions"
)

func (uc *ContentUseCases) GetSectionPage(ctx context.Context, params dto.SectionParamsDto) (dto.PageResponseDto, error) {
	track, err := uc.loadTrack(ctx, params.Track)
	if err != nil {
		return dto.PageResponseDto{}, err
	}
	if _, err := findSection(track, params.Section); err != nil {
		return dto.PageResponseDto{}, err
	}
	section, err := uc.repo.GetSection(ctx, params.Track, params.Section)
	if err != nil {
		return dto.PageResponseDto{}, err
	}
	if section == nil {
		return dto.PageResponseDto{}, exceptions.ErrNotFound("Section not found", nil)
	}
	previous, next := rules.Neighbours(rules.ReadingOrder(*track), section.Slug, "")
	return dto.NewSectionPage(*track, *section, previous, next), nil
}
