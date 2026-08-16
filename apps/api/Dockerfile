FROM node:24.18.0-bookworm-slim AS base

RUN apt-get update \
  && apt-get install --yes --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

FROM base AS build

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN --mount=type=secret,id=build_ca,target=/run/secrets/build-ca.pem \
  if [ -f /run/secrets/build-ca.pem ]; then \
    export NODE_EXTRA_CA_CERTS=/run/secrets/build-ca.pem; \
  fi \
  && corepack enable \
  && corepack prepare pnpm@11.18.0 --activate

WORKDIR /workspace

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc prisma.config.ts ./
COPY apps/api/package.json apps/api/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/database/package.json packages/database/package.json
COPY packages/security/package.json packages/security/package.json
COPY packages/types/package.json packages/types/package.json

RUN --mount=type=secret,id=build_ca,target=/run/secrets/build-ca.pem \
  if [ -f /run/secrets/build-ca.pem ]; then \
    export NODE_EXTRA_CA_CERTS=/run/secrets/build-ca.pem; \
  fi \
  && pnpm install --frozen-lockfile

COPY apps/api apps/api
COPY packages/config packages/config
COPY packages/database packages/database
COPY packages/security packages/security
COPY packages/types packages/types
COPY prisma prisma

RUN --mount=type=secret,id=build_ca,target=/run/secrets/build-ca.pem \
  if [ -f /run/secrets/build-ca.pem ]; then \
    export NODE_EXTRA_CA_CERTS=/run/secrets/build-ca.pem; \
  fi \
  && pnpm db:generate \
  && pnpm -r --filter @medar/api... --workspace-concurrency=1 --if-present build \
  && pnpm --filter @medar/api deploy --prod --legacy /opt/medar-api

FROM base AS runtime

WORKDIR /app

COPY --from=build --chown=node:node /opt/medar-api ./

USER node

EXPOSE 3001

CMD ["node", "dist/main.js"]
