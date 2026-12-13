-- Removes anonymous accounts that have not signed in for 14 days.
-- livestrap_package.owner_id cascades, so their packages and layers go with them.
-- The client never calls this. pg_cron runs it daily when the extension exists
-- (hosted projects enable pg_cron in the dashboard; local Docker often does not).

create or replace function public.livestrap_cleanup_stale_guests(
  p_older_than interval default interval '14 days'
)
returns integer
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  removed integer;
begin
  delete from auth.users
  where is_anonymous is true
    and coalesce(last_sign_in_at, created_at) < now() - p_older_than;
  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function public.livestrap_cleanup_stale_guests(interval)
  from public, anon, authenticated;

-- Scheduling is optional. Local Docker often has no pg_cron, and a free hosted
-- project may refuse the extension. The function above still exists either way.
do $$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    raise notice 'pg_cron is not available; schedule livestrap_cleanup_stale_guests by hand';
    return;
  end if;
  begin
    create extension if not exists pg_cron;
    if exists (
      select 1 from cron.job where jobname = 'livestrap-cleanup-stale-guests'
    ) then
      perform cron.unschedule('livestrap-cleanup-stale-guests');
    end if;
    perform cron.schedule(
      'livestrap-cleanup-stale-guests',
      '15 4 * * *',
      $cron$select public.livestrap_cleanup_stale_guests('14 days')$cron$
    );
  exception
    when others then
      raise notice 'pg_cron was not scheduled: %', sqlerrm;
  end;
end;
$$;
