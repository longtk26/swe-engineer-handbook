package usecases

import (
	"context"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/domain/rules"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/dto"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg/exceptions"
)

// ApprovePage is the owner approving a draft (F03): the page's frontmatter gets status approved and
// today's date, its row in the track README gets ✅ approved and the progress line is counted again.
// Then the index is rebuilt so the website shows it.
func (uc *ReviewUseCases) ApprovePage(ctx context.Context, body dto.ApproveRequestDto) (dto.ApproveResponseDto, error) {
	uc.mu.Lock()
	defer uc.mu.Unlock()

	page, text, err := uc.page(body.Path)
	if err != nil {
		return dto.ApproveResponseDto{}, err
	}
	if page.IsOverview() {
		return dto.ApproveResponseDto{}, exceptions.ErrConflict("A section overview has no status to approve", nil)
	}
	status := rules.PageStatus(text)
	if !rules.CanApprove(status) {
		return dto.ApproveResponseDto{}, exceptions.ErrConflict("Only a draft or needs-rewrite page can be approved; this one is "+orNone(status), nil)
	}

	readmePath := page.TrackReadmePath()
	readme, err := uc.files.ReadText(readmePath)
	if err != nil {
		return dto.ApproveResponseDto{}, exceptions.ErrInternalServerError("Failed to read the track README", err)
	}
	readme, ok := rules.SetRowStatus(readme, page.TrackHref(), rules.ApprovedCell)
	if !ok {
		return dto.ApproveResponseDto{}, exceptions.ErrConflict("The track README has no row linking to this page", nil)
	}
	readme, _ = rules.UpdateProgressLine(readme)

	approved, err := rules.ApproveFrontmatter(text, uc.now().Format("2006-01-02"))
	if err != nil {
		return dto.ApproveResponseDto{}, exceptions.ErrConflict("The page has no status in its frontmatter", err)
	}
	if err := uc.files.WriteText(page.SourcePath(), approved); err != nil {
		return dto.ApproveResponseDto{}, exceptions.ErrInternalServerError("Failed to save the page", err)
	}
	if err := uc.files.WriteText(readmePath, readme); err != nil {
		return dto.ApproveResponseDto{}, exceptions.ErrInternalServerError("Failed to save the track README", err)
	}
	if err := uc.content.SyncContent(ctx); err != nil {
		return dto.ApproveResponseDto{}, err
	}
	uc.changed()
	uc.logger.Info().Str("page", page.SourcePath()).Msg("page approved")
	return dto.ApproveResponseDto{Status: rules.StatusApproved}, nil
}

func orNone(status string) string {
	if status == "" {
		return "without a status"
	}
	return status
}
