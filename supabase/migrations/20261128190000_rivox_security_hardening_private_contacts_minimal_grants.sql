-- RIVOX security hardening: isolate private contact details and minimize API grants.
create table if not exists public.profile_contacts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone text,
  country_code text,
  updated_at timestamptz not null default now()
);
alter table public.profile_contacts enable row level security;

insert into public.profile_contacts(user_id, phone, country_code)
select id, phone, country_code
from public.profiles
where phone is not null or country_code is not null
on conflict (user_id) do update
set phone = excluded.phone, country_code = excluded.country_code, updated_at = now();

drop policy if exists "Users can view own contact details" on public.profile_contacts;
create policy "Users can view own contact details" on public.profile_contacts
for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users can insert own contact details" on public.profile_contacts;
create policy "Users can insert own contact details" on public.profile_contacts
for insert to authenticated with check (user_id = (select auth.uid()) and private.is_active_rivox_user());
drop policy if exists "Users can update own contact details" on public.profile_contacts;
create policy "Users can update own contact details" on public.profile_contacts
for update to authenticated using (user_id = (select auth.uid()) and private.is_active_rivox_user())
with check (user_id = (select auth.uid()) and private.is_active_rivox_user());

create or replace function public.handle_new_rivox_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, rivox_id, display_name, role)
  values (
    new.id,
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
    coalesce(new.raw_user_meta_data->>'display_name', ''),
    case when lower(coalesce(new.email, '')) = 'galfar.ranaahmmed@gmail.com' then 'owner' else 'user' end
  );
  insert into public.profile_contacts(user_id, phone, country_code)
  values (new.id, new.phone, new.raw_user_meta_data->>'country_code');
  return new;
end;
$$;
revoke all on function public.handle_new_rivox_user() from public, anon, authenticated;

alter table public.profiles drop column if exists phone;
alter table public.profiles drop column if exists country_code;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.conversations from anon, authenticated;
revoke all on table public.conversation_members from anon, authenticated;
revoke all on table public.messages from anon, authenticated;
revoke all on table public.call_sessions from anon, authenticated;
revoke all on table public.profile_contacts from anon, authenticated;

grant select on table public.profiles to authenticated;
grant update (display_name, bio, avatar_url) on table public.profiles to authenticated;
grant select, insert on table public.conversations to authenticated;
grant select, insert on table public.conversation_members to authenticated;
grant select, insert on table public.messages to authenticated;
grant select, insert, update on table public.call_sessions to authenticated;
grant select, insert, update on table public.profile_contacts to authenticated;

revoke all on function public.is_conversation_member(uuid) from public, anon, authenticated;
revoke all on function public.owner_dashboard_stats() from public, anon;
grant execute on function public.owner_dashboard_stats() to authenticated;
revoke all on function public.owner_set_user_controls(uuid, boolean, text, text) from public, anon;
grant execute on function public.owner_set_user_controls(uuid, boolean, text, text) to authenticated;
