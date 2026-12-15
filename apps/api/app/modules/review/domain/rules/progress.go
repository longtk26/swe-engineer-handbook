package rules

import (
	"fmt"
	"path"
	"regexp"
	"strings"
)

// ApprovedCell is the Status cell of an approved page in a track README (F05).
const ApprovedCell = "✅ approved"

var (
	linkCell     = regexp.MustCompile(`^\[[^\]]+\]\(([^)]*)\)$`)
	separatorRow = regexp.MustCompile(`^\|[\s:|-]+\|$`)
)

// cells splits a table row into trimmed cells, keeping escaped pipes inside a cell.
func cells(line string) []string {
	line = strings.TrimSpace(line)
	line = strings.TrimSuffix(strings.TrimPrefix(line, "|"), "|")
	line = strings.ReplaceAll(line, `\|`, "\x00")
	parts := strings.Split(line, "|")
	for i, p := range parts {
		parts[i] = strings.TrimSpace(strings.ReplaceAll(p, "\x00", `\|`))
	}
	return parts
}

// SetRowStatus finds the table row whose first cell links to href (relative to the track folder)
// and sets its last cell. It reports false when no row links there.
func SetRowStatus(readme, href, status string) (string, bool) {
	want := path.Clean(href)
	lines := strings.Split(readme, "\n")
	for i, line := range lines {
		trimmed := strings.TrimSpace(line)
		if !strings.HasPrefix(trimmed, "|") || !strings.HasSuffix(trimmed, "|") {
			continue
		}
		row := cells(trimmed)
		if len(row) < 4 {
			continue
		}
		m := linkCell.FindStringSubmatch(row[0])
		if m == nil || path.Clean(strings.TrimPrefix(m[1], "./")) != want {
			continue
		}
		body := strings.TrimSuffix(trimmed, "|")
		last := strings.LastIndex(body, "|")
		lines[i] = body[:last+1] + " " + status + " |"
		return strings.Join(lines, "\n"), true
	}
	return readme, false
}

// Progress counts the pages of a track README by status. ↪ rows (covered on another page) are not
// pages; a cell with no known status counts as not-started, as the content index reads it.
type Progress struct {
	Approved, Draft, NeedsRewrite, NotStarted int
}

func (p Progress) Total() int { return p.Approved + p.Draft + p.NeedsRewrite + p.NotStarted }

// Line is the README's progress line, e.g. "**Progress:** 0 approved · 45 draft · … (45 pages)".
func (p Progress) Line() string {
	unit := "pages"
	if p.Total() == 1 {
		unit = "page"
	}
	return fmt.Sprintf("**Progress:** %d approved · %d draft · %d needs-rewrite · %d not-started (%d %s)",
		p.Approved, p.Draft, p.NeedsRewrite, p.NotStarted, p.Total(), unit)
}

// CountProgress reads the Status cells of every concept table under "## Concepts by section".
func CountProgress(readme string) Progress {
	var p Progress
	inConcepts, inTable := false, false
	for _, line := range strings.Split(readme, "\n") {
		trimmed := strings.TrimSpace(line)
		if strings.HasPrefix(trimmed, "## ") {
			inConcepts = trimmed == "## Concepts by section"
			continue
		}
		if !inConcepts {
			continue
		}
		if !strings.HasPrefix(trimmed, "|") {
			inTable = false
			continue
		}
		if !inTable { // the header row
			inTable = true
			continue
		}
		if separatorRow.MatchString(trimmed) {
			continue
		}
		row := cells(trimmed)
		if len(row) < 4 {
			continue
		}
		status := row[len(row)-1]
		if strings.HasPrefix(status, "↪") {
			continue
		}
		fields := strings.Fields(status)
		word := ""
		if len(fields) > 0 {
			word = strings.ToLower(fields[len(fields)-1])
		}
		switch word {
		case StatusApproved:
			p.Approved++
		case StatusDraft:
			p.Draft++
		case StatusNeedsRewrite:
			p.NeedsRewrite++
		default:
			p.NotStarted++
		}
	}
	return p
}

// UpdateProgressLine replaces the "**Progress:**" line with a fresh count. It reports false when the
// README has no such line.
func UpdateProgressLine(readme string) (string, bool) {
	lines := strings.Split(readme, "\n")
	for i, line := range lines {
		if strings.HasPrefix(strings.TrimSpace(line), "**Progress:**") {
			lines[i] = CountProgress(readme).Line()
			return strings.Join(lines, "\n"), true
		}
	}
	return readme, false
}
