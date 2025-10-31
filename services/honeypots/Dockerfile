FROM node:20-alpine AS base
RUN npm install -g pnpm

FROM base AS builder
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/sdk/package.json ./packages/sdk/
COPY services/honeypots/package.json ./services/honeypots/
COPY prisma/package.json ./prisma/
RUN pnpm install --frozen-lockfile

COPY tsconfig.base.json ./
COPY packages/sdk ./packages/sdk
COPY services/honeypots ./services/honeypots
COPY prisma ./prisma

RUN pnpm --filter @pb2/sdk build
RUN cd prisma && pnpm db:generate
RUN pnpm --filter honeypots-service build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/sdk/dist ./packages/sdk/dist
COPY --from=builder /app/packages/sdk/package.json ./packages/sdk/
COPY --from=builder /app/services/honeypots/dist ./services/honeypots/dist
COPY --from=builder /app/services/honeypots/package.json ./services/honeypots/

EXPOSE 3002
CMD ["node", "services/honeypots/dist/index.js"]

