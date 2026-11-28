-- Restrict call-session updates to the only client-editable field.
revoke update on table public.call_sessions from authenticated;
grant update (status) on table public.call_sessions to authenticated;
