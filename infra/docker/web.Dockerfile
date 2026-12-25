# AP Care — Multi-stage Web Dockerfile (Next.js 15, Node 22 Alpine, non-root UID 1001, hardened)
# Defaults to NEXT_PUBLIC_APP_ENV=staging so the persistent SYNTHETIC DEMO DATA banner renders.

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
ARG NEXT_PUBLIC_APP_ENV=staging
ARG NEXT_PUBLIC_API_URL=http://127.0.0.1:3001
ENV NEXT_PUBLIC_APP_ENV=${NEXT_PUBLIC_APP_ENV}
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
COPY tsconfig*.json ./
COPY packages/shared ./packages/shared
COPY apps/web ./apps/web
RUN pnpm --filter @ap-care/shared build \
  && pnpm --filter @ap-care/web build

FROM node:22-alpine AS web
WORKDIR /app
ENV NODE_ENV=production
ARG NEXT_PUBLIC_APP_ENV=staging
ENV NEXT_PUBLIC_APP_ENV=${NEXT_PUBLIC_APP_ENV}
RUN apk upgrade --no-cache \
  && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx /usr/local/lib/node_modules/corepack /usr/local/bin/corepack \
  && addgroup -S -g 1001 apcare && adduser -S -u 1001 -G apcare apcare
COPY --from=prod-deps --chown=apcare:apcare /app/node_modules ./node_modules
COPY --from=prod-deps --chown=apcare:apcare /app/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=prod-deps --chown=apcare:apcare /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=build --chown=apcare:apcare /app/packages/shared/package.json ./packages/shared/
COPY --from=build --chown=apcare:apcare /app/packages/shared/dist ./packages/shared/dist
COPY --from=build --chown=apcare:apcare /app/apps/web/package.json ./apps/web/
COPY --from=build --chown=apcare:apcare /app/apps/web/next.config.ts ./apps/web/
COPY --from=build --chown=apcare:apcare /app/apps/web/.next ./apps/web/.next
USER apcare
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["./apps/web/node_modules/.bin/next", "start", "apps/web", "-p", "3000"]
