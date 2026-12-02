# ==============================================================================
# ONLY DEV PORTAL — MULTI-STAGE PRODUCTION DOCKERFILE
# ==============================================================================

# Stage 1: Build Vite + React + TypeScript bundle
FROM node:22-alpine AS builder

WORKDIR /usr/src/app

# Optional build-time overrides for Vite environment (uat / production)
ARG BUILD_MODE=production
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

COPY package*.json ./
RUN npm ci

COPY index.html tsconfig*.json vite.config.ts ./
COPY .env.* ./
COPY public/ ./public/
COPY src/ ./src/

RUN npx tsc -b && npx vite build --mode ${BUILD_MODE}

# ==============================================================================
# Stage 2: Lightweight Nginx SPA Runtime
# ==============================================================================
FROM nginx:1.27-alpine AS runner

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /usr/src/app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
