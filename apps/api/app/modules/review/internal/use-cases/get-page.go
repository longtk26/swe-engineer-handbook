package usecases

import (
	"context"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/domain/rules"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/dto"
)

// GetPage reads a page's status from its frontmatter (not from the index, which may lag) and its comments.
func (uc *ReviewUseCases) GetPage(_ context.Context, query dto.PageQueryDto) (dto.PageReviewResponseDto, error) {
	page, text, err := uc.page(query.Path)
	if err != nil {
		return dto.PageReviewResponseDto{}, err
	}
	file, err := uc.readComments(page)
	if err != nil {
		return dto.PageReviewResponseDto{}, err
	}
	status := ""
	if !page.IsOverview() {
		status = rules.PageStatus(text)
	}
	return dto.PageReviewResponseDto{
		Path:       page.SourcePath(),
		Status:     status,
		CanApprove: !page.IsOverview() && rules.CanApprove(status),
		Comments:   dto.NewCommentListResponse(file.Comments),
	}, nil
}
