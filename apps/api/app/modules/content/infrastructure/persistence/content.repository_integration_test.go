//go:build integration

// The repository against a real, migrated database: make test-db
// (DATABASE_URL must point at a disposable database with the migrations applied).
package persistence

import (
	"context"
	"os"
	"testing"
	"time"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/database"
	"github.com/rs/zerolog"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	gormlogger "gorm.io/gorm/logger"
)

func setup(t *testing.T) (*ContentRepository, *database.TransactionStruct) {
	t.Helper()
	url := os.Getenv("DATABASE_URL")
	if url == "" {
		t.Fatal("DATABASE_URL must be set for integration tests")
	}
	db, err := gorm.Open(postgres.Open(url), &gorm.Config{Logger: gormlogger.Discard, TranslateError: true})
	if err != nil {
		t.Fatal(err)
	}
	return &ContentRepository{db: db, logger: zerolog.Nop()}, database.NewTransaction(db, zerolog.Nop())
}

func sampleTracks(title string) []entity.Track {
	reviewed := time.Date(2026, 12, 1, 0, 0, 0, 0, time.UTC)
	return []entity.Track{
		{Slug: "ai", Title: "AI Engineer", Position: 0, Sections: []entity.Section{{
			TrackSlug: "ai", Slug: "01-intro", Number: "01", Title: "Intro", HasOverview: true, Body: "Overview\n",
			Headings: []entity.Heading{{Depth: 2, Text: "Concepts", ID: "concepts"}},
			Concepts: []entity.Concept{
				{TrackSlug: "ai", SectionSlug: "01-intro", Slug: "llms", Title: title, Status: entity.StatusApproved,
					HasPage: true, Body: "Body\n", Covers: []string{"LLM"}, LastReviewed: &reviewed,
					Headings: []entity.Heading{{Depth: 2, Text: "Why", ID: "why"}}},
				{TrackSlug: "ai", SectionSlug: "01-intro", Slug: "again", Title: "Again", Position: 1, Status: entity.StatusCovered,
					CoveredIn: &entity.CoveredIn{Label: "↪ 01 LLMs", TrackSlug: "ai", SectionSlug: "01-intro", ConceptSlug: "llms"}},
			},
		}}},
		{Slug: "devops", Title: "DevOps", Position: 1},
	}
}

func TestReplaceAllThenRead(t *testing.T) {
	repo, tx := setup(t)
	ctx := context.Background()
	for _, title := range []string{"First", "Second"} { // the second run replaces the first
		if err := tx.Execute(ctx, func(txCtx context.Context) error { return repo.ReplaceAll(txCtx, sampleTracks(title)) }); err != nil {
			t.Fatal(err)
		}
	}

	tracks, err := repo.ListTracks(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if len(tracks) != 2 || tracks[0].Slug != "ai" || len(tracks[1].Sections) != 0 {
		t.Fatalf("tracks = %+v", tracks)
	}
	listed := tracks[0].Sections[0].Concepts[0]
	if listed.Title != "Second" || listed.Body != "" {
		t.Fatalf("lists hold the latest index and no bodies: %+v", listed)
	}

	concept, err := repo.GetConcept(ctx, "ai", "01-intro", "llms")
	if err != nil || concept == nil {
		t.Fatalf("concept = %v, err = %v", concept, err)
	}
	if concept.Body != "Body\n" || concept.Covers[0] != "LLM" || concept.Headings[0].ID != "why" ||
		concept.LastReviewed == nil || concept.LastReviewed.Format(time.DateOnly) != "2026-12-01" {
		t.Fatalf("unexpected concept: %+v", concept)
	}
	covered, _ := repo.GetConcept(ctx, "ai", "01-intro", "again")
	if covered.CoveredIn == nil || covered.CoveredIn.ConceptSlug != "llms" {
		t.Fatalf("covered = %+v", covered)
	}
	section, _ := repo.GetSection(ctx, "ai", "01-intro")
	if section == nil || section.Body != "Overview\n" || section.Headings[0].ID != "concepts" {
		t.Fatalf("section = %+v", section)
	}
	if missing, err := repo.GetConcept(ctx, "ai", "01-intro", "nope"); missing != nil || err != nil {
		t.Fatalf("a miss returns nil, nil: %v %v", missing, err)
	}
	if missing, err := repo.GetTrack(ctx, "nope"); missing != nil || err != nil {
		t.Fatalf("a miss returns nil, nil: %v %v", missing, err)
	}
}
