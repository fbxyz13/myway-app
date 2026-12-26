begin;
-- Invoker security preserves message/member RLS and avoids REST row caps.
create function public.chat_summaries() returns table(conversation_id uuid,last_message jsonb,unread bigint) language sql stable security invoker set search_path=public as $$
 select c.id,
 (select jsonb_build_object('body',m.body,'media_path',m.media_path,'created_at',m.created_at) from messages m where m.conversation_id=c.id order by m.created_at desc,m.id desc limit 1),
 (select count(*) from messages m where m.conversation_id=c.id and m.sender_id<>auth.uid() and not exists(select 1 from message_reads r where r.message_id=m.id and r.user_id=auth.uid()))
 from conversations c
$$;
revoke all on function public.chat_summaries() from public;
grant execute on function public.chat_summaries() to authenticated;
commit;
