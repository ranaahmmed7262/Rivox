-- Never derive privileged application roles from a public signup field or hardcoded email.
-- New accounts always start as ordinary users; promote the verified owner manually
-- through a trusted database administration session.
create or replace function public.handle_new_rivox_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, rivox_id, display_name, role)
  values (
    new.id,
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
    coalesce(new.raw_user_meta_data->>'display_name', ''),
    'user'
  );
  insert into public.profile_contacts(user_id, phone, country_code)
  values (new.id, new.phone, new.raw_user_meta_data->>'country_code');
  return new;
end;
$$;
revoke all on function public.handle_new_rivox_user() from public, anon, authenticated;
