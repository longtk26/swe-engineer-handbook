package markdown

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/entity"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/domain/rules"
	contentout "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/ports/out"
	"github.com/longtk26/swe-engineer-handbook/apps/api/configs"
)

var (
	_ contentout.IContentSource = (*FileSource)(nil)

	sectionHeading = regexp.MustCompile(`^###\s+(\d{2})\s+(.+)$`)
)

// FileSource reads the handbook from the repository on disk: the root README for the tracks,
// each track README for sections and concepts, and each page for its frontmatter and body.
type FileSource struct {
	dir string
}

func NewFileSource(cfg *configs.Config) contentout.IContentSource {
	return &FileSource{dir: cfg.Content.Dir}
}

// newFileSourceAt is used by tests to read a fixture handbook.
func newFileSourceAt(dir string) *FileSource {
	return &FileSource{dir: dir}
}

func (s *FileSource) Load(ctx context.Context) (contentout.LoadResult, error) {
	var result contentout.LoadResult
	root, err := s.read("README.md")
	if err != nil {
		return result, fmt.Errorf("read handbook README: %w", err)
	}
	for i, row := range tableRows(root, "| Track |") {
		if err := ctx.Err(); err != nil {
			return result, err
		}
		if len(row) < 2 {
			continue
		}
		title, href := parseLink(row[0])
		_, roadmap := parseLink(row[1])
		slug := rules.Slugify(title)
		if href != "" {
			slug = path.Base(strings.TrimSuffix(href, "/"))
		}
		track := entity.Track{Slug: slug, Title: title, RoadmapURL: roadmap, Position: i, Sections: []entity.Section{}}
		if href != "" {
			if err := s.loadTrack(&track, &result.Warnings); err != nil {
				return result, err
			}
		}
		result.Tracks = append(result.Tracks, track)
	}
	if len(result.Tracks) == 0 {
		return result, errors.New("handbook README has no tracks table")
	}
	return result, nil
}

func (s *FileSource) loadTrack(track *entity.Track, warnings *[]string) error {
	readmePath := path.Join("concepts", track.Slug, "README.md")
	raw, err := s.read(readmePath)
	if err != nil {
		return fmt.Errorf("read %s: %w", readmePath, err)
	}
	doc, err := parseDocument(raw)
	if err != nil {
		return fmt.Errorf("parse %s: %w", readmePath, err)
	}
	track.Description = firstParagraph(doc.Body)
	if doc.Meta.Roadmap != "" {
		track.RoadmapURL = doc.Meta.Roadmap
	}

	// The Sections table gives each section's folder and one-line description.
	type sectionInfo struct{ slug, description string }
	infos := map[string]sectionInfo{}
	for _, row := range tableRows(doc.Body, "| # |") {
		if len(row) < 4 {
			continue
		}
		title, href := parseLink(row[1])
		info := sectionInfo{slug: row[0] + "-" + rules.Slugify(title), description: row[3]}
		if href != "" {
			info.slug = path.Base(strings.TrimSuffix(href, "/"))
		}
		infos[row[0]] = info
	}

	// "### NN Title" headings under "Concepts by section" each hold one concept table.
	lines := strings.Split(doc.Body, "\n")
	for i, line := range lines {
		m := sectionHeading.FindStringSubmatch(strings.TrimSpace(line))
		if m == nil {
			continue
		}
		number, title := m[1], strings.TrimSpace(m[2])
		info, ok := infos[number]
		if !ok {
			info = sectionInfo{slug: number + "-" + rules.Slugify(title)}
		}
		section := entity.Section{
			TrackSlug: track.Slug, Slug: info.slug, Number: number, Title: title,
			Description: info.description, Position: len(track.Sections), Headings: []entity.Heading{},
		}
		s.loadSectionOverview(&section, warnings)
		section.Concepts = s.loadConcepts(track.Slug, &section, tableRows(strings.Join(lines[i+1:], "\n"), ""), warnings)
		track.Sections = append(track.Sections, section)
	}
	return nil
}

