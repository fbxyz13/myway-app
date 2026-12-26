# Artefatti My Way 2.0.0

Gli artefatti binari sono allegati al Task; i percorsi sotto sono quelli della sandbox. Gli allegati restano disponibili anche quando la sandbox si ferma. Non sono stati caricati su Play.

| File | Dimensione | SHA-256 |
| --- | ---: | --- |
| `artifacts/my-way-2.0.0-android-debug.apk` | 4,386,296 byte | `afaa65192567f34c46f09cd50116f328725185bd18e17a842dcef405e1c85542` |
| `artifacts/my-way-2.0.0-android-unsigned.aab` | 3,040,425 byte | `edaac562f2f07475a276881c24c96ee6f6a1b33e8d6bd55918765d5a59c52a92` |

- APK: debug, firmato con chiave di sviluppo, installabile per collaudo. Pacchetto `com.myway.app`, versione 2.0.0 (1), minSdk 23, target/compile SDK 35. Firma verificata con `apksigner` (v1 e v2).
- AAB: build release **non firmata**, da rigenerare/firmare con il keystore di upload del titolare prima del caricamento Play.
- Controllato il contenuto dell’APK: URL e chiave publishable del progetto Supabase richiesto sono incorporati; non contiene le fixture QA.
- Asset sorgente e screenshot: `docs/store/`; icona 512×512, feature 1024×500, screenshot UI 780×1560.
- SQL unico da incollare: `supabase/migrations/202612260001_initial.sql`. Diagnostica opzionale: `supabase/preflight.sql`.
- Privacy: `docs/privacy-policy.md` e versione HTML in `public/`. Campi legali da completare.

Build: `./gradlew --no-daemon --max-workers=2 assembleDebug bundleRelease`, JDK 21, API 35. Esito finale: **BUILD SUCCESSFUL**.
