# Informativa privacy — My Way

Versione del 26 dicembre 2026. **Bozza da completare prima della pubblicazione.**

## Titolare e contatti

Il titolare del trattamento è **[INSERIRE NOME O RAGIONE SOCIALE E INDIRIZZO]**. Per privacy, assistenza, richieste di cancellazione senza accesso all’app e reclami scrivere a **[INSERIRE EMAIL DI CONTATTO]**. Queste informazioni e un URL pubblico stabile devono essere pubblicati prima di aprire il servizio al pubblico.

## Dati trattati e finalità

- Email, credenziali gestite da Supabase Auth e identificativo account: registrazione, conferma email, accesso e recupero password.
- Username, nome, avatar, bio e relazioni di follow: rendere riconoscibile il profilo nella community.
- Foto, didascalie, storie, commenti e mi piace: pubblicare e condividere contenuti con gli utenti autenticati.
- Partecipanti, testo, foto, orari e ricevute di lettura: fornire conversazioni individuali e di gruppo.
- Notifiche, blocchi e segnalazioni: informare sulle interazioni e tutelare la community.
- Dati tecnici di sicurezza e log del fornitore: proteggere e mantenere il servizio.

Il conferimento dei dati necessari all’account permette l’erogazione del servizio. Foto, bio, storie e contenuti sono facoltativi. Le basi giuridiche sono l’esecuzione del contratto per le funzionalità richieste, gli obblighi di legge e il legittimo interesse alla sicurezza, da valutare e documentare dal titolare. Non sono inclusi SDK pubblicitari, tracciatori di marketing, accesso alla rubrica o localizzazione. I caratteri tipografici sono distribuiti nell’app.

## Visibilità e sicurezza

Profilo e contenuti social sono visibili agli utenti autenticati. Le chat e i relativi allegati sono accessibili ai partecipanti tramite controlli del database e dello Storage. Le chat **non sono cifrate end-to-end**: il gestore e il fornitore del servizio possono accedere ai dati nell’ambito delle attività autorizzate. Il traffico usa HTTPS; le chiavi di amministrazione non sono incluse nell’app. I blocchi nascondono i contenuti e impediscono nuovi messaggi e follow tra le persone coinvolte. Le segnalazioni sono accessibili al team che amministra il servizio.

## Fornitori e trasferimenti

Il backend è Supabase (autenticazione, database, Storage e Realtime), che tratta i dati per conto del gestore. Il titolare deve indicare qui la regione effettivamente scelta, i subfornitori, gli accordi sul trattamento e le garanzie per eventuali trasferimenti fuori dallo SEE: **[INSERIRE REGIONE E RIFERIMENTI CONTRATTUALI]**. Il dispositivo conserva la sessione per mantenere l’accesso fino al logout.

## Conservazione

I dati dell’account restano finché il servizio è utilizzato e fino alla cancellazione, salvi obblighi di legge. Le storie cessano di essere consultabili dopo 24 ore; il processo di pulizia dello Storage deve essere configurato dal gestore per rimuoverne anche i file. I link firmati hanno durata limitata; quelli delle storie non superano la loro scadenza. Backup e log possono conservare copie per il periodo previsto dal fornitore e dalla configurazione scelta: **[INSERIRE TERMINI EFFETTIVI]**. La cancellazione dell’account rimuove i dati associati; le conversazioni di gruppo degli altri partecipanti possono continuare a esistere.

## Diritti e cancellazione

Puoi modificare nome, avatar e bio nel Profilo, eliminare i tuoi post e storie e uscire dall’account. In Profilo → “Elimina definitivamente account e dati” puoi richiedere la cancellazione irreversibile. La funzione deve essere attivata sul backend dal gestore prima del rilascio. È necessario pubblicare anche una pagina web per chiedere la cancellazione senza installare l’app, con recapito verificato del titolare. Puoi esercitare accesso, rettifica, cancellazione, limitazione, opposizione e portabilità scrivendo al contatto sopra, e proporre reclamo all’autorità competente (in Italia il Garante per la protezione dei dati personali).

## Minori e aggiornamenti

Il gestore deve definire età minima, eventuali verifiche e consenso richiesto dalla normativa applicabile prima del lancio: **[DEFINIRE REQUISITI DI ETÀ]**. Le modifiche sostanziali a questa informativa saranno comunicate nell’app o attraverso i contatti disponibili. Questa bozza descrive il codice consegnato e richiede verifica del titolare rispetto al servizio effettivamente pubblicato.

## Mappa e posizione facoltativa

Aprire Mappa richiede il permesso del browser per mostrare la propria posizione. Il punto preciso resta sul dispositivo. Solo attivando “Condividi la posizione approssimata” nelle impostazioni Mappa vengono inviate a Supabase coordinate arrotondate a due decimali (circa 1 km). La ricerca mostra queste coordinate approssimate alle persone autenticate entro 20 km, escludendo i blocchi, per un’ora dall’ultimo aggiornamento. Riaprire Mappa rinnova la condivisione se ancora attiva. Disattivare l’opzione elimina la posizione salvata; eliminare l’account la rimuove. Le righe scadute restano nel database fino alla disattivazione o cancellazione dell’account, ma non sono più restituite dalla ricerca. Le distanze sono stime in linea d’aria. Le tile provengono da OpenStreetMap, che riceve l’indirizzo IP e l’area visualizzata. Le mappe e le posizioni altrui non vengono salvate nella cache offline dell’app. I preferiti sono conservati solo nel browser, separatamente per account.
