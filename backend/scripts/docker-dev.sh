#!/bin/sh
set -eu

for engine in /app/prisma-engines/*; do
  [ -f "$engine" ] || continue
  case "$engine" in
    *libquery_engine*|*schema-engine*)
      copy_name="$(basename "$engine")"
      cp "$engine" "/app/node_modules/@prisma/engines/$copy_name"
      chmod +x "/app/node_modules/@prisma/engines/$copy_name"
      ;;
  esac
done

attempt=1
max_attempts=5
while [ "$attempt" -le "$max_attempts" ]; do
  if npx prisma generate --schema=prisma/schema.prisma; then
    break
  fi
  if [ "$attempt" -eq "$max_attempts" ]; then
    echo "Prisma generate failed after $max_attempts attempts" >&2
    exit 1
  fi
  echo "Prisma generate failed (attempt $attempt/$max_attempts), retrying..." >&2
  sleep $((attempt * 5))
  attempt=$((attempt + 1))
done

npx prisma migrate deploy --schema=prisma/schema.prisma
npx tsx src/seed.ts
exec npx tsx watch src/server.ts
