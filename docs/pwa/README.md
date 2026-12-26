# My Way sul web

Nome installato e titolo: **My Way**.

## Build e pubblicazione

- `npm ci` e `npm run build:pages`: build in `dist/` per `/myway-app/`.
- Pubblicare solo il contenuto di `dist/` alla radice del branch `gh-pages` (inclusi `.nojekyll` e `404.html`).
- GitHub → repository → Settings → Pages → Build and deployment → Deploy from a branch → `gh-pages` → `/ (root)` → Save.
- URL previsto: https://fbxyz13.github.io/myway-app/
- GitHub non fornisce `myway.githubpages.com`. Un dominio personalizzato va posseduto/acquistato e configurato con DNS e Custom domain in Pages.
- Repository reso pubblico il 26 dicembre 2026 su autorizzazione del proprietario, dopo che GitHub aveva rifiutato Pages sul piano gratuito per il repository privato.
- Per aggiornare, ricostruire e sostituire il contenuto di `gh-pages`. Nessun workflow con privilegi aggiuntivi è necessario.

## Installazione e limiti

Su iPhone/iPad il banner indica Safari → Condividi → Aggiungi alla schermata Home. “Non mostrare più” memorizza il rifiuto sul browser. Nessun banner in standalone o su desktop. Su Android compare solo quando Chrome emette `beforeinstallprompt`.

Il service worker conserva solo la shell statica, non chiamate Supabase, messaggi, profili o immagini private. Dopo la prima visita online l'interfaccia si apre offline; accesso, chat, feed e invii richiedono rete. Non è una sincronizzazione offline dei contenuti.

Le viste dell'app sono gestite in stato React (nessun percorso SPA aggiuntivo); `404.html` fornisce anche la shell per eventuali navigazioni dirette. Link legali e callback auth rispettano `/myway-app/`.

Supabase deve consentire `https://fbxyz13.github.io/myway-app/` in Authentication → URL Configuration → Redirect URLs per conferme email e recupero password. Non sono state modificate configurazioni remote, database o policy. Il login email/password esistente resta lo stesso; i flussi email live non sono stati verificati con un account reale.

## Verifica

`npm run build:pages`, `npm run lint`, quindi `GITHUB_PAGES=true npx vite preview --port 4173` e `npm run test:pwa`.

Il test usa Chromium con user agent/viewport iPhone, non un dispositivo iOS reale: controlla invito, rifiuto persistente, entrambe le API standalone, assenza su desktop, evento Android, schermate accesso/registrazione/recupero, risorse con base path e ricaricamento offline. Screenshot: `iphone-install.png`, `desktop-offline.png`. Nessun dato reale viene scritto nel backend.

Verifica pubblica del 26 dicembre 2026: https://fbxyz13.github.io/myway-app/ risponde HTTP 200; build pubblicata `gh-pages` commit `02157b9`. Tutti i test sopra sono passati anche con `PWA_URL=https://fbxyz13.github.io/myway-app/ npm run test:pwa`; gli screenshot allegati provengono da questa esecuzione pubblica. L'installazione fisica su iPhone non è stata eseguita.

Conferma email (`emailRedirectTo`) e recupero password (`redirectTo`) nel codice web usano esplicitamente `https://fbxyz13.github.io/myway-app/`; Capacitor mantiene `myway://auth-callback`. Test: `node tests/auth-redirects.mjs` intercetta le richieste Supabase e verifica il parametro `redirect_to` per entrambi i moduli senza inviare email. Per verificare il sito pubblicato: `PWA_URL=https://fbxyz13.github.io/myway-app/ node tests/auth-redirects.mjs`. Site URL e Redirect URLs Supabase vengono aggiornati manualmente dal proprietario.

## Chat e Mappa Android (26 dicembre 2026)

Home autenticata aggiornata a Chat, con tab Mappa separata Leaflet/OpenStreetMap, senza cache di tile o dati privati. Icona originale fornita dall'utente applicata a favicon, icone any/maskable/apple-touch e risorse Android. Dettagli database, privacy, limiti e prove: [Chat e Mappa](../whatsapp-map.md). Build Pages, lint/typecheck, test database e UI mobile 390×844/360×800 superati, inclusi tile reali, pin/card/Chat e geolocalizzazione negata. Test PWA della build di produzione superati su preview, inclusa ricarica offline.
