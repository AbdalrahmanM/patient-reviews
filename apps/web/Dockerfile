FROM node:24.18.0-bookworm-slim AS build

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN --mount=type=secret,id=build_ca,target=/run/secrets/build-ca.pem \
  if [ -f /run/secrets/build-ca.pem ]; then \
    export NODE_EXTRA_CA_CERTS=/run/secrets/build-ca.pem; \
  fi \
  && corepack enable \
  && corepack prepare pnpm@11.18.0 --activate

WORKDIR /workspace

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/web/package.json apps/web/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/localization/package.json packages/localization/package.json
COPY packages/types/package.json packages/types/package.json
COPY packages/ui/package.json packages/ui/package.json

RUN --mount=type=secret,id=build_ca,target=/run/secrets/build-ca.pem \
  if [ -f /run/secrets/build-ca.pem ]; then \
    export NODE_EXTRA_CA_CERTS=/run/secrets/build-ca.pem; \
  fi \
  && pnpm install --frozen-lockfile

COPY apps/web apps/web
COPY packages/config packages/config
COPY packages/localization packages/localization
COPY packages/types packages/types
COPY packages/ui packages/ui

ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_APP_ENV

RUN if [ -n "$NEXT_PUBLIC_API_BASE_URL" ]; then export NEXT_PUBLIC_API_BASE_URL; fi \
  && if [ -n "$NEXT_PUBLIC_APP_ENV" ]; then export NEXT_PUBLIC_APP_ENV; fi \
  && pnpm -r --filter @medar/web... --workspace-concurrency=1 --if-present build

FROM node:24.18.0-bookworm-slim AS runtime

ENV HOSTNAME=0.0.0.0
ENV PORT=3000
ENV NODE_ENV=production

WORKDIR /app

COPY --from=build --chown=node:node /workspace/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /workspace/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /workspace/apps/web/public ./apps/web/public

USER node

EXPOSE 3000

CMD ["node", "apps/web/server.js"]
