# Reset autorizzato del vecchio progetto My Way

Usare **solo** nel progetto `iquoesmtixeeuibnuyin`, dopo la conferma del titolare che i dati della precedente app possono essere eliminati. Questa conferma è stata ricevuta nel Task. Non è una migrazione che conserva post, profili, amicizie, circoli o chat della vecchia app.

## Dal telefono

1. In Supabase → **Storage**, se ci sono vecchi bucket, eliminarne i file e poi i bucket attraverso il pannello. Non usare SQL per cancellare `storage.objects`: i file fisici devono essere eliminati tramite Storage.
2. Aprire **SQL Editor → New query**, con ruolo `postgres`. Incollare **una sola copia completa** di [supabase/reset_legacy_and_install.sql](../supabase/reset_legacy_and_install.sql) e premere **Run**. Confermare l’avviso sulle operazioni distruttive. Il file include già l’installazione nuova: non aggiungere anche la migrazione originale.
3. Il risultato atteso è `My Way 2.0 installato; account Auth conservati`, con `tabelle_public = 14`, `tabelle_con_rls = 14`, `bucket = 4`. Inviare l’esito per la verifica REST.

Il file interrompe tutto **prima del reset** se Storage non è vuoto, il vecchio schema non corrisponde alla diagnosi, lo schema nuovo risulta già presente ci sono estensioni installate in `public` oppure rimangono trigger Auth con funzioni esterne a `public` da verificare. In questi casi inviare l’errore esatto; non rimuovere i controlli per aggirarlo. Le estensioni Supabase normalmente installate in `extensions` non vengono modificate.

## Cosa cambia

Il reset ricrea lo schema `public`: elimina tutte le vecchie tabelle, viste, funzioni e dipendenze, comprese `set_updated_at`, `add_circle_owner`, `is_circle_owner`, `is_circle_participant` e `are_friends`. Rimuove le vecchie policy di `storage.objects`/`storage.buckets`, quindi installa le sole policy nuove e quattro bucket privati. Un unico `begin`/`commit` racchiude reset e installazione: un errore prima del commit annulla anche il reset.

Non vengono eseguite scritture o cancellazioni sulle righe di `auth.users`; un controllo interno verifica che tutti gli ID Auth preesistenti rimangano presenti. `CASCADE` può rimuovere trigger della vecchia app che dipendevano dalle funzioni cancellate, anche eventuali automatismi di onboarding su Auth. La nuova app crea il profilo attraverso il suo onboarding: gli account esistenti manterranno l’accesso ma dovranno scegliere nuovamente username, nome e avatar.

Il file rinnova anche i grant amministrativi di `service_role` e notifica a PostgREST di ricaricare la cache. Nessun privilegio di lettura dei dati viene aggiunto ad `anon`.

La build APK già consegnata usa lo stesso progetto e le stesse chiavi pubbliche: questo reset non richiede una ricompilazione del client. Rimangono da completare URL Auth/SMTP, funzione Edge di eliminazione account e prova con utenti reali secondo il README.

## Manutenzione e test

`npm run db:reset-sql` rigenera il file unico dalla migrazione canonica e dai controlli di reset. `npm run test:reset` esegue il reset su uno schema legacy locale, verifica conservazione degli account, rimozione di funzioni/trigger/policy obsolete, RLS e bucket, rifiuto di ripetizione/Storage non vuoto e rollback su errori, inclusa la guardia Auth.
