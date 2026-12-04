package rules

import (
	"regexp"
	"strings"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
)

// coveredLabel matches a ↪ cell: an optional track name, a two-digit section number, then a name.
// Examples: "↪ 11 ReAct", "↪ Frontend 01 Internet", "↪ Backend 04 Git".
var coveredLabel = regexp.MustCompile(`^↪\s*(?:([A-Za-z][\w ]*?)\s+)?(\d{2})\s+(.+)$`)

// ResolveCovered fills each ↪ concept's CoveredIn with the track, section and (when found) concept
// it points to. A name that matches no concept leaves ConceptSlug empty, which links to the section.
func ResolveCovered(tracks []entity.Track) {
	for ti := range tracks {
		for si := range tracks[ti].Sections {
			concepts := tracks[ti].Sections[si].Concepts
			for ci := range concepts {
				c := &concepts[ci]
				if c.Status != entity.StatusCovered || c.CoveredIn == nil {
					continue
				}
				resolveOne(c.CoveredIn, tracks[ti].Slug, tracks)
			}
		}
	}
}

func resolveOne(target *entity.CoveredIn, currentTrack string, tracks []entity.Track) {
	m := coveredLabel.FindStringSubmatch(strings.TrimSpace(target.Label))
	if m == nil {
		return
	}
	trackName, number, name := m[1], m[2], strings.TrimSpace(m[3])

	track := findTrack(tracks, currentTrack)
	if trackName != "" {
		track = findTrackByName(tracks, trackName)
	}
	if track == nil {
		return
	}
	for _, s := range track.Sections {
		if s.Number != number {
			continue
		}
		target.TrackSlug, target.SectionSlug = track.Slug, s.Slug
		target.ConceptSlug = findConcept(s.Concepts, name)
		return
	}
}

func findTrack(tracks []entity.Track, slug string) *entity.Track {
	for i := range tracks {
		if tracks[i].Slug == slug {
			return &tracks[i]
		}
	}
	return nil
}

// findTrackByName accepts the slug ("frontend") or the first word of the title ("AI" for "AI Engineer").
func findTrackByName(tracks []entity.Track, name string) *entity.Track {
	name = strings.ToLower(strings.TrimSpace(name))
	for i := range tracks {
		title := strings.ToLower(tracks[i].Title)
		if tracks[i].Slug == name || title == name || strings.HasPrefix(title, name+" ") {
			return &tracks[i]
		}
	}
	return nil
}

// findConcept matches a written concept by title, then by a roadmap topic in its Covers list.
func findConcept(concepts []entity.Concept, name string) string {
	for _, c := range concepts {
		if c.Status != entity.StatusCovered && strings.EqualFold(c.Title, name) {
			return c.Slug
		}
	}
	for _, c := range concepts {
		if c.Status == entity.StatusCovered {
			continue
		}
		for _, topic := range c.Covers {
			if strings.EqualFold(topic, name) {
				return c.Slug
			}
		}
	}
	return ""
}
