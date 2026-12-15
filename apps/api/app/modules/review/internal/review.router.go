package internal

import (
	"github.com/gin-gonic/gin"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/middlewares"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/dto"
	"github.com/longtk26/swe-engineer-handbook/apps/api/configs"
	"github.com/rs/zerolog"
)

type ReviewRouter struct {
	presenter *ReviewPresenter
}

func NewReviewRouter(presenter *ReviewPresenter) *ReviewRouter {
	return &ReviewRouter{presenter: presenter}
}

// RegisterRoutes adds the review routes only when REVIEW_ENABLED is on. They write into the
// repository and have no auth, so they exist only on the owner's machine (F10), never on Render.
func RegisterRoutes(router *gin.Engine, rr *ReviewRouter, cfg *configs.Config, logger zerolog.Logger) {
	if !cfg.Review.Enabled {
		return
	}
	rr.Register(router)
	logger.Info().Str("dir", cfg.Content.Dir).Msg("review mode on: pages and reviews/ are writable")
}

func (rr *ReviewRouter) Register(router *gin.Engine) {
	review := router.Group("api/v1/review")
	{
		review.GET("/version", rr.presenter.GetVersion)
		review.GET("/page", middlewares.ValidateQueryParams[dto.PageQueryDto](), rr.presenter.GetPage)
		review.POST("/approve", middlewares.ValidateRequestBody[dto.ApproveRequestDto](), rr.presenter.ApprovePage)
		review.POST("/comments", middlewares.ValidateRequestBody[dto.AddCommentRequestDto](), rr.presenter.AddComment)
		review.PATCH("/comments/:id",
			middlewares.ValidateURIParams[dto.CommentParamsDto](),
			middlewares.ValidateRequestBody[dto.UpdateCommentRequestDto](),
			rr.presenter.UpdateComment)
		review.POST("/comments/:id/messages",
			middlewares.ValidateURIParams[dto.CommentParamsDto](),
			middlewares.ValidateRequestBody[dto.AddMessageRequestDto](),
			rr.presenter.AddMessage)
		review.DELETE("/comments/:id",
			middlewares.ValidateURIParams[dto.CommentParamsDto](),
			middlewares.ValidateQueryParams[dto.PageQueryDto](),
			rr.presenter.DeleteComment)
	}
}
