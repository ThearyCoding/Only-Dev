# ==============================================================================
# ONLY DEV API — MULTI-STAGE PRODUCTION DOCKERFILE
# ==============================================================================

# Stage 1: Build & Dependencies
FROM node:22-alpine AS builder

WORKDIR /usr/src/app

# Install build dependencies
COPY package*.json ./
RUN npm ci

# Copy source code and build NestJS
COPY tsconfig*.json nest-cli.json ./
COPY src/ ./src/
RUN npm run build

# Prune devDependencies to keep container lightweight
RUN npm prune --production

# ==============================================================================
# Stage 2: Minimal Production Runtime
# ==============================================================================
FROM node:22-alpine AS runner

WORKDIR /usr/src/app

# Use non-root node user for container security
USER node

# Copy package descriptors and production node_modules from builder
COPY --chown=node:node package*.json ./
COPY --chown=node:node --from=builder /usr/src/app/node_modules ./node_modules
COPY --chown=node:node --from=builder /usr/src/app/dist ./dist

# Defaults
ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

# Start NestJS backend
CMD ["node", "dist/main.js"]
