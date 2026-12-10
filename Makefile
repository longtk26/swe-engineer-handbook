# Run the handbook website on this machine.
#   make be   Postgres (Docker) + migrations + the Go API on http://127.0.0.1:8090
#   make fe   the Next.js reader on http://localhost:3100, using the API from make be
# Run them in two terminals: be first, then fe.
#   make interview   local mock interviews on http://localhost:8765 (F07; off unless INTERVIEW_ENABLED=true)
#   make dsa p=two-sum [lang=ts]   run a DSA problem against its tests (F08)

API_DIR := apps/api
WEB_DIR := apps/web
INTERVIEW_DIR := apps/interview
DSA := python3 -I practice/dsa/runner.py
lang ?= py
API_PORT ?= 8090
FE_PORT ?= 3100
API_URL := http://127.0.0.1:$(API_PORT)

.DEFAULT_GOAL := help

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-10s %s\n", $$1, $$2}'

be: db migrate ## Postgres + migrations + the API on :8090 (Ctrl+C stops the API only)
	@test -f $(API_DIR)/.env || cp $(API_DIR)/.env.example $(API_DIR)/.env
	cd $(API_DIR) && PORT=$(API_PORT) go run cmd/main.go

fe: ## The reader on :3100, reading from the API of make be
	@test -d $(WEB_DIR)/node_modules || (cd $(WEB_DIR) && pnpm install)
	@curl -fsS -o /dev/null $(API_URL)/health || echo "warning: no API on $(API_URL); start it with make be in another terminal"
	cd $(WEB_DIR) && HANDBOOK_API_URL=$(API_URL) pnpm dev --port $(FE_PORT)

db: ## Start the handbook Postgres (Docker, port 5433) and wait until it is ready
	@docker info > /dev/null 2>&1 || (echo "Docker is not running" && exit 1)
	cd $(API_DIR) && docker compose up -d --wait postgres

migrate: ## Apply pending migrations (needs the migrate CLI: brew install golang-migrate)
	@command -v migrate > /dev/null || (echo "migrate not found: brew install golang-migrate" && exit 1)
	cd $(API_DIR) && bash scripts/migrate-up.sh

db-stop: ## Stop Postgres (data is kept in a Docker volume)
	cd $(API_DIR) && docker compose stop postgres

interview-setup: ## One-time setup for interview practice: Python env, Kokoro and Parakeet models, the Excalidraw whiteboard
	bash $(INTERVIEW_DIR)/scripts/setup.sh

interview: ## Interview practice on :8765, local only (needs INTERVIEW_ENABLED=true in apps/interview/.env)
	@test -d $(INTERVIEW_DIR)/.venv || (echo "run make interview-setup first" && exit 1)
	cd $(INTERVIEW_DIR) && uv run python -m interview

dsa: ## Run a DSA problem against its tests: make dsa p=two-sum [lang=ts] [fresh=1]
	@test -n "$(p)" || (echo "usage: make dsa p=<problem slug> [lang=py|ts] [fresh=1]" && exit 1)
	@$(DSA) run $(p) --lang $(lang) $(if $(fresh),--fresh)

dsa-section: ## Run your solutions in one DSA section: make dsa-section s=02 [lang=ts]
	@test -n "$(s)" || (echo "usage: make dsa-section s=<NN> [lang=py|ts]" && exit 1)
	@$(DSA) section $(s) --lang $(lang)

dsa-review: ## The DSA problems you solved longest ago, to solve again: make dsa-review [n=3]
	@$(DSA) review -n $(or $(n),3)

check: ## Lint and typecheck the API and the reader
	cd $(API_DIR) && $(MAKE) lint
	cd $(WEB_DIR) && pnpm exec tsc --noEmit && pnpm lint

test: ## Unit tests of the API
	cd $(API_DIR) && $(MAKE) test

build: ## Production build of the reader (needs the API running)
	cd $(WEB_DIR) && HANDBOOK_API_URL=$(API_URL) pnpm build

.PHONY: help be fe db migrate db-stop interview-setup interview dsa dsa-section dsa-review check test build
