package rules

import (
	"reflect"
	"testing"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
)

func TestParseStatus(t *testing.T) {
	cases := map[string]entity.Status{
		"draft":                  entity.StatusDraft,
		"📝 draft":                entity.StatusDraft,
		"⬜ not-started":          entity.StatusNotStarted,
		"🔁 needs-rewrite":        entity.StatusNeedsRewrite,
		"✅ approved":             entity.StatusApproved,
		"↪ Frontend 01 Internet": entity.StatusCovered,
	}
	for in, want := range cases {
		if got, ok := ParseStatus(in); !ok || got != want {
			t.Errorf("ParseStatus(%q) = %q, %v; want %q", in, got, ok, want)
		}
	}
	for _, in := range []string{"", "done", "📝"} {
		if _, ok := ParseStatus(in); ok {
			t.Errorf("ParseStatus(%q) should fail", in)
		}
	}
}

func TestCountProgressSkipsCoveredRows(t *testing.T) {
	got := CountProgress([]entity.Concept{
		{Status: entity.StatusDraft}, {Status: entity.StatusDraft}, {Status: entity.StatusApproved},
		{Status: entity.StatusNotStarted}, {Status: entity.StatusCovered},
	})
	want := entity.Progress{Approved: 1, Draft: 2, NotStarted: 1, Total: 4}
	if got != want {
		t.Fatalf("got %+v, want %+v", got, want)
	}
}

func TestSlugify(t *testing.T) {
	cases := map[string]string{
		"Zero-shot and few-shot prompting": "zero-shot-and-few-shot-prompting",
		"Model Context Protocol (MCP)":     "model-context-protocol-mcp",
		"  CI/CD  ":                        "ci-cd",
		"RAG":                              "rag",
	}
	for in, want := range cases {
		if got := Slugify(in); got != want {
			t.Errorf("Slugify(%q) = %q, want %q", in, got, want)
		}
	}
}

func TestHeadingSluggerMatchesGitHub(t *testing.T) {
	s := NewHeadingSlugger()
	got := []string{s.Slug("Why it matters"), s.Slug("Self-check"), s.Slug("TL;DR & more"), s.Slug("Why it matters"), s.Slug("Why it matters")}
	want := []string{"why-it-matters", "self-check", "tldr--more", "why-it-matters-1", "why-it-matters-2"}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %v, want %v", got, want)
	}
}

func TestExtractHeadingsSkipsCodeAndStripsMarkdown(t *testing.T) {
	body := "## Why it matters\n\n```bash\n## not a heading\n```\n\n### A `code` [link](x.md) heading\n\n#### Too deep\n"
	got := ExtractHeadings(body)
	want := []entity.Heading{
		{Depth: 2, Text: "Why it matters", ID: "why-it-matters"},
		{Depth: 3, Text: "A code link heading", ID: "a-code-link-heading"},
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("got %+v, want %+v", got, want)
	}
}

func TestReadingOrderAndNeighbours(t *testing.T) {
	track := entity.Track{Slug: "ai", Sections: []entity.Section{
		{Slug: "01-a", Title: "A", HasOverview: true, Concepts: []entity.Concept{
			{Slug: "x", Title: "X", HasPage: true}, {Slug: "todo", Title: "Todo"},
		}},
		{Slug: "02-b", Title: "B", Concepts: []entity.Concept{{Slug: "y", Title: "Y", HasPage: true}}},
	}}
	order := ReadingOrder(track)
	if len(order) != 3 {
		t.Fatalf("expected 3 readable pages, got %+v", order)
	}
	prev, next := Neighbours(order, "01-a", "x")
	if prev == nil || prev.Slug != "" || prev.SectionSlug != "01-a" || next == nil || next.Slug != "y" {
		t.Fatalf("unexpected neighbours of x: %+v %+v", prev, next)
	}
	if prev, next := Neighbours(order, "01-a", ""); prev != nil || next.Slug != "x" {
		t.Fatalf("unexpected neighbours of the overview: %+v %+v", prev, next)
	}
	if prev, next := Neighbours(order, "01-a", "todo"); prev != nil || next != nil {
		t.Fatal("a not-started concept has no neighbours")
	}
}

func TestResolveCovered(t *testing.T) {
	tracks := []entity.Track{
		{Slug: "ai", Title: "AI Engineer", Sections: []entity.Section{
			{Slug: "03-prompting", Number: "03", Concepts: []entity.Concept{
				{Slug: "react", Status: entity.StatusCovered, CoveredIn: &entity.CoveredIn{Label: "↪ 11 ReAct"}},
				{Slug: "fc", Status: entity.StatusCovered, CoveredIn: &entity.CoveredIn{Label: "↪ Backend 04 Git"}},
			}},
			{Slug: "11-agents", Number: "11", Concepts: []entity.Concept{
				{Slug: "react-pattern", Title: "ReAct pattern", Covers: []string{"ReAct"}, Status: entity.StatusDraft},
			}},
		}},
		{Slug: "backend", Title: "Backend", Sections: []entity.Section{
			{Slug: "04-version-control", Number: "04", Concepts: []entity.Concept{{Slug: "git", Title: "Git", Status: entity.StatusDraft}}},
		}},
	}
	ResolveCovered(tracks)
	got := tracks[0].Sections[0].Concepts
	if c := got[0].CoveredIn; c.TrackSlug != "ai" || c.SectionSlug != "11-agents" || c.ConceptSlug != "react-pattern" {
		t.Errorf("ReAct resolved to %+v", c)
	}
	if c := got[1].CoveredIn; c.TrackSlug != "backend" || c.SectionSlug != "04-version-control" || c.ConceptSlug != "git" {
		t.Errorf("Git resolved to %+v", c)
	}
}
