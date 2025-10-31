FROM node:20-alpine AS base
RUN npm install -g pnpm

FROM base AS builder
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/sdk/package.json ./packages/sdk/
COPY services/sbom/package.json ./services/sbom/
COPY prisma/package.json ./prisma/
RUN pnpm install --frozen-lockfile

COPY tsconfig.base.json ./
COPY packages/sdk ./packages/sdk
COPY services/sbom ./services/sbom
COPY prisma ./prisma

RUN pnpm --filter @pb2/sdk build
RUN cd prisma && pnpm db:generate
RUN pnpm --filter sbom-service build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/sdk/dist ./packages/sdk/dist
COPY --from=builder /app/packages/sdk/package.json ./packages/sdk/
COPY --from=builder /app/services/sbom/dist ./services/sbom/dist
COPY --from=builder /app/services/sbom/package.json ./services/sbom/

EXPOSE 3001
CMD ["node", "services/sbom/dist/index.js"]

