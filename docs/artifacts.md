# Artefatti My Way 2.0.0

Gli artefatti binari sono allegati al Task; i percorsi sotto sono quelli della sandbox. Gli allegati restano disponibili anche quando la sandbox si ferma. Non sono stati caricati su Play.

| File | Dimensione | SHA-256 |
| --- | ---: | --- |
| `artifacts/my-way-2.0.0-unsigned.aab` | 3,139,902 byte | `3a4ea97850c1d1f78dd4afbb487eea7347b43bea44894c74023692eddba1f8c7` |
| `artifacts/my-way-2.0.0-debug.apk` | 4,718,478 byte | `b96ef7fce80c596cbe4326386d67d22298c2bdf1e603d284041bb45c3d225965` |

- APK: debug, firmato con chiave di sviluppo, installabile per collaudo. Pacchetto `com.myway.app`, versione 2.0.0 (1), minSdk 23, target/compile SDK 35. Firma verificata con `apksigner` (v1 e v2).
- AAB: build release **non firmata**, da rigenerare/firmare con il keystore di upload del titolare prima del caricamento Play.
- Controllato il contenuto dell’APK: URL e chiave publishable del progetto Supabase richiesto sono incorporati; non contiene le fixture QA.
- Asset sorgente e screenshot: `docs/store/`; icona 512×512, feature 1024×500, screenshot UI 780×1560.
- SQL unico da incollare: `supabase/migrations/202612260001_initial.sql`. Diagnostica opzionale: `supabase/preflight.sql`.
- Privacy: `docs/privacy-policy.md` e versione HTML in `public/`. Campi legali da completare.

Build: `./gradlew --no-daemon --max-workers=2 assembleDebug bundleRelease`, JDK 21, API 35. Esito: **BUILD SUCCESSFUL**, 250 task (144 eseguiti, 106 aggiornati).
