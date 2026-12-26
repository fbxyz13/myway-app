#!/usr/bin/env bash
set -euo pipefail
: "${MYWAY_KEYSTORE:?Imposta un percorso assoluto al keystore di upload}"
: "${MYWAY_STORE_PASSWORD:?Imposta la password del keystore}"
: "${MYWAY_KEY_PASSWORD:?Imposta la password della chiave}"
: "${VITE_SUPABASE_URL:?Configura Supabase prima del rilascio}"
: "${VITE_SUPABASE_ANON_KEY:?Configura la chiave pubblica Supabase}"
npm run android:sync
(cd android && ./gradlew --no-daemon --max-workers=2 bundleRelease assembleRelease)
mkdir -p artifacts
cp android/app/build/outputs/bundle/release/app-release.aab artifacts/my-way-2.0.0.aab
cp android/app/build/outputs/apk/release/app-release.apk artifacts/my-way-2.0.0.apk
