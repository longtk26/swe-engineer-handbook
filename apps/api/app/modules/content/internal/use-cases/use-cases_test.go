package usecases

import (
	"context"
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/dto"
	contentout "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/ports/out"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/database"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg/exceptions"
	"github.com/rs/zerolog"
)

// inMemoryContentRepository implements domain.IContentRepository without a database.
type inMemoryContentRepository struct {
	tracks []entity.Track
}

func (r *inMemoryContentRepository) ReplaceAll(_ context.Context, tracks []entity.Track) error {
	r.tracks = tracks
	return nil
}

func (r *inMemoryContentRepository) ListTracks(context.Context) ([]entity.Track, error) {
	return r.tracks, nil
}

func (r *inMemoryContentRepository) GetTrack(_ context.Context, slug string) (*entity.Track, error) {
	for i := range r.tracks {
		if r.tracks[i].Slug == slug {
			return &r.tracks[i], nil
		}
	}
	return nil, nil
}

func (r *inMemoryContentRepository) GetSection(ctx context.Context, trackSlug, sectionSlug string) (*entity.Section, error) {
	t, _ := r.GetTrack(ctx, trackSlug)
	if t == nil {
		return nil, nil
	}
	for i := range t.Sections {
		if t.Sections[i].Slug == sectionSlug {
			return &t.Sections[i], nil
		}
	}
	return nil, nil
}

func (r *inMemoryContentRepository) GetConcept(ctx context.Context, trackSlug, sectionSlug, slug string) (*entity.Concept, error) {
	s, _ := r.GetSection(ctx, trackSlug, sectionSlug)
	if s == nil {
		return nil, nil
	}
	for i := range s.Concepts {
		if s.Concepts[i].Slug == slug {
			return &s.Concepts[i], nil
		}
	}
	return nil, nil
}

type fakeSource struct {
	result contentout.LoadResult
	assets map[string]string
}

func (f *fakeSource) Load(context.Context) (contentout.LoadResult, error) { return f.result, nil }

func (f *fakeSource) OpenAsset(p string) (*contentout.Asset, error) {
	content, ok := f.assets[p]
	if !ok {
		return nil, nil
	}
	return &contentout.Asset{Name: p, ModTime: time.Now(), Content: nopCloser{strings.NewReader(content)}}, nil
}

type nopCloser struct{ io.ReadSeeker }

func (nopCloser) Close() error { return nil }

func fixtureTracks() []entity.Track {
	return []entity.Track{{
		Slug: "ai", Title: "AI Engineer", Sections: []entity.Section{
			{TrackSlug: "ai", Slug: "01-intro", Number: "01", Title: "Intro", HasOverview: true, Body: "Overview\n", Concepts: []entity.Concept{
				{TrackSlug: "ai", SectionSlug: "01-intro", Slug: "llms", Title: "LLMs", Status: entity.StatusDraft, HasPage: true, Body: "Body\n"},
				{TrackSlug: "ai", SectionSlug: "01-intro", Slug: "cot", Title: "CoT", Status: entity.StatusNotStarted},
				{TrackSlug: "ai", SectionSlug: "01-intro", Slug: "again", Title: "Again", Status: entity.StatusCovered,
					CoveredIn: &entity.CoveredIn{Label: "↪ 01 LLMs"}},
			}},
		},
	}}
}

func newSyncedUseCases(t *testing.T) *ContentUseCases {
	t.Helper()
	source := &fakeSource{
		result: contentout.LoadResult{Tracks: fixtureTracks()},
		assets: map[string]string{"ai/01-intro/diagrams/flow.svg": "<svg/>"},
	}
	uc := NewContentUseCases(&inMemoryContentRepository{}, source, database.NewNoopTransaction(), zerolog.Nop())
	if err := uc.SyncContent(context.Background()); err != nil {
		t.Fatal(err)
	}
	return uc
}

func assertStatus(t *testing.T, err error, status int) {
	t.Helper()
	var appErr *exceptions.AppError
	if !errors.As(err, &appErr) || appErr.Status != status {
		t.Fatalf("expected AppError with status %d, got %v", status, err)
	}
}

func TestSyncResolvesCoveredRowsAndListCountsPages(t *testing.T) {
	uc := newSyncedUseCases(t)
	list, err := uc.ListTracks(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if got := list.Tracks[0].Progress; got != (dto.ProgressDto{Draft: 1, NotStarted: 1, Total: 2}) {
		t.Fatalf("progress = %+v", got)
	}
	track, err := uc.GetTrack(context.Background(), dto.TrackParamsDto{Track: "ai"})
	if err != nil {
		t.Fatal(err)
	}
	if c := track.Sections[0].Concepts[2].CoveredIn; c == nil || c.Slug != "llms" || c.Section != "01-intro" {
		t.Fatalf("covered row = %+v", c)
	}
}

func TestGetConceptPage(t *testing.T) {
	uc := newSyncedUseCases(t)
	ctx := context.Background()

	page, err := uc.GetConceptPage(ctx, dto.ConceptParamsDto{Track: "ai", Section: "01-intro", Slug: "llms"})
	if err != nil {
		t.Fatal(err)
	}
	if page.Body == nil || *page.Body != "Body\n" || page.Previous == nil || page.Previous.Slug != "" || page.Next != nil {
		t.Fatalf("unexpected page: %+v", page)
	}

	notStarted, err := uc.GetConceptPage(ctx, dto.ConceptParamsDto{Track: "ai", Section: "01-intro", Slug: "cot"})
	if err != nil || notStarted.Body != nil || notStarted.Status != "not-started" {
		t.Fatalf("a not-started concept has no body: %+v, %v", notStarted, err)
	}

	_, err = uc.GetConceptPage(ctx, dto.ConceptParamsDto{Track: "ai", Section: "01-intro", Slug: "again"})
	assertStatus(t, err, http.StatusNotFound)
	_, err = uc.GetConceptPage(ctx, dto.ConceptParamsDto{Track: "ai", Section: "09-nope", Slug: "llms"})
	assertStatus(t, err, http.StatusNotFound)
	_, err = uc.GetConceptPage(ctx, dto.ConceptParamsDto{Track: "nope", Section: "01-intro", Slug: "llms"})
	assertStatus(t, err, http.StatusNotFound)
}

func TestGetSectionPage(t *testing.T) {
	page, err := newSyncedUseCases(t).GetSectionPage(context.Background(), dto.SectionParamsDto{Track: "ai", Section: "01-intro"})
	if err != nil {
		t.Fatal(err)
	}
	if page.Kind != dto.PageKindSection || page.Title != "01 Intro" || page.Body == nil || page.Next == nil || page.Next.Slug != "llms" {
		t.Fatalf("unexpected section page: %+v", page)
	}
}

func TestOpenAsset(t *testing.T) {
	uc := newSyncedUseCases(t)
	ctx := context.Background()
	asset, err := uc.OpenAsset(ctx, "/ai/01-intro/diagrams/flow.svg")
	if err != nil || asset == nil {
		t.Fatalf("asset = %v, err = %v", asset, err)
	}
	for _, p := range []string{"/ai/../secret.svg", "/ai/.hidden/x.svg", "/", "/ai//x.svg"} {
		_, err := uc.OpenAsset(ctx, p)
		assertStatus(t, err, http.StatusBadRequest)
	}
	_, err = uc.OpenAsset(ctx, "/ai/01-intro/tokens.md")
	assertStatus(t, err, http.StatusNotFound)
	_, err = uc.OpenAsset(ctx, "/ai/01-intro/diagrams/none.svg")
	assertStatus(t, err, http.StatusNotFound)
}
