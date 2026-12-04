package entity

import "time"

// Status is a concept's review state. Written pages take it from their frontmatter;
// rows without a page take it from the track README.
type Status string

const (
	StatusApproved     Status = "approved"
	StatusDraft        Status = "draft"
	StatusNeedsRewrite Status = "needs-rewrite"
	StatusNotStarted   Status = "not-started"
	// StatusCovered marks a roadmap topic explained on another page (↪ in the README).
	StatusCovered Status = "covered-elsewhere"
)

// Heading is a ## or ### heading of a page. ID matches the anchor GitHub and rehype-slug generate.
type Heading struct {
	Depth int
	Text  string
	ID    string
}

// CoveredIn points from a ↪ row to the page or section that explains the topic.
// The slugs are empty when the README label could not be resolved.
type CoveredIn struct {
	Label       string
	TrackSlug   string
	SectionSlug string
	ConceptSlug string
}

type Concept struct {
	TrackSlug    string
	SectionSlug  string
	Slug         string
	Title        string
	Group        string
	Covers       []string
	Status       Status
	Position     int
	HasPage      bool
	Body         string
	Headings     []Heading
	LastReviewed *time.Time
	CoveredIn    *CoveredIn
	SourcePath   string
}

type Section struct {
	TrackSlug   string
	Slug        string
	Number      string
	Title       string
	Description string
	Position    int
	HasOverview bool
	Body        string
	Headings    []Heading
	SourcePath  string
	Concepts    []Concept
}

type Track struct {
	Slug        string
	Title       string
	Description string
	RoadmapURL  string
	Position    int
	Sections    []Section
}

// Progress counts pages per status. ↪ rows are not pages and are not counted.
type Progress struct {
	Approved     int
	Draft        int
	NeedsRewrite int
	NotStarted   int
	Total        int
}

// PageRef identifies a readable page. An empty Slug means the section overview.
type PageRef struct {
	TrackSlug   string
	SectionSlug string
	Slug        string
	Title       string
}
