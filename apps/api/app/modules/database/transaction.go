package database

import (
	"context"

	"github.com/rs/zerolog"
	"gorm.io/gorm"
)

type txContextKey struct{}

type TransactionStruct struct {
	db     *gorm.DB
	logger zerolog.Logger
}

func NewTransaction(db *gorm.DB, logger zerolog.Logger) *TransactionStruct {
	return &TransactionStruct{db: db, logger: logger}
}

// NewNoopTransaction runs callbacks without a database transaction.
// Only for unit tests with in-memory repositories.
func NewNoopTransaction() *TransactionStruct {
	return &TransactionStruct{logger: zerolog.Nop()}
}

// Execute runs fc inside one database transaction: commit when fc returns nil, rollback on error or panic.
// A call made while a transaction is already in ctx joins it instead of opening a new one.
func (ts *TransactionStruct) Execute(ctx context.Context, fc func(ctx context.Context) error) error {
	if ts.db == nil {
		return fc(ctx)
	}
	if tx, ok := ctx.Value(txContextKey{}).(*gorm.DB); ok && tx != nil {
		return fc(ctx)
	}

	tx := ts.db.WithContext(ctx).Begin()
	if err := tx.Error; err != nil {
		ts.logger.Error().Err(err).Msg("failed to begin transaction")
		return err
	}
	txCtx := context.WithValue(ctx, txContextKey{}, tx)

	defer func() {
		if r := recover(); r != nil {
			ts.logger.Error().Interface("panic", r).Msg("panic during transaction, rolling back")
			tx.Rollback()
			panic(r)
		}
	}()

	if err := fc(txCtx); err != nil {
		if rbErr := tx.Rollback().Error; rbErr != nil {
			ts.logger.Error().Err(rbErr).Msg("transaction rollback failed")
		}
		ts.logger.Debug().Err(err).Msg("transaction rolled back")
		return err
	}
	return tx.Commit().Error
}

// GetDBFromContext returns the transaction stored in ctx, or fallback (bound to ctx) when there is none.
func GetDBFromContext(ctx context.Context, fallback *gorm.DB) *gorm.DB {
	if ctx == nil {
		return fallback
	}
	if tx, ok := ctx.Value(txContextKey{}).(*gorm.DB); ok && tx != nil {
		return tx
	}
	return fallback.WithContext(ctx)
}
