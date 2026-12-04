package usecases

import (
	"context"
	"path"
	"strings"

	contentout "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/ports/out"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg/exceptions"
)

// assetTypes are the files a page may embed. Markdown and anything else stay private to the API.
var assetTypes = map[string]bool{".svg": true, ".png": true, ".jpg": true, ".jpeg": true, ".gif": true, ".webp": true}

const maxAssetPath = 300

// OpenAsset opens an image next to a page, e.g. "ai/01-how-llms-work/diagrams/generation-loop.drawio.svg".
// The caller closes the returned asset.
func (uc *ContentUseCases) OpenAsset(_ context.Context, rawPath string) (*contentout.Asset, error) {
	p := strings.TrimPrefix(rawPath, "/")
	if p == "" || len(p) > maxAssetPath || strings.Contains(p, "\\") || path.Clean(p) != p {
		return nil, exceptions.ErrBadRequest("Invalid asset path", nil)
	}
	for _, segment := range strings.Split(p, "/") {
		if strings.HasPrefix(segment, ".") {
			return nil, exceptions.ErrBadRequest("Invalid asset path", nil)
		}
	}
	if !assetTypes[strings.ToLower(path.Ext(p))] {
		return nil, exceptions.ErrNotFound("Asset not found", nil)
	}
	asset, err := uc.source.OpenAsset(p)
	if err != nil {
		return nil, exceptions.ErrInternalServerError("Failed to open asset", err)
	}
	if asset == nil {
		return nil, exceptions.ErrNotFound("Asset not found", nil)
	}
	return asset, nil
}
