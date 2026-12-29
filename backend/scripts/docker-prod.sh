#!/bin/sh
set -eu

attempt=1
max_attempts=5
while [ "$attempt" -le "$max_attempts" ]; do
  if npx prisma migrate deploy --schema=prisma/schema.prisma; then
    break
  fi
  if [ "$attempt" -eq "$max_attempts" ]; then
    echo "Prisma migrate deploy failed after $max_attempts attempts" >&2
    exit 1
  fi
  echo "Prisma migrate deploy failed (attempt $attempt/$max_attempts), retrying..." >&2
  sleep $((attempt * 5))
  attempt=$((attempt + 1))
done

node dist/seed.js
exec node dist/server.js
