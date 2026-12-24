# Run the handbook website on this machine.
#   make run  everything in Docker: the reader on :3100, the API on :8090, interviews on :8765 (make stop)
# make run, and make be with make fe, turn on local review (F10): approve and comment on pages from the website,
# saved into concepts/ and reviews/. REVIEW_ENABLED=false turns it off.
# Or run the parts yourself, for development:
#   make be   Postgres (Docker) + migrations + the Go API on http://127.0.0.1:8090
#   make fe   the Next.js reader on http://localhost:3100, using the API from make be
# Run them in two terminals: be first, then fe.
#   make interview   local mock interviews on http://localhost:8765 (F07; off unless INTERVIEW_ENABLED=true)
#   make dsa p=two-sum [lang=ts]   run a DSA problem against its tests (F08)
#   make diagrams [p=concepts/ai/10-ai-agents] [keep=1]   render diagrams/*.mmd into .drawio.svg (F04)
#   make redraft p=<page.md> [brain=agy]   rewrite a draft page headless with claude or agy (F03)
#   make review-fix [p=<page.md>] [brain=agy]   fix your open review comments headless with claude or agy (F10)

API_DIR := apps/api
WEB_DIR := apps/web
INTERVIEW_DIR := apps/interview
DSA := python3 -I practice/dsa/runner.py
lang ?= py
API_PORT ?= 8090
FE_PORT ?= 3100
API_URL := http://127.0.0.1:$(API_PORT)
INTERVIEW_PORT ?= 8765
REVIEW_ENABLED ?= true
# The comment agent runs claude or agy for the review bar (F10). On macOS it must run on this machine: the CLIs
# are Mac programs, which the Linux interview container can't run. On Linux the interview container serves it.
REVIEW_AGENT_PORT ?= 8767
REVIEW_AGENT_PID := .review-agent.pid
ifeq ($(shell uname -s),Darwin)
REVIEW_AGENT_URL ?= http://host.docker.internal:$(REVIEW_AGENT_PORT)
else
REVIEW_AGENT_URL ?= http://interview:8765
endif

# make run hands the interview container this machine's claude and agy (/dev/null for one that's missing)
CLAUDE_BIN := $(shell p=$$(command -v claude) && readlink -f "$$p")
AGY_BIN := $(shell p=$$(command -v agy) && readlink -f "$$p")
COMPOSE := HOST_UID=$(shell id -u) HOST_GID=$(shell id -g) API_PORT=$(API_PORT) FE_PORT=$(FE_PORT) \
	INTERVIEW_PORT=$(INTERVIEW_PORT) REVIEW_ENABLED=$(REVIEW_ENABLED) REVIEW_AGENT_URL=$(REVIEW_AGENT_URL) CLAUDE_BIN=$(or $(CLAUDE_BIN),/dev/null) AGY_BIN=$(or $(AGY_BIN),/dev/null) \
	CLAUDE_JSON=$(or $(wildcard $(HOME)/.claude.json),/dev/null) docker compose

.DEFAULT_GOAL := help

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-10s %s\n", $$1, $$2}'

run: ## Everything in Docker: reader :3100, API :8090, interviews :8765 (first run builds images; make stop ends it)
	@docker info > /dev/null 2>&1 || (echo "Docker is not running" && exit 1)
	@grep -qsE '^INTERVIEW_ENABLED=(true|1|yes|on)$$' $(INTERVIEW_DIR)/.env || echo "note: interviews are off until apps/interview/.env has INTERVIEW_ENABLED=true (make interview-setup creates it)"
	@mkdir -p $(HOME)/.claude $(HOME)/.gemini reviews
	$(COMPOSE) up -d --build --wait
	@if [ "$$(uname -s)" = Darwin ]; then $(MAKE) --no-print-directory review-agent-bg; fi
	@echo
	@echo "  Handbook:   http://localhost:$(FE_PORT)"
	@echo "  Interviews: http://localhost:$(INTERVIEW_PORT)"
	@echo "  API:        http://localhost:$(API_PORT)/health"
	@echo "  make logs to follow them, make stop to end. After editing pages: docker compose restart api web"

stop: ## Stop everything make run started (the database keeps its data), and the comment agent
	$(COMPOSE) down
	@$(MAKE) --no-print-directory review-agent-stop

down: stop ## Same as make stop

logs: ## Follow the logs of make run
	$(COMPOSE) logs -f --tail 50

be: db migrate ## Postgres + migrations + the API on :8090 (Ctrl+C stops the API only)
	@test -f $(API_DIR)/.env || cp $(API_DIR)/.env.example $(API_DIR)/.env
	@mkdir -p reviews
	cd $(API_DIR) && PORT=$(API_PORT) REVIEW_ENABLED=$(REVIEW_ENABLED) go run cmd/main.go

