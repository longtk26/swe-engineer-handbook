run:
	go run cmd/main.go

test:
	go test ./...

# Needs DATABASE_URL pointing at a disposable database
test-db:
	go test -tags=integration ./...

lint:
	test -z "$$(gofmt -l .)"
	go vet ./...

db:
	docker compose up -d postgres

newmg:
	migrate create -ext sql -dir migrations $(name)

mgup:
	@bash scripts/migrate-up.sh $(steps)

mgdown:
	@bash scripts/migrate-down.sh $(steps)

mgupto:
	@bash scripts/migrate-upto.sh $(version)

mgdownto:
	@bash scripts/migrate-downto.sh $(version)

.PHONY: run test test-db lint db newmg mgup mgdown mgupto mgdownto
