package database

import (
	"context"
	"fmt"
	"log"
	"os"
	"time"

	"github.com/longtk26/swe-engineer-handbook/apps/api/configs"
	"github.com/rs/zerolog"
	"go.uber.org/fx"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	gormlogger "gorm.io/gorm/logger"
)

func NewDatabaseModule() fx.Option {
	return fx.Options(
		fx.Provide(
			NewGormDB,
			NewTransaction,
		),
		fx.Invoke(registerLifecycle),
	)
}

// NewGormDB opens and pings the connection; startup fails if the database is unreachable.
func NewGormDB(cfg *configs.Config, logger zerolog.Logger) (*gorm.DB, error) {
	dsn := cfg.Database.URL
	if dsn == "" {
		dsn = fmt.Sprintf(
			"host=%s user=%s password=%s dbname=%s port=%s sslmode=disable TimeZone=UTC",
			cfg.Database.Host, cfg.Database.User, cfg.Database.Password, cfg.Database.DBName, cfg.Database.Port,
		)
	}
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		TranslateError: true, // unique violations become gorm.ErrDuplicatedKey
		Logger: gormlogger.New(log.New(os.Stdout, "\r\n", log.LstdFlags), gormlogger.Config{
			SlowThreshold:             200 * time.Millisecond,
			LogLevel:                  gormlogger.Warn,
			IgnoreRecordNotFoundError: true,               // a miss is a normal result: finders return nil, nil
			ParameterizedQueries:      cfg.IsProduction(), // keep user data out of production logs
			Colorful:                  !cfg.IsProduction(),
		}),
	})
	if err != nil {
		return nil, fmt.Errorf("connect database: %w", err)
	}
	logger.Info().Bool("url", cfg.Database.URL != "").Msg("database connected")
	return db, nil
}

func registerLifecycle(lifecycle fx.Lifecycle, db *gorm.DB) {
	lifecycle.Append(fx.Hook{
		OnStop: func(ctx context.Context) error {
			sqlDB, err := db.DB()
			if err != nil {
				return err
			}
			return sqlDB.Close()
		},
	})
}
