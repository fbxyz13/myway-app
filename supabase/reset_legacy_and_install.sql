-- My Way 2.0: RESET DISTRUTTIVO del SOLO vecchio progetto autorizzato.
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
-- My Way 2.0. No seed data. Apply once to a fresh Supabase project.
create table public.profiles (id uuid primary key references auth.users on delete cascade, username text unique not null check (username ~ '^[a-z0-9_]{3,24}$'), name text not null check(length(name) between 1 and 80), bio text not null default '' check(length(bio)<=300), avatar_path text, created_at timestamptz not null default now());
create table public.user_blocks (blocker_id uuid references public.profiles on delete cascade, blocked_id uuid references public.profiles on delete cascade, created_at timestamptz not null default now(), primary key(blocker_id,blocked_id), check(blocker_id<>blocked_id));
create index on public.user_blocks(blocked_id);
create table public.reports (id uuid primary key default gen_random_uuid(), reporter_id uuid not null references public.profiles on delete cascade, target_id uuid references public.profiles on delete set null, post_id uuid, reason text not null check(length(reason) between 3 and 2000), created_at timestamptz not null default now());
create function public.is_blocked(other_id uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from user_blocks where (blocker_id=auth.uid() and blocked_id=other_id) or (blocked_id=auth.uid() and blocker_id=other_id)) $$;
revoke all on function public.is_blocked(uuid) from public; grant execute on function public.is_blocked(uuid) to authenticated;
alter table public.user_blocks enable row level security;
alter table public.reports enable row level security;
create policy blocks_read on public.user_blocks for select to authenticated using(blocker_id=auth.uid());
create policy blocks_insert on public.user_blocks for insert to authenticated with check(blocker_id=auth.uid());
create policy blocks_delete on public.user_blocks for delete to authenticated using(blocker_id=auth.uid());
create policy reports_insert on public.reports for insert to authenticated with check(reporter_id=auth.uid());
grant select,insert,delete on public.user_blocks to authenticated;
grant insert on public.reports to authenticated;
create table public.follows (follower_id uuid references public.profiles on delete cascade, following_id uuid references public.profiles on delete cascade, created_at timestamptz not null default now(), primary key(follower_id,following_id), check(follower_id<>following_id));
create index on public.follows(following_id);
create table public.posts (id uuid primary key default gen_random_uuid(), author_id uuid not null references public.profiles on delete cascade, caption text not null default '' check(length(caption)<=2200), created_at timestamptz not null default now());
create index on public.posts(created_at desc);
create index on public.posts(author_id);
create table public.post_media (id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts on delete cascade, path text not null, position int not null default 0);
create index on public.post_media(post_id);
alter table public.reports add constraint reports_post_fk foreign key(post_id) references public.posts on delete set null;
create table public.likes (post_id uuid references public.posts on delete cascade, user_id uuid references public.profiles on delete cascade, created_at timestamptz not null default now(), primary key(post_id,user_id));
create table public.comments (id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts on delete cascade, author_id uuid not null references public.profiles on delete cascade, body text not null check(length(body) between 1 and 2000), created_at timestamptz not null default now());
create index on public.comments(post_id,created_at);
create table public.stories (id uuid primary key default gen_random_uuid(), author_id uuid not null references public.profiles on delete cascade, path text not null, created_at timestamptz not null default now(), expires_at timestamptz not null default now()+interval '24 hours');
create index on public.stories(expires_at);
create table public.conversations (id uuid primary key default gen_random_uuid(), title text check(length(title)<=80), is_group boolean not null default false, created_by uuid references public.profiles on delete set null, created_at timestamptz not null default now());
create table public.conversation_members (conversation_id uuid references public.conversations on delete cascade, user_id uuid references public.profiles on delete cascade, joined_at timestamptz not null default now(), primary key(conversation_id,user_id));
create index on public.conversation_members(user_id);
create table public.messages (id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.conversations on delete cascade, sender_id uuid not null references public.profiles on delete cascade, body text not null default '' check(length(body)<=8000), media_path text, created_at timestamptz not null default now(), check(length(body)>0 or media_path is not null));
create index on public.messages(conversation_id,created_at);
create table public.message_reads (message_id uuid references public.messages on delete cascade, user_id uuid references public.profiles on delete cascade, read_at timestamptz not null default now(), primary key(message_id,user_id));
create table public.notifications (id uuid primary key default gen_random_uuid(), recipient_id uuid not null references public.profiles on delete cascade, actor_id uuid not null references public.profiles on delete cascade, kind text not null check(kind in ('like','comment','follow')), post_id uuid references public.posts on delete cascade, read_at timestamptz, created_at timestamptz not null default now());
create index on public.notifications(recipient_id,created_at desc);
create function public.is_member(cid uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from conversation_members where conversation_id=cid and user_id=auth.uid()) $$;
revoke all on function public.is_member(uuid) from public; grant execute on function public.is_member(uuid) to authenticated;
-- Membership is only created through this atomic RPC; users cannot join arbitrary chats.
create function public.start_conversation(members uuid[], group_title text default null) returns uuid language plpgsql security definer set search_path=public as $$
declare cid uuid; ids uuid[];
begin
 if auth.uid() is null then raise exception 'Accesso richiesto'; end if;
 select array_agg(distinct x) into ids from unnest(members || array[auth.uid()]) x;
 if cardinality(ids)<2 or cardinality(ids)>50 then raise exception 'Da 2 a 50 partecipanti'; end if;
 if cardinality(ids)=2 then
 perform pg_advisory_xact_lock(hashtextextended((select string_agg(x::text,',' order by x) from unnest(ids) x),0));
 select c.id into cid from conversations c where not c.is_group and (select array_agg(m.user_id order by m.user_id) from conversation_members m where m.conversation_id=c.id) = (select array_agg(x order by x) from unnest(ids) x) limit 1;
 if cid is not null then return cid; end if;
 end if;
 insert into conversations(created_by,is_group,title) values(auth.uid(),cardinality(ids)>2,group_title) returning id into cid;
 insert into conversation_members select cid, x, now() from unnest(ids) x;
 return cid;
