package files

import (
	"bytes"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"hash/fnv"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"strconv"
	"strings"

	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/domain/entity"
	reviewout "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/ports/out"
	"github.com/longtk26/swe-engineer-handbook/apps/api/configs"
)

var _ reviewout.IReviewFiles = (*Store)(nil)

// Store is the handbook repository on disk, opened as an os.Root at CONTENT_DIR.
type Store struct {
	dir string
}

func NewStore(cfg *configs.Config) reviewout.IReviewFiles {
	return &Store{dir: cfg.Content.Dir}
}

// newStoreAt is used by tests.
func newStoreAt(dir string) *Store { return &Store{dir: dir} }

func (s *Store) open() (*os.Root, error) { return os.OpenRoot(s.dir) }

func (s *Store) ReadText(p string) (string, error) {
	root, err := s.open()
	if err != nil {
		return "", err
	}
	defer root.Close()
	b, err := root.ReadFile(filepath.FromSlash(p))
	return string(b), err
}

func (s *Store) WriteText(p, content string) error {
	root, err := s.open()
	if err != nil {
		return err
	}
	defer root.Close()
	return writeAtomic(root, p, []byte(content))
}

func (s *Store) ReadComments(page entity.PagePath) (entity.CommentFile, error) {
	file := entity.CommentFile{Page: page.SourcePath(), Comments: []entity.Comment{}}
	raw, err := s.ReadText(page.ReviewPath())
	if errors.Is(err, fs.ErrNotExist) {
		return file, nil
	}
	if err != nil {
		return file, err
	}
	if strings.TrimSpace(raw) == "" {
		return file, nil
	}
	if err := json.Unmarshal([]byte(raw), &file); err != nil {
		return file, err
	}
	// Agents edit these files by hand: missing fields stay empty, but the page is always this one.
	file.Page = page.SourcePath()
	if file.Comments == nil {
		file.Comments = []entity.Comment{}
	}
	for i := range file.Comments {
		if file.Comments[i].Thread == nil {
			file.Comments[i].Thread = []entity.Message{}
		}
	}
	return file, nil
}

func (s *Store) WriteComments(page entity.PagePath, file entity.CommentFile) error {
	root, err := s.open()
	if err != nil {
		return err
	}
	defer root.Close()

	p := page.ReviewPath()
	if len(file.Comments) == 0 {
		if err := root.Remove(filepath.FromSlash(p)); err != nil && !errors.Is(err, fs.ErrNotExist) {
			return err
		}
		// Remove the section and track folders when they are empty; reviews/ itself stays.
		for dir := path.Dir(p); dir != "reviews" && dir != "."; dir = path.Dir(dir) {
			if root.Remove(filepath.FromSlash(dir)) != nil {
				break
			}
		}
		return nil
	}

	file.Page = page.SourcePath()
	for i := range file.Comments {
		if file.Comments[i].Thread == nil {
			file.Comments[i].Thread = []entity.Message{} // always written, as [] when empty
		}
	}
	var buf bytes.Buffer
	enc := json.NewEncoder(&buf)
	enc.SetEscapeHTML(false)
	enc.SetIndent("", "  ")
	if err := enc.Encode(file); err != nil {
		return err
	}
	if err := root.MkdirAll(filepath.FromSlash(path.Dir(p)), 0o755); err != nil {
		return err
	}
	return writeAtomic(root, p, buf.Bytes())
}

// writeAtomic writes next to the target and renames over it, so a reader never sees half a file.
func writeAtomic(root *os.Root, p string, data []byte) error {
	target := filepath.FromSlash(p)
	mode := fs.FileMode(0o644)
	if info, err := root.Stat(target); err == nil {
		mode = info.Mode().Perm()
	}
	suffix := make([]byte, 4)
	_, _ = rand.Read(suffix)
	tmp := filepath.Join(filepath.Dir(target), "."+filepath.Base(target)+"."+hex.EncodeToString(suffix)+".tmp")
	if err := root.WriteFile(tmp, data, mode); err != nil {
		return err
	}
	if err := root.Rename(tmp, target); err != nil {
		_ = root.Remove(tmp)
		return err
	}
	return nil
}

// Fingerprint hashes the name, size and modification time of every followed file. A few hundred
// stat calls every two seconds, no reads.
func (s *Store) Fingerprint() (reviewout.Fingerprint, error) {
	root, err := s.open()
	if err != nil {
		return reviewout.Fingerprint{}, err
	}
	defer root.Close()
	fsys := root.FS()

	content := fnv.New64a()
	if info, err := fs.Stat(fsys, "README.md"); err == nil {
		addFile(content, "README.md", info)
	}
	if err := walk(fsys, "concepts", content, func(name string) bool {
		switch strings.ToLower(path.Ext(name)) {
		case ".md", ".svg", ".gif", ".png":
			return true
		}
		return false
	}); err != nil {
		return reviewout.Fingerprint{}, err
	}
	reviews := fnv.New64a()
	if err := walk(fsys, "reviews", reviews, func(name string) bool {
		return strings.HasSuffix(name, ".json") && !strings.HasPrefix(path.Base(name), ".")
	}); err != nil {
		return reviewout.Fingerprint{}, err
	}
	return reviewout.Fingerprint{Content: content.Sum64(), Reviews: reviews.Sum64()}, nil
}

type hash interface{ Write([]byte) (int, error) }

func walk(fsys fs.FS, dir string, h hash, follow func(string) bool) error {
	err := fs.WalkDir(fsys, dir, func(p string, d fs.DirEntry, err error) error {
		if err != nil {
			if errors.Is(err, fs.ErrNotExist) {
				return nil
			}
			return err
		}
		if d.IsDir() || !follow(p) {
			return nil
		}
		info, err := d.Info()
		if err != nil {
			return nil // removed while walking: the next scan sees it
		}
		addFile(h, p, info)
		return nil
	})
	if errors.Is(err, fs.ErrNotExist) {
		return nil
	}
	return err
}

func addFile(h hash, p string, info fs.FileInfo) {
	_, _ = h.Write([]byte(p + "\x00" + strconv.FormatInt(info.Size(), 10) + "\x00" +
		strconv.FormatInt(info.ModTime().UnixNano(), 10) + "\n"))
}
