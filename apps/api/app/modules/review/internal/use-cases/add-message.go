package usecases

import (
	"context"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/dto"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg/exceptions"
)

// AddMessage appends a turn to a comment's conversation: a follow-up from the owner (which reopens
// a resolved comment) or an answer from claude or agy.
func (uc *ReviewUseCases) AddMessage(_ context.Context, params dto.CommentParamsDto, body dto.AddMessageRequestDto) (dto.CommentResponseDto, error) {
	uc.mu.Lock()
	defer uc.mu.Unlock()

	page, _, err := uc.page(body.Path)
	if err != nil {
		return dto.CommentResponseDto{}, err
	}
	file, err := uc.readComments(page)
	if err != nil {
		return dto.CommentResponseDto{}, err
	}
	i := findComment(file, params.ID)
	if i < 0 {
		return dto.CommentResponseDto{}, exceptions.ErrNotFound("Comment not found", nil)
	}
	file.Comments[i].AddMessage(body.By, body.Text, uc.now())
	if err := uc.writeComments(page, file); err != nil {
		return dto.CommentResponseDto{}, err
	}
	uc.changed()
	return dto.NewCommentResponse(file.Comments[i]), nil
}
