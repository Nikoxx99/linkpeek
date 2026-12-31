# syntax=docker/dockerfile:1
FROM node:26-bookworm-slim AS build
WORKDIR /app
ADD --checksum=sha256:565ff81174a14f6f7bd5d84c1b17e51031a80230d370a1fe24be5d16bd02a825 --unpack=true \
    https://github.com/pnpm/pnpm/releases/download/v12.16.1/pnpm-linux-x64.tar.gz /opt/pnpm/
RUN ln -s /opt/pnpm/pnpm /usr/local/bin/pnpm && pnpm --version

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=linkpeek-pnpm,target=/pnpm,sharing=locked \
    pnpm install --frozen-lockfile --store-dir=/pnpm/store --state-dir=/pnpm/state

COPY . .
# Types are checked in CI.
ENV NEXT_TELEMETRY_DISABLED=1 SKIP_BUILD_TYPECHECK=1
RUN --mount=type=cache,id=linkpeek-next,target=/app/.next/cache,sharing=locked pnpm build

FROM node:26-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# Fails the build if the image library was left out of the standalone output.
RUN node -e "require('sharp')({create:{width:9,height:9,channels:3,background:'#00e'}}).webp().toBuffer()"
USER node
EXPOSE 3000
HEALTHCHECK --interval=5s --timeout=3s --start-period=30s --start-interval=1s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "server.js"]
