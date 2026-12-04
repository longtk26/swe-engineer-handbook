package middlewares

import (
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/time/rate"
)

var (
	DEFAULT_RATE_LIMIT     rate.Limit = 100 // requests per second per client IP
	DEFAULT_BURST_SIZE     int        = 100
	SHORT_TERM_RATE_LIMIT  rate.Limit = 10
	SHORT_TERM_BURST_SIZE  int        = 10
	MEDIUM_TERM_RATE_LIMIT rate.Limit = 1
	MEDIUM_TERM_BURST_SIZE int        = 5
)

// ipRateLimiter keeps one token bucket per client IP and evicts idle IPs.
type ipRateLimiter struct {
	mu       sync.Mutex
	limit    rate.Limit
	burst    int
	visitors map[string]*visitor
}

type visitor struct {
	limiter  *rate.Limiter
	lastSeen time.Time
}

func newIPRateLimiter(limit rate.Limit, burst int) *ipRateLimiter {
	rl := &ipRateLimiter{limit: limit, burst: burst, visitors: make(map[string]*visitor)}
	go rl.evictIdle(time.Minute, 3*time.Minute)
	return rl
}

func (rl *ipRateLimiter) allow(ip string) bool {
	rl.mu.Lock()
	defer rl.mu.Unlock()
	v, ok := rl.visitors[ip]
	if !ok {
		v = &visitor{limiter: rate.NewLimiter(rl.limit, rl.burst)}
		rl.visitors[ip] = v
	}
	v.lastSeen = time.Now()
	return v.limiter.Allow()
}

func (rl *ipRateLimiter) evictIdle(every, idle time.Duration) {
	for range time.Tick(every) {
		rl.mu.Lock()
		for ip, v := range rl.visitors {
			if time.Since(v.lastSeen) > idle {
				delete(rl.visitors, ip)
			}
		}
		rl.mu.Unlock()
	}
}

func rateLimitHandler(limit rate.Limit, burst int) gin.HandlerFunc {
	limiter := newIPRateLimiter(limit, burst)
	return func(c *gin.Context) {
		if !limiter.allow(c.ClientIP()) {
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{"code": "TOO_MANY_REQUESTS", "message": "Too many requests"})
			return
		}
		c.Next()
	}
}

// RateLimitMiddleware is the global limit: 100 req/s per IP. Attached to the engine in app.go.
func RateLimitMiddleware() gin.HandlerFunc {
	return rateLimitHandler(DEFAULT_RATE_LIMIT, DEFAULT_BURST_SIZE)
}

// ShortTermRateLimitMiddleware: 10 req/s per IP, for expensive endpoints.
func ShortTermRateLimitMiddleware() gin.HandlerFunc {
	return rateLimitHandler(SHORT_TERM_RATE_LIMIT, SHORT_TERM_BURST_SIZE)
}

// MediumTermRateLimitMiddleware: 1 req/s per IP with bursts of 5, for credential endpoints.
func MediumTermRateLimitMiddleware() gin.HandlerFunc {
	return rateLimitHandler(MEDIUM_TERM_RATE_LIMIT, MEDIUM_TERM_BURST_SIZE)
}
