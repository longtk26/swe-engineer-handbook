package rules

import "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"

// ReadingOrder lists every readable page of a track in roadmap order:
// each section's overview (when it has one), then its written concepts.
func ReadingOrder(track entity.Track) []entity.PageRef {
	var order []entity.PageRef
	for _, s := range track.Sections {
		if s.HasOverview {
			order = append(order, entity.PageRef{TrackSlug: track.Slug, SectionSlug: s.Slug, Title: s.Title})
		}
		for _, c := range s.Concepts {
			if c.HasPage {
				order = append(order, entity.PageRef{TrackSlug: track.Slug, SectionSlug: s.Slug, Slug: c.Slug, Title: c.Title})
			}
		}
	}
	return order
}

// Neighbours returns the pages before and after current in the reading order (nil at either end,
// or both nil when current is not a readable page).
func Neighbours(order []entity.PageRef, sectionSlug, slug string) (previous, next *entity.PageRef) {
	for i, ref := range order {
		if ref.SectionSlug != sectionSlug || ref.Slug != slug {
			continue
		}
		if i > 0 {
			p := order[i-1]
			previous = &p
		}
		if i < len(order)-1 {
			n := order[i+1]
			next = &n
		}
		return previous, next
	}
	return nil, nil
}
