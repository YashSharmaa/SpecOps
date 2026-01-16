# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-lock.yaml ./
COPY apps/ws-server/package.json ./apps/ws-server/

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY apps/ws-server ./apps/ws-server
COPY packages ./packages

# Build
WORKDIR /app/apps/ws-server
RUN pnpm build

# Production stage
FROM node:18-alpine

WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-lock.yaml ./
COPY apps/ws-server/package.json ./apps/ws-server/

# Install production dependencies only
RUN pnpm install --frozen-lockfile --prod

# Copy built application
COPY --from=builder /app/apps/ws-server/dist ./apps/ws-server/dist

# Set environment
ENV NODE_ENV=production

# Expose WebSocket port
EXPOSE 4444

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:4444/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start server
WORKDIR /app/apps/ws-server
CMD ["node", "dist/index.js"]
