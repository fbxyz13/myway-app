# Verifica della consegna

26 dicembre 2026. Nessun account o contenuto di prova è stato creato sul progetto Supabase dell’utente.

## Verifiche automatizzate

- `npm run typecheck`: TypeScript in modalità strict.
- `npm run lint`: ESLint sul client e sui test; funzione Edge Deno esclusa dal compilatore web.
- `npm run build`: bundle Vite di produzione con i valori client pubblici forniti; font locali e chunk React/Supabase separati.
- `npm run test:db`: PostgreSQL/PGlite con infrastruttura Supabase simulata. Lo schema viene realmente eseguito; policy testate sotto il ruolo `authenticated`, con tre identità distinte. Verificati username univoci, accesso alle conversazioni, rifiuto di join arbitrari e invii a nome altrui, letture, allegati privati, RLS notifiche, colonne di aggiornamento limitate, trigger like, proprietà dei post, scadenza storie, cancellazioni a cascata, blocchi e segnalazioni.
- `npm run test:ui`: Chromium headless, viewport mobile 390×780, screenshot 780×1560, più controllo overflow desktop 1280×900. Form login/registrazione/recupero, quattro tab, feed vuoto, composer foto, chat vuote, ricerca, notifiche, modifica profilo e modalità scura. Gli stati autenticati usano risposte di rete intercettate dai test, non un database remoto. Anche il WebSocket Realtime è intercettato per non inviare fixture al progetto reale.
- `npm audit`: nessuna vulnerabilità segnalata al momento della verifica. Override `tar` alla versione corretta 8 per la dipendenza di sviluppo Capacitor.

Il browser è stato anche aperto manualmente per leggere l’albero accessibile, usare il pannello di configurazione e verificare il rendering mobile. Le immagini `*-qa.png` sono evidenza di layout, non di funzionalità backend remota.

## Progetto Supabase remoto

Con la chiave publishable fornita:

- `GET /auth/v1/settings`: HTTP 200, signup email abilitato e conferma email richiesta (`mailer_autoconfirm: false`).
- `GET /rest/v1/profiles?select=id&limit=1`: HTTP 401, codice `42501`, `permission denied for table profiles`.
- Il catalogo REST anonimo non espone le tabelle. **Non è possibile concludere che lo schema sia assente, installato correttamente o compatibile.** Una tabella `profiles` risulta presente ma non leggibile anonimamente; questo è compatibile con restrizioni di accesso, non è una prova di errore RLS.

Non è stato usato un token di amministrazione e non sono state apportate modifiche remote. Installazione schema, impostazioni URL/SMTP, funzione Edge e prove a due account restano da eseguire dal titolare.

## Android e artefatti

La sandbox inizialmente non aveva Java o SDK Android. È stato installato localmente un JDK 21 (richiesto da Capacitor 7), SDK Platform 35, Build Tools 35.0.0 e Gradle tramite Wrapper. Nessun file di toolchain è incluso nel repository. Per il download Gradle è stato importato nel trust store del JDK il certificato della sandbox già fornito dal sistema, mantenendo la verifica TLS.

Gli esiti definitivi e le impronte degli artefatti sono in `docs/artifacts.md`. L’APK debug è firmato per test; l’AAB release generato senza chiave del titolare è **non firmato** e non è ancora pronto per l’upload Play. Lo script release firma quando riceve il keystore e le password tramite ambiente.

## Percorso da completare con due account reali

