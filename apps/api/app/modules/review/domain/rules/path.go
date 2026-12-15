package rules

import (
	"errors"
	"regexp"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/domain/entity"
)

// ErrBadPagePath means the path is not concepts/<track>/<section>/<name>.md.
var ErrBadPagePath = errors.New("not a handbook page path")

var pagePath = regexp.MustCompile(`^concepts/([a-z0-9]+(?:-[a-z0-9]+)*)/([a-z0-9]+(?:-[a-z0-9]+)*)/([a-z0-9]+(?:-[a-z0-9]+)*|README)\.md$`)

// ParsePagePath accepts only the exact shape of a concept page or a section README. The pattern
// leaves no room for "..", absolute paths, backslashes or extra folders.
func ParsePagePath(p string) (entity.PagePath, error) {
	m := pagePath.FindStringSubmatch(p)
	if m == nil {
		return entity.PagePath{}, ErrBadPagePath
	}
	return entity.PagePath{Track: m[1], Section: m[2], Name: m[3]}, nil
}
