package rules

import (
	"regexp"
	"strings"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
)

var (
	headingLine  = regexp.MustCompile(`^(#{2,3})\s+(.+?)\s*#*\s*$`)
	markdownLink = regexp.MustCompile(`!?\[([^\]]*)\]\([^)]*\)`)
	emphasis     = regexp.MustCompile("[*_`~]+")
)

// ExtractHeadings lists the ## and ### headings of a Markdown body, skipping fenced code blocks.
func ExtractHeadings(markdown string) []entity.Heading {
	headings := []entity.Heading{}
	slugger := NewHeadingSlugger()
	inFence := false
	fence := ""
	for _, line := range strings.Split(markdown, "\n") {
		trimmed := strings.TrimSpace(line)
		if marker := fenceMarker(trimmed); marker != "" {
			if !inFence {
				inFence, fence = true, marker
			} else if strings.HasPrefix(trimmed, fence) {
				inFence = false
			}
			continue
		}
		if inFence {
			continue
		}
		m := headingLine.FindStringSubmatch(line)
		if m == nil {
			continue
		}
		text := PlainText(m[2])
		headings = append(headings, entity.Heading{Depth: len(m[1]), Text: text, ID: slugger.Slug(text)})
	}
	return headings
}

// PlainText strips inline Markdown (links, emphasis, code ticks) the way a renderer shows the text.
func PlainText(inline string) string {
	text := markdownLink.ReplaceAllString(inline, "$1")
	text = emphasis.ReplaceAllString(text, "")
	return strings.TrimSpace(text)
}

func fenceMarker(line string) string {
	for _, marker := range []string{"```", "~~~"} {
		if strings.HasPrefix(line, marker) {
			return marker
		}
	}
	return ""
}
