#!/usr/bin/env bash
# Exécuté dans l'émulateur démarré par android-emulator-runner (CI).
# Installe l'APK debug, sert le bundle JS via Metro, puis lance les flux Maestro.
set -euo pipefail

APK="android/app/build/outputs/apk/debug/app-debug.apk"
: "${APP_ID:?APP_ID requis}"

adb install -r "$APK"

npx expo start --port 8081 > metro.log 2>&1 &
METRO_PID=$!
trap 'kill "$METRO_PID" 2>/dev/null || true' EXIT

for _ in $(seq 1 90); do
  if curl -sf http://localhost:8081/status | grep -q "packager-status:running"; then break; fi
  sleep 2
done
adb reverse tcp:8081 tcp:8081

# Préchauffe le bundle pour que le premier lancement ne dépasse pas les délais Maestro.
curl -sf "http://localhost:8081/.expo/.virtual-metro-entry.bundle?platform=android&dev=true&minify=false" -o /dev/null || true

"$HOME/.maestro/bin/maestro" test \
  -e APP_ID="$APP_ID" \
  --format junit --output e2e-report.xml \
  e2e
