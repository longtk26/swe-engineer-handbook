package out

import "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/domain/entity"

// Fingerprint summarises the files the watcher follows. Content covers README.md and concepts/
// (pages and their diagrams); Reviews covers reviews/. Equal fingerprints mean nothing changed.
type Fingerprint struct {
	Content uint64
	Reviews uint64
}

// IReviewFiles reads and writes the handbook on disk. Every path is relative to the repository
// root and is opened through os.Root, so nothing outside it is reachable. Implemented by
// infrastructure/files.
type IReviewFiles interface {
	// ReadText reads a file; the error wraps fs.ErrNotExist when it is missing.
	ReadText(path string) (string, error)
	// WriteText replaces a file atomically (a temp file in the same folder, then rename).
	WriteText(path, content string) error
	// ReadComments reads a page's comment file; a missing file is an empty list.
	ReadComments(page entity.PagePath) (entity.CommentFile, error)
	// WriteComments saves the comments; with none left it removes the file and empty folders.
	WriteComments(page entity.PagePath, file entity.CommentFile) error
	// Fingerprint walks the followed files.
	Fingerprint() (Fingerprint, error)
}
