package out

import (
	"context"
	"io"
	"time"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
)

// LoadResult is the handbook read from its Markdown files. Warnings name pages that were
// skipped or partly read (bad frontmatter, missing file) without failing the whole load.
type LoadResult struct {
	Tracks   []entity.Track
	Warnings []string
}

// Asset is an open file next to a page, such as a diagram. The caller closes Content.
type Asset struct {
	Name    string
	ModTime time.Time
	Content io.ReadSeekCloser
}

// IContentSource reads the handbook. Implemented by infrastructure/markdown.
type IContentSource interface {
	Load(ctx context.Context) (LoadResult, error)
	// OpenAsset opens a file under concepts/ by its slash-separated path. It returns (nil, nil)
	// when the file does not exist, and never opens a file outside concepts/.
	OpenAsset(path string) (*Asset, error)
}
