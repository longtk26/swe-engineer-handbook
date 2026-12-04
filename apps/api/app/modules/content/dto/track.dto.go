package dto

import (
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/rules"
)

type ProgressDto struct {
	Approved     int `json:"approved"`
	Draft        int `json:"draft"`
	NeedsRewrite int `json:"needsRewrite"`
	NotStarted   int `json:"notStarted"`
	Total        int `json:"total"`
}

type TrackSummaryDto struct {
	Slug         string      `json:"slug"`
	Title        string      `json:"title"`
	Description  string      `json:"description"`
	RoadmapURL   string      `json:"roadmapUrl"`
	SectionCount int         `json:"sectionCount"`
	Progress     ProgressDto `json:"progress"`
}

type TrackListResponseDto struct {
	Tracks []TrackSummaryDto `json:"tracks"`
}

// CoveredInDto points a ↪ row at its page; an empty slug means the section overview.
type CoveredInDto struct {
	Label   string `json:"label"`
	Track   string `json:"track,omitempty"`
	Section string `json:"section,omitempty"`
	Slug    string `json:"slug,omitempty"`
}

type ConceptSummaryDto struct {
	Slug      string        `json:"slug"`
	Title     string        `json:"title"`
	Group     string        `json:"group"`
	Covers    []string      `json:"covers"`
	Status    string        `json:"status"`
	HasPage   bool          `json:"hasPage"`
	CoveredIn *CoveredInDto `json:"coveredIn"`
}

type SectionSummaryDto struct {
	Slug        string              `json:"slug"`
	Number      string              `json:"number"`
	Title       string              `json:"title"`
	Description string              `json:"description"`
	HasOverview bool                `json:"hasOverview"`
	Progress    ProgressDto         `json:"progress"`
	Concepts    []ConceptSummaryDto `json:"concepts"`
}

type TrackResponseDto struct {
	TrackSummaryDto
	Sections []SectionSummaryDto `json:"sections"`
}

func NewProgress(p entity.Progress) ProgressDto {
	return ProgressDto{Approved: p.Approved, Draft: p.Draft, NeedsRewrite: p.NeedsRewrite, NotStarted: p.NotStarted, Total: p.Total}
}

func NewTrackSummary(t entity.Track) TrackSummaryDto {
	return TrackSummaryDto{
		Slug: t.Slug, Title: t.Title, Description: t.Description, RoadmapURL: t.RoadmapURL,
		SectionCount: len(t.Sections), Progress: NewProgress(rules.TrackProgress(t)),
	}
}

func NewTrackResponse(t entity.Track) TrackResponseDto {
	sections := make([]SectionSummaryDto, 0, len(t.Sections))
	for _, s := range t.Sections {
		concepts := make([]ConceptSummaryDto, 0, len(s.Concepts))
		for _, c := range s.Concepts {
			concepts = append(concepts, newConceptSummary(c))
		}
		sections = append(sections, SectionSummaryDto{
			Slug: s.Slug, Number: s.Number, Title: s.Title, Description: s.Description,
			HasOverview: s.HasOverview, Progress: NewProgress(rules.CountProgress(s.Concepts)), Concepts: concepts,
		})
	}
	return TrackResponseDto{TrackSummaryDto: NewTrackSummary(t), Sections: sections}
}

func newConceptSummary(c entity.Concept) ConceptSummaryDto {
	summary := ConceptSummaryDto{
		Slug: c.Slug, Title: c.Title, Group: c.Group, Covers: c.Covers, Status: string(c.Status), HasPage: c.HasPage,
	}
	if summary.Covers == nil {
		summary.Covers = []string{}
	}
	if c.CoveredIn != nil {
		summary.CoveredIn = &CoveredInDto{
			Label: c.CoveredIn.Label, Track: c.CoveredIn.TrackSlug, Section: c.CoveredIn.SectionSlug, Slug: c.CoveredIn.ConceptSlug,
		}
	}
	return summary
}
