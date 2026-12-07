# Stage 1: Prune
FROM node:20-slim AS pruner
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
RUN npm install -g turbo@2
WORKDIR /app
COPY . .
RUN turbo prune @mf-project/shell --docker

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
COPY apps/shell/.env.$BUILD.now apps/shell/.env
RUN pnpm build --filter=@mf-project/shell
RUN pnpm --filter=@mf-project/shell exec modern deploy --skip-build
# 인증 BFF(/api/auth/*)가 백엔드를 호출하려면 런타임에 API 주소와 키가 있어야 한다
RUN grep -E '^MODERN_PUBLIC_(MF_API_URL|MF_CLIENT_ID|API_MOCKING)=' apps/shell/.env >> apps/shell/.output/.env

# Stage 3: Runtime
FROM node:20-slim AS runner
WORKDIR /app
COPY --from=builder /app/apps/shell/.output ./.output
ENV NODE_ENV=production
EXPOSE 8080
CMD ["node", ".output/index"]
