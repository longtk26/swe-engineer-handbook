package rules

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestParsePagePath(t *testing.T) {
	good := map[string][3]string{
		"concepts/dsa/01-foundations/big-o-time-and-space-complexity.md": {"dsa", "01-foundations", "big-o-time-and-space-complexity"},
		"concepts/system-design/03-case-studies/README.md":               {"system-design", "03-case-studies", "README"},
	}
	for in, want := range good {
		p, err := ParsePagePath(in)
		if err != nil {
			t.Fatalf("%s: %v", in, err)
		}
		if p.Track != want[0] || p.Section != want[1] || p.Name != want[2] {
			t.Errorf("%s: got %+v", in, p)
		}
		if p.SourcePath() != in {
			t.Errorf("%s: SourcePath %s", in, p.SourcePath())
		}
	}
	p, _ := ParsePagePath("concepts/dsa/01-foundations/README.md")
	if !p.IsOverview() || p.ReviewPath() != "reviews/dsa/01-foundations/README.json" {
		t.Errorf("overview: %+v %s", p, p.ReviewPath())
	}
	bad := []string{
		"", "README.md", "concepts/dsa/README.md", "concepts/dsa/01-foundations/../x.md",
		"/concepts/dsa/01-foundations/x.md", "concepts/dsa/01-foundations/x.txt", "concepts/dsa/01-foundations/X.md",
		"concepts/dsa/01-foundations/diagrams/x.md", `concepts\dsa\01-foundations\x.md`, "concepts/dsa/01-foundations/x.md\n",
		"concepts/dsa/01-foundations/readme.md.md", "concepts/dsa/01_foundations/x.md", "reviews/dsa/01-foundations/x.md",
	}
	for _, in := range bad {
		if _, err := ParsePagePath(in); err == nil {
			t.Errorf("%q should be refused", in)
		}
	}
}

const page = `---
title: "Big-O"
track: dsa
status: draft
last_reviewed:
---

# Big-O

status: draft is also a line in the body.
`

func TestPageStatusAndApprove(t *testing.T) {
	if got := PageStatus(page); got != "draft" {
		t.Fatalf("status %q", got)
	}
	if PageStatus("# no frontmatter\n") != "" {
		t.Error("no frontmatter should have no status")
	}
	out, err := ApproveFrontmatter(page, "2026-12-15")
	if err != nil {
		t.Fatal(err)
	}
	want := strings.Replace(strings.Replace(page, "status: draft\nlast", "status: approved\nlast", 1),
		"last_reviewed:\n", "last_reviewed: 2026-12-15\n", 1)
	if out != want {
		t.Errorf("approve:\n%s\nwant:\n%s", out, want)
	}
	if PageStatus(out) != "approved" || CanApprove(PageStatus(out)) {
		t.Error("approved page should not be approvable")
	}

	noDate := "---\ntitle: x\nstatus: needs-rewrite\ngroup: y\n---\nbody\n"
	out, err = ApproveFrontmatter(noDate, "2026-01-02")
	if err != nil {
		t.Fatal(err)
	}
	if out != "---\ntitle: x\nstatus: approved\nlast_reviewed: 2026-01-02\ngroup: y\n---\nbody\n" {
		t.Errorf("insert last_reviewed:\n%s", out)
	}
	if _, err := ApproveFrontmatter("---\ntitle: x\n---\n", "2026-01-02"); err != ErrNoStatus {
		t.Errorf("no status: %v", err)
	}
}

const readme = `**Progress:** 0 approved · 2 draft · 0 needs-rewrite · 1 not-started (3 pages)

## Sections

| # | Section | Pages | What |
|---|---|---|---|
| 01 | [Foundations](01-foundations/) | 3 | x |

## Concepts by section

### 01 Foundations

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Big-O](01-foundations/big-o.md) | Foundations | a, b | 📝 draft |
| [Recursion](01-foundations/recursion.md) | Foundations | c | 📝 draft |
| Sorting | Foundations | | ⬜ not-started |
| ReAct | Foundations | | ↪ 10 ReAct |

## Notes

| a | b | c | 📝 draft |
`

func TestSetRowStatusAndProgress(t *testing.T) {
	if got := CountProgress(readme).Line(); got != "**Progress:** 0 approved · 2 draft · 0 needs-rewrite · 1 not-started (3 pages)" {
		t.Fatalf("count: %s", got)
	}
	out, ok := SetRowStatus(readme, "01-foundations/big-o.md", ApprovedCell)
	if !ok || !strings.Contains(out, "| [Big-O](01-foundations/big-o.md) | Foundations | a, b | ✅ approved |") {
		t.Fatalf("row not set:\n%s", out)
	}
	out, ok = UpdateProgressLine(out)
	if !ok || !strings.HasPrefix(out, "**Progress:** 1 approved · 1 draft · 0 needs-rewrite · 1 not-started (3 pages)\n") {
		t.Fatalf("progress:\n%s", out)
	}
	if _, ok := SetRowStatus(readme, "01-foundations/missing.md", ApprovedCell); ok {
		t.Error("missing row should not be found")
	}
	one := Progress{Draft: 1}
	if !strings.HasSuffix(one.Line(), "(1 page)") {
		t.Error(one.Line())
	}
}

// The recount must agree with every progress line the handbook already has.
func TestCountProgressMatchesRealReadmes(t *testing.T) {
	root, err := filepath.Abs(".")
	if err != nil {
		t.Fatal(err)
	}
	for !exists(filepath.Join(root, "concepts")) {
		parent := filepath.Dir(root)
		if parent == root {
			t.Skip("handbook root not found")
		}
		root = parent
	}
	files, _ := filepath.Glob(filepath.Join(root, "concepts", "*", "README.md"))
	if len(files) == 0 {
		t.Skip("no track READMEs")
	}
	for _, f := range files {
		b, err := os.ReadFile(f)
		if err != nil {
			t.Fatal(err)
		}
		text := string(b)
		var current string
		for _, line := range strings.Split(text, "\n") {
			if strings.HasPrefix(strings.TrimSpace(line), "**Progress:**") {
				current = strings.TrimSpace(line)
			}
		}
		if current == "" {
			continue
		}
		if got := CountProgress(text).Line(); got != current {
			t.Errorf("%s:\n got  %s\n file %s", f, got, current)
		}
	}
}

func exists(p string) bool {
	_, err := os.Stat(p)
	return err == nil
}
