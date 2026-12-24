#!/usr/bin/env sh
set -eu

mkdir -p \
  storage/framework/cache/data \
  storage/framework/sessions \
  storage/framework/views \
  storage/logs \
  bootstrap/cache

chmod -R 775 storage bootstrap/cache

# Refresh route cache at runtime using Render environment variables
php artisan config:clear
php artisan route:cache

# Ensure MongoDB indexes only at runtime when Atlas is reachable; never block server boot
if [ -n "${MONGODB_URI:-}" ]; then
  php artisan mongodb:ensure-indexes || echo "[Startup] Warning: MongoDB index check deferred."
fi

exec php -S "0.0.0.0:${PORT:-10000}" -t public
