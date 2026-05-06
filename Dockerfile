# syntax=docker/dockerfile:1

# ────────────────────────────────────────────────────────────────────────────
# Stage 1 – deps: install only production + dev deps needed to build
# ────────────────────────────────────────────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# ────────────────────────────────────────────────────────────────────────────
# Stage 2 – builder: compile the Next.js standalone bundle
# ────────────────────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

# Copy node_modules from deps stage and source files
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build (uses next.config.ts output: "standalone")
RUN npm run build

# ────────────────────────────────────────────────────────────────────────────
# Stage 3 – runner: minimal image with only what is needed at runtime
# ────────────────────────────────────────────────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
# Disable Next.js anonymous telemetry
ENV NEXT_TELEMETRY_DISABLED=1

# Non-root user recommended by Next.js standalone docs
RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 nextjs

# Static assets (public directory)
COPY --from=builder /app/public ./public

# Standalone server bundle produced by `output: "standalone"`
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

CMD ["node", "server.js"]
