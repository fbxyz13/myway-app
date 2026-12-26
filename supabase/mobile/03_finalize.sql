-- FILE 3/3. Eseguire soltanto dopo il successo del FILE 2.
do $myway_finalize$
begin
  if (select count(*) from pg_tables where schemaname='public')<>14
     or (select count(*) from pg_tables where schemaname='public' and rowsecurity)<>14
     or to_regclass('public.message_reads') is null
     or not exists(select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='username') then
    raise exception 'STOP: FILE 2 non risulta completo. Non ripetere il reset: invia questo errore.';
  end if;
  if (select count(*) from storage.buckets where id in ('avatars','posts','stories','chat-media') and public=false)<>4 then
    raise exception 'STOP: bucket del FILE 2 incompleti o non privati. Invia questo errore.';
  end if;
  grant usage on schema public to anon,authenticated,service_role;
  grant all on all tables in schema public to service_role;
  grant all on all sequences in schema public to service_role;
  grant execute on all functions in schema public to service_role;
  alter default privileges in schema public grant all on tables to service_role;
  alter default privileges in schema public grant all on sequences to service_role;
  alter default privileges in schema public grant execute on functions to service_role;
  perform pg_notify('pgrst','reload schema');
end
$myway_finalize$;
select 'My Way 2.0 pronto per la verifica REST' as esito,
  (select count(*) from pg_tables where schemaname='public') as tabelle_public,
  (select count(*) from pg_tables where schemaname='public' and rowsecurity) as tabelle_con_rls,
  (select count(*) from storage.buckets where id in ('avatars','posts','stories','chat-media') and public=false) as bucket_privati;
-- FINE FILE 3
