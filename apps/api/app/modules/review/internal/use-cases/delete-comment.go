package usecases

import (
	"context"
	"slices"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/dto"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg/exceptions"
)

// DeleteComment removes a comment; the page's reviews/ file goes with its last one.
func (uc *ReviewUseCases) DeleteComment(_ context.Context, params dto.CommentParamsDto, query dto.PageQueryDto) error {
	uc.mu.Lock()
	defer uc.mu.Unlock()

	page, _, err := uc.page(query.Path)
	if err != nil {
		return err
	}
	file, err := uc.readComments(page)
	if err != nil {
		return err
	}
	i := findComment(file, params.ID)
	if i < 0 {
		return exceptions.ErrNotFound("Comment not found", nil)
	}
	file.Comments = slices.Delete(file.Comments, i, i+1)
	if err := uc.writeComments(page, file); err != nil {
		return err
	}
	uc.changed()
	return nil
}
