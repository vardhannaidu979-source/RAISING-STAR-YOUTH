create table if not exists public.usage_visitors (
  mode text not null check (mode in ('web','app')),
  visitor uuid not null,
  primary key (mode, visitor)
);
alter table public.usage_visitors enable row level security;
revoke all on public.usage_visitors from anon, authenticated, public;
grant select, insert on public.usage_visitors to service_role;
