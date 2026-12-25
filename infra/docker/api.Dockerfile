# AP Care — Multi-stage API & Worker Dockerfile (Node 22 Alpine, non-root UID 1001, hardened)
# Build targets: `api` (HTTP server) and `worker` (BullMQ / PostgreSQL outbox relay)

FROM node:22-alpine AS base
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.34.10 --activate

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/db/package.json ./packages/db/
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
RUN pnpm install --frozen-lockfile

FROM base AS prod-deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/db/package.json ./packages/db/
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
RUN pnpm install --frozen-lockfile --prod

FROM deps AS build
COPY tsconfig*.json ./
COPY packages/shared ./packages/shared
COPY packages/db ./packages/db
COPY apps/api ./apps/api
RUN pnpm --filter @ap-care/shared build \
  && pnpm --filter @ap-care/db build \
  && pnpm --filter @ap-care/api build

FROM node:22-alpine AS runtime-base
WORKDIR /app
ENV NODE_ENV=production
RUN apk upgrade --no-cache \
  && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx /usr/local/lib/node_modules/corepack /usr/local/bin/corepack \
  && addgroup -S -g 1001 apcare && adduser -S -u 1001 -G apcare apcare
COPY --from=prod-deps --chown=apcare:apcare /app/node_modules ./node_modules
COPY --from=prod-deps --chown=apcare:apcare /app/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=prod-deps --chown=apcare:apcare /app/packages/db/node_modules ./packages/db/node_modules
COPY --from=prod-deps --chown=apcare:apcare /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build --chown=apcare:apcare /app/packages/shared/package.json ./packages/shared/
COPY --from=build --chown=apcare:apcare /app/packages/shared/dist ./packages/shared/dist
COPY --from=build --chown=apcare:apcare /app/packages/db/package.json ./packages/db/
COPY --from=build --chown=apcare:apcare /app/packages/db/dist ./packages/db/dist
COPY --from=build --chown=apcare:apcare /app/packages/db/drizzle ./packages/db/drizzle
COPY --from=build --chown=apcare:apcare /app/apps/api/package.json ./apps/api/
COPY --from=build --chown=apcare:apcare /app/apps/api/dist ./apps/api/dist
USER apcare

FROM runtime-base AS api
EXPOSE 3001
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.API_PORT || 3001) + '/health/live').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "apps/api/dist/main.js"]

FROM runtime-base AS worker
CMD ["node", "apps/api/dist/worker.js"]
