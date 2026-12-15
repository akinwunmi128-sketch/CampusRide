#!/usr/bin/env bash
# Run in the repository root. Every run gets a new database.
set -euo pipefail
umask 077
unset CONVEX_DEPLOY_KEY CONVEX_DEPLOYMENT CONVEX_SELF_HOSTED_ADMIN_KEY CONVEX_SELF_HOSTED_URL RIDE_SECRET RIDE_SIGNING_KEY NEXT_PUBLIC_CONVEX_URL
backend="$(command -v "${CONVEX_LOCAL_BINARY:-convex-local-backend}")"
root="$(pwd)"
dir="$(mktemp -d)"
if curl -fsS http://127.0.0.1:3230/version >/dev/null 2>&1; then
  echo "The simulation port is already occupied." >&2
  exit 1
fi
secret="$(openssl rand -hex 32)"
key="$("$backend" keygen admin-key --instance-name ride-sim --instance-secret "$secret")"
for f in .env.sim .env.sim-login; do
  if [[ -f "$f" ]]; then mv "$f" "$dir/previous-$f"; fi
done
printf 'NEXT_PUBLIC_CONVEX_URL=http://127.0.0.1:3230\nCONVEX_SELF_HOSTED_URL=http://127.0.0.1:3230\nCONVEX_SELF_HOSTED_ADMIN_KEY=%s\nRIDE_SECRET=%s\n' "$key" "$(openssl rand -hex 32)" >.env.sim
cd "$dir"
DISABLE_BEACON=true "$backend" -i 127.0.0.1 -p 3230 --site-proxy-port 3231 --instance-name ride-sim --instance-secret "$secret" >backend.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
cd "$root"
for i in {1..50}; do
  if curl -fsS http://127.0.0.1:3230/version >/dev/null 2>&1; then break; fi
  sleep 0.2
done
kill -0 "$pid"
node --env-file=.env.sim scripts/configure-auth.mjs --simulation
node_modules/.bin/convex deploy --env-file .env.sim --yes --typecheck disable
node --env-file=.env.sim scripts/simulation.mjs
node -e 'process.loadEnvFile(".env.sim"); delete process.env.CONVEX_SELF_HOSTED_ADMIN_KEY;require("child_process").spawnSync("npm",["run","dev","--","-H","127.0.0.1","-p","3020"],{stdio:"inherit"})'
