package usecases

import (
	"context"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/dto"
)

func (uc *ContentUseCases) ListTracks(ctx context.Context) (dto.TrackListResponseDto, error) {
	tracks, err := uc.repo.ListTracks(ctx)
	if err != nil {
		return dto.TrackListResponseDto{}, err
	}
	response := dto.TrackListResponseDto{Tracks: make([]dto.TrackSummaryDto, 0, len(tracks))}
	for _, t := range tracks {
		response.Tracks = append(response.Tracks, dto.NewTrackSummary(t))
	}
	return response, nil
}
