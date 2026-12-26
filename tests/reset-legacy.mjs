import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const reset = readFileSync("supabase/reset_legacy_and_install.sql", "utf8");
const canonical = readFileSync(
  "supabase/migrations/202612260001_initial.sql",
  "utf8",
);
assert.ok(
  reset.includes(
    canonical
      .slice("begin;\n".length)
      .trimEnd()
      .slice(0, -"commit;".length)
      .trimEnd(),
  ),
  "Rigenerare reset con npm run db:reset-sql",
);
const keptUser = "00000000-0000-4000-8000-000000000099";
async function legacyDatabase() {
  const pg = new PGlite();
  await pg.exec(`
 create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create schema storage;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
 alter table storage.objects enable row level security;alter table storage.buckets enable row level security;
 create function storage.foldername(text) returns text[] language sql immutable as $$select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1]$$;
 grant usage on schema public,auth,storage to anon,authenticated,service_role;
 grant all on storage.objects to anon,authenticated;
 create publication supabase_realtime;
 create table public.profiles(id uuid primary key references auth.users,display_name text not null,bio text,avatar_url text,created_at timestamptz default now(),updated_at timestamptz default now());
 create table public.circles(id uuid primary key,created_by uuid references public.profiles,name text,description text,created_at timestamptz,updated_at timestamptz);
 create table public.circle_members(circle_id uuid references public.circles,user_id uuid references public.profiles,invited_by uuid,role text,status text,created_at timestamptz);
 create table public.friendships(id uuid primary key,requester_id uuid references public.profiles,addressee_id uuid references public.profiles,status text,created_at timestamptz,updated_at timestamptz);
 create table public.posts(id uuid primary key,author_id uuid references public.profiles,body text,created_at timestamptz,updated_at timestamptz);
 create table public.conversations(id uuid primary key,user_a uuid references public.profiles,user_b uuid references public.profiles,created_at timestamptz);
 create table public.messages(id uuid primary key,conversation_id uuid references public.conversations,sender_id uuid references public.profiles,body text,created_at timestamptz);
 create function public.set_updated_at() returns trigger language plpgsql as $$begin new.updated_at=now();return new;end$$;
 create function public.add_circle_owner() returns trigger language plpgsql as $$begin return new;end$$;
 create function public.is_circle_owner() returns boolean language sql as $$select true$$;
 create function public.is_circle_participant() returns boolean language sql as $$select true$$;
 create function public.are_friends() returns boolean language sql as $$select true$$;
 create function public.legacy_auth_profile() returns trigger language plpgsql as $$begin insert into public.profiles(id,display_name) values(new.id,'Vecchio profilo');return new;end$$;
 create trigger legacy_signup after insert on auth.users for each row execute function public.legacy_auth_profile();
 create trigger circles_updated_at before update on public.circles for each row execute function public.set_updated_at();
 create trigger myway_circle_owner after insert on public.circles for each row execute function public.add_circle_owner();
 alter table public.profiles enable row level security;
 create policy old_profiles on public.profiles for select using(true);
 create policy old_open_storage on storage.objects for select using(true);
 create policy old_friends_storage on storage.objects for insert with check(public.are_friends());
 insert into auth.users values('${keptUser}');
 `);
  return pg;
}
async function rejected(pg, sql, message) {
  await assert.rejects(pg.exec(sql), message);
  await pg.exec("rollback;");
  assert.equal(
    (await pg.query("select display_name from public.profiles")).rows[0]
      .display_name,
    "Vecchio profilo",
  );
  assert.equal(
    (await pg.query("select count(*)::int as n from auth.users")).rows[0].n,
    1,
  );
  assert.equal(
    (
      await pg.query(
        "select count(*)::int as n from pg_trigger where tgname='legacy_signup'",
      )
    ).rows[0].n,
    1,
  );
  assert.equal(
    (
      await pg.query(
        "select count(*)::int as n from pg_policies where policyname='old_open_storage'",
      )
    ).rows[0].n,
    1,
  );
}
{
  const pg = await legacyDatabase();
  await pg.exec(reset);
  assert.equal(
    (await pg.query("select id from auth.users")).rows[0].id,
    keptUser,
  );
  assert.equal(
    (await pg.query("select count(*)::int as n from public.profiles")).rows[0]
      .n,
    0,
  );
  assert.equal(
    (
      await pg.query(
        "select count(*)::int as n from pg_tables where schemaname='public' and rowsecurity",
      )
    ).rows[0].n,
    14,
  );
  assert.equal(
    (
      await pg.query(
        "select count(*)::int as n from pg_policies where schemaname='storage' and policyname like 'old_%'",
      )
    ).rows[0].n,
    0,
  );
  assert.equal(
    (
      await pg.query(
        "select count(*)::int as n from storage.buckets where public=false",
      )
    ).rows[0].n,
    4,
  );
  assert.equal(
    (
      await pg.query(
        "select count(*)::int as n from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('set_updated_at','add_circle_owner','is_circle_owner','is_circle_participant','are_friends','legacy_auth_profile')",
      )
    ).rows[0].n,
    0,
  );
  assert.equal(
    (
      await pg.query(
        "select count(*)::int as n from pg_trigger where tgname='legacy_signup'",
      )
    ).rows[0].n,
    0,
  );
  await pg.exec(
    `set role authenticated;select set_config('request.jwt.claim.sub','${keptUser}',false);insert into public.profiles(id,username,name) values('${keptUser}','nuovo_profilo','Nome');reset role;`,
  );
  await pg.exec(
    "set role service_role;select * from public.conversation_members;reset role;",
  );
  await assert.rejects(pg.exec(reset), /schema nuovo o diverso/);
  await pg.exec("rollback;");
  assert.equal(
    (await pg.query("select username from public.profiles")).rows[0].username,
    "nuovo_profilo",
  );
  await pg.close();
}
{
  const pg = await legacyDatabase();
  await pg.exec(
    "insert into storage.buckets(id,name,public) values('old-media','old-media',true);insert into storage.objects(bucket_id,name) values('old-media','foto.jpg');",
  );
  await rejected(pg, reset, /STOP STORAGE/);
  assert.equal(
    (await pg.query("select count(*)::int as n from storage.objects")).rows[0]
      .n,
    1,
  );
  assert.equal(
    (await pg.query("select public from storage.buckets")).rows[0].public,
    true,
  );
  await pg.close();
}
{
  const pg = await legacyDatabase();
  await rejected(
    pg,
    reset.replace(
      "create table public.posts (",
      "select 1/0;\ncreate table public.posts (",
    ),
    /division by zero/,
  );
  await pg.close();
}
{
  const pg = await legacyDatabase();
  await rejected(
    pg,
    reset.replace(
      "do $auth_preserved$",
      "delete from auth.users;\ndo $auth_preserved$",
    ),
    /conservazione account fallita/,
  );
  await pg.close();
}
{
  const pg = await legacyDatabase();
  await pg.exec(
    `create function auth.remaining_legacy() returns trigger language plpgsql as $$begin return new;end$$;create trigger remaining_legacy after insert on auth.users for each row execute function auth.remaining_legacy();`,
  );
  await rejected(pg, reset, /rimangono trigger personalizzati/);
  await pg.close();
}
console.log(
  "PASS: reset legacy, 14 tabelle con RLS, 4 bucket privati, account conservati e onboarding; vecchi trigger/policy rimossi; ripetizione e Storage non vuoto bloccati; rollback completo su errore e guardia Auth verificati.",
);
