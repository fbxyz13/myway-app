# My Way 2.0

App indipendente social + messaggistica, in italiano. React, Vite, TypeScript, Tailwind, Supabase e Capacitor Android. Nessun seed, bot, risposta automatica o contenuto dimostrativo nel prodotto. Il tema Liquid Glass verde/teal segue la preferenza chiaro/scuro del dispositivo, con barra flottante a **quattro** voci: Home, Connessioni (Messaggi/Persone), Notifiche, Profilo.

## Stato della consegna

Il codice web e il progetto Android sono pronti da configurare e verificare con account reali. **Non è un servizio già pubblicato né una release Play approvata.** Le verifiche locali non sostituiscono l’applicazione dello schema sul progetto Supabase, la prova con due account reali e il collaudo su telefono. Vedi [rapporto di verifica](docs/verification.md) e [checklist Play](docs/release.md).

La configurazione client pubblica fornita è inclusa in `.env.production`; viene incorporata da `npm run build` e poi da Capacitor. È una chiave **publishable**, non una chiave amministrativa: l’autorizzazione dipende da Auth e RLS. Non inserire mai una `service_role` o un token di gestione in `VITE_*`. Per sviluppo: `cp .env.production .env.local`. Per usare un altro progetto: copia `.env.example` in `.env.local` e compila i due valori. Senza configurazione valida l’app mostra la schermata di setup, senza creare dati fittizi.

```bash
npm ci
npm run dev
npm run typecheck
npm run lint
npm run build
```

## Supabase — istruzioni nel pannello, passo per passo

