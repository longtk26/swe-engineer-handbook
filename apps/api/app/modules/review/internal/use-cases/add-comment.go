package usecases

import (
	"context"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/domain/entity"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/dto"
)

// AddComment saves a comment on highlighted text into the page's reviews/ file.
func (uc *ReviewUseCases) AddComment(_ context.Context, body dto.AddCommentRequestDto) (dto.CommentResponseDto, error) {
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
	comment := entity.NewComment(body.Quote, body.Prefix, body.Suffix, body.Heading, body.Body, uc.now())
	file.Comments = append(file.Comments, comment)
	if err := uc.writeComments(page, file); err != nil {
		return dto.CommentResponseDto{}, err
	}
	uc.changed()
	return dto.NewCommentResponse(comment), nil
}
