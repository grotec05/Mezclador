#!/usr/bin/env bash
# Corre las pruebas SQL en un Postgres local: base nueva, stubs de Supabase, esquema, semilla y cada test/*.sql.
# Uso: PGHOST=/ruta/socket PGPORT=5499 bash supabase/test/run.sh
set -euo pipefail
cd "$(dirname "$0")/.."
export PGUSER="${PGUSER:-postgres}"
export PGOPTIONS="--client-min-messages=warning"
DB=mezclador_test
run() { psql -q -X -v ON_ERROR_STOP=1 -d "$DB" -f "$1" >/dev/null; }
# Cada prueba empieza con una base recién cargada.
for f in test/[!s]*.sql; do
  psql -q -d postgres -c "drop database if exists $DB" -c "create database $DB" >/dev/null
  run test/stubs.sql
  run schema.sql
  run semilla.sql
  run schema.sql  # volver a pegarlo no rompe nada
  run "$f" && echo "ok $(basename "$f")"
done
