#!/usr/bin/env bash
set -euo pipefail
# keytool prompts for passwords interactively; no secret is stored in this repo.
keytool -genkeypair -v -keystore "${1:?Uso: scripts/keystore.sh /percorso-sicuro/myway-upload.jks}" -alias myway-upload -keyalg RSA -keysize 3072 -validity 10000
