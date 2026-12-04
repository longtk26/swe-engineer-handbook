package usecases

import (
	"context"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/rules"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg/exceptions"
)

// SyncContent reads the Markdown and replaces the page index with it in one transaction,
// so readers never see a half-written index.
func (uc *ContentUseCases) SyncContent(ctx context.Context) error {
	result, err := uc.source.Load(ctx)
	if err != nil {
		return exceptions.ErrInternalServerError("Failed to read the handbook", err)
	}
	for _, w := range result.Warnings {
		uc.logger.Warn().Msg(w)
	}
	rules.ResolveCovered(result.Tracks)

	if err := uc.transaction.Execute(ctx, func(txCtx context.Context) error {
		return uc.repo.ReplaceAll(txCtx, result.Tracks)
	}); err != nil {
		return err
	}

	pages, sections := 0, 0
	for _, t := range result.Tracks {
		sections += len(t.Sections)
		pages += rules.TrackProgress(t).Total
	}
	uc.logger.Info().Int("tracks", len(result.Tracks)).Int("sections", sections).Int("pages", pages).
		Int("warnings", len(result.Warnings)).Msg("content index rebuilt")
	return nil
}
