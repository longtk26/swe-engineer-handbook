package usecases

import (
	"context"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/dto"
)

// GetVersion returns a number that grows whenever a page or a comment changes, so the website
// knows when to reload.
func (uc *ReviewUseCases) GetVersion(_ context.Context) dto.VersionResponseDto {
	return dto.VersionResponseDto{Version: uc.version.Load()}
}
