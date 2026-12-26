# Pubblicazione My Way

## Asset e scheda italiana

- Nome: **My Way**
- Descrizione breve: **Le tue persone, il tuo mondo. Condividi momenti e ritrovati in chat.**
- Descrizione: My Way è il tuo spazio per restare vicino alle persone che contano. Crea il tuo profilo, trova amici per username e condividi foto, pensieri e storie che durano 24 ore. Parla in chat private o di gruppo, scambia foto e scopri quando i tuoi messaggi sono stati letti. Ritrova mi piace, commenti e nuovi follower nelle notifiche. Un’interfaccia Liquid Glass verde e teal, adattabile al tema del dispositivo, accompagna ogni connessione. Nessun bot o conversazione precompilata.
- Categoria suggerita: Social.
- Icona: `docs/store/icon-512.png`, PNG 512×512.
- Feature graphic: `docs/store/feature-1024x500.png`, PNG 1024×500.
- Screenshot: `docs/store/screenshots`. Le immagini `*-qa.png` documentano stati vuoti con sessione intercettata dai test; rifarle con account reali prima della scheda definitiva. Le immagini `12`–`14` sono della WebView Android API 35; `15` mostra l’intero display Android.

## Prima del caricamento

1. Applicare/verificare lo schema Supabase, redirect email e SMTP; distribuire e provare `delete-account`. Non pubblicare il servizio con schema incerto.
2. Completare privacy, contatto del titolare, regione/trattamenti, tempi di conservazione, età minima e regole di moderazione. Pubblicare privacy e pagina di richiesta cancellazione su URL HTTPS accessibili senza login; il file HTML locale dell’app da solo non soddisfa i campi URL Play.
3. Definire un presidio umano per le segnalazioni (`reports`), procedure di rimozione e reclamo; collaudare blocchi e segnalazioni con utenti reali. Controllare gli obblighi UGC e di tutela minori della policy Play vigente.
4. Eseguire i test a due account e quelli su telefoni reali in `verification.md`, compresi tastiera, foto, ritorno dai link email, connettività lenta, background e safe area.
5. Generare la chiave di upload fuori dal repo, conservarne un backup e produrre AAB **firmato** con `scripts/release.sh`. Mai caricare APK debug o AAB non firmati.
6. Creare l’app nell’account Play Console del titolare. Verificare unicità/disponibilità del package `com.myway.app`, verifica sviluppatore e requisito target API (il progetto usa 35 su richiesta, aggiornare se il canale lo richiede).
7. Compilare Data safety in base al servizio effettivo: account/email, profilo, foto, contenuti utente, messaggi e identificativi sono trattati dal backend. Non dichiarare cifratura end-to-end. Verificare log/backup e fornitore; non copiare risposte generiche.
8. Compilare questionario classificazione contenuti, destinatari, dichiarazione ads (nessun SDK pubblicitario incluso), privacy, accesso all’app e istruzioni per revisori. Fornire account di revisione reali attraverso la console, senza inserirli nel codice.
9. Caricare nel test interno, controllare il pre-launch report e, se richiesto per l’account, completare il test chiuso previsto da Play prima della produzione. Il caricamento e l’approvazione non sono stati eseguiti da questo Task.

I limiti del client sono descritti nel README. I campi `[DA COMPLETARE]` nei documenti non sono testo legale pronto alla pubblicazione.
