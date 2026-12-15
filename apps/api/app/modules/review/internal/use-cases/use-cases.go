package usecases

import (
	"context"
	"errors"
	"io/fs"
	"sync"
	"sync/atomic"
	"time"

	contentin "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/ports/in"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/domain/entity"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/domain/rules"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/dto"
	reviewout "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/ports/out"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg/exceptions"
	"github.com/rs/zerolog"
)

// IReviewUseCases is what the presenter and the watcher depend on.
type IReviewUseCases interface {
	GetVersion(ctx context.Context) dto.VersionResponseDto
	GetPage(ctx context.Context, query dto.PageQueryDto) (dto.PageReviewResponseDto, error)
	ApprovePage(ctx context.Context, body dto.ApproveRequestDto) (dto.ApproveResponseDto, error)
	AddComment(ctx context.Context, body dto.AddCommentRequestDto) (dto.CommentResponseDto, error)
	UpdateComment(ctx context.Context, params dto.CommentParamsDto, body dto.UpdateCommentRequestDto) (dto.CommentResponseDto, error)
	AddMessage(ctx context.Context, params dto.CommentParamsDto, body dto.AddMessageRequestDto) (dto.CommentResponseDto, error)
	DeleteComment(ctx context.Context, params dto.CommentParamsDto, query dto.PageQueryDto) error
	CheckForChanges(ctx context.Context) error
}

var _ IReviewUseCases = (*ReviewUseCases)(nil)

// ReviewUseCases holds every review use case, one per file. Writes and change checks take mu, so
// two requests (or a request and the watcher) never edit the same file at once.
type ReviewUseCases struct {
	files   reviewout.IReviewFiles
	content contentin.IContentSync
	logger  zerolog.Logger
	now     func() time.Time

	mu      sync.Mutex
	version atomic.Int64
	seen    *reviewout.Fingerprint // the files as last seen; nil until the first scan
}

func NewReviewUseCases(files reviewout.IReviewFiles, content contentin.IContentSync, logger zerolog.Logger) *ReviewUseCases {
	uc := &ReviewUseCases{files: files, content: content, logger: logger, now: time.Now}
	uc.version.Store(1)
	return uc
}

// page validates a path and checks the page exists, returning its text.
func (uc *ReviewUseCases) page(p string) (entity.PagePath, string, error) {
	page, err := rules.ParsePagePath(p)
	if err != nil {
		return page, "", exceptions.ErrBadRequest("Not a handbook page: expected concepts/<track>/<section>/<page>.md", err)
	}
	text, err := uc.files.ReadText(page.SourcePath())
	if errors.Is(err, fs.ErrNotExist) {
		return page, "", exceptions.ErrNotFound("Page not found", err)
	}
	if err != nil {
		return page, "", exceptions.ErrInternalServerError("Failed to read the page", err)
	}
	return page, text, nil
}

func (uc *ReviewUseCases) readComments(page entity.PagePath) (entity.CommentFile, error) {
	file, err := uc.files.ReadComments(page)
	if err != nil {
		return file, exceptions.ErrInternalServerError("Failed to read the page's comments", err)
	}
	return file, nil
}

func (uc *ReviewUseCases) writeComments(page entity.PagePath, file entity.CommentFile) error {
	if err := uc.files.WriteComments(page, file); err != nil {
		return exceptions.ErrInternalServerError("Failed to save the comments", err)
	}
	return nil
}

// changed is called with mu held after the API itself wrote files: it bumps the version and
// records the new fingerprint, so the watcher does not count the same change twice.
func (uc *ReviewUseCases) changed() {
	uc.version.Add(1)
	if fp, err := uc.files.Fingerprint(); err == nil {
		uc.seen = &fp
	}
}

func findComment(file entity.CommentFile, id string) int {
	for i, c := range file.Comments {
		if c.ID == id {
			return i
		}
	}
	return -1
}
