#!/bin/sh
set -e

if [ "${SEED_ADMIN:-true}" = "true" ]; then
  echo "Seeding admin user if needed..."
  node src/seeds/admin.seed.js
fi

exec node src/server.js
