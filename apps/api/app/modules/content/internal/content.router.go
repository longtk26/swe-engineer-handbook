package internal

import (
	"github.com/gin-gonic/gin"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/middlewares"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/content/dto"
)

type ContentRouter struct {
	presenter *ContentPresenter
}

func RegisterRoutes(router *gin.Engine, cr *ContentRouter) {
	cr.Register(router)
}

func NewContentRouter(presenter *ContentPresenter) *ContentRouter {
	return &ContentRouter{presenter: presenter}
}

// Register adds the public, read-only handbook routes. There is no auth: the handbook is public.
func (cr *ContentRouter) Register(router *gin.Engine) {
	api := router.Group("api/v1")
	{
		api.GET("/tracks", cr.presenter.ListTracks)
		api.GET("/tracks/:track", middlewares.ValidateURIParams[dto.TrackParamsDto](), cr.presenter.GetTrack)
		api.GET("/pages/:track/:section", middlewares.ValidateURIParams[dto.SectionParamsDto](), cr.presenter.GetSectionPage)
		api.GET("/pages/:track/:section/:slug", middlewares.ValidateURIParams[dto.ConceptParamsDto](), cr.presenter.GetConceptPage)
		api.GET("/assets/*path", cr.presenter.GetAsset)
	}
}
