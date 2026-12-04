package markdown

import (
	"context"
	"io"
	"strings"
	"testing"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
)

func loadFixture(t *testing.T) ([]entity.Track, []string) {
	t.Helper()
	result, err := newFileSourceAt("testdata/handbook").Load(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	return result.Tracks, result.Warnings
}

func TestLoadReadsTracksInReadmeOrder(t *testing.T) {
	tracks, _ := loadFixture(t)
	var slugs []string
	for _, tr := range tracks {
		slugs = append(slugs, tr.Slug)
	}
	if strings.Join(slugs, ",") != "ai,web,devops" {
		t.Fatalf("tracks = %v", slugs)
	}
	ai := tracks[0]
	if ai.Title != "AI Engineer" || ai.Description != "How to build products on top of AI models." || ai.RoadmapURL != "https://roadmap.sh/ai-engineer" {
		t.Errorf("unexpected AI track: %+v", ai)
	}
	if devops := tracks[2]; devops.RoadmapURL != "https://roadmap.sh/devops" || len(devops.Sections) != 0 {
		t.Errorf("a planned track has a roadmap and no sections: %+v", devops)
	}
}

func TestLoadReadsSectionsAndPages(t *testing.T) {
	tracks, warnings := loadFixture(t)
	ai := tracks[0]
	if len(ai.Sections) != 2 {
		t.Fatalf("sections = %+v", ai.Sections)
	}
	intro, prompting := ai.Sections[0], ai.Sections[1]
	if intro.Slug != "01-intro" || !intro.HasOverview || intro.Description != "What the role is" || !strings.Contains(intro.Body, "diagrams/flow.drawio.svg") {
		t.Errorf("unexpected intro section: %+v", intro)
	}
	if prompting.Slug != "02-prompting" || prompting.HasOverview {
		t.Errorf("a section without a folder gets a derived slug and no overview: %+v", prompting)
	}

	page := intro.Concepts[0]
	if page.Slug != "what-is-it" || !page.HasPage || page.Status != entity.StatusApproved {
		t.Errorf("frontmatter status wins over the README: %+v", page)
	}
	if page.LastReviewed == nil || page.LastReviewed.Format("2006-01-02") != "2026-12-01" {
		t.Errorf("last_reviewed = %v", page.LastReviewed)
	}
	if strings.HasPrefix(page.Body, "# What is it") || !strings.HasPrefix(page.Body, "> **TL;DR:**") {
		t.Errorf("body must start after the title: %q", page.Body[:30])
	}
	if len(page.Headings) != 3 || page.Headings[2].ID != "why-it-matters-1" {
		t.Errorf("headings = %+v", page.Headings)
	}
	if got := page.Covers; len(got) != 2 || got[1] != "Roles" {
		t.Errorf("covers = %v", got)
	}

	missing := intro.Concepts[1]
	if missing.HasPage || len(warnings) != 1 || !strings.Contains(warnings[0], "missing.md") {
		t.Errorf("a broken link is a warning, not a page: %+v %v", missing, warnings)
	}

	cot := prompting.Concepts[0]
	if cot.Slug != "chain-of-thought" || cot.Status != entity.StatusNotStarted || cot.HasPage {
		t.Errorf("unexpected not-started concept: %+v", cot)
	}
	if covered := prompting.Concepts[1]; covered.Status != entity.StatusCovered || covered.CoveredIn.Label != "↪ 01 What is it" {
		t.Errorf("unexpected covered row: %+v", covered)
	}
}

func TestOpenAssetStaysInsideConcepts(t *testing.T) {
	s := newFileSourceAt("testdata/handbook")
	asset, err := s.OpenAsset("ai/01-intro/diagrams/flow.drawio.svg")
	if err != nil || asset == nil {
		t.Fatalf("asset = %v, err = %v", asset, err)
	}
	b, _ := io.ReadAll(asset.Content)
	_ = asset.Content.Close()
	if !strings.HasPrefix(string(b), "<svg") {
		t.Errorf("content = %q", b)
	}
	for _, p := range []string{"../secret.md", "ai/../../secret.md", "ai/01-intro/nope.svg", "ai/01-intro"} {
		if asset, err := s.OpenAsset(p); asset != nil || err != nil {
			t.Errorf("OpenAsset(%q) = %v, %v; want nil, nil", p, asset, err)
		}
	}
}
