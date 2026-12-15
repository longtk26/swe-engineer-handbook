package rules

import (
	"errors"
	"strings"
)

// Page statuses as the frontmatter writes them (F03).
const (
	StatusApproved     = "approved"
	StatusDraft        = "draft"
	StatusNeedsRewrite = "needs-rewrite"
)

// ErrNoStatus means the page has no frontmatter status line to change.
var ErrNoStatus = errors.New("the page has no status in its frontmatter")

// frontmatterLines returns the file's lines and the index range of its frontmatter (between the
// two "---" lines), or ok=false when the file has none.
func frontmatterLines(text string) (lines []string, start, end int, ok bool) {
	lines = strings.Split(text, "\n")
	if len(lines) == 0 || strings.TrimRight(lines[0], "\r") != "---" {
		return lines, 0, 0, false
	}
	for i := 1; i < len(lines); i++ {
		if strings.TrimRight(lines[i], "\r") == "---" {
			return lines, 1, i, true
		}
	}
	return lines, 0, 0, false
}

// field reads a top-level "key: value" line, without quotes.
func field(line, key string) (string, bool) {
	rest, ok := strings.CutPrefix(line, key+":")
	if !ok {
		return "", false
	}
	return strings.Trim(strings.TrimSpace(strings.TrimRight(rest, "\r")), `"'`), true
}

// PageStatus reads the status from a page's frontmatter: "" when there is none.
func PageStatus(text string) string {
	lines, start, end, ok := frontmatterLines(text)
	if !ok {
		return ""
	}
	for _, line := range lines[start:end] {
		if v, ok := field(line, "status"); ok {
			return strings.ToLower(v)
		}
	}
	return ""
}

// CanApprove says whether the owner can approve a page in this status.
func CanApprove(status string) bool {
	return status == StatusDraft || status == StatusNeedsRewrite
}

// ApproveFrontmatter sets "status: approved" and "last_reviewed: <date>" and changes nothing else:
// last_reviewed is replaced where it is, or added right after status.
func ApproveFrontmatter(text, date string) (string, error) {
	lines, start, end, ok := frontmatterLines(text)
	if !ok {
		return "", ErrNoStatus
	}
	statusAt, reviewedAt := -1, -1
	for i := start; i < end; i++ {
		if _, ok := field(lines[i], "status"); ok && statusAt < 0 {
			statusAt = i
		}
		if _, ok := field(lines[i], "last_reviewed"); ok && reviewedAt < 0 {
			reviewedAt = i
		}
	}
	if statusAt < 0 {
		return "", ErrNoStatus
	}
	lines[statusAt] = "status: " + StatusApproved
	reviewed := "last_reviewed: " + date
	if reviewedAt >= 0 {
		lines[reviewedAt] = reviewed
	} else {
		lines = append(lines[:statusAt+1], append([]string{reviewed}, lines[statusAt+1:]...)...)
	}
	return strings.Join(lines, "\n"), nil
}
