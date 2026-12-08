-- Keep the live RIVOX push-token table represented in source control.
create table if not exists public.device_push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expo_push_token text not null,
  platform text not null default 'android' check (platform in ('android', 'ios')),
  device_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint device_push_tokens_user_token_key unique (user_id, expo_push_token)
);

create index if not exists device_push_tokens_user_id_idx
  on public.device_push_tokens(user_id);

alter table public.device_push_tokens enable row level security;

drop policy if exists "Users manage their own push tokens" on public.device_push_tokens;
create policy "Users manage their own push tokens"
  on public.device_push_tokens
  for all to authenticated
  using (user_id = (select auth.uid()) and private.is_active_rivox_user())
  with check (user_id = (select auth.uid()) and private.is_active_rivox_user());

revoke all on table public.device_push_tokens from anon, authenticated;
grant select, insert, update, delete on table public.device_push_tokens to authenticated;
