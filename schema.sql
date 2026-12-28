create table public.admins(id uuid primary key references auth.users on delete cascade);
alter table public.admins enable row level security;
create policy own on public.admins for select to authenticated using(id=auth.uid());
create function public.is_admin() returns boolean language sql stable security invoker set search_path='' as $$
select exists(select from public.admins where id=auth.uid())
$$;
create table public.settings(id int primary key check(id=1), logo text, image text, start_date date, end_date date, phone text,email text,address text,address_te text, check(end_date>=start_date));
insert into public.settings(id) values(1);
create table public.content(id uuid primary key default gen_random_uuid(),kind text not null check(kind in ('photo','video','member','event','announcement','template','ganesh')), title text not null,title_te text,detail text,detail_te text,image text,year int,url text,starts timestamptz,color text,style text,sort_order int not null default 0,created_at timestamptz default now());
create index content_kind_sort_order_idx on public.content(kind, sort_order, created_at desc);
insert into public.content(kind,title,title_te,color,style) values
('template','Marigold','బంతి','#822013','arch'),('template','Peacock','నెమలి','#054742','round'),('template','Twilight','సంధ్య','#341747','frame');
create table public.donors(id uuid primary key default gen_random_uuid(),name text not null,amount numeric(12,2) not null check(amount>=0),show_name boolean not null default false,show_amount boolean not null default false);
create view public.supporters with (security_barrier=true) as select case when show_name then name end as name,case when show_amount then amount end as amount from public.donors where show_name or show_amount;
revoke all on public.supporters from public,anon,authenticated;
grant select on public.supporters to anon,authenticated;
revoke all on public.admins,public.content,public.settings,public.donors from public,anon,authenticated;
grant select on public.admins to authenticated;
grant select on public.content,public.settings to anon,authenticated;
grant select,insert,update,delete on public.content,public.donors to authenticated;
grant update on public.settings to authenticated;
alter table public.settings enable row level security;
alter table public.content enable row level security;
alter table public.donors enable row level security;
create policy visible on public.settings for select using(true);
create policy visible on public.content for select using(true);
create policy staff on public.settings for update to authenticated using(public.is_admin()) with check(public.is_admin());
create policy staff on public.content for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy staff on public.donors for all to authenticated using(public.is_admin()) with check(public.is_admin());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('festival','festival',true,2097152,array['image/webp']);
create policy festival_upload on storage.objects for insert to authenticated with check(bucket_id='festival' and public.is_admin());
create policy festival_read on storage.objects for select to authenticated using(bucket_id='festival' and public.is_admin());
create policy festival_delete on storage.objects for delete to authenticated using(bucket_id='festival' and public.is_admin());
grant select, insert, update, delete on public.content, public.donors to service_role;
grant select, update on public.settings to service_role;
