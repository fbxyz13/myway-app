-- Read-only diagnostic. Share the result if installation finds existing tables.
select t.table_name, c.column_name, c.data_type, c.is_nullable
from information_schema.tables t join information_schema.columns c
  on c.table_schema=t.table_schema and c.table_name=t.table_name
where t.table_schema='public' and t.table_type='BASE TABLE'
order by t.table_name,c.ordinal_position;
select schemaname,tablename,policyname,roles,cmd,qual,with_check
from pg_policies where schemaname in ('public','storage') order by tablename,policyname;
