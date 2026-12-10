#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
BACKUP_ROOT="${APP_DIR}/backups"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT_DIR="${BACKUP_ROOT}/${STAMP}"

mkdir -p "${OUT_DIR}"

echo "Creating project archive..."
tar -czf "${OUT_DIR}/metrotrust-app-${STAMP}.tar.gz" \
  --exclude='.git' \
  --exclude='node_modules' \
  --exclude='build' \
  --exclude='backups' \
  --exclude='.DS_Store' \
  --exclude='.env*' \
  --exclude='*/.env*' \
  --exclude='supabase/.temp' \
  --exclude='*/supabase/.temp' \
  --exclude='supabase/.branches' \
  --exclude='*/supabase/.branches' \
  --exclude='.vercel' \
  --exclude='*/.vercel' \
  --exclude='.netlify' \
  --exclude='*/.netlify' \
  --exclude='.firebase' \
  --exclude='*/.firebase' \
  --exclude='.npmrc' \
  --exclude='*/.npmrc' \
  --exclude='*.pem' \
  --exclude='*.p12' \
  --exclude='*.pfx' \
  --exclude='*.key' \
  --exclude='*.log' \
  --exclude='src.zip' \
  -C "${APP_DIR}" .

echo "Creating git bundle..."
git -C "${APP_DIR}" bundle create "${OUT_DIR}/metrotrust-app-${STAMP}.bundle" --all

echo "Copying local SQL setup scripts..."
mkdir -p "${OUT_DIR}/sql/local-sql-scripts"
if compgen -G "${APP_DIR}/sql/*.sql" >/dev/null; then
  cp "${APP_DIR}"/sql/*.sql "${OUT_DIR}/sql/local-sql-scripts/"
else
  rmdir "${OUT_DIR}/sql/local-sql-scripts"
fi

echo "Attempting live Supabase schema export (if CLI is installed and project is linked)..."
if command -v supabase >/dev/null 2>&1; then
  set +e
  supabase db dump --schema public --file "${OUT_DIR}/sql/supabase-public-schema.sql"
  dump_exit=$?
  set -e
  if [[ $dump_exit -ne 0 ]]; then
    echo "Supabase live export skipped (CLI not linked/authenticated)."
    rm -f "${OUT_DIR}/sql/supabase-public-schema.sql"
  fi
else
  echo "Supabase CLI not found; skipped live export."
fi

echo "Backup complete: ${OUT_DIR}"
echo "Excluded environment files, local cloud credentials/cache, private keys, logs, dependencies, and build output."
echo "Files:"
ls -1 "${OUT_DIR}"
