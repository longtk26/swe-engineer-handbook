package usecases

import (
	"context"
	"errors"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/dto"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/infrastructure/files"
	"github.com/longtk26/swe-engineer-handbook/apps/api/configs"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg/exceptions"
	"github.com/rs/zerolog"
)

type fakeSync struct{ calls int }

func (f *fakeSync) SyncContent(context.Context) error { f.calls++; return nil }

const trackReadme = `# DSA

**Progress:** 0 approved · 2 draft · 0 needs-rewrite · 0 not-started (2 pages)

## Concepts by section

### 01 Foundations

| Concept | Group | Covers | Status |
|---|---|---|---|
| [Big-O](01-foundations/big-o.md) | Foundations | x | 📝 draft |
| [Recursion](01-foundations/recursion.md) | Foundations | y | 📝 draft |
`

func setup(t *testing.T) (*ReviewUseCases, *fakeSync, string) {
	t.Helper()
	dir := t.TempDir()
	for p, body := range map[string]string{
		"README.md":                                "# Handbook\n",
		"concepts/dsa/README.md":                   trackReadme,
		"concepts/dsa/01-foundations/README.md":    "---\ntitle: 01 Foundations\n---\n# 01 Foundations\n",
		"concepts/dsa/01-foundations/big-o.md":     "---\ntitle: Big-O\nstatus: draft\nlast_reviewed:\n---\n# Big-O\n",
		"concepts/dsa/01-foundations/recursion.md": "---\ntitle: Recursion\nstatus: draft\n---\n# Recursion\n",
	} {
		full := filepath.Join(dir, filepath.FromSlash(p))
		_ = os.MkdirAll(filepath.Dir(full), 0o755)
		if err := os.WriteFile(full, []byte(body), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	_ = os.Mkdir(filepath.Join(dir, "reviews"), 0o755)
	sync := &fakeSync{}
	uc := NewReviewUseCases(files.NewStore(&configs.Config{Content: configs.ContentConfig{Dir: dir}}), sync, zerolog.Nop())
	uc.now = func() time.Time { return time.Date(2026, 12, 15, 9, 30, 0, 0, time.Local) }
	return uc, sync, dir
}

func status(err error) int {
	var appErr *exceptions.AppError
	if errors.As(err, &appErr) {
		return appErr.Status
	}
	return 0
}

const bigO = "concepts/dsa/01-foundations/big-o.md"

func TestApprovePage(t *testing.T) {
	uc, sync, dir := setup(t)
	ctx := context.Background()

	page, err := uc.GetPage(ctx, dto.PageQueryDto{Path: bigO})
	if err != nil || page.Status != "draft" || !page.CanApprove || page.Comments == nil {
		t.Fatalf("before: %+v %v", page, err)
	}
	v := uc.GetVersion(ctx).Version

	res, err := uc.ApprovePage(ctx, dto.ApproveRequestDto{Path: bigO})
	if err != nil || res.Status != "approved" {
		t.Fatalf("approve: %+v %v", res, err)
	}
	b, _ := os.ReadFile(filepath.Join(dir, bigO))
	if string(b) != "---\ntitle: Big-O\nstatus: approved\nlast_reviewed: 2026-12-15\n---\n# Big-O\n" {
		t.Errorf("page:\n%s", b)
	}
	b, _ = os.ReadFile(filepath.Join(dir, "concepts/dsa/README.md"))
	readme := string(b)
	if !strings.Contains(readme, "| [Big-O](01-foundations/big-o.md) | Foundations | x | ✅ approved |") ||
		!strings.Contains(readme, "**Progress:** 1 approved · 1 draft · 0 needs-rewrite · 0 not-started (2 pages)") ||
		!strings.Contains(readme, "| [Recursion](01-foundations/recursion.md) | Foundations | y | 📝 draft |") {
		t.Errorf("readme:\n%s", readme)
	}
	if sync.calls != 1 || uc.GetVersion(ctx).Version <= v {
		t.Errorf("sync %d, version %d → %d", sync.calls, v, uc.GetVersion(ctx).Version)
	}

	if _, err := uc.ApprovePage(ctx, dto.ApproveRequestDto{Path: bigO}); status(err) != http.StatusConflict {
		t.Errorf("approve twice: %v", err)
	}
	if _, err := uc.ApprovePage(ctx, dto.ApproveRequestDto{Path: "concepts/dsa/01-foundations/README.md"}); status(err) != http.StatusConflict {
		t.Errorf("approve overview: %v", err)
	}
	if _, err := uc.ApprovePage(ctx, dto.ApproveRequestDto{Path: "concepts/dsa/01-foundations/../x.md"}); status(err) != http.StatusBadRequest {
		t.Errorf("bad path: %v", err)
	}
	if _, err := uc.GetPage(ctx, dto.PageQueryDto{Path: "concepts/dsa/01-foundations/missing.md"}); status(err) != http.StatusNotFound {
		t.Errorf("missing page: %v", err)
	}
	overview, err := uc.GetPage(ctx, dto.PageQueryDto{Path: "concepts/dsa/01-foundations/README.md"})
	if err != nil || overview.Status != "" || overview.CanApprove {
		t.Errorf("overview: %+v %v", overview, err)
	}
}

func TestComments(t *testing.T) {
	uc, _, dir := setup(t)
	ctx := context.Background()
	reviewFile := filepath.Join(dir, "reviews/dsa/01-foundations/big-o.json")

	c, err := uc.AddComment(ctx, dto.AddCommentRequestDto{Path: bigO, Quote: "O(n)", Heading: "How it works", Body: "Say why"})
	if err != nil || c.Status != "open" || len(c.ID) != 9 || c.CreatedAt == "" {
		t.Fatalf("add: %+v %v", c, err)
	}
	if _, err := os.Stat(reviewFile); err != nil {
		t.Fatalf("file not written: %v", err)
	}

	c, err = uc.UpdateComment(ctx, dto.CommentParamsDto{ID: c.ID}, dto.UpdateCommentRequestDto{Path: bigO, Status: "resolved"})
	if err != nil || c.Status != "resolved" || c.ResolvedAt == "" {
		t.Fatalf("resolve: %+v %v", c, err)
	}
	c, err = uc.UpdateComment(ctx, dto.CommentParamsDto{ID: c.ID}, dto.UpdateCommentRequestDto{Path: bigO, Status: "open"})
	if err != nil || c.Status != "open" || c.ResolvedAt != "" {
		t.Fatalf("reopen: %+v %v", c, err)
	}
	if _, err := uc.UpdateComment(ctx, dto.CommentParamsDto{ID: "cmissing0"}, dto.UpdateCommentRequestDto{Path: bigO, Status: "open"}); status(err) != http.StatusNotFound {
		t.Errorf("missing comment: %v", err)
	}

	page, _ := uc.GetPage(ctx, dto.PageQueryDto{Path: bigO})
	if len(page.Comments) != 1 {
		t.Fatalf("list: %+v", page.Comments)
	}
	if err := uc.DeleteComment(ctx, dto.CommentParamsDto{ID: c.ID}, dto.PageQueryDto{Path: bigO}); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(reviewFile); !os.IsNotExist(err) {
		t.Errorf("file should be gone: %v", err)
	}
}

func TestAddMessage(t *testing.T) {
	uc, _, dir := setup(t)
	ctx := context.Background()
	c, _ := uc.AddComment(ctx, dto.AddCommentRequestDto{Path: bigO, Quote: "O(n)", Body: "Is Big-O the worst case?"})
	id := dto.CommentParamsDto{ID: c.ID}
	before := uc.GetVersion(ctx).Version

	got, err := uc.AddMessage(ctx, id, dto.AddMessageRequestDto{Path: bigO, By: "claude", Text: "No: it describes any case."})
	if err != nil || len(got.Thread) != 1 || got.Thread[0].By != "claude" || !strings.HasSuffix(got.Thread[0].At, "Z") {
		t.Fatalf("append: %+v %v", got, err)
	}
	if uc.GetVersion(ctx).Version <= before {
		t.Error("a message bumps the version")
	}

	// An agent answer on a resolved comment leaves it resolved.
	_, _ = uc.UpdateComment(ctx, id, dto.UpdateCommentRequestDto{Path: bigO, Status: "resolved"})
	got, _ = uc.AddMessage(ctx, id, dto.AddMessageRequestDto{Path: bigO, By: "agy", Text: "Added it to the page."})
	if got.Status != "resolved" || got.ResolvedAt == "" || len(got.Thread) != 2 {
		t.Errorf("agent message must not reopen: %+v", got)
	}

	// The owner's follow-up reopens it.
	got, _ = uc.AddMessage(ctx, id, dto.AddMessageRequestDto{Path: bigO, By: "owner", Text: "And the best case?"})
	if got.Status != "open" || got.ResolvedAt != "" || len(got.Thread) != 3 || got.Thread[2].By != "owner" {
		t.Errorf("owner follow-up must reopen: %+v", got)
	}

	raw, _ := os.ReadFile(filepath.Join(dir, "reviews/dsa/01-foundations/big-o.json"))
	if !strings.Contains(string(raw), `"text": "And the best case?"`) {
		t.Errorf("not saved:\n%s", raw)
	}

	if _, err := uc.AddMessage(ctx, dto.CommentParamsDto{ID: "cmissing0"}, dto.AddMessageRequestDto{Path: bigO, By: "owner", Text: "x"}); status(err) != http.StatusNotFound {
		t.Errorf("missing comment: %v", err)
	}
	if _, err := uc.AddMessage(ctx, id, dto.AddMessageRequestDto{Path: "concepts/../x.md", By: "owner", Text: "x"}); status(err) != http.StatusBadRequest {
		t.Errorf("bad path: %v", err)
	}
	if _, err := uc.AddMessage(ctx, id, dto.AddMessageRequestDto{Path: "concepts/dsa/01-foundations/nope.md", By: "owner", Text: "x"}); status(err) != http.StatusNotFound {
		t.Errorf("missing page: %v", err)
	}
}

func TestCheckForChanges(t *testing.T) {
	uc, sync, dir := setup(t)
	ctx := context.Background()

	if err := uc.CheckForChanges(ctx); err != nil {
		t.Fatal(err)
	}
	v := uc.GetVersion(ctx).Version
	if err := uc.CheckForChanges(ctx); err != nil || uc.GetVersion(ctx).Version != v || sync.calls != 0 {
		t.Fatalf("no change should do nothing: v %d sync %d", uc.GetVersion(ctx).Version, sync.calls)
	}

	// A comment resolved by hand: version bumps, no sync.
	p := filepath.Join(dir, "reviews/dsa/01-foundations")
	_ = os.MkdirAll(p, 0o755)
	_ = os.WriteFile(filepath.Join(p, "big-o.json"), []byte(`{"comments":[]}`), 0o644)
	_ = uc.CheckForChanges(ctx)
	if uc.GetVersion(ctx).Version != v+1 || sync.calls != 0 {
		t.Errorf("reviews change: v %d sync %d", uc.GetVersion(ctx).Version, sync.calls)
	}

	// A page fixed by an agent: sync and bump.
	_ = os.WriteFile(filepath.Join(dir, bigO), []byte("---\nstatus: draft\n---\n# Big-O, fixed\n"), 0o644)
	_ = uc.CheckForChanges(ctx)
	if uc.GetVersion(ctx).Version != v+2 || sync.calls != 1 {
		t.Errorf("page change: v %d sync %d", uc.GetVersion(ctx).Version, sync.calls)
	}

	// A write through the API is not counted twice by the watcher.
	_, _ = uc.AddComment(ctx, dto.AddCommentRequestDto{Path: bigO, Quote: "q", Body: "b"})
	after := uc.GetVersion(ctx).Version
	_ = uc.CheckForChanges(ctx)
	if uc.GetVersion(ctx).Version != after {
		t.Errorf("own write counted again: %d → %d", after, uc.GetVersion(ctx).Version)
	}
}
