package configs

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/joho/godotenv"
)

// LoadConfig reads configuration from the environment. A .env file is optional:
// real environment variables always win.
func LoadConfig() (*Config, error) {
	_ = godotenv.Load()

	contentDir, err := filepath.Abs(getEnv("CONTENT_DIR", "../.."))
	if err != nil {
		return nil, fmt.Errorf("invalid CONTENT_DIR: %w", err)
	}
	if _, err := os.Stat(filepath.Join(contentDir, "concepts")); err != nil {
		return nil, fmt.Errorf("CONTENT_DIR %q has no concepts/ folder: %w", contentDir, err)
	}

	return &Config{
		Server: ServerConfig{
			Port: getEnv("PORT", "8090"),
			Env:  getEnv("ENV", "development"),
		},
		Database: DatabaseConfig{
			URL:      os.Getenv("DATABASE_URL"),
			Host:     getEnv("DB_HOST", "localhost"),
			Port:     getEnv("DB_PORT", "5433"),
			User:     getEnv("DB_USER", "postgres"),
			Password: getEnv("DB_PASSWORD", "postgres"),
			DBName:   getEnv("DB_NAME", "handbook"),
		},
		Content: ContentConfig{Dir: contentDir},
		Review:  ReviewConfig{Enabled: isOn(os.Getenv("REVIEW_ENABLED"))},
		Logger: LoggerConfig{
			Level:  getEnv("LOG_LEVEL", "info"),
			Format: getEnv("LOG_FORMAT", "console"),
		},
	}, nil
}

// isOn reads a yes/no switch: true, 1, yes and on (any case) turn it on.
func isOn(value string) bool {
	switch strings.ToLower(strings.TrimSpace(value)) {
	case "true", "1", "yes", "on":
		return true
	}
	return false
}

func getEnv(key string, fallback string) string {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	return value
}
