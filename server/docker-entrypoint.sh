#!/bin/sh
set -e

echo "[entrypoint] Waiting for PostgreSQL..."
until npx prisma db push --skip-generate 2>/dev/null; do
  echo "[entrypoint] PostgreSQL not ready, retrying..."
  sleep 2
done

echo "[entrypoint] Seeding default users..."
node seed.js

echo "[entrypoint] Starting server..."
exec node dist/index.js