1. Apri [Supabase Dashboard](https://supabase.com/dashboard), seleziona il progetto `iquoesmtixeeuibnuyin` e, nella barra laterale, apri **SQL Editor**.
2. Premi **New query**. Apri nel repository **[supabase/migrations/202612260001_initial.sql](supabase/migrations/202612260001_initial.sql)** e copia **tutto il file**, da `begin;` a `commit;`. È l’unico file SQL di installazione: include tabelle, indici, RPC, trigger, RLS, segnalazioni/blocchi, bucket privati e Realtime. Non eseguirlo a pezzi.
3. Incollalo nell’editor, seleziona il database principale e il ruolo `postgres` e premi **Run** (in basso a destra). Attendi l’esito di successo. Non contiene seed e non cancella tabelle esistenti.
4. **Attenzione al progetto attuale:** il 26/12/2026 la richiesta REST anonima a `profiles` ha restituito `401 / permission denied for table profiles`, non `PGRST205`. Quindi non possiamo dichiarare il database vuoto o lo schema compatibile. Se Run dice `relation already exists`, l’intera transazione si interrompe: **non eliminare tabelle e non disattivare RLS**. Esegui [supabase/preflight.sql](supabase/preflight.sql) e fai verificare il risultato prima di adattare la migrazione. Il file di installazione è destinato a un progetto vuoto; non è una migrazione distruttiva da un altro schema.
5. In **Table Editor** controlla la presenza di `profiles`, `posts`, `messages`, `conversation_members`, `reports` e delle altre tabelle. In **Storage** controlla i bucket privati `avatars`, `posts`, `stories`, `chat-media`. Non renderli pubblici.
6. In **Authentication → Sign In / Providers → Email** abilita Email e **Confirm email**. Nella verifica del 26/12/2026 risultavano già attivi signup ed email con conferma (`mailer_autoconfirm: false`). Imposta almeno 8 caratteri per le password, limiti antispam e SMTP di produzione: il servizio email integrato ha limiti restrittivi.
7. In **Authentication → URL Configuration** imposta il **Site URL** all’URL HTTPS dove pubblicherai il web e aggiungi ai **Redirect URLs** quell’origine, `http://localhost:5173`, `http://localhost:4173` per i test e **`myway://auth-callback`** per Android. Rimuovi le origini locali dalla configurazione di produzione se non servono. I link usano PKCE: aprili sul dispositivo/browser da cui hai iniziato l’operazione. Per la distribuzione definitiva è consigliato configurare Android App Links verificati sul proprio dominio.
8. Controlla che **Database → Publications → supabase_realtime** includa `messages`, `message_reads`, `notifications`, `conversation_members`: il SQL lo configura già. Non aggiungere tabelle sensibili senza RLS.
9. Attiva l’eliminazione account con la funzione Edge riportata sotto. Poi registra **due account reali**, conferma entrambe le email e completa il percorso di verifica in [docs/verification.md](docs/verification.md).

La chiave pubblica non può installare SQL, cambiare le impostazioni Auth o distribuire funzioni Edge. Non chiediamo né conserviamo credenziali amministrative nel client.

### Vecchio schema confermato: reset autorizzato

La diagnosi successiva ha individuato il vecchio schema con `display_name`, circoli e amicizie. Il titolare ha autorizzato a eliminarne i dati. Per **quel progetto**, dal telefono usare i tre file numerati in [supabase/mobile](supabase/mobile), ciascuno in una nuova query e nell’ordine 1 → 2 → 3, seguendo [docs/reset-legacy.md](docs/reset-legacy.md). Svuotare prima Storage dal pannello se richiesto. Non condividono tabelle temporanee; il file 1 accetta anche un reset già completato con `public` vuoto e preserva gli account Auth. Il file 2 contiene già la migrazione originale: non aggiungerne un’altra copia. Non usarlo su un servizio in produzione o per conservare contenuti esistenti.

### Eliminazione account

Il pulsante nel Profilo chiama `delete-account`: verifica il JWT con Supabase Auth, cancella i file propri nei quattro bucket e poi l’utente Auth; le FK cancellano i dati associati. La chiave `SUPABASE_SERVICE_ROLE_KEY` viene fornita **solo** dal runtime Edge. La funzione va distribuita prima di permettere registrazioni pubbliche:

```bash
npx supabase login
npx supabase link --project-ref iquoesmtixeeuibnuyin
npx supabase functions deploy delete-account
```

La configurazione `supabase/config.toml` delega la verifica delle nuove chiavi di firma ad `auth.getUser` dentro la funzione: la verifica server-side obbligatoria dell’utente rimane attiva e le richieste anonime sono rifiutate. Provare sempre cancellazione e accesso negato prima del rilascio. Non inserire la service role nel repository.

### Conservazione e moderazione

Le storie scadono a 24 ore e non sono più leggibili via policy; l’app limita anche la durata del link firmato alla scadenza. Il gestore deve programmare una pulizia server-side periodica di `stories.expires_at < now()` e dei relativi file attraverso la **Storage API** con ruolo amministrativo (non cancellare direttamente le righe `storage.objects`). Va gestita anche la rimozione dei file orfani dopo upload interrotti. Non è incluso un servizio pianificato attivo.

Le segnalazioni sono inseribili solo a nome dell’utente autenticato e non leggibili dal client. Il gestore le esamina nel Dashboard, tabella `reports`, quindi rimuove i contenuti o sospende gli account con gli strumenti amministrativi. Occorre assegnare una persona responsabile e pubblicare un contatto e una procedura di reclamo. Il blocco impedisce nuovi messaggi/follow e nasconde post/storie tra le persone coinvolte; non cancella la cronologia e non revoca copie già scaricate.

## Android

- ID `com.myway.app`, nome My Way, versione **2.0.0**, versionCode **1**.
- Capacitor 7, minSdk 23, targetSdk/compileSdk **35**, icona adattiva originale verde, splash e edge-to-edge con safe area CSS, modalità chiara/scura.
- **JDK 21**: Capacitor 7 genera codice con `JavaVersion.VERSION_21`; JDK 17 da solo non è sufficiente per questo progetto. Gradle Wrapper 8.11.1 incluso. SDK Android Platform 35 + Build Tools 35.0.0. Non modificare la versione del JDK a 17 senza adeguare l’intera catena Capacitor.

```bash
export JAVA_HOME=/percorso/al/jdk-21
export ANDROID_HOME=/percorso/android-sdk
npm run android:debug
# android/app/build/outputs/apk/debug/app-debug.apk
```

Se lo SDK non è nell’ambiente, aggiungi `sdk.dir=/percorso/android-sdk` a `android/local.properties` (ignorato da Git). L’APK debug è firmato per installazione di prova, **non** per Play. Il bundle AAB non firmato si genera con `cd android && ./gradlew bundleRelease`: non è caricabile su Play finché non viene firmato con la chiave di upload.

### AAB e APK release firmati

```bash
bash scripts/keystore.sh /percorso-fuori-repo/myway-upload.jks
# keytool chiede le password; conserva chiave e backup in un luogo sicuro.
export MYWAY_KEYSTORE=/percorso-fuori-repo/myway-upload.jks
export MYWAY_KEY_ALIAS=myway-upload
# Imposta MYWAY_STORE_PASSWORD e MYWAY_KEY_PASSWORD in un ambiente protetto.
set -a; . ./.env.production; set +a
npm run android:release
# artifacts/my-way-2.0.0.aab e artifacts/my-way-2.0.0.apk
```

Non committare mai keystore, password o file di proprietà con segreti. Attiva Play App Signing e conserva la chiave di upload. Controlla nella Play Console il requisito target API effettivo al momento del caricamento: questo progetto usa API 35 come richiesto, che potrebbe richiedere aggiornamento per la data/canale del rilascio.

## Test e screenshot

```bash
npm run test:db
npm run build
npx vite preview --host 0.0.0.0  # lascia aperto sulla porta 4173
npm run test:ui              # in un altro terminale; Chromium richiesto
```

`test:db` esegue lo schema su PostgreSQL WASM/PGlite, con stub delle sole infrastrutture Auth e Storage. Verifica RLS, conversazioni, impersonificazione, allegati, ricevute, trigger, scadenza storie, blocchi e segnalazioni. Non è un test del servizio Supabase remoto.

`test:ui` intercetta le richieste **solo nel browser di test** per verificare gli stati autenticati vuoti; i dati QA non sono nel bundle e non vengono scritti al progetto reale. Le schermate `*-qa.png` non provano un backend configurato e non vanno usate come evidenza di account reali. Login, registrazione e recupero sono catturati senza un account. I test non inviano email né registrano utenti sul progetto fornito.

Asset in `docs/store`: icona 512×512, feature graphic 1024×500, screenshot delle schermate principali; `scripts/assets.py` li rigenera con Pillow. Privacy in `docs/privacy-policy.md` (anche HTML nell’app) e regole community in `docs/community-guidelines.md`. Completare tutti i campi del titolare prima della pubblicazione.

## Limiti espliciti

Nessuna push o cifratura end-to-end. Il feed iniziale mostra gli ultimi 50 post della community (i follow sono gestiti come relazioni reali); la chat mostra gli ultimi 500 messaggi, in ordine cronologico. Non sono inclusi paginazione storica, editor di gruppi, console di moderazione dedicata o servizio di pulizia schedulato. Il materiale Liquid Glass usa blur/saturazione e riflessi CSS: simula il materiale iOS senza API Apple o filtri di rifrazione pesanti. Le WebView senza `backdrop-filter` usano superfici leggere più opache; `prefers-reduced-motion` disattiva gli effetti. Fluidità, tastiera, selettore foto, safe area e navigazione indietro vanno ancora provati su dispositivi Android reali, soprattutto di fascia bassa.