1. Su due dispositivi/browser crea A e B con email reali, conferma email, scegli username differenti; prova duplicato e password errata.
2. Esegui logout/login e recupero password; su Android prova sia app aperta sia avvio dal link. I link PKCE vanno aperti sul dispositivo/browser che li ha richiesti.
3. Carica avatar, modifica nome/bio, cerca B per username, segui e smetti di seguire; verifica conteggi e notifica a B.
4. Pubblica JPG/PNG/WebP e didascalia; controlla rendering da B, like, commento, notifica e cancellazione del proprio post. Verifica rifiuto di file oltre 10 MB e tipo non ammesso.
5. Pubblica una storia, aprila dall’altro account, cancellala; verifica con SQL e Storage API la scadenza a 24 ore e configura la pulizia dei file.
6. Avvia una conversazione: testo/foto A→B e B→A, aggiornamento Realtime senza ricaricare, ricevuta dopo apertura. Prova gruppo con un terzo account, riapertura e ripresa dalla sospensione.
7. Blocca B: post/storie nascosti e nuovo messaggio/follow impedito. Sblocca e riprova. Invia segnalazione e controlla la riga nel Dashboard usando solo accesso amministrativo.
8. Elimina l’account di test tramite funzione Edge e verifica file rimossi, righe a cascata e impossibilità di rientrare. Prova chiamata alla funzione senza JWT e con JWT non valido: deve rispondere 401.
9. Con un terzo account estraneo prova direttamente REST/Storage sulle chat altrui: nessun messaggio o file deve risultare accessibile.
10. Su Android reale prova selezione foto, tastiera, rotazione, edge-to-edge, gesture/tre pulsanti, tasto indietro, tema scuro, font grandi, TalkBack, rete lenta/offline e ritorno in primo piano. Valuta fluidità su fascia bassa: il test Chromium desktop non certifica prestazioni WebView.

I passi sopra non sono dichiarati superati. Non sono stati inviati messaggi, email di registrazione o contenuti fittizi al backend reale.

## CI

La configurazione ripetibile è in `docs/ci-template.yml`. Il token GitHub di questo Task non ha lo scope `workflow`: il server ha rifiutato il push quando il file era in `.github/workflows/ci.yml`. Per consegnare il codice senza chiedere ulteriori permessi, il file è fornito come modello. Un amministratore può copiarlo in `.github/workflows/ci.yml` con un accesso che consenta di creare workflow. Nessuna esecuzione Actions è dichiarata superata; tutti i controlli sopra sono stati eseguiti nella sandbox.

## Prova nativa API 35

Eseguita installazione con `adb install -r` e avvio `com.myway.app/.MainActivity` su AOSP Android 15/API 35 x86_64, con KVM. L’Activity si avvia e la WebView 124.0.6367.219 carica il bundle locale. Tramite DevTools della WebView sono stati letti il DOM italiano e `CSS.supports('backdrop-filter','blur(1px)') === true`, poi aperti registrazione e recupero senza inviare dati. Screenshot `12`–`14` catturati direttamente dalla WebView, non dal browser desktop.

Durante il boot l’emulatore con RAM limitata e rendering software ha mostrato ANR di **Quickstep/System UI**. Non sono errori JavaScript o crash attribuiti a My Way, ma impediscono di certificare fluidità e prestazioni su Android. Sono state ridotte risoluzione e densità dell’emulatore per il controllo del rendering. Il collaudo su telefono reale resta necessario. La prova ha anche rilevato una barra titolo nativa duplicata: l’ordine di inizializzazione edge-to-edge è stato corretto e la barra nativa nascosta, mantenendo il solo header dell’app.

L’esecuzione contemporanea di Gradle ed emulatore ha saturato RAM e swap della sandbox (3,9 GiB + 1,9 GiB). La compilazione è terminata con successo; l’emulatore è terminato sotto pressione di memoria. La verifica nativa finale è stata eseguita da sola, con esito positivo per installazione, avvio e apertura dei form. Questo limite dell’ambiente non viene conteggiato come test di prestazioni dell’app.

Controllo finale: screenshot `15-android-api35-schermo.png` acquisito dall’intero display Android dopo la correzione, senza barra titolo duplicata. Provata anche l’apertura del link Privacy nella WebView: carica correttamente `https://localhost/privacy-policy.html`. Nessuna eccezione AndroidRuntime di My Way nei log del controllo finale. Emulatore arrestato al termine.
