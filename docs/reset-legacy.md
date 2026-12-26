# Reset autorizzato del vecchio progetto My Way

Usare **solo** nel progetto `iquoesmtixeeuibnuyin`, dopo la conferma del titolare che i dati della precedente app possono essere eliminati. Questa conferma è stata ricevuta nel Task. Non è una migrazione che conserva post, profili, amicizie, circoli o chat della vecchia app.

## Dal telefono: tre query separate

Usare **solo i nuovi file numerati** in `supabase/mobile/`, senza tagliarli o riunirli:

1. `01_reset.sql`: **SQL Editor → New query → Run**. Questo file è un unico blocco `DO` atomico con gli ID Auth in una variabile locale, senza tabelle temporanee. Riconosce il vecchio schema autorizzato e accetta anche `public` già vuoto o assente. Rifiuta schema nuovo, strutture sconosciute, estensioni in `public`, Storage non vuoto e trigger Auth esterni da verificare. Se segnala `STOP STORAGE`, eliminare file e vecchi bucket dal pannello Storage, poi riprovare il solo file 1.
2. Dopo il successo, **New query** e tutto `02_install.sql`, poi **Run**. È la migrazione canonica completa, sotto 16 KB. Non eseguire frammenti selezionati. L'ultima riga deve essere `-- FINE FILE 2`.
3. Dopo il successo, **New query** e tutto `03_finalize.sql`, poi **Run**. Il risultato atteso è `tabelle_public = 14`, `tabelle_con_rls = 14`, `bucket_privati = 4`. Inviare l'esito per il controllo REST.

I file rispettano l'ordine 1 → 2 → 3, ma non condividono tabelle temporanee, variabili o stato di sessione. Se un file fallisce, fermarsi e inviare l'errore: non rilanciare automaticamente il reset. Il file 3 si può ripetere; il file 1 impedisce di cancellare uno schema nuovo già riconosciuto.

Il precedente `reset_legacy_and_install.sql` resta disponibile come transazione unica per esecuzione integrale da client SQL, **non da dividere manualmente**: la sua guardia temporanea è valida solo prima del proprio `COMMIT`. Il nuovo percorso mobile evita completamente quella dipendenza e il limite di lunghezza dei messaggi. Il solo `DROP SCHEMA public` non elimina una tabella temporanea in `pg_temp`; `ON COMMIT DROP` la elimina al commit.

## Cosa cambia

Il reset ricrea lo schema `public`: elimina tutte le vecchie tabelle, viste, funzioni e dipendenze, comprese `set_updated_at`, `add_circle_owner`, `is_circle_owner`, `is_circle_participant` e `are_friends`. Rimuove le vecchie policy di `storage.objects`/`storage.buckets`, quindi installa le sole policy nuove e quattro bucket privati. Nel file monolitico un unico `begin`/`commit` racchiude reset e installazione. Nel percorso mobile i tre file hanno transazioni separate: il reset riuscito resta committato anche se il successivo file di installazione fallisce. Non usare questo percorso per un servizio in produzione.

Non vengono eseguite scritture o cancellazioni sulle righe di `auth.users`; il file 1 verifica nello stesso blocco atomico che tutti gli ID Auth preesistenti rimangano presenti. `CASCADE` può rimuovere trigger della vecchia app che dipendevano dalle funzioni cancellate, anche eventuali automatismi di onboarding su Auth. La nuova app crea il profilo attraverso il suo onboarding: gli account esistenti manterranno l’accesso ma dovranno scegliere nuovamente username, nome e avatar.

Il file rinnova anche i grant amministrativi di `service_role` e notifica a PostgREST di ricaricare la cache. Nessun privilegio di lettura dei dati viene aggiunto ad `anon`.

La build APK già consegnata usa lo stesso progetto e le stesse chiavi pubbliche: questo reset non richiede una ricompilazione del client. Rimangono da completare URL Auth/SMTP, funzione Edge di eliminazione account e prova con utenti reali secondo il README.

## Manutenzione e test

`npm run db:reset-sql` rigenera il file unico dalla migrazione canonica e dai controlli di reset. `npm run test:reset` esegue il reset su uno schema legacy locale, verifica conservazione degli account, rimozione di funzioni/trigger/policy obsolete, RLS e bucket, rifiuto di ripetizione/Storage non vuoto e rollback su errori, inclusa la guardia Auth.

`npm run db:mobile-sql` rigenera i tre file mobili. `npm run test:mobile-reset` verifica esecuzioni separate senza temp table, reset già completato, protezione dei nuovi dati, troncamento, Storage non vuoto e riproduce il comportamento `ON COMMIT DROP`.
