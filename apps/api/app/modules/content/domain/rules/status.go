package rules

import (
	"strings"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
)

// ParseStatus reads a status from a frontmatter value ("draft") or a README cell ("📝 draft", "↪ 11 ReAct").
func ParseStatus(value string) (entity.Status, bool) {
	value = strings.TrimSpace(value)
	if strings.HasPrefix(value, "↪") {
		return entity.StatusCovered, true
	}
	fields := strings.Fields(value)
	if len(fields) == 0 {
		return "", false
	}
	switch entity.Status(strings.ToLower(fields[len(fields)-1])) {
	case entity.StatusApproved:
		return entity.StatusApproved, true
	case entity.StatusDraft:
		return entity.StatusDraft, true
	case entity.StatusNeedsRewrite:
		return entity.StatusNeedsRewrite, true
	case entity.StatusNotStarted:
		return entity.StatusNotStarted, true
	}
	return "", false
}

// CountProgress counts the pages of a list of concepts; ↪ rows are skipped.
func CountProgress(concepts []entity.Concept) entity.Progress {
	var p entity.Progress
	for _, c := range concepts {
		switch c.Status {
		case entity.StatusApproved:
			p.Approved++
		case entity.StatusDraft:
			p.Draft++
		case entity.StatusNeedsRewrite:
			p.NeedsRewrite++
		case entity.StatusNotStarted:
			p.NotStarted++
		default:
			continue
		}
		p.Total++
	}
	return p
}

// TrackProgress adds up the progress of every section of a track.
func TrackProgress(track entity.Track) entity.Progress {
	var all []entity.Concept
	for _, s := range track.Sections {
		all = append(all, s.Concepts...)
	}
	return CountProgress(all)
}