end $$;
revoke all on function public.start_conversation(uuid[],text) from public; grant execute on function public.start_conversation(uuid[],text) to authenticated;
create function public.notify_activity() returns trigger language plpgsql security definer set search_path=public as $$
declare recipient uuid; actor uuid; typ text; pid uuid;
begin
 if TG_TABLE_NAME='follows' then recipient:=new.following_id; actor:=new.follower_id; typ:='follow';
 else select author_id into recipient from posts where id=new.post_id; pid:=new.post_id;
 if TG_TABLE_NAME='likes' then actor:=new.user_id; typ:='like'; else actor:=new.author_id; typ:='comment'; end if; end if;
 if recipient<>actor and not public.is_blocked(recipient) then insert into notifications(recipient_id,actor_id,kind,post_id) values(recipient,actor,typ,pid); end if;
 return new;
end $$;
create trigger follow_notification after insert on public.follows for each row execute function public.notify_activity();
create trigger like_notification after insert on public.likes for each row execute function public.notify_activity();
create trigger comment_notification after insert on public.comments for each row execute function public.notify_activity();
do $$ declare t text; begin foreach t in array array['profiles','follows','posts','post_media','likes','comments','stories','conversations','conversation_members','messages','message_reads','notifications'] loop execute format('alter table public.%I enable row level security',t); end loop; end $$;
create policy profiles_read on public.profiles for select to authenticated using(true);
create policy profiles_insert on public.profiles for insert to authenticated with check(id=auth.uid());
create policy profiles_update on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
create policy follows_read on public.follows for select to authenticated using(true);
create policy follows_insert on public.follows for insert to authenticated with check(follower_id=auth.uid() and not public.is_blocked(following_id));
create policy follows_delete on public.follows for delete to authenticated using(follower_id=auth.uid());
create policy posts_read on public.posts for select to authenticated using(not public.is_blocked(author_id));
create policy posts_insert on public.posts for insert to authenticated with check(author_id=auth.uid());
create policy posts_delete on public.posts for delete to authenticated using(author_id=auth.uid());
create policy media_read on public.post_media for select to authenticated using(exists(select 1 from public.posts where id=post_id));
create policy media_insert on public.post_media for insert to authenticated with check(exists(select 1 from public.posts where id=post_id and author_id=auth.uid()) and split_part(path,'/',1)=auth.uid()::text);
create policy media_delete on public.post_media for delete to authenticated using(exists(select 1 from public.posts where id=post_id and author_id=auth.uid()));
create policy likes_read on public.likes for select to authenticated using(exists(select 1 from public.posts where id=post_id));
create policy likes_insert on public.likes for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.posts where id=post_id));
create policy likes_delete on public.likes for delete to authenticated using(user_id=auth.uid());
create policy comments_read on public.comments for select to authenticated using(not public.is_blocked(author_id) and exists(select 1 from public.posts where id=post_id));
create policy comments_insert on public.comments for insert to authenticated with check(author_id=auth.uid() and exists(select 1 from public.posts where id=post_id));
create policy comments_delete on public.comments for delete to authenticated using(author_id=auth.uid());
create policy stories_read on public.stories for select to authenticated using(expires_at>now() and not public.is_blocked(author_id));
create policy stories_insert on public.stories for insert to authenticated with check(author_id=auth.uid() and split_part(path,'/',1)=auth.uid()::text and expires_at<=now()+interval '24 hours');
create policy stories_delete on public.stories for delete to authenticated using(author_id=auth.uid());
create policy conversations_read on public.conversations for select to authenticated using(public.is_member(id));
create policy members_read on public.conversation_members for select to authenticated using(public.is_member(conversation_id));
create policy messages_read on public.messages for select to authenticated using(public.is_member(conversation_id));
create policy messages_insert on public.messages for insert to authenticated with check(sender_id=auth.uid() and public.is_member(conversation_id) and not exists(select 1 from public.conversation_members m where m.conversation_id=messages.conversation_id and public.is_blocked(m.user_id)) and (media_path is null or (split_part(media_path,'/',1)=conversation_id::text and split_part(media_path,'/',2)=auth.uid()::text)));
create policy reads_select on public.message_reads for select to authenticated using(exists(select 1 from public.messages where id=message_id and public.is_member(conversation_id)));
create policy reads_insert on public.message_reads for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.messages where id=message_id and public.is_member(conversation_id)));
create policy notifications_read on public.notifications for select to authenticated using(recipient_id=auth.uid());
grant update(read_at) on public.notifications to authenticated;
revoke update on public.notifications from authenticated;
grant update(read_at) on public.notifications to authenticated;
create policy notifications_update on public.notifications for update to authenticated using(recipient_id=auth.uid()) with check(recipient_id=auth.uid());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) select x,x,false,10485760,array['image/jpeg','image/png','image/webp'] from unnest(array['avatars','posts','stories','chat-media']) x;
create policy social_images_read on storage.objects for select to authenticated using(bucket_id in ('avatars','posts') or (bucket_id='stories' and exists(select 1 from public.stories s where s.path=name and s.expires_at>now())));
create policy social_images_insert on storage.objects for insert to authenticated with check(bucket_id in ('avatars','posts','stories') and (storage.foldername(name))[1]=auth.uid()::text);
create policy images_delete on storage.objects for delete to authenticated using(bucket_id in ('avatars','posts','stories') and (storage.foldername(name))[1]=auth.uid()::text);
create policy chat_images_read on storage.objects for select to authenticated using(bucket_id='chat-media' and exists(select 1 from public.conversation_members m where m.conversation_id::text=(storage.foldername(name))[1] and m.user_id=auth.uid()));
create policy chat_images_insert on storage.objects for insert to authenticated with check(bucket_id='chat-media' and (storage.foldername(name))[2]=auth.uid()::text and exists(select 1 from public.conversation_members m where m.conversation_id::text=(storage.foldername(name))[1] and m.user_id=auth.uid()));
create policy chat_images_delete on storage.objects for delete to authenticated using(bucket_id='chat-media' and (storage.foldername(name))[2]=auth.uid()::text);
alter publication supabase_realtime add table public.messages,public.message_reads,public.notifications,public.conversation_members;

-- Explicit grants: RLS remains authoritative, including projects with restricted defaults.
grant usage on schema public to authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select,insert,delete on public.follows,public.posts,public.post_media,public.likes,public.comments,public.stories to authenticated;
grant select on public.conversations,public.conversation_members,public.notifications to authenticated;
grant select,insert on public.messages,public.message_reads to authenticated;
revoke update on public.notifications from authenticated;
grant update(read_at) on public.notifications to authenticated;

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
