package internal

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/dto"
	usecases "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/internal/use-cases"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg"
)

type ReviewPresenter struct {
	uc usecases.IReviewUseCases
}

func NewReviewPresenter(uc usecases.IReviewUseCases) *ReviewPresenter {
	return &ReviewPresenter{uc: uc}
}

func (p *ReviewPresenter) GetVersion(c *gin.Context) {
	c.Header("Cache-Control", "no-store")
	c.JSON(http.StatusOK, p.uc.GetVersion(c.Request.Context()))
}

func (p *ReviewPresenter) GetPage(c *gin.Context) {
	query, _ := pkg.GetQuery[dto.PageQueryDto](c)
	response, err := p.uc.GetPage(c.Request.Context(), query)
	if err != nil {
		_ = c.Error(err)
		return
	}
	c.Header("Cache-Control", "no-store")
	c.JSON(http.StatusOK, response)
}

func (p *ReviewPresenter) ApprovePage(c *gin.Context) {
	response, err := p.uc.ApprovePage(c.Request.Context(), pkg.MustGetBody[dto.ApproveRequestDto](c))
	if err != nil {
		_ = c.Error(err)
		return
	}
	c.JSON(http.StatusOK, response)
}

func (p *ReviewPresenter) AddComment(c *gin.Context) {
	response, err := p.uc.AddComment(c.Request.Context(), pkg.MustGetBody[dto.AddCommentRequestDto](c))
	if err != nil {
		_ = c.Error(err)
		return
	}
	c.JSON(http.StatusCreated, response)
}

func (p *ReviewPresenter) UpdateComment(c *gin.Context) {
	response, err := p.uc.UpdateComment(c.Request.Context(),
		pkg.MustGetParams[dto.CommentParamsDto](c), pkg.MustGetBody[dto.UpdateCommentRequestDto](c))
	if err != nil {
		_ = c.Error(err)
		return
	}
	c.JSON(http.StatusOK, response)
}

func (p *ReviewPresenter) AddMessage(c *gin.Context) {
	response, err := p.uc.AddMessage(c.Request.Context(),
		pkg.MustGetParams[dto.CommentParamsDto](c), pkg.MustGetBody[dto.AddMessageRequestDto](c))
	if err != nil {
		_ = c.Error(err)
		return
	}
	c.JSON(http.StatusCreated, response)
}

func (p *ReviewPresenter) DeleteComment(c *gin.Context) {
	query, _ := pkg.GetQuery[dto.PageQueryDto](c)
	if err := p.uc.DeleteComment(c.Request.Context(), pkg.MustGetParams[dto.CommentParamsDto](c), query); err != nil {
		_ = c.Error(err)
		return
	}
	c.Status(http.StatusNoContent)
}
