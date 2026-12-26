# yazhi.dev as a container for the E2E VM (deploy/e2e/compose.yml).
#
#   docker build -t yazhi-dev:local .
#   docker run --rm -p 3000:3000 --env-file .env.production yazhi-dev:local
#
# Runtime settings (YAZHI_API_URL, YAZHI_API_KEY, ...) are read from the
# environment when the server starts, so one image serves every environment.
# Only NEXT_PUBLIC_* values are baked in at build time; pass them as build args.

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:${NODE_VERSION}-bookworm-slim AS build
WORKDIR /app
# The slim image has no CA bundle, and `next build` starts workerd through
# initOpenNextCloudflareForDev() in next.config.ts, which refuses to start
# without one ("No CA certificates were loaded from the system").
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates \
 && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1
ARG NEXT_PUBLIC_SITE_URL=https://yazhi.dev
ARG NEXT_PUBLIC_GURU_DEMO_RUNTIME=
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_PUBLIC_GURU_DEMO_RUNTIME=${NEXT_PUBLIC_GURU_DEMO_RUNTIME}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:${NODE_VERSION}-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
# The node user (uid 1000) ships with the image; nothing here runs as root.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# The deploy folder travels inside the image, root-owned. yazhi-api's deploy
# gate copies it out and runs its release.sh, so what deploys this image is the
# reviewed code it was built from, never a file CI sends to the server.
COPY --from=build --chown=root:root --chmod=755 /app/deploy/e2e /deploy
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
