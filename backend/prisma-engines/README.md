# Необязательный кэш Prisma-движков

В этой папке можно держать Linux-движки Prisma для платформы `linux-musl-openssl-3.0.x` (образы `node:24-alpine`), чтобы Docker-сборка не скачивала их из сети:

- `libquery_engine-linux-musl-openssl-3.0.x.so.node`
- `schema-engine-linux-musl-openssl-3.0.x`

Файлы движков исключены из Git. Если папка пуста, Dockerfile и dev-entrypoint скачают нужные движки самостоятельно (с повторами при нестабильной сети).

Пример получения движков из уже собранного dev-образа:

```powershell
docker compose -f compose.base.yaml -f compose.dev.yaml up -d backend
docker compose -f compose.base.yaml -f compose.dev.yaml cp backend:/app/node_modules/@prisma/engines/libquery_engine-linux-musl-openssl-3.0.x.so.node backend/prisma-engines/
docker compose -f compose.base.yaml -f compose.dev.yaml cp backend:/app/node_modules/@prisma/engines/schema-engine-linux-musl-openssl-3.0.x backend/prisma-engines/
```
