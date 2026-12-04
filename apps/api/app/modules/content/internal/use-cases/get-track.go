package usecases

import (
	"context"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/dto"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg/exceptions"
)

func (uc *ContentUseCases) GetTrack(ctx context.Context, params dto.TrackParamsDto) (dto.TrackResponseDto, error) {
	track, err := uc.loadTrack(ctx, params.Track)
	if err != nil {
		return dto.TrackResponseDto{}, err
	}
	return dto.NewTrackResponse(*track), nil
}

// loadTrack returns the track or a 404.
func (uc *ContentUseCases) loadTrack(ctx context.Context, slug string) (*entity.Track, error) {
	track, err := uc.repo.GetTrack(ctx, slug)
	if err != nil {
		return nil, err
	}
	if track == nil {
		return nil, exceptions.ErrNotFound("Track not found", nil)
	}
	return track, nil
}

// findSection returns the section of a loaded track (without its body) or a 404.
func findSection(track *entity.Track, slug string) (*entity.Section, error) {
	for i := range track.Sections {
		if track.Sections[i].Slug == slug {
			return &track.Sections[i], nil
		}
	}
	return nil, exceptions.ErrNotFound("Section not found", nil)
}