fe: ## The reader on :3100, reading from the API of make be
	@test -d $(WEB_DIR)/node_modules || (cd $(WEB_DIR) && pnpm install)
	@curl -fsS -o /dev/null $(API_URL)/health || echo "warning: no API on $(API_URL); start it with make be in another terminal"
	@$(MAKE) --no-print-directory review-agent-bg
	cd $(WEB_DIR) && HANDBOOK_API_URL=$(API_URL) REVIEW_ENABLED=$(REVIEW_ENABLED) REVIEW_AGENT_URL=http://127.0.0.1:$(REVIEW_AGENT_PORT) pnpm dev --port $(FE_PORT)

db: ## Start the handbook Postgres (Docker, port 5433) and wait until it is ready
	@docker info > /dev/null 2>&1 || (echo "Docker is not running" && exit 1)
	cd $(API_DIR) && docker compose up -d --wait postgres

migrate: ## Apply pending migrations (needs the migrate CLI: brew install golang-migrate)
	@command -v migrate > /dev/null || (echo "migrate not found: brew install golang-migrate" && exit 1)
	cd $(API_DIR) && bash scripts/migrate-up.sh

db-stop: ## Stop Postgres (data is kept in a Docker volume)
	cd $(API_DIR) && docker compose stop postgres

interview-setup: ## One-time setup for interview practice: Python env, the Kokoro voice model, the Excalidraw whiteboard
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

diagrams: ## Render diagrams/*.mmd into .drawio.svg, PNGs to check in .diagram-check/: make diagrams [p=<path>] [keep=1]
	python3 -I scripts/diagrams.py $(p) $(if $(keep),--keep)

redraft: ## Rewrite a draft page headless, with diagrams: make redraft p=<page.md> [brain=claude|agy] [notes="..."]
	@test -n "$(p)" || (echo "usage: make redraft p=<concepts/.../page.md> [brain=claude|agy] [notes=\"what to change\"]" && exit 1)
	@test -d $(INTERVIEW_DIR)/.venv || (echo "run make interview-setup first" && exit 1)
	cd $(INTERVIEW_DIR) && uv run python -m interview.redraft "$(abspath $(p))" --brain $(or $(brain),claude) $(if $(notes),--notes "$(notes)")

review-agent: ## The comment agent in the foreground on :8767: lets the review bar run claude or agy (F10)
	@test -d $(INTERVIEW_DIR)/.venv || (echo "run make interview-setup first" && exit 1)
	cd $(INTERVIEW_DIR) && REVIEW_AGENT_PORT=$(REVIEW_AGENT_PORT) HANDBOOK_API_URL=$(API_URL) .venv/bin/python -m interview.review_server

# exec makes the background shell become the agent, so the saved PID is the agent's own.
review-agent-bg:
	@if curl -fsS -o /dev/null http://127.0.0.1:$(REVIEW_AGENT_PORT)/health 2>/dev/null; then :; \
	elif [ ! -d $(INTERVIEW_DIR)/.venv ]; then echo "note: run make interview-setup once so claude and agy can answer review comments"; \
	else (cd $(INTERVIEW_DIR) && exec env REVIEW_AGENT_PORT=$(REVIEW_AGENT_PORT) HANDBOOK_API_URL=$(API_URL) \
		nohup .venv/bin/python -m interview.review_server > ../../.review-agent.log 2>&1 & echo $$! > $(REVIEW_AGENT_PID)) \
		&& echo "  Comment agent: http://127.0.0.1:$(REVIEW_AGENT_PORT) (log in .review-agent.log)"; fi

review-agent-stop:
	@if [ -f $(REVIEW_AGENT_PID) ]; then kill $$(cat $(REVIEW_AGENT_PID)) 2>/dev/null; rm -f $(REVIEW_AGENT_PID); echo "comment agent stopped"; fi

review-fix: ## Fix your open review comments headless: make review-fix [p=<page.md>] [brain=claude|agy] (all pages without p)
	@test -d $(INTERVIEW_DIR)/.venv || (echo "run make interview-setup first" && exit 1)
	cd $(INTERVIEW_DIR) && HANDBOOK_API_URL=$(API_URL) uv run python -m interview.review_fix $(if $(p),"$(abspath $(p))") --brain $(or $(brain),claude)

.PHONY: help run stop down logs be fe db migrate db-stop interview-setup interview dsa dsa-section dsa-review check test build diagrams redraft review-fix review-agent review-agent-bg review-agent-stop
