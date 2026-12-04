//go:build integration

// Transaction behaviour against a real database: make test-db (DATABASE_URL must point at a disposable database).
package database

import (
	"context"
	"errors"
	"os"
	"testing"

	"github.com/rs/zerolog"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	gormlogger "gorm.io/gorm/logger"
)

func setup(t *testing.T, table string) (*gorm.DB, *TransactionStruct) {
	t.Helper()
	url := os.Getenv("DATABASE_URL")
	if url == "" {
		t.Fatal("DATABASE_URL must be set for integration tests")
	}
	db, err := gorm.Open(postgres.Open(url), &gorm.Config{Logger: gormlogger.Discard})
	if err != nil {
		t.Fatal(err)
	}
	if err := db.Exec("DROP TABLE IF EXISTS " + table).Error; err != nil {
		t.Fatal(err)
	}
	if err := db.Exec("CREATE TABLE " + table + " (id INT PRIMARY KEY)").Error; err != nil {
		t.Fatal(err)
	}
	return db, NewTransaction(db, zerolog.Nop())
}

func insert(ctx context.Context, db *gorm.DB, table string, id int) error {
	return GetDBFromContext(ctx, db).Exec("INSERT INTO "+table+" (id) VALUES (?)", id).Error
}

func count(t *testing.T, db *gorm.DB, table string) int64 {
	t.Helper()
	var n int64
	if err := db.Raw("SELECT COUNT(*) FROM " + table).Scan(&n).Error; err != nil {
		t.Fatal(err)
	}
	return n
}

func TestCommitsAllWritesOnSuccess(t *testing.T) {
	db, tx := setup(t, "tx_test_commit")
	err := tx.Execute(context.Background(), func(ctx context.Context) error {
		if err := insert(ctx, db, "tx_test_commit", 1); err != nil {
			return err
		}
		return insert(ctx, db, "tx_test_commit", 2)
	})
	if err != nil {
		t.Fatal(err)
	}
	if n := count(t, db, "tx_test_commit"); n != 2 {
		t.Fatalf("rows = %d, want 2", n)
	}
}

func TestRollsBackAllWritesOnError(t *testing.T) {
	db, tx := setup(t, "tx_test_rollback")
	err := tx.Execute(context.Background(), func(ctx context.Context) error {
		if err := insert(ctx, db, "tx_test_rollback", 1); err != nil {
			return err
		}
		if err := insert(ctx, db, "tx_test_rollback", 2); err != nil {
			return err
		}
		return errors.New("fail after two writes")
	})
	if err == nil {
		t.Fatal("expected error")
	}
	if n := count(t, db, "tx_test_rollback"); n != 0 {
		t.Fatalf("rows = %d, want 0", n)
	}
}

func TestNestedExecuteJoinsOuterTransaction(t *testing.T) {
	db, tx := setup(t, "tx_test_nested")
	err := tx.Execute(context.Background(), func(ctx context.Context) error {
		if err := tx.Execute(ctx, func(inner context.Context) error {
			return insert(inner, db, "tx_test_nested", 1)
		}); err != nil {
			return err
		}
		return errors.New("outer fails after inner succeeded")
	})
	if err == nil {
		t.Fatal("expected error")
	}
	if n := count(t, db, "tx_test_nested"); n != 0 {
		t.Fatalf("rows = %d, want 0", n)
	}
}

func TestWritesOutsideExecuteAutocommit(t *testing.T) {
	db, _ := setup(t, "tx_test_autocommit")
	if err := insert(context.Background(), db, "tx_test_autocommit", 1); err != nil {
		t.Fatal(err)
	}
	if n := count(t, db, "tx_test_autocommit"); n != 1 {
		t.Fatalf("rows = %d, want 1", n)
	}
}
