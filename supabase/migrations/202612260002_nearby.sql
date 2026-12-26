begin;
-- Separate from readable profiles: raw coordinates are private to their owner.
create table public.nearby_locations (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 latitude double precision not null check(latitude between -90 and 90),
 longitude double precision not null check(longitude between -180 and 180),
 updated_at timestamptz not null default now()
);
alter table public.nearby_locations enable row level security;
create policy location_owner_read on public.nearby_locations for select to authenticated using(user_id=auth.uid());
create policy location_owner_delete on public.nearby_locations for delete to authenticated using(user_id=auth.uid());
grant select,delete on public.nearby_locations to authenticated;
create function public.share_location(lat double precision,lng double precision) returns void language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is null or lat is null or lng is null or lat not between -90 and 90 or lng not between -180 and 180 then raise exception 'Posizione non valida'; end if;
 insert into nearby_locations(user_id,latitude,longitude) values(auth.uid(),round(lat::numeric,2),round(lng::numeric,2)) on conflict(user_id) do update set latitude=excluded.latitude,longitude=excluded.longitude,updated_at=now();
end $$;
create function public.nearby_people(lat double precision,lng double precision) returns table(id uuid,name text,avatar_path text,latitude double precision,longitude double precision,age integer) language sql stable security definer set search_path=public as $$
 select p.id,p.name,p.avatar_path,l.latitude,l.longitude,null::integer
 from nearby_locations l join profiles p on p.id=l.user_id
 where auth.uid() is not null and lat between -90 and 90 and lng between -180 and 180
 and l.user_id<>auth.uid() and not public.is_blocked(l.user_id) and l.updated_at>now()-interval '1 hour'
 and 6371*2*asin(sqrt(least(1.0,power(sin(radians(l.latitude-lat)/2),2)+cos(radians(lat))*cos(radians(l.latitude))*power(sin(radians(l.longitude-lng)/2),2))))<=20
 limit 100
$$;
revoke all on function public.share_location(double precision,double precision) from public;
revoke all on function public.nearby_people(double precision,double precision) from public;
grant execute on function public.share_location(double precision,double precision),public.nearby_people(double precision,double precision) to authenticated;
commit;
