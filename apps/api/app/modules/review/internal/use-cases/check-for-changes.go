package usecases

import "context"

// CheckForChanges is run by the watcher every few seconds. When a page or diagram changed on disk
// (claude or agy fixed it, or the owner edited it) it rebuilds the index; any change, comments
// included, bumps the version so the website reloads. The first scan only records the files.
func (uc *ReviewUseCases) CheckForChanges(ctx context.Context) error {
	uc.mu.Lock()
	defer uc.mu.Unlock()

	fp, err := uc.files.Fingerprint()
	if err != nil {
		return err
	}
	if uc.seen == nil {
		uc.seen = &fp
		return nil
	}
	if fp == *uc.seen {
		return nil
	}
	contentChanged := fp.Content != uc.seen.Content
	if contentChanged {
		if err := uc.content.SyncContent(ctx); err != nil {
			return err // seen stays old, so the next tick tries again
		}
	}
	uc.seen = &fp
	uc.version.Add(1)
	uc.logger.Debug().Bool("pages", contentChanged).Int64("version", uc.version.Load()).Msg("review: files changed")
	return nil
}
