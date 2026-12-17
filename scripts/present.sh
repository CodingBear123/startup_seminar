#!/usr/bin/env bash
# Startet die Demo und öffnet sie in Chrome ohne Adressleiste und Tabs. Beenden mit cmd+Q.
set -euo pipefail
cd "$(dirname "$0")/.."

PORT=3000
URL="http://localhost:$PORT"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
started=0

stop_server() {
  if [ "$started" = 1 ]; then
    lsof -ti "tcp:$PORT" -sTCP:LISTEN | xargs kill 2>/dev/null || true
  fi
}
trap stop_server EXIT

if ! curl -sf -o /dev/null "$URL"; then
  # Nur neu bauen, wenn sich etwas geändert hat: Ein Bau braucht Internet für die Schriften.
  build_id="apps/web/.next/BUILD_ID"
  if [ ! -f "$build_id" ] || [ -n "$(find apps/web/app apps/web/components apps/web/lib packages -newer "$build_id" -type f -not -path '*/node_modules/*' -print -quit)" ]; then
    npm run build
  fi
  started=1
  npm run start >/dev/null 2>&1 &
  until curl -sf -o /dev/null "$URL"; do sleep 0.3; done
fi

# Das eigene Profil sorgt dafür, dass die Optionen auch bei offenem Chrome wirken.
"$CHROME" --kiosk "$URL" \
  --user-data-dir="${TMPDIR:-/tmp}/tessera-praesentation" \
  --no-first-run --no-default-browser-check --disable-features=Translate \
  >/dev/null 2>&1
