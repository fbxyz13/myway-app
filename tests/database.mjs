// Real PostgreSQL engine (PGlite), Supabase auth/storage scaffolding only.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const pg = new PGlite();
await pg.exec(`create role authenticated; create role anon; create schema auth; create schema storage;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
alter table storage.objects enable row level security;
create function storage.foldername(text) returns text[] language sql immutable as $$ select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1] $$;
grant usage on schema public,auth,storage to authenticated,anon;
grant all on storage.objects to authenticated;create publication supabase_realtime;`);
await pg.exec(
  readFileSync("supabase/migrations/202612260001_initial.sql", "utf8"),
);
await pg.exec(
  readFileSync("supabase/migrations/202612260002_nearby.sql", "utf8"),
);
await pg.exec(
  readFileSync("supabase/migrations/202612260003_chat_summaries.sql", "utf8"),
);
const a = "00000000-0000-4000-8000-000000000001",
  b = "00000000-0000-4000-8000-000000000002",
  c = "00000000-0000-4000-8000-000000000003";
await pg.exec(`insert into auth.users values('${a}'),('${b}'),('${c}');`);
const as = async (id, sql) => {
  await pg.exec(
    `reset role; set role authenticated; select set_config('request.jwt.claim.sub','${id}',false);`,
  );
  return pg.query(sql);
};
const denied = async (id, sql) => {
  let failed = false;
  try {
    await as(id, sql);
  } catch {
    failed = true;
  }
  assert.ok(failed, sql);
};
for (const [id, name] of [
  [a, "alice"],
  [b, "bob"],
  [c, "carol"],
])
  await as(
    id,
    `insert into profiles(id,username,name) values('${id}','${name}','${name}')`,
  );
await denied(
  a,
  `insert into profiles values('${crypto.randomUUID()}','impostor','Fake','','',now())`,
);
await denied(a, `update profiles set username='bob' where id='${a}'`);
// Opt-in, rounding, owner-only access, radius, expiry and block filtering.
assert.equal(
  (await as(a, "select * from nearby_people(41.90,12.49)")).rows.length,
  0,
);
await as(b, "select share_location(41.90123,12.49123)");
assert.equal((await as(a, "select * from nearby_locations")).rows.length, 0);
assert.equal(
  (await as(b, "select latitude from nearby_locations")).rows[0].latitude,
  41.9,
);
assert.equal(
  (await as(a, "select * from nearby_people(41.90,12.49)")).rows.length,
  1,
);
assert.equal((await as(a, "select * from nearby_people(45,9)")).rows.length, 0);
await denied(
  a,
  `insert into nearby_locations(user_id,latitude,longitude) values('${a}',41.9,12.49)`,
);
await denied(a, "select share_location(91,12)");
await pg.exec(
  "reset role; update nearby_locations set updated_at=now()-interval '2 hours'",
);
assert.equal(
  (await as(a, "select * from nearby_people(41.90,12.49)")).rows.length,
  0,
);
await as(b, "select share_location(41.90,12.49)");
const cid = (
  await as(a, `select start_conversation(array['${b}']::uuid[]) as id`)
).rows[0].id;
assert.equal(
  (await as(b, `select start_conversation(array['${a}']::uuid[]) as id`))
    .rows[0].id,
  cid,
);
assert.equal(
  (await as(c, `select * from conversations where id='${cid}'`)).rows.length,
  0,
);
await denied(
  c,
  `insert into conversation_members(conversation_id,user_id) values('${cid}','${c}')`,
);
const mid = (
  await as(
    a,
    `insert into messages(conversation_id,sender_id,body) values('${cid}','${a}','Ciao') returning id`,
  )
).rows[0].id;
await denied(
  c,
  `insert into messages(conversation_id,sender_id,body) values('${cid}','${c}','Intruso')`,
);
await denied(
  b,
  `insert into messages(conversation_id,sender_id,body) values('${cid}','${a}','Spoof')`,
);
await denied(
  b,
  `insert into messages(conversation_id,sender_id,media_path) values('${cid}','${b}','${cid}/${a}/spoof.jpg')`,
);
assert.equal((await as(c, "select * from messages")).rows.length, 0);
assert.equal(
  Number((await as(b, "select unread from chat_summaries()")).rows[0].unread),
  1,
);
assert.equal((await as(c, "select * from chat_summaries()")).rows.length, 0);
await as(
  b,
  `insert into message_reads(message_id,user_id) values('${mid}','${b}')`,
);
await denied(
  c,
  `insert into message_reads(message_id,user_id) values('${mid}','${c}')`,
);
await as(
  a,
  `insert into storage.objects(bucket_id,name) values('chat-media','${cid}/${a}/foto.jpg')`,
);
assert.equal((await as(c, `select * from storage.objects`)).rows.length, 0);
assert.equal((await as(b, `select * from storage.objects`)).rows.length, 1);
await denied(
  c,
  `insert into storage.objects(bucket_id,name) values('chat-media','${cid}/${c}/foto.jpg')`,
);
await denied(
  a,
  `insert into storage.objects(bucket_id,name) values('posts','${b}/foto.jpg')`,
);
const pid = (
  await as(
    a,
    `insert into posts(author_id,caption) values('${a}','Primo post') returning id`,
  )
).rows[0].id;
await as(b, `insert into likes(post_id,user_id) values('${pid}','${b}')`);
assert.equal((await as(a, `select * from notifications`)).rows.length, 1);
assert.equal((await as(c, `select * from notifications`)).rows.length, 0);
await denied(a, `update notifications set recipient_id='${c}'`);
await as(a, `update notifications set read_at=now()`);
await as(b, `delete from posts where id='${pid}'`);
assert.equal((await as(a, "select * from posts")).rows.length, 1);
await denied(
  b,
  `insert into post_media(post_id,path) values('${pid}','${b}/fake.jpg')`,
);
await as(
  a,
  `insert into stories(author_id,path,expires_at) values('${a}','${a}/old.jpg',now()-interval '1 hour')`,
);
assert.equal((await as(b, "select * from stories")).rows.length, 0);
await denied(
  a,
  `insert into stories(author_id,path,expires_at) values('${a}','${a}/forever.jpg',now()+interval '1 year')`,
);
await as(a, `delete from posts where id='${pid}'`);
assert.equal((await as(b, "select * from likes")).rows.length, 0);
await as(
  b,
  `insert into user_blocks(blocker_id,blocked_id) values('${b}','${a}')`,
);
await denied(
  a,
  `insert into messages(conversation_id,sender_id,body) values('${cid}','${a}','Bloccato')`,
);
await denied(
  a,
  `insert into follows(follower_id,following_id) values('${a}','${b}')`,
);
await as(
  b,
  `insert into reports(reporter_id,target_id,reason) values('${b}','${a}','Segnalazione test')`,
);
await denied(c, `select * from reports`);
await denied(
  c,
  `insert into reports(reporter_id,target_id,reason) values('${b}','${a}','Impostore')`,
);
assert.equal(
  (await as(a, "select * from nearby_people(41.90,12.49)")).rows.length,
  0,
);
await as(b, `delete from nearby_locations where user_id='${b}'`);
assert.equal((await as(b, "select * from nearby_locations")).rows.length, 0);
await pg.exec("reset role");
await pg.close();
console.log(
  "PASS: schema, triggers, unique usernames, private chats, sender ownership, reads, Storage, notifications, expiry, cascades, nearby location RLS/rounding/radius/expiry/blocks, chat summary RLS.",
);
