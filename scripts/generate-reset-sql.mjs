import { readFileSync, writeFileSync } from "node:fs";

const canonical = readFileSync(
  "supabase/migrations/202612260001_initial.sql",
  "utf8",
);
if (
  !canonical.startsWith("begin;\n") ||
  !canonical.trimEnd().endsWith("commit;")
)
  throw Error("Transazione della migrazione non riconosciuta");
const body = canonical
  .slice("begin;\n".length)
  .trimEnd()
  .slice(0, -"commit;".length)
  .trimEnd();
const prelude = `-- My Way 2.0: RESET DISTRUTTIVO del SOLO vecchio progetto autorizzato.
-- Eseguire UNA sola copia, intera, come postgres nel progetto iquoesmtixeeuibnuyin.
-- Elimina dati, tabelle, funzioni, viste e trigger del vecchio schema public.
-- Non elimina auth.users o gli account. Gli utenti ricompleteranno l'onboarding.
-- Prima: Storage -> eliminare file e poi TUTTI i vecchi bucket tramite il pannello.
-- Non cancellare direttamente storage.objects o storage.buckets con SQL.
-- File generato da scripts/generate-reset-sql.mjs + migrazione canonica.
begin;

do $reset_guard$
begin
  if exists(select 1 from information_schema.columns
    where table_schema='public' and table_name='profiles' and column_name='username') then
    raise exception 'STOP: schema nuovo o diverso gia presente. Non ripetere il reset; invia la diagnosi.';
  end if;
  if not exists(select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='display_name')
     or not exists(select 1 from information_schema.columns where table_schema='public' and table_name='posts' and column_name='body')
     or not exists(select 1 from information_schema.columns where table_schema='public' and table_name='conversations' and column_name='user_a')
     or not exists(select 1 from information_schema.columns where table_schema='public' and table_name='conversations' and column_name='user_b')
     or to_regclass('public.circles') is null
     or to_regclass('public.circle_members') is null
     or to_regclass('public.friendships') is null
     or to_regclass('public.messages') is null then
    raise exception 'STOP: non riconosco il vecchio schema diagnosticato. Controlla progetto e invia la diagnosi; nulla e stato cancellato.';
  end if;
  if exists(select 1 from pg_extension e join pg_namespace n on n.oid=e.extnamespace where n.nspname='public') then
    raise exception 'STOP: ci sono estensioni installate in public. Serve adattare il reset per preservarle; nulla e stato cancellato.';
  end if;
  if exists(select 1 from storage.buckets) or exists(select 1 from storage.objects) then
    raise exception 'STOP STORAGE: elimina prima file e vecchi bucket dal pannello Storage (non da SQL), poi riesegui questo file intero. Nulla e stato cancellato.';
  end if;
  if to_regclass('auth.users') is null then
    raise exception 'STOP: tabella Auth non trovata. Nulla e stato cancellato.';
  end if;
end
$reset_guard$;

-- Solo lettura degli ID: nessuna scrittura o cancellazione in auth.users.
create temporary table myway_reset_auth_guard on commit drop as select id from auth.users;

-- Rimuove anche vecchie policy Storage non dipendenti dalle funzioni public.
-- Storage non contiene piu file o bucket: nessun oggetto fisico viene orfanato.
do $storage_policies$
declare p record;
begin
  for p in select schemaname,tablename,policyname from pg_policies
    where schemaname='storage' and tablename in ('objects','buckets')
  loop
    execute format('drop policy %I on %I.%I',p.policyname,p.schemaname,p.tablename);
  end loop;
end
$storage_policies$;

-- CASCADE rimuove gli automatismi dipendenti dalle funzioni della vecchia app,
-- inclusi eventuali trigger di onboarding obsoleti. Non rimuove gli utenti Auth.
drop schema public cascade;
create schema public authorization postgres;
-- Un trigger Auth rimasto con funzione esterna a public va prima verificato:
-- potrebbe ancora usare colonne del vecchio profilo. Non viene disabilitato alla cieca.
do $auth_triggers$
begin
  if exists(select 1 from pg_trigger where tgrelid='auth.users'::regclass and not tgisinternal) then
    raise exception 'STOP: rimangono trigger personalizzati su Auth fuori da public. Serve verificarli; reset annullato e account conservati.';
  end if;
end
$auth_triggers$;
grant usage on schema public to anon,authenticated,service_role;

-- INSTALLAZIONE CANONICA MY WAY 2.0 (senza BEGIN/COMMIT annidati).
`;
const epilogue = `

-- Privilegi amministrativi server-side, mai concessi alla chiave client.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;

do $auth_preserved$
begin
  if exists(select id from pg_temp.myway_reset_auth_guard except select id from auth.users) then
    raise exception 'STOP: verifica conservazione account fallita. Reset annullato.';
  end if;
end
$auth_preserved$;

notify pgrst, 'reload schema';
commit;

select 'My Way 2.0 installato; account Auth conservati' as esito,
  (select count(*) from pg_tables where schemaname='public') as tabelle_public,
  (select count(*) from pg_tables where schemaname='public' and rowsecurity) as tabelle_con_rls,
  (select count(*) from storage.buckets) as bucket;
`;
writeFileSync(
  "supabase/reset_legacy_and_install.sql",
  prelude + body + epilogue,
);
console.log("Generato supabase/reset_legacy_and_install.sql");
