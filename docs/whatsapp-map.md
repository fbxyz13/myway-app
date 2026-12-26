# Chat Android e Mappa

La home autenticata è Chat. La barra inferiore collega Chat, Aggiornamenti (feed e storie esistenti), Mappa e Chiamate. Le chiamate non erano implementate: la tab lo indica senza simulare un servizio. Profilo, notifiche e nuova conversazione/gruppo restano accessibili dal menu.

Chat usa messaggi, ricevute, conversazioni e profili Supabase. `chat_summaries()` applica RLS come chiamante e calcola ultimo messaggio/non letti senza il limite REST di 1.000 messaggi. Ordine per ultima attività, ricerca, filtri, avatar firmati e aggiornamenti Realtime. La stella dentro una conversazione gestisce i preferiti locali, separati per account/browser (non sincronizzati).

Mappa usa Leaflet e tile vere `tile.openstreetmap.org`. Il permesso geolocalizzazione è richiesto solo aprendo la tab. Senza permesso si vede la mappa con un avviso, senza inventare la propria posizione. Non ci sono profili dimostrativi nell'app.

La posizione esatta resta sul dispositivo. L'interruttore nelle impostazioni Mappa abilita la condivisione di coordinate arrotondate a 2 decimali, circa 1 km. La tabella separata `nearby_locations` non è leggibile dagli altri utenti. La RPC `nearby_people` restituisce solo persone che hanno scelto di condividere, entro 20 km, aggiornate nell'ultima ora, escludendo entrambe le direzioni dei blocchi. Disattivare cancella la riga. Le righe scadute restano private fino a disattivazione/cancellazione account. Riaprire Mappa aggiorna una condivisione già attiva. Le distanze sono Haversine in linea d'aria da coordinate approssimate. Lo schema attuale non contiene data di nascita: non viene inventata alcuna età.

Pin e card usano avatar Storage firmati; in assenza di foto si mostra un segnaposto. Pin → selezione e scorrimento card; Chat → RPC esistente `start_conversation`, che crea o riusa una conversazione diretta atomica reale, quindi apre Chat. Non sono stati creati account, messaggi o posizioni di test sul progetto remoto.

## Database

Applicate al progetto `iquoesmtixeeuibnuyin` tramite Management API:

- `202612260002_nearby.sql`: tabella privata, policy, RPC di condivisione e ricerca.
- `202612260003_chat_summaries.sql`: riepilogo chat protetto da RLS.

Per altri ambienti applicare prima la migrazione iniziale, poi 002 e 003 in ordine. `scripts/apply-nearby.mjs <file.sql>` accetta il token Management API tramite `SUPABASE_ACCESS_TOKEN` nell'ambiente, mai salvato su disco. Nessuna modifica a Supabase Auth.

## Icona fornita

Originale invariato in `docs/branding/icona-originale.png`. `python3 scripts/icons.py` (Pillow) elimina solo il margine trasparente e ridimensiona/padda per favicon, 192/512, maskable, apple-touch e launcher Android legacy/adaptive a tutte le densità. Nessun ridisegno o cambio colore. Il manifest mantiene nome My Way e usa verde #008069/bianco per la shell. La build PWA cambia la versione cache anche quando cambiano le icone. Android ha le risorse aggiornate; non è stato prodotto un nuovo APK.

## Verifiche

- `npm run lint`, `npm run build:pages` (include typecheck).
- `npm run test:db`: PostgreSQL locale PGlite, schema e RLS, conversazioni, ricevute, sommari, arrotondamento coordinate, proprietario, raggio, blocchi e scadenza. Nessun database remoto usato dai test.
- `npm run test:ui` con Vite `--mode production` su porta 4173, oppure `UI_URL=<url> npm run test:ui`: viewport 390×844 e 360×800, filtri e preferiti, ricerca/non letti, pin/card/Chat, assenza overflow e sovrapposizioni, geolocalizzazione negata, tile scaricate realmente. I profili “QA” sono intercettazioni in memoria del browser, non inclusi nella build e non inviati a Supabase. Le azioni DB remote tra due account reali non sono state eseguite.
- `PWA_URL=<url> npm run test:pwa`: manifest, risorse, invito iOS, evento Android, standalone e ricaricamento shell offline.
- `PWA_URL=<url> node tests/auth-redirects.mjs`: callback conferma/recupero, senza inviare email.

Screenshot in `docs/store/screenshots/`: `chat-empty-mobile.png`, `map-empty-mobile.png`, `chat-390-qa.png`, `map-390-qa.png`, varianti 360 e permesso negato. Le screenshot popolate mostrano esclusivamente fixture locali. Mappa e chat richiedono rete e account; la shell PWA resta disponibile offline e non conserva risposte Supabase né tile o immagini private nella cache.
