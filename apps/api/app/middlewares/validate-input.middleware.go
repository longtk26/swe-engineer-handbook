package middlewares

import (
	"encoding/json"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/gin-gonic/gin/binding"
	"github.com/longtk26/swe-engineer-handbook/apps/api/pkg"
)

// Normalizer is implemented by DTOs that clean input (e.g. trim spaces) before validation.
type Normalizer interface {
	Normalize()
}

// ValidateRequestBody decodes the JSON body into T, calls Normalize() when T implements it,
// validates the `binding` tags, and stores the result for pkg.MustGetBody[T](c).
func ValidateRequestBody[T any]() gin.HandlerFunc {
	return func(c *gin.Context) {
		var obj T
		if err := json.NewDecoder(c.Request.Body).Decode(&obj); err != nil {
			abortWithValidationErrors(c, err)
			return
		}
		if normalizer, ok := any(&obj).(Normalizer); ok {
			normalizer.Normalize()
		}
		if err := binding.Validator.ValidateStruct(obj); err != nil {
			abortWithValidationErrors(c, err)
			return
		}
		c.Set("body", obj)
		c.Next()
	}
}

// ValidateQueryParams binds and validates query parameters into T for pkg.GetQuery[T](c).
func ValidateQueryParams[T any]() gin.HandlerFunc {
	return func(c *gin.Context) {
		var obj T
		if err := c.ShouldBindQuery(&obj); err != nil {
			abortWithValidationErrors(c, err)
			return
		}
		c.Set("query", obj)
		c.Next()
	}
}

// ValidateURIParams binds and validates path parameters (`uri` tags) into T for pkg.MustGetParams[T](c).
func ValidateURIParams[T any]() gin.HandlerFunc {
	return func(c *gin.Context) {
		var obj T
		if err := c.ShouldBindUri(&obj); err != nil {
			abortWithValidationErrors(c, err)
			return
		}
		c.Set("params", obj)
		c.Next()
	}
}

func abortWithValidationErrors(c *gin.Context, err error) {
	c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{
		"code":    "VALIDATION_ERROR",
		"message": "Validation failed",
		"errors":  pkg.FormatValidationErrors(err),
	})
}
