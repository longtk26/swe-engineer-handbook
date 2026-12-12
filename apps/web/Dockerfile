# The reader for make run (compose.yaml at the repository root). Production pages are prerendered from the
# API, so the build runs when the container starts, once the api service is up.
FROM node:22-bookworm-slim
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 NEXT_TELEMETRY_DISABLED=1
RUN corepack enable && corepack prepare pnpm@12.16.1 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
EXPOSE 3100
CMD ["sh", "-c", "pnpm build && exec pnpm start --port 3100 --hostname 0.0.0.0"]