func (s *FileSource) loadSectionOverview(section *entity.Section, warnings *[]string) {
	p := path.Join("concepts", section.TrackSlug, section.Slug, "README.md")
	raw, err := s.read(p)
	if err != nil {
		if !errors.Is(err, fs.ErrNotExist) {
			*warnings = append(*warnings, fmt.Sprintf("%s: %v", p, err))
		}
		return
	}
	doc, err := parseDocument(raw)
	if err != nil {
		*warnings = append(*warnings, fmt.Sprintf("%s: frontmatter: %v", p, err))
	}
	section.HasOverview = true
	section.Body = doc.Body
	section.Headings = rules.ExtractHeadings(doc.Body)
	section.SourcePath = p
}

func (s *FileSource) loadConcepts(trackSlug string, section *entity.Section, rows [][]string, warnings *[]string) []entity.Concept {
	concepts := []entity.Concept{}
	used := map[string]int{}
	for _, row := range rows {
		if len(row) < 4 {
			continue
		}
		title, href := parseLink(row[0])
		status, ok := rules.ParseStatus(row[3])
		if !ok {
			status = entity.StatusNotStarted
		}
		c := entity.Concept{
			TrackSlug: trackSlug, SectionSlug: section.Slug, Title: title, Group: row[1],
			Covers: splitList(row[2]), Status: status, Position: len(concepts), Headings: []entity.Heading{},
		}
		if status == entity.StatusCovered {
			c.CoveredIn = &entity.CoveredIn{Label: row[3]}
		}
		c.Slug = rules.Slugify(title)
		if href != "" && strings.HasSuffix(href, ".md") {
			c.Slug = strings.TrimSuffix(path.Base(href), ".md")
			s.loadPage(&c, path.Join("concepts", trackSlug, path.Clean(href)), warnings)
		}
		if n := used[c.Slug]; n > 0 {
			used[c.Slug] = n + 1
			c.Slug += "-" + strconv.Itoa(n+1)
		} else {
			used[c.Slug] = 1
		}
		concepts = append(concepts, c)
	}
	return concepts
}

// loadPage reads a written concept. Its frontmatter is the source of truth for status, title and group.
func (s *FileSource) loadPage(c *entity.Concept, p string, warnings *[]string) {
	raw, err := s.read(p)
	if err != nil {
		*warnings = append(*warnings, fmt.Sprintf("%s: linked from the track README but not readable: %v", p, err))
		return
	}
	doc, err := parseDocument(raw)
	if err != nil {
		*warnings = append(*warnings, fmt.Sprintf("%s: frontmatter ignored: %v", p, err))
	}
	c.HasPage = true
	c.SourcePath = p
	c.Body = doc.Body
	c.Headings = rules.ExtractHeadings(doc.Body)
	if t := strings.TrimSpace(doc.Meta.Title); t != "" {
		c.Title = t
	} else if doc.Title != "" {
		c.Title = doc.Title
	}
	if g := strings.TrimSpace(doc.Meta.Group); g != "" {
		c.Group = g
	}
	if status, ok := rules.ParseStatus(doc.Meta.Status); ok && status != entity.StatusCovered {
		c.Status = status
	} else if doc.Meta.Status != "" {
		*warnings = append(*warnings, fmt.Sprintf("%s: unknown status %q", p, doc.Meta.Status))
	}
	if d := strings.TrimSpace(doc.Meta.LastReviewed); d != "" {
		if t, err := time.Parse(time.DateOnly, d); err == nil {
			c.LastReviewed = &t
		} else {
			*warnings = append(*warnings, fmt.Sprintf("%s: last_reviewed %q is not YYYY-MM-DD", p, d))
		}
	}
}

func (s *FileSource) read(p string) (string, error) {
	b, err := os.ReadFile(filepath.Join(s.dir, filepath.FromSlash(p)))
	return string(b), err
}

func (s *FileSource) OpenAsset(p string) (*contentout.Asset, error) {
	root, err := os.OpenRoot(filepath.Join(s.dir, "concepts"))
	if err != nil {
		return nil, err
	}
	defer root.Close()

	// os.Root refuses paths that leave concepts/, including through symlinks.
	f, err := root.Open(filepath.FromSlash(p))
	if err != nil {
		if errors.Is(err, fs.ErrNotExist) || errors.Is(err, fs.ErrInvalid) || strings.Contains(err.Error(), "escapes") {
			return nil, nil
		}
		return nil, err
	}
	info, err := f.Stat()
	if err != nil || info.IsDir() {
		_ = f.Close()
		return nil, err
	}
	return &contentout.Asset{Name: info.Name(), ModTime: info.ModTime(), Content: f}, nil
}
