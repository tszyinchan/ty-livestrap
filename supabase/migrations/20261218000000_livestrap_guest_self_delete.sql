-- Lets a guest delete their own anonymous account from the Account page.
-- Packages, layers, and product rows cascade from auth.users.
-- Registered Google / GitHub accounts are rejected: those deletions stay a
-- manual request to the operator.

create or replace function public.livestrap_delete_own_guest()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'LIVESTRAP_GUEST_DELETE: no session';
  end if;
  if not exists (
    select 1
    from auth.users
    where id = v_uid
      and is_anonymous is true
  ) then
    raise exception 'LIVESTRAP_GUEST_DELETE: not a guest';
  end if;
  delete from auth.users
  where id = v_uid
    and is_anonymous is true;
end;
$$;

revoke all on function public.livestrap_delete_own_guest()
  from public, anon, authenticated;
grant execute on function public.livestrap_delete_own_guest() to authenticated;
