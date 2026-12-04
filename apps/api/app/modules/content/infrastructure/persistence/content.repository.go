package persistence

import (
	"context"
	"errors"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/models"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/database"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg/exceptions"
	"github.com/rs/zerolog"
	"gorm.io/gorm"
)

var _ domain.IContentRepository = &ContentRepository{}

// summaryColumns leaves out page bodies, which list endpoints never return.
var (
	sectionSummaryColumns = []string{"track_slug", "slug", "number", "title", "description", "position", "has_overview", "source_path"}
	conceptSummaryColumns = []string{
		"track_slug", "section_slug", "slug", "title", "group_name", "covers", "status", "position", "has_page",
		"last_reviewed", "covered_label", "covered_track", "covered_section", "covered_slug", "source_path",
	}
)

type ContentRepository struct {
	db     *gorm.DB
	logger zerolog.Logger
}

func NewContentRepository(db *gorm.DB, logger zerolog.Logger) domain.IContentRepository {
	return &ContentRepository{db: db, logger: logger}
}

func (r *ContentRepository) ReplaceAll(ctx context.Context, tracks []entity.Track) error {
	db := database.GetDBFromContext(ctx, r.db)

	// Two instances starting together must not interleave their rebuilds.
	if err := db.Exec("SELECT pg_advisory_xact_lock(hashtext('handbook-content-sync'))").Error; err != nil {
		return exceptions.ErrInternalServerError("Failed to lock the content index", err)
	}
	if err := db.Exec("DELETE FROM tracks").Error; err != nil { // sections and concepts cascade
		return exceptions.ErrInternalServerError("Failed to clear the content index", err)
	}

	var trackRows []models.Track
	var sectionRows []models.Section
	var conceptRows []models.Concept
	for _, t := range tracks {
		trackRows = append(trackRows, toTrackModel(t))
		for _, s := range t.Sections {
			sectionRows = append(sectionRows, toSectionModel(s))
			for _, c := range s.Concepts {
				conceptRows = append(conceptRows, toConceptModel(c))
			}
		}
	}
	for _, rows := range []any{&trackRows, &sectionRows, &conceptRows} {
		if err := db.CreateInBatches(rows, 200).Error; err != nil && !errors.Is(err, gorm.ErrEmptySlice) {
			return exceptions.ErrInternalServerError("Failed to write the content index", err)
		}
	}
	return nil
}

func (r *ContentRepository) ListTracks(ctx context.Context) ([]entity.Track, error) {
	db := database.GetDBFromContext(ctx, r.db)
	var trackRows []models.Track
	if err := db.Order("position").Find(&trackRows).Error; err != nil {
		return nil, exceptions.ErrInternalServerError("Failed to load tracks", err)
	}
	var sectionRows []models.Section
	if err := db.Select(sectionSummaryColumns).Order("track_slug, position").Find(&sectionRows).Error; err != nil {
		return nil, exceptions.ErrInternalServerError("Failed to load sections", err)
	}
	var conceptRows []models.Concept
	if err := db.Select(conceptSummaryColumns).Order("track_slug, section_slug, position").Find(&conceptRows).Error; err != nil {
		return nil, exceptions.ErrInternalServerError("Failed to load concepts", err)
	}
	return assemble(trackRows, sectionRows, conceptRows), nil
}

func (r *ContentRepository) GetTrack(ctx context.Context, slug string) (*entity.Track, error) {
	db := database.GetDBFromContext(ctx, r.db)
	var trackRow models.Track
	if err := db.Where("slug = ?", slug).First(&trackRow).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, exceptions.ErrInternalServerError("Failed to load track", err)
	}
	var sectionRows []models.Section
	if err := db.Select(sectionSummaryColumns).Where("track_slug = ?", slug).Order("position").Find(&sectionRows).Error; err != nil {
		return nil, exceptions.ErrInternalServerError("Failed to load sections", err)
	}
	var conceptRows []models.Concept
	if err := db.Select(conceptSummaryColumns).Where("track_slug = ?", slug).Order("section_slug, position").Find(&conceptRows).Error; err != nil {
		return nil, exceptions.ErrInternalServerError("Failed to load concepts", err)
	}
	tracks := assemble([]models.Track{trackRow}, sectionRows, conceptRows)
	return &tracks[0], nil
}

func (r *ContentRepository) GetSection(ctx context.Context, trackSlug, sectionSlug string) (*entity.Section, error) {
	var row models.Section
	db := database.GetDBFromContext(ctx, r.db)
	if err := db.Where("track_slug = ? AND slug = ?", trackSlug, sectionSlug).First(&row).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, exceptions.ErrInternalServerError("Failed to load section", err)
	}
	s := toSectionEntity(row)
	return &s, nil
}

