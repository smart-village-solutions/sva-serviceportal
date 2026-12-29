FROM node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS base
WORKDIR /app

FROM base AS dependencies
RUN npm install -g pnpm@10.32.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/portal/package.json ./apps/portal/
COPY packages/portal-config/package.json ./packages/portal-config/
COPY packages/bus/package.json ./packages/bus/


FROM dependencies AS build
RUN pnpm install --frozen-lockfile
COPY apps/portal ./apps/portal
COPY packages ./packages
COPY contracts ./contracts
COPY tsconfig.json ./
COPY scripts/check-client.mjs ./scripts/
RUN pnpm build && node scripts/check-client.mjs

FROM dependencies AS production
RUN pnpm install --frozen-lockfile --prod --ignore-scripts

FROM alpine@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
RUN apk upgrade --no-cache && apk add --no-cache libstdc++ ca-certificates && addgroup -g 1000 node && adduser -S -G node -u 1000 node
COPY --from=base /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
ARG VERSION=0.1.0-local
ARG REVISION=local
LABEL org.opencontainers.image.version=$VERSION org.opencontainers.image.revision=$REVISION org.opencontainers.image.licenses=EUPL-1.2
ENV NODE_ENV=production PORTAL_VERSION=$VERSION PORTAL_REVISION=$REVISION PORTAL_STATE_DIR=/state PORTAL_BLOCKLIST_FILE=/policy/blocklist.json PORTAL_MONITOR_DIR=/monitor BUS_DATA_MODE=live
COPY --from=production /app /app
COPY --from=build /app/apps/portal/dist ./apps/portal/dist
COPY apps/portal/runtime.mjs ./apps/portal/
COPY packages/bus/src ./packages/bus/src
COPY scripts/check-references.ts scripts/bus-reference.json scripts/sync-areas.ts scripts/havelland-ags.json ./scripts/
COPY packages/portal-config/bundles.ts packages/portal-config/images.ts packages/portal-config/preview.json packages/portal-config/preview-areas.json packages/portal-config/preview-parents.json ./packages/portal-config/
COPY LICENSE ./
USER node
EXPOSE 3000 9090
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s CMD ["node","-e","fetch('http://127.0.0.1:9090/healthz').then(r=>process.exit(r.ok?0:1))"]
CMD ["node","apps/portal/runtime.mjs"]
