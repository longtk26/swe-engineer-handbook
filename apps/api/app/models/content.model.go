package models

import "time"

// Heading is stored as JSON inside sections.headings and concepts.headings.
type Heading struct {
	Depth int    `json:"depth"`
	Text  string `json:"text"`
	ID    string `json:"id"`
}

type Track struct {
	Slug        string    `gorm:"primaryKey;type:varchar(64)"`
	Title       string    `gorm:"type:varchar(200);not null"`
	Description string    `gorm:"type:text;not null"`
	RoadmapURL  string    `gorm:"column:roadmap_url;type:varchar(500);not null"`
	Position    int       `gorm:"not null"`
	SyncedAt    time.Time `gorm:"autoCreateTime"`
}

type Section struct {
	TrackSlug   string    `gorm:"primaryKey;type:varchar(64)"`
	Slug        string    `gorm:"primaryKey;type:varchar(128)"`
	Number      string    `gorm:"type:varchar(4);not null"`
	Title       string    `gorm:"type:varchar(200);not null"`
	Description string    `gorm:"type:text;not null"`
	Position    int       `gorm:"not null"`
	HasOverview bool      `gorm:"not null"`
	Body        string    `gorm:"type:text;not null"`
	Headings    []Heading `gorm:"serializer:json;type:jsonb;not null"`
	SourcePath  string    `gorm:"type:varchar(500);not null"`
}

type Concept struct {
	TrackSlug      string     `gorm:"primaryKey;type:varchar(64)"`
	SectionSlug    string     `gorm:"primaryKey;type:varchar(128)"`
	Slug           string     `gorm:"primaryKey;type:varchar(160)"`
	Title          string     `gorm:"type:varchar(300);not null"`
	GroupName      string     `gorm:"type:varchar(200);not null"`
	Covers         []string   `gorm:"serializer:json;type:jsonb;not null"`
	Status         string     `gorm:"type:varchar(32);not null"`
	Position       int        `gorm:"not null"`
	HasPage        bool       `gorm:"not null"`
	Body           string     `gorm:"type:text;not null"`
	Headings       []Heading  `gorm:"serializer:json;type:jsonb;not null"`
	LastReviewed   *time.Time `gorm:"type:date"`
	CoveredLabel   string     `gorm:"type:varchar(300);not null"`
	CoveredTrack   string     `gorm:"type:varchar(64);not null"`
	CoveredSection string     `gorm:"type:varchar(128);not null"`
	CoveredSlug    string     `gorm:"type:varchar(160);not null"`
	SourcePath     string     `gorm:"type:varchar(500);not null"`
}
