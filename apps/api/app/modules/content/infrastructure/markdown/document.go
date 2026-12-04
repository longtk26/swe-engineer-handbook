package markdown

import (
	"regexp"
	"strings"

	"github.com/goccy/go-yaml"
)

// frontmatter holds the fields the handbook uses (templates/concept.md). Unknown keys are ignored.
type frontmatter struct {
	Title        string `yaml:"title"`
	Track        string `yaml:"track"`
	Section      string `yaml:"section"`
	Group        string `yaml:"group"`
	Roadmap      string `yaml:"roadmap"`
	Status       string `yaml:"status"`
	LastReviewed string `yaml:"last_reviewed"`
}

type document struct {
	Meta  frontmatter
	Title string // the first "# " heading
	Body  string // everything after the title
}

var linkCell = regexp.MustCompile(`^\[([^\]]+)\]\(([^)]*)\)$`)

// parseDocument splits a Markdown file into frontmatter, its "# " title and the rest.
func parseDocument(raw string) (document, error) {
	var doc document
	text := strings.ReplaceAll(raw, "\r\n", "\n")
	if strings.HasPrefix(text, "---\n") {
		if end := strings.Index(text[4:], "\n---"); end >= 0 {
			if err := yaml.Unmarshal([]byte(text[4:4+end]), &doc.Meta); err != nil {
				return doc, err
			}
			text = text[4+end+4:]
			text = strings.TrimPrefix(text, "\n")
		}
	}
	lines := strings.Split(text, "\n")
	for i, line := range lines {
		if strings.TrimSpace(line) == "" {
			continue
		}
		if strings.HasPrefix(line, "# ") {
			doc.Title = strings.TrimSpace(strings.TrimPrefix(line, "# "))
			lines = lines[i+1:]
		}
		break
	}
	doc.Body = strings.TrimSpace(strings.Join(lines, "\n")) + "\n"
	return doc, nil
}

// firstParagraph returns the first block of plain text (not a heading, table, quote, list or image).
func firstParagraph(body string) string {
	var para []string
	for _, line := range strings.Split(body, "\n") {
		t := strings.TrimSpace(line)
		if t == "" {
			if len(para) > 0 {
				break
			}
			continue
		}
		if len(para) == 0 && strings.ContainsAny(t[:1], "#|>!-*") {
			continue
		}
		para = append(para, t)
	}
	return strings.Join(para, " ")
}

// tableRows returns the body rows of the first Markdown table after a line starting with heading
// (or of the first table in text when heading is empty), as trimmed cells.
func tableRows(text, heading string) [][]string {
	lines := strings.Split(text, "\n")
	start := 0
	if heading != "" {
		start = -1
		for i, line := range lines {
			if strings.HasPrefix(strings.TrimSpace(line), heading) {
				start = i + 1
				break
			}
		}
		if start < 0 {
			return nil
		}
	}
	var rows [][]string
	inTable := false
	for _, line := range lines[start:] {
		t := strings.TrimSpace(line)
		if !strings.HasPrefix(t, "|") {
			if inTable {
				break
			}
			if strings.HasPrefix(t, "#") {
				return nil // reached the next heading without a table
			}
			continue
		}
		cells := splitRow(t)
		switch {
		case !inTable:
			inTable = true // header row
		case isSeparator(cells):
		default:
			rows = append(rows, cells)
		}
	}
	return rows
}

func splitRow(line string) []string {
	line = strings.TrimSuffix(strings.TrimPrefix(line, "|"), "|")
	cells := strings.Split(line, "|")
	for i := range cells {
		cells[i] = strings.TrimSpace(cells[i])
	}
	return cells
}

func isSeparator(cells []string) bool {
	for _, c := range cells {
		if strings.Trim(c, ":-") != "" {
			return false
		}
	}
	return true
}

// parseLink reads "[Text](href)"; a plain cell returns the text and an empty href.
func parseLink(cell string) (text, href string) {
	if m := linkCell.FindStringSubmatch(cell); m != nil {
		return strings.TrimSpace(m[1]), strings.TrimSpace(m[2])
	}
	return cell, ""
}

// splitList splits a Covers cell ("Training, Inference") into topics.
func splitList(cell string) []string {
	topics := []string{}
	for _, t := range strings.Split(cell, ",") {
		if t = strings.TrimSpace(t); t != "" {
			topics = append(topics, t)
		}
	}
	return topics
}
