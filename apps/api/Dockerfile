# The handbook API with the handbook content baked in.
# Build from the repository root, so the image can include concepts/ and README.md:
#   docker build -f apps/api/Dockerfile -t swe-handbook-api .
# A content change is a new image: the API reads the Markdown once, when it starts.

FROM golang:1.26-alpine AS build
WORKDIR /src
COPY apps/api/go.mod apps/api/go.sum ./
RUN go mod download
COPY apps/api/ ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/api ./cmd

FROM migrate/migrate:v4.18.3 AS migrate

FROM alpine:3.22
RUN apk add --no-cache ca-certificates && adduser -D -u 10001 app
COPY --from=migrate /usr/local/bin/migrate /usr/local/bin/migrate
COPY --from=build /out/api /app/api
COPY apps/api/migrations /app/migrations
COPY apps/api/docker-entrypoint.sh /app/docker-entrypoint.sh
COPY README.md /content/README.md
COPY concepts /content/concepts

ENV ENV=production \
    CONTENT_DIR=/content \
    LOG_FORMAT=json \
    PORT=8090
USER app
EXPOSE 8090
ENTRYPOINT ["/app/docker-entrypoint.sh"]
