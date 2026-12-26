-- FILE 1/3. SOLO vecchio progetto autorizzato iquoesmtixeeuibnuyin.
-- Un singolo DO atomico: nessuna tabella temporanea o stato fra query.
-- Accetta anche public gia vuoto; rifiuta lo schema nuovo e Storage non vuoto.
do $myway_reset$
declare
  saved_auth_ids uuid[];
  p record;
  objects_in_public integer;
begin
  if exists(select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='username') then
    raise exception 'STOP: schema nuovo presente. Non ripetere il reset; invia lo stato.';
  end if;
  select count(*) into objects_in_public from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind in ('r','p','v','m','f');
  if objects_in_public>0 and (
    not exists(select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='display_name')
    or not exists(select 1 from information_schema.columns where table_schema='public' and table_name='posts' and column_name='body')
    or not exists(select 1 from information_schema.columns where table_schema='public' and table_name='conversations' and column_name='user_a')
    or not exists(select 1 from information_schema.columns where table_schema='public' and table_name='conversations' and column_name='user_b')
    or to_regclass('public.circles') is null or to_regclass('public.circle_members') is null
    or to_regclass('public.friendships') is null or to_regclass('public.messages') is null
  ) then
    raise exception 'STOP: schema diverso da quello diagnosticato. Nessun reset eseguito.';
  end if;
  if exists(select 1 from pg_extension e join pg_namespace n on n.oid=e.extnamespace where n.nspname='public') then
    raise exception 'STOP: estensioni in public da preservare. Invia errore e non proseguire.';
  end if;
  if exists(select 1 from storage.buckets) or exists(select 1 from storage.objects) then
    raise exception 'STOP STORAGE: elimina file e vecchi bucket dal pannello Storage, poi riprova FILE 1.';
  end if;
  select coalesce(array_agg(id),'{}'::uuid[]) into saved_auth_ids from auth.users;
  for p in select schemaname,tablename,policyname from pg_policies
    where schemaname='storage' and tablename in ('objects','buckets')
  loop
    execute format('drop policy %I on %I.%I',p.policyname,p.schemaname,p.tablename);
  end loop;
  drop schema if exists public cascade;
  create schema public authorization postgres;
  if exists(select 1 from pg_trigger where tgrelid='auth.users'::regclass and not tgisinternal) then
    raise exception 'STOP: trigger Auth esterni a public da verificare. Reset annullato.';
  end if;
  grant usage on schema public to anon,authenticated,service_role;
  if exists(select unnest(saved_auth_ids) except select id from auth.users) then
    raise exception 'STOP: controllo account fallito. Reset annullato.';
  end if;
  perform pg_notify('pgrst','reload schema');
end
$myway_reset$;
select 'FILE 1 OK: public vuoto, account Auth conservati. Esegui FILE 2.' as esito;
-- FINE FILE 1
