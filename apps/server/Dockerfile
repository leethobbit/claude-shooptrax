FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

# Copy workspace manifests for dependency installation
FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml turbo.json tsconfig.base.json ./
COPY apps/server/package.json ./apps/server/
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/
RUN pnpm install --no-frozen-lockfile

# Build shared package
FROM deps AS build-shared
COPY packages/shared ./packages/shared
RUN pnpm --filter @shooptrax/shared build

# Build web PWA
FROM build-shared AS build-web
COPY apps/web ./apps/web
RUN pnpm --filter @shooptrax/web build

# Build server
FROM build-web AS build-server
COPY apps/server ./apps/server
RUN pnpm --filter @shooptrax/server build

# Production image
FROM node:22-alpine AS production
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml turbo.json ./
COPY apps/server/package.json ./apps/server/
COPY packages/shared/package.json ./packages/shared/

# Install production deps only
RUN pnpm install --no-frozen-lockfile --prod

# Copy built artifacts
COPY --from=build-server /app/apps/server/dist ./apps/server/dist
COPY --from=build-shared /app/packages/shared/dist ./packages/shared/dist

# Copy web PWA build into server's public directory (served as static files)
COPY --from=build-web /app/apps/web/dist ./apps/server/public

# Data directory will be volume-mounted at runtime
RUN mkdir -p /app/data

ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "--experimental-sqlite", "apps/server/dist/index.js"]
