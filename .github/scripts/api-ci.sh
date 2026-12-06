#!/usr/bin/env bash
# Boot the API against the CI MySQL service, smoke-check it, and run
# rentalapi-tests when the course dump is available.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

LOG="${RUNNER_TEMP:-/tmp}/api.log"
PID_FILE="${RUNNER_TEMP:-/tmp}/api.pid"
STATES_FILE="${RUNNER_TEMP:-/tmp}/states.json"
NOT_FOUND_FILE="${RUNNER_TEMP:-/tmp}/not-found.json"

cleanup() {
  if [[ -f "$PID_FILE" ]]; then
    kill "$(cat "$PID_FILE")" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

if [[ -z "${DB_PASSWORD:-}" ]]; then
  echo "DB_PASSWORD is required" >&2
  exit 1
fi

export MYSQL_PWD="$DB_PASSWORD"

# Ubuntu's default client is MariaDB and often cannot authenticate to MySQL 8.
# Use the same image as the service, and skip its server entrypoint.
mysql_exec() {
  docker run --rm -i --network host --entrypoint mysql \
    -e MYSQL_PWD \
    mysql:8.4 \
    --protocol=TCP -h 127.0.0.1 -P 3306 -u root \
    --connect-timeout=5 --max-allowed-packet=64M --binary-mode \
    --batch "$@"
}

echo "Waiting for MySQL"
ready=0
for _ in $(seq 1 30); do
  if mysql_exec -e "SELECT 1" >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 2
done
if [[ "$ready" -ne 1 ]]; then
  echo "MySQL did not accept connections" >&2
  exit 1
fi

run_tests=0
if [[ -f server/dump.sql ]]; then
  echo "Importing server/dump.sql"
  # The dump also creates a local MySQL account. CI connects as root, so skip that.
  grep -vE '^(CREATE USER|GRANT |FLUSH privileges)' server/dump.sql | mysql_exec
  run_tests=1
else
  echo "server/dump.sql is not in this checkout; loading the empty CI schema"
  mysql_exec < server/ci/schema.sql
fi

echo "Applying favourites migration"
mysql_exec rentals < server/migrations/001_favourites.sql

if [[ ! -f server/key.pem || ! -f server/cert.pem ]]; then
  openssl req -x509 -newkey rsa:2048 -nodes \
    -keyout server/key.pem -out server/cert.pem -days 1 \
    -subj "/CN=localhost"
fi

if [[ ! -f server/.env ]]; then
  cat > server/.env <<EOF
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=${DB_PASSWORD}
DB_NAME=rentals
JWT_SECRET=ci-jwt-secret
RATE_LIMIT_WINDOW_MS=600000
RATE_LIMIT_MAX=10000
ENABLE_DEBUG_ROUTES=true
CORS_ORIGIN=http://localhost:5173
OPENROUTER_API=
OPENROUTER_MODEL=nvidia/nemotron-3-ultra-550b-a55b:free
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
EOF
fi

echo "Starting API"
cd server
node app.js >"$LOG" 2>&1 &
echo $! >"$PID_FILE"
cd "$ROOT"

api_ready=0
for _ in $(seq 1 40); do
  if curl -skf "https://127.0.0.1:3000/rentals/states" -o "$STATES_FILE"; then
    api_ready=1
    break
  fi
  sleep 1
done
if [[ "$api_ready" -ne 1 ]]; then
  echo "API did not become ready" >&2
  cat "$LOG" >&2 || true
  exit 1
fi

node --input-type=module -e '
import fs from "node:fs";
const states = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
if (!Array.isArray(states)) {
  console.error("GET /rentals/states did not return an array");
  process.exit(1);
}
' "$STATES_FILE"

not_found_status="$(curl -sk -o "$NOT_FOUND_FILE" -w "%{http_code}" "https://127.0.0.1:3000/not-a-route")"
if [[ "$not_found_status" != "404" ]]; then
  echo "Expected 404 from an unknown path, got ${not_found_status}" >&2
  cat "$LOG" >&2 || true
  exit 1
fi

node --input-type=module -e '
import fs from "node:fs";
const body = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
if (body.error !== true || body.message !== "Not found") {
  console.error("Unexpected 404 body", body);
  process.exit(1);
}
' "$NOT_FOUND_FILE"

echo "API smoke check passed"

if [[ "$run_tests" -eq 1 ]]; then
  echo "Running rentalapi-tests"
  if ! (cd rentalapi-tests && npm test); then
    echo "API integration tests failed. Server log:" >&2
    cat "$LOG" >&2 || true
    exit 1
  fi
else
  echo "::notice::API integration tests were not run. server/dump.sql is gitignored, so GitHub does not have the course data. Set the DUMP_SQL_URL repository secret to a private URL for that file to run the suite here."
fi
