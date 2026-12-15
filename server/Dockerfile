# syntax=docker/dockerfile:1
# NOTE: Node 22 matches the production host (v22.23.1), dev and CI.
FROM node:22-alpine
# su-exec drops from root to the node user once volumes are owned by it.
RUN apk add --no-cache su-exec
WORKDIR /app
COPY package*.json ./
# Cache mount keeps the npm download cache between builds.
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --prefer-offline --no-audit --no-fund
COPY --chown=node:node . .
# NOTE: switches on the production-only checks; env_file can still override.
ENV NODE_ENV=production
EXPOSE 7000
# NOTE: starts as root only to fix volume ownership; node runs unprivileged.
ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["node", "src/server.js"]
