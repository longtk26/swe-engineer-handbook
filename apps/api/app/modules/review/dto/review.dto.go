package dto

import (
	"strings"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/domain/entity"
)

// PageQueryDto is ?path=<sourcePath> on GET /review/page and DELETE /review/comments/:id.
type PageQueryDto struct {
	Path string `form:"path" json:"path" binding:"required,max=300"`
}

// CommentParamsDto is the :id of a comment.
type CommentParamsDto struct {
	ID string `uri:"id" json:"id" binding:"required,max=32,alphanum"`
}

// ApproveRequestDto approves one concept page.
type ApproveRequestDto struct {
	Path string `json:"path" binding:"required,max=300"`
}

func (d *ApproveRequestDto) Normalize() { d.Path = strings.TrimSpace(d.Path) }

// AddCommentRequestDto is a comment on highlighted text. Prefix and suffix are kept as sent:
// their spaces help find the quote again.
type AddCommentRequestDto struct {
	Path    string `json:"path" binding:"required,max=300"`
	Quote   string `json:"quote" binding:"required,max=2000"`
	Prefix  string `json:"prefix" binding:"max=200"`
	Suffix  string `json:"suffix" binding:"max=200"`
	Heading string `json:"heading" binding:"max=300"`
	Body    string `json:"body" binding:"required,max=4000"`
}

func (d *AddCommentRequestDto) Normalize() {
	d.Path = strings.TrimSpace(d.Path)
	d.Quote = strings.TrimSpace(d.Quote)
	d.Heading = strings.TrimSpace(d.Heading)
	d.Body = strings.TrimSpace(d.Body)
}

// UpdateCommentRequestDto opens or resolves a comment.
type UpdateCommentRequestDto struct {
	Path   string `json:"path" binding:"required,max=300"`
	Status string `json:"status" binding:"required,oneof=open resolved"`
}

func (d *UpdateCommentRequestDto) Normalize() {
	d.Path = strings.TrimSpace(d.Path)
	d.Status = strings.TrimSpace(d.Status)
}

// AddMessageRequestDto is one more turn in a comment's conversation.
type AddMessageRequestDto struct {
	Path string `json:"path" binding:"required,max=300"`
	By   string `json:"by" binding:"required,oneof=owner claude agy"`
	Text string `json:"text" binding:"required,max=8000"`
}

func (d *AddMessageRequestDto) Normalize() {
	d.Path = strings.TrimSpace(d.Path)
	d.By = strings.TrimSpace(d.By)
	d.Text = strings.TrimSpace(d.Text)
}

type VersionResponseDto struct {
	Version int64 `json:"version"`
}

// PageReviewResponseDto is a page's review state, read fresh from its files.
type PageReviewResponseDto struct {
	Path       string               `json:"path"`
	Status     string               `json:"status"`
	CanApprove bool                 `json:"canApprove"`
	Comments   []CommentResponseDto `json:"comments"`
}

// CommentResponseDto is one comment, with the same fields as in its reviews/ file.
type CommentResponseDto struct {
	ID         string               `json:"id"`
	Quote      string               `json:"quote"`
	Prefix     string               `json:"prefix"`
	Suffix     string               `json:"suffix"`
	Heading    string               `json:"heading"`
	Body       string               `json:"body"`
	Status     string               `json:"status"`
	CreatedAt  string               `json:"createdAt"`
	ResolvedAt string               `json:"resolvedAt"`
	Thread     []MessageResponseDto `json:"thread"`
}

// MessageResponseDto is one turn of a comment's conversation.
type MessageResponseDto struct {
	By   string `json:"by"`
	Text string `json:"text"`
	At   string `json:"at"`
}

func NewCommentResponse(c entity.Comment) CommentResponseDto {
	thread := make([]MessageResponseDto, len(c.Thread))
	for i, m := range c.Thread {
		thread[i] = MessageResponseDto(m)
	}
	return CommentResponseDto{
		ID: c.ID, Quote: c.Quote, Prefix: c.Prefix, Suffix: c.Suffix, Heading: c.Heading, Body: c.Body,
		Status: c.Status, CreatedAt: c.CreatedAt, ResolvedAt: c.ResolvedAt, Thread: thread,
	}
}

func NewCommentListResponse(comments []entity.Comment) []CommentResponseDto {
	out := make([]CommentResponseDto, len(comments))
	for i, c := range comments {
		out[i] = NewCommentResponse(c)
	}
	return out
}

type ApproveResponseDto struct {
	Status string `json:"status"`
}
