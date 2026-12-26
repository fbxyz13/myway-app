import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { legacyDatabase, keptUser } from "./helpers/legacy-database.mjs";
const reset = readFileSync("supabase/mobile/01_reset.sql", "utf8");
const install = readFileSync("supabase/mobile/02_install.sql", "utf8");
const finalize = readFileSync("supabase/mobile/03_finalize.sql", "utf8");
const canonical = readFileSync(
  "supabase/migrations/202612260001_initial.sql",
  "utf8",
);
assert.ok(install.includes(canonical));
for (const s of [reset, install, finalize]) {
  assert.doesNotMatch(s, /myway_reset_auth_guard|create temporary/i);
  assert.ok(Buffer.byteLength(s) < 17000);
}
{
  const pg = await legacyDatabase();
  await pg.exec(
    `begin;create temporary table myway_reset_auth_guard on commit drop as select id from auth.users;drop schema public cascade;create schema public;commit;`,
  );
  await assert.rejects(
    pg.query("select * from myway_reset_auth_guard"),
    /does not exist/,
  );
  assert.equal(
    (await pg.query("select id from auth.users")).rows[0].id,
    keptUser,
  );
  await pg.close();
}
{
  const pg = await legacyDatabase();
  await pg.exec(reset);
  assert.equal(
    (
      await pg.query(
        "select count(*)::int as n from pg_tables where schemaname='public'",
      )
    ).rows[0].n,
    0,
  );
  assert.equal(
    (await pg.query("select id from auth.users")).rows[0].id,
    keptUser,
  );
  await pg.exec("discard temp;");
  await pg.exec("drop schema public cascade;");
  await pg.exec(reset);
  // Rerunning FILE 1 on an empty schema is safe; no temporary object is required.
  await pg.exec(reset);
  await assert.rejects(pg.exec(finalize), /FILE 2 non risulta completo/);
  await pg.exec(install);
  await pg.exec("discard temp;");
  await pg.exec(finalize);
  await pg.exec(finalize);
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
        "select count(*)::int as n from storage.buckets where public=false",
      )
    ).rows[0].n,
    4,
  );
  await pg.exec(
    `set role authenticated;select set_config('request.jwt.claim.sub','${keptUser}',false);insert into public.profiles(id,username,name) values('${keptUser}','conservato','Nome');reset role;`,
  );
  await assert.rejects(pg.exec(reset), /schema nuovo presente/);
  assert.equal(
    (await pg.query("select username from public.profiles")).rows[0].username,
    "conservato",
  );
  await pg.close();
}
{
  const pg = await legacyDatabase();
  const truncated = reset.slice(0, reset.indexOf("end\n$myway_reset$;"));
  await assert.rejects(pg.exec(truncated));
  assert.equal(
    (await pg.query("select display_name from public.profiles")).rows[0]
      .display_name,
    "Vecchio profilo",
  );
  await pg.exec(
    "insert into storage.buckets(id,name,public) values('old','old',true)",
  );
  await assert.rejects(pg.exec(reset), /STOP STORAGE/);
  assert.equal(
    (await pg.query("select display_name from public.profiles")).rows[0]
      .display_name,
    "Vecchio profilo",
  );
  await pg.close();
}
console.log(
  "PASS: file mobili senza temp, reset atomico e ripetibile su public vuoto, Auth conservati, 14 RLS/4 bucket, finalizzazione idempotente, blocchi su troncamento/Storage/schema nuovo; riprodotto ON COMMIT DROP.",
);
