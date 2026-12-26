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
import { legacyDatabase, keptUser } from "./helpers/legacy-database.mjs";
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