func (r *ContentRepository) GetConcept(ctx context.Context, trackSlug, sectionSlug, slug string) (*entity.Concept, error) {
	var row models.Concept
	db := database.GetDBFromContext(ctx, r.db)
	err := db.Where("track_slug = ? AND section_slug = ? AND slug = ?", trackSlug, sectionSlug, slug).First(&row).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, exceptions.ErrInternalServerError("Failed to load concept", err)
	}
	c := toConceptEntity(row)
	return &c, nil
}

// assemble nests rows into tracks, keeping the order of the slices it is given.
func assemble(trackRows []models.Track, sectionRows []models.Section, conceptRows []models.Concept) []entity.Track {
	type key struct{ track, section string }
	concepts := map[key][]entity.Concept{}
	for _, c := range conceptRows {
		k := key{c.TrackSlug, c.SectionSlug}
		concepts[k] = append(concepts[k], toConceptEntity(c))
	}
	sections := map[string][]entity.Section{}
	for _, s := range sectionRows {
		section := toSectionEntity(s)
		section.Concepts = concepts[key{s.TrackSlug, s.Slug}]
		if section.Concepts == nil {
			section.Concepts = []entity.Concept{}
		}
		sections[s.TrackSlug] = append(sections[s.TrackSlug], section)
	}
	tracks := make([]entity.Track, 0, len(trackRows))
	for _, t := range trackRows {
		track := toTrackEntity(t)
		track.Sections = sections[t.Slug]
		if track.Sections == nil {
			track.Sections = []entity.Section{}
		}
		tracks = append(tracks, track)
	}
	return tracks
}

// Conversions between entities and GORM models are private to this adapter.

func toTrackModel(t entity.Track) models.Track {
	return models.Track{Slug: t.Slug, Title: t.Title, Description: t.Description, RoadmapURL: t.RoadmapURL, Position: t.Position}
}

func toTrackEntity(m models.Track) entity.Track {
	return entity.Track{Slug: m.Slug, Title: m.Title, Description: m.Description, RoadmapURL: m.RoadmapURL, Position: m.Position}
}

func toSectionModel(s entity.Section) models.Section {
	return models.Section{
		TrackSlug: s.TrackSlug, Slug: s.Slug, Number: s.Number, Title: s.Title, Description: s.Description,
		Position: s.Position, HasOverview: s.HasOverview, Body: s.Body, Headings: toHeadingModels(s.Headings),
		SourcePath: s.SourcePath,
	}
}

func toSectionEntity(m models.Section) entity.Section {
	return entity.Section{
		TrackSlug: m.TrackSlug, Slug: m.Slug, Number: m.Number, Title: m.Title, Description: m.Description,
		Position: m.Position, HasOverview: m.HasOverview, Body: m.Body, Headings: toHeadingEntities(m.Headings),
		SourcePath: m.SourcePath,
	}
}

func toConceptModel(c entity.Concept) models.Concept {
	m := models.Concept{
		TrackSlug: c.TrackSlug, SectionSlug: c.SectionSlug, Slug: c.Slug, Title: c.Title, GroupName: c.Group,
		Covers: c.Covers, Status: string(c.Status), Position: c.Position, HasPage: c.HasPage, Body: c.Body,
		Headings: toHeadingModels(c.Headings), LastReviewed: c.LastReviewed, SourcePath: c.SourcePath,
	}
	if m.Covers == nil {
		m.Covers = []string{}
	}
	if c.CoveredIn != nil {
		m.CoveredLabel, m.CoveredTrack = c.CoveredIn.Label, c.CoveredIn.TrackSlug
		m.CoveredSection, m.CoveredSlug = c.CoveredIn.SectionSlug, c.CoveredIn.ConceptSlug
	}
	return m
}

func toConceptEntity(m models.Concept) entity.Concept {
	c := entity.Concept{
		TrackSlug: m.TrackSlug, SectionSlug: m.SectionSlug, Slug: m.Slug, Title: m.Title, Group: m.GroupName,
		Covers: m.Covers, Status: entity.Status(m.Status), Position: m.Position, HasPage: m.HasPage, Body: m.Body,
		Headings: toHeadingEntities(m.Headings), LastReviewed: m.LastReviewed, SourcePath: m.SourcePath,
	}
	if c.Covers == nil {
		c.Covers = []string{}
	}
	if m.CoveredLabel != "" {
		c.CoveredIn = &entity.CoveredIn{
			Label: m.CoveredLabel, TrackSlug: m.CoveredTrack, SectionSlug: m.CoveredSection, ConceptSlug: m.CoveredSlug,
		}
	}
	return c
}

func toHeadingModels(hs []entity.Heading) []models.Heading {
	out := make([]models.Heading, 0, len(hs))
	for _, h := range hs {
		out = append(out, models.Heading{Depth: h.Depth, Text: h.Text, ID: h.ID})
	}
	return out
}

func toHeadingEntities(hs []models.Heading) []entity.Heading {
	out := make([]entity.Heading, 0, len(hs))
	for _, h := range hs {
		out = append(out, entity.Heading{Depth: h.Depth, Text: h.Text, ID: h.ID})
	}
	return out
}
