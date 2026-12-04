package dto

import (
	"time"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
)

const (
	PageKindConcept = "concept"
	PageKindSection = "section"
)

type TrackRefDto struct {
	Slug  string `json:"slug"`
	Title string `json:"title"`
}

type SectionRefDto struct {
	Slug   string `json:"slug"`
	Number string `json:"number"`
	Title  string `json:"title"`
}

// PageRefDto links to another page; an empty slug means a section overview.
type PageRefDto struct {
	Track   string `json:"track"`
	Section string `json:"section"`
	Slug    string `json:"slug,omitempty"`
	Title   string `json:"title"`
}

type HeadingDto struct {
	Depth int    `json:"depth"`
	Text  string `json:"text"`
	ID    string `json:"id"`
}

// PageResponseDto is a concept page or a section overview. Body is null for a concept
// that is not written yet, and for a section without an overview page.
type PageResponseDto struct {
	Kind         string        `json:"kind"`
	Track        TrackRefDto   `json:"track"`
	Section      SectionRefDto `json:"section"`
	Slug         string        `json:"slug,omitempty"`
	Title        string        `json:"title"`
	Group        string        `json:"group,omitempty"`
	Status       string        `json:"status,omitempty"`
	LastReviewed *string       `json:"lastReviewed"`
	RoadmapURL   string        `json:"roadmapUrl"`
	Covers       []string      `json:"covers"`
	Body         *string       `json:"body"`
	Headings     []HeadingDto  `json:"headings"`
	Previous     *PageRefDto   `json:"previous"`
	Next         *PageRefDto   `json:"next"`
	SourcePath   string        `json:"sourcePath"`
}

func NewConceptPage(t entity.Track, s entity.Section, c entity.Concept, previous, next *entity.PageRef) PageResponseDto {
	page := newPage(PageKindConcept, t, s, previous, next)
	page.Slug, page.Title, page.Group, page.Status = c.Slug, c.Title, c.Group, string(c.Status)
	page.Covers = c.Covers
	if page.Covers == nil {
		page.Covers = []string{}
	}
	if c.LastReviewed != nil {
		d := c.LastReviewed.Format(time.DateOnly)
		page.LastReviewed = &d
	}
	if c.HasPage {
		body := c.Body
		page.Body = &body
		page.Headings = newHeadings(c.Headings)
		page.SourcePath = c.SourcePath
	}
	return page
}

func NewSectionPage(t entity.Track, s entity.Section, previous, next *entity.PageRef) PageResponseDto {
	page := newPage(PageKindSection, t, s, previous, next)
	page.Title = s.Number + " " + s.Title
	if s.HasOverview {
		body := s.Body
		page.Body = &body
		page.Headings = newHeadings(s.Headings)
		page.SourcePath = s.SourcePath
	}
	return page
}

func newPage(kind string, t entity.Track, s entity.Section, previous, next *entity.PageRef) PageResponseDto {
	return PageResponseDto{
		Kind:       kind,
		Track:      TrackRefDto{Slug: t.Slug, Title: t.Title},
		Section:    SectionRefDto{Slug: s.Slug, Number: s.Number, Title: s.Title},
		RoadmapURL: t.RoadmapURL,
		Covers:     []string{},
		Headings:   []HeadingDto{},
		Previous:   newPageRef(previous),
		Next:       newPageRef(next),
	}
}

func newPageRef(ref *entity.PageRef) *PageRefDto {
	if ref == nil {
		return nil
	}
	return &PageRefDto{Track: ref.TrackSlug, Section: ref.SectionSlug, Slug: ref.Slug, Title: ref.Title}
}

func newHeadings(hs []entity.Heading) []HeadingDto {
	out := make([]HeadingDto, 0, len(hs))
	for _, h := range hs {
		out = append(out, HeadingDto{Depth: h.Depth, Text: h.Text, ID: h.ID})
	}
	return out
}
