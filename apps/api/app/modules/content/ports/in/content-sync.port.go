package in

import "context"

// IContentSync rebuilds the page index from the Markdown. The review module calls it after it
// approves a page, and when its watcher sees a page change on disk.
type IContentSync interface {
	SyncContent(ctx context.Context) error
}
