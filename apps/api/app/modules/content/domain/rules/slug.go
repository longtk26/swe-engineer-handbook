package rules

import (
	"strconv"
	"strings"
	"unicode"
)

// Slugify turns a name into a URL slug: "Zero-shot and few-shot prompting" -> "zero-shot-and-few-shot-prompting".
func Slugify(name string) string {
	var b strings.Builder
	dash := false
	for _, r := range strings.ToLower(name) {
		if unicode.IsLetter(r) && r < unicode.MaxASCII || unicode.IsDigit(r) {
			b.WriteRune(r)
			dash = false
			continue
		}
		if !dash && b.Len() > 0 {
			b.WriteByte('-')
			dash = true
		}
	}
	return strings.TrimSuffix(b.String(), "-")
}

// HeadingSlugger generates heading anchors the way GitHub and rehype-slug (github-slugger) do:
// lowercase, punctuation dropped, each space becomes a hyphen, repeats get -1, -2, ...
type HeadingSlugger struct {
	seen map[string]int
}

func NewHeadingSlugger() *HeadingSlugger {
	return &HeadingSlugger{seen: map[string]int{}}
}

func (s *HeadingSlugger) Slug(text string) string {
	var b strings.Builder
	for _, r := range strings.ToLower(text) {
		switch {
		case unicode.IsLetter(r), unicode.IsDigit(r), r == '-', r == '_':
			b.WriteRune(r)
		case r == ' ':
			b.WriteByte('-')
		}
	}
	base := b.String()
	slug := base
	for {
		n, taken := s.seen[slug]
		if !taken {
			break
		}
		s.seen[slug] = n + 1
		slug = base + "-" + strconv.Itoa(n+1)
	}
	s.seen[slug] = 0
	return slug
}
