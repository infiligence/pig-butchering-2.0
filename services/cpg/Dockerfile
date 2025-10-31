FROM node:20-alpine AS base
RUN npm install -g pnpm

FROM base AS builder
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/sdk/package.json ./packages/sdk/
COPY services/cpg/package.json ./services/cpg/
COPY prisma/package.json ./prisma/
RUN pnpm install --frozen-lockfile

COPY tsconfig.base.json ./
COPY packages/sdk ./packages/sdk
COPY services/cpg ./services/cpg
COPY prisma ./prisma

RUN pnpm --filter @pb2/sdk build
RUN cd prisma && pnpm db:generate
RUN pnpm --filter cpg-service build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/sdk/dist ./packages/sdk/dist
COPY --from=builder /app/packages/sdk/package.json ./packages/sdk/
COPY --from=builder /app/services/cpg/dist ./services/cpg/dist
COPY --from=builder /app/services/cpg/package.json ./services/cpg/

EXPOSE 3003
CMD ["node", "services/cpg/dist/index.js"]

