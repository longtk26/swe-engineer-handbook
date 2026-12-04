package configs

import (
	"fmt"
	"os"
	"path/filepath"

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
		Logger: LoggerConfig{
			Level:  getEnv("LOG_LEVEL", "info"),
			Format: getEnv("LOG_FORMAT", "console"),
		},
	}, nil
}

func getEnv(key string, fallback string) string {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	return value
}
