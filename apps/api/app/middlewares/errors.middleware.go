package middlewares

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg/exceptions"
	"github.com/rs/zerolog"
)

// ErrorMiddleware converts the last error passed to c.Error(err) into a JSON response:
// { "code": "...", "message": "..." }. 5xx errors are logged with their cause and never leak details.
func ErrorMiddleware(logger zerolog.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Next()

		if len(c.Errors) == 0 {
			return
		}
		err := c.Errors.Last().Err

		var appErr *exceptions.AppError
		if errors.As(err, &appErr) {
			if appErr.Status >= http.StatusInternalServerError {
				logger.Error().Err(appErr.Err).Str("path", c.FullPath()).Msg(appErr.Message)
			}
			c.JSON(appErr.Status, gin.H{"code": appErr.Code, "message": appErr.Message})
			return
		}

		logger.Error().Err(err).Str("path", c.FullPath()).Msg("unhandled error")
		c.JSON(http.StatusInternalServerError, gin.H{"code": "INTERNAL_SERVER_ERROR", "message": "Internal server error"})
	}
}
