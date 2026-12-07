# Stage 1: Prune
FROM node:20-slim AS pruner
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
RUN npm install -g turbo@2
WORKDIR /app
COPY . .
RUN turbo prune @mf-project/demo2 --docker

# Stage 2: Build
FROM node:20-slim AS builder
ARG BUILD
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app
COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=pruner /app/out/pnpm-workspace.yaml ./pnpm-workspace.yaml
RUN pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ .
COPY apps/demo2/.env.$BUILD.now apps/demo2/.env
RUN pnpm build --filter=@mf-project/demo2
RUN pnpm --filter=@mf-project/demo2 exec modern deploy --skip-build

# Stage 3: Runtime
FROM node:20-slim AS runner
WORKDIR /app
COPY --from=builder /app/apps/demo2/.output ./.output
RUN cp .output/mf-manifest.json .output/static/mf-manifest.json
ENV NODE_ENV=production
ENV MODERN_MF_AUTO_CORS=true
EXPOSE 8080
CMD ["node", ".output/index"]
