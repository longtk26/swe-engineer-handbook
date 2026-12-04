package internal

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/dto"
	usecases "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/internal/use-cases"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg"
)

type ContentPresenter struct {
	uc usecases.IContentUseCases
}

func NewContentPresenter(uc usecases.IContentUseCases) *ContentPresenter {
	return &ContentPresenter{uc: uc}
}

func (p *ContentPresenter) ListTracks(c *gin.Context) {
	response, err := p.uc.ListTracks(c.Request.Context())
	if err != nil {
		_ = c.Error(err)
		return
	}
	c.JSON(http.StatusOK, response)
}

func (p *ContentPresenter) GetTrack(c *gin.Context) {
	response, err := p.uc.GetTrack(c.Request.Context(), pkg.MustGetParams[dto.TrackParamsDto](c))
	if err != nil {
		_ = c.Error(err)
		return
	}
	c.JSON(http.StatusOK, response)
}

func (p *ContentPresenter) GetSectionPage(c *gin.Context) {
	response, err := p.uc.GetSectionPage(c.Request.Context(), pkg.MustGetParams[dto.SectionParamsDto](c))
	if err != nil {
		_ = c.Error(err)
		return
	}
	c.JSON(http.StatusOK, response)
}

func (p *ContentPresenter) GetConceptPage(c *gin.Context) {
	response, err := p.uc.GetConceptPage(c.Request.Context(), pkg.MustGetParams[dto.ConceptParamsDto](c))
	if err != nil {
		_ = c.Error(err)
		return
	}
	c.JSON(http.StatusOK, response)
}

func (p *ContentPresenter) GetAsset(c *gin.Context) {
	asset, err := p.uc.OpenAsset(c.Request.Context(), c.Param("path"))
	if err != nil {
		_ = c.Error(err)
		return
	}
	defer asset.Content.Close()

	header := c.Writer.Header()
	header.Set("Cache-Control", "public, max-age=300")
	header.Set("X-Content-Type-Options", "nosniff")
	if strings.HasSuffix(strings.ToLower(asset.Name), ".svg") {
		// An SVG opened on its own must not run scripts or load anything.
		header.Set("Content-Type", "image/svg+xml")
		header.Set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox")
	}
	http.ServeContent(c.Writer, c.Request, asset.Name, asset.ModTime, asset.Content)
}
