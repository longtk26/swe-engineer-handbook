package internal

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/middlewares"
	"github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/dto"
	usecases "github.com/longtk26/swe-engineer-handbook/apps/api/app/modules/review/internal/use-cases"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg"
	"github.com/rs/zerolog"
)

// stubUseCases records AddMessage; the rest are not reached by these tests.
type stubUseCases struct {
	usecases.IReviewUseCases
	got *dto.AddMessageRequestDto
}

func (s *stubUseCases) AddMessage(_ context.Context, params dto.CommentParamsDto, body dto.AddMessageRequestDto) (dto.CommentResponseDto, error) {
	s.got = &body
	return dto.CommentResponseDto{ID: params.ID, Status: "open", Thread: []dto.MessageResponseDto{{By: body.By, Text: body.Text}}}, nil
}

func TestAddMessageRoute(t *testing.T) {
	gin.SetMode(gin.TestMode)
	pkg.RegisterJSONTagNames()
	pkg.RegisterValidators()
	stub := &stubUseCases{}
	engine := gin.New()
	engine.Use(middlewares.ErrorMiddleware(zerolog.Nop()))
	NewReviewRouter(NewReviewPresenter(stub)).Register(engine)

	post := func(body string) *httptest.ResponseRecorder {
		w := httptest.NewRecorder()
		req := httptest.NewRequest(http.MethodPost, "/api/v1/review/comments/c1a2b3c4/messages", strings.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		engine.ServeHTTP(w, req)
		return w
	}

	w := post(`{"path":" concepts/dsa/01-foundations/big-o.md ","by":"owner","text":"  And the best case?  "}`)
	if w.Code != http.StatusCreated || stub.got == nil || stub.got.Text != "And the best case?" ||
		stub.got.Path != "concepts/dsa/01-foundations/big-o.md" || !strings.Contains(w.Body.String(), `"thread":[{"by":"owner"`) {
		t.Fatalf("valid message: %d %s %+v", w.Code, w.Body.String(), stub.got)
	}

	for name, body := range map[string]string{
		"unknown author": `{"path":"concepts/dsa/01-foundations/big-o.md","by":"gpt","text":"x"}`,
		"empty text":     `{"path":"concepts/dsa/01-foundations/big-o.md","by":"owner","text":"   "}`,
		"too long":       `{"path":"concepts/dsa/01-foundations/big-o.md","by":"claude","text":"` + strings.Repeat("a", 8001) + `"}`,
		"no path":        `{"by":"owner","text":"x"}`,
	} {
		w := post(body)
		if w.Code != http.StatusBadRequest || !strings.Contains(w.Body.String(), "VALIDATION_ERROR") {
			t.Errorf("%s: %d %s", name, w.Code, w.Body.String())
		}
	}
}
