package files

import (
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/domain/entity"
)

func fixture(t *testing.T) (*Store, string) {
	t.Helper()
	dir := t.TempDir()
	for p, body := range map[string]string{
		"README.md":                          "# Handbook\n",
		"concepts/dsa/README.md":             "# DSA\n",
		"concepts/dsa/01-foundations/big.md": "---\nstatus: draft\n---\n# Big\n",
	} {
		full := filepath.Join(dir, filepath.FromSlash(p))
		if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(full, []byte(body), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	if err := os.Mkdir(filepath.Join(dir, "reviews"), 0o755); err != nil {
		t.Fatal(err)
	}
	return newStoreAt(dir), dir
}

func TestCommentsRoundTripAndCleanup(t *testing.T) {
	s, dir := fixture(t)
	page := entity.PagePath{Track: "dsa", Section: "01-foundations", Name: "big"}

	file, err := s.ReadComments(page)
	if err != nil || len(file.Comments) != 0 || file.Page != "concepts/dsa/01-foundations/big.md" {
		t.Fatalf("empty read: %+v %v", file, err)
	}

	now := time.Date(2026, 12, 15, 10, 0, 0, 0, time.UTC)
	c := entity.NewComment("O(n²) <b>", "", "", "How it works", "Explain why", now)
	file.Comments = append(file.Comments, c)
	if err := s.WriteComments(page, file); err != nil {
		t.Fatal(err)
	}
	raw, err := os.ReadFile(filepath.Join(dir, "reviews/dsa/01-foundations/big.json"))
	if err != nil {
		t.Fatal(err)
	}
	text := string(raw)
	if !strings.HasSuffix(text, "}\n") || !strings.Contains(text, "\n  \"comments\": [\n") ||
		!strings.Contains(text, `"quote": "O(n²) <b>"`) || !strings.Contains(text, `"createdAt": "2026-12-15T10:00:00Z"`) {
		t.Errorf("file format:\n%s", text)
	}

	file, _ = s.ReadComments(page)
	file.Comments[0].SetStatus(entity.CommentResolved, now.Add(time.Hour))
	if file.Comments[0].ResolvedAt != "2026-12-15T11:00:00Z" {
		t.Errorf("resolvedAt %q", file.Comments[0].ResolvedAt)
	}
	file.Comments[0].SetStatus(entity.CommentOpen, now)
	if file.Comments[0].ResolvedAt != "" {
		t.Error("reopen should clear resolvedAt")
	}

	file.Comments = nil
	if err := s.WriteComments(page, file); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(filepath.Join(dir, "reviews/dsa")); !errors.Is(err, fs.ErrNotExist) {
		t.Errorf("empty folders should be removed: %v", err)
	}
	if _, err := os.Stat(filepath.Join(dir, "reviews")); err != nil {
		t.Errorf("reviews/ must stay: %v", err)
	}
}

func TestLenientRead(t *testing.T) {
	s, dir := fixture(t)
	page := entity.PagePath{Track: "dsa", Section: "01-foundations", Name: "big"}
	p := filepath.Join(dir, "reviews/dsa/01-foundations")
	_ = os.MkdirAll(p, 0o755)
	_ = os.WriteFile(filepath.Join(p, "big.json"), []byte(`{"comments":[{"id":"c1","quote":"x","status":"resolved","reply":"old field, ignored"}]}`), 0o644)
	file, err := s.ReadComments(page)
	if err != nil || len(file.Comments) != 1 || file.Comments[0].Status != "resolved" || file.Page == "" {
		t.Fatalf("%+v %v", file, err)
	}
	if file.Comments[0].Thread == nil || len(file.Comments[0].Thread) != 0 {
		t.Errorf("a missing thread reads as empty, not nil: %#v", file.Comments[0].Thread)
	}
}

func TestThreadRoundTrip(t *testing.T) {
	s, dir := fixture(t)
	page := entity.PagePath{Track: "dsa", Section: "01-foundations", Name: "big"}
	now := time.Date(2026, 12, 15, 10, 0, 0, 0, time.UTC)

	c := entity.NewComment("q", "", "", "", "Why?", now)
	_ = s.WriteComments(page, entity.CommentFile{Comments: []entity.Comment{c}})
	raw, _ := os.ReadFile(filepath.Join(dir, "reviews/dsa/01-foundations/big.json"))
	if !strings.Contains(string(raw), `"thread": []`) {
		t.Errorf("an empty thread is written as []:\n%s", raw)
	}
	if strings.Contains(string(raw), `"reply"`) {
		t.Error("reply is gone from the format")
	}
	order := []string{`"id"`, `"quote"`, `"prefix"`, `"suffix"`, `"heading"`, `"body"`, `"status"`, `"createdAt"`, `"resolvedAt"`, `"thread"`}
	last := -1
	for _, k := range order {
		i := strings.Index(string(raw), k)
		if i < last {
			t.Errorf("field %s out of order", k)
		}
		last = i
	}

	c.AddMessage(entity.ByClaude, "Because <it> grows.", now.Add(time.Minute))
	c.AddMessage(entity.ByOwner, "And for n = 10?", now.Add(2*time.Minute))
	_ = s.WriteComments(page, entity.CommentFile{Comments: []entity.Comment{c}})
	file, err := s.ReadComments(page)
	if err != nil || len(file.Comments[0].Thread) != 2 {
		t.Fatalf("%+v %v", file, err)
	}
	m := file.Comments[0].Thread[0]
	if m.By != "claude" || m.Text != "Because <it> grows." || m.At != "2026-12-15T10:01:00Z" {
		t.Errorf("message: %+v", m)
	}
	if file.Comments[0].Thread[1].By != "owner" {
		t.Errorf("order: %+v", file.Comments[0].Thread)
	}
}

func TestWriteTextAndFingerprint(t *testing.T) {
	s, dir := fixture(t)
	before, err := s.Fingerprint()
	if err != nil {
		t.Fatal(err)
	}
	if err := s.WriteText("concepts/dsa/01-foundations/big.md", "---\nstatus: approved\n---\n# Big\n"); err != nil {
		t.Fatal(err)
	}
	got, _ := s.ReadText("concepts/dsa/01-foundations/big.md")
	if !strings.Contains(got, "approved") {
		t.Error("write not read back")
	}
	entries, _ := os.ReadDir(filepath.Join(dir, "concepts/dsa/01-foundations"))
	if len(entries) != 1 {
		t.Errorf("temp file left behind: %v", entries)
	}
	after, _ := s.Fingerprint()
	if after.Content == before.Content || after.Reviews != before.Reviews {
		t.Errorf("content change: %+v → %+v", before, after)
	}

	page := entity.PagePath{Track: "dsa", Section: "01-foundations", Name: "big"}
	_ = s.WriteComments(page, entity.CommentFile{Comments: []entity.Comment{{ID: "c1", Quote: "q", Body: "b"}}})
	last, _ := s.Fingerprint()
	if last.Reviews == after.Reviews || last.Content != after.Content {
		t.Errorf("reviews change: %+v → %+v", after, last)
	}
	if _, err := s.ReadText("../outside.md"); err == nil {
		t.Error("paths outside the root must fail")
	}
}
