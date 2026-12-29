FROM node:24-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund

FROM node:24-alpine AS build
WORKDIR /app
ENV NODE_ENV=development
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN if [ -f prisma-engines/libquery_engine-linux-musl-openssl-3.0.x.so.node ]; then \
      cp prisma-engines/libquery_engine-linux-musl-openssl-3.0.x.so.node node_modules/@prisma/engines/; \
    fi; \
    if [ -f prisma-engines/schema-engine-linux-musl-openssl-3.0.x ]; then \
      cp prisma-engines/schema-engine-linux-musl-openssl-3.0.x node_modules/@prisma/engines/; \
      chmod +x node_modules/@prisma/engines/schema-engine-linux-musl-openssl-3.0.x; \
    fi
RUN attempt=1; max_attempts=5; \
    while [ "$attempt" -le "$max_attempts" ]; do \
      if npx prisma generate --schema=prisma/schema.prisma; then break; fi; \
      if [ "$attempt" -eq "$max_attempts" ]; then \
        echo "Prisma generate failed after $max_attempts attempts" >&2; exit 1; \
      fi; \
      echo "Prisma generate failed (attempt $attempt/$max_attempts), retrying..." >&2; \
      sleep $((attempt * 5)); \
      attempt=$((attempt + 1)); \
    done
RUN npm run build

FROM node:24-alpine AS dev
WORKDIR /app
ENV NODE_ENV=development
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 3000
CMD ["sh", "-lc", "sh /app/scripts/docker-dev.sh"]

FROM node:24-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/package-lock.json ./package-lock.json

USER node
EXPOSE 3000
CMD ["sh", "-lc", "sh /app/scripts/docker-prod.sh"]
