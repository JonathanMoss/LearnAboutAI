# Stage 1: Build shared curriculum, types & unified Markdown AST package
FROM node:24.24.0-slim AS shared-builder
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY client/package.json ./client/
COPY server/package.json ./server/
RUN npm ci --workspace=@learn-about-ai/shared
COPY packages/shared/ ./packages/shared/
RUN npm --workspace=@learn-about-ai/shared run build

# Stage 2: Build React + Vite frontend
FROM node:24.24.0-slim AS client-builder
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY client/package.json ./client/
COPY server/package.json ./server/
RUN npm ci --workspace=client --workspace=@learn-about-ai/shared
COPY --from=shared-builder /app/packages/shared/dist ./packages/shared/dist
COPY client/ ./client/
RUN npm --workspace=client run verify && npm --workspace=client run build

# Stage 3: Build Express TypeScript backend
FROM node:24.24.0-slim AS server-builder
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY client/package.json ./client/
COPY server/package.json ./server/
RUN npm ci --workspace=server --workspace=@learn-about-ai/shared
COPY --from=shared-builder /app/packages/shared/dist ./packages/shared/dist
COPY server/ ./server/
RUN npm --workspace=server run build

# Stage 4: Minimal production runtime
FROM node:24.24.0-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV DB_PATH=/app/data/learnai.db

COPY package.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY client/package.json ./client/
COPY server/package.json ./server/
RUN npm ci --omit=dev --workspace=server --workspace=@learn-about-ai/shared \
  && npm cache clean --force \
  && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
            /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

COPY --from=shared-builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=server-builder /app/server/dist ./server/dist
COPY --from=client-builder /app/client/dist ./client/dist

RUN mkdir -p /app/data && chown -R node:node /app
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server/dist/index.js"]
