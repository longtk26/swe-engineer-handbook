package domain

import (
	"context"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
)

// IContentRepository is implemented in infrastructure/persistence. It holds the page index
// derived from the Markdown; the Markdown files stay the source of truth.
// Finders return (nil, nil) when nothing matches; the use case decides whether that is an error.
type IContentRepository interface {
	// ReplaceAll swaps the whole index for tracks. Run it inside a transaction.
	ReplaceAll(ctx context.Context, tracks []entity.Track) error
	// ListTracks returns every track with sections and concepts, without page bodies.
	ListTracks(ctx context.Context) ([]entity.Track, error)
	// GetTrack returns one track with sections and concepts, without page bodies.
	GetTrack(ctx context.Context, slug string) (*entity.Track, error)
	// GetSection returns one section with its overview body, without concepts.
	GetSection(ctx context.Context, trackSlug, sectionSlug string) (*entity.Section, error)
	// GetConcept returns one concept with its body.
	GetConcept(ctx context.Context, trackSlug, sectionSlug, slug string) (*entity.Concept, error)
}
