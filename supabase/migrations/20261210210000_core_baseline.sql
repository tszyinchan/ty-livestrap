-- core_ baseline: shared platform layer (invite codes and product access).
--
-- Users live only in auth.users. Display name is in user_metadata.
-- There is no profile table.
--
-- Every table here has RLS enabled. Clients only read their own
-- core_product_access rows. All other access goes through security definer
-- functions. Invite codes are created in the Supabase table editor.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.core_invite_code (
  id uuid primary key default gen_random_uuid(),
  -- Long random string. Created by hand in the table editor.
  code text not null unique
    check (char_length(code) >= 16),
  products text[] not null
    check (cardinality(products) > 0),
  max_uses integer not null default 1
    check (max_uses >= 1),
  uses_count integer not null default 0
    check (uses_count >= 0 and uses_count <= max_uses),
  expires_at timestamptz,
  note text,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.core_product_access (
  user_id uuid not null references auth.users (id) on delete cascade,
  product text not null
    check (product ~ '^[a-z][a-z0-9_]*$'),
  invite_code_id uuid references public.core_invite_code (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, product)
);

-- Failure counter and temporary lock for core_redeem_invite_code.
create table public.core_redeem_attempt (
  user_id uuid primary key references auth.users (id) on delete cascade,
  failure_count integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- RLS and grants
-- ---------------------------------------------------------------------------

alter table public.core_invite_code enable row level security;
alter table public.core_product_access enable row level security;
alter table public.core_redeem_attempt enable row level security;

-- Supabase grants new public tables to anon and authenticated by default.
-- Start from nothing and grant back only what is needed.
revoke all on table public.core_invite_code from anon, authenticated;
revoke all on table public.core_product_access from anon, authenticated;
revoke all on table public.core_redeem_attempt from anon, authenticated;

-- A user may read only their own access rows. Nobody writes them from the
-- client: rows are inserted by core_redeem_invite_code.
create policy core_product_access_select_own
  on public.core_product_access
  for select
  to authenticated
  using (user_id = auth.uid());

grant select on public.core_product_access to authenticated;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- True for Supabase anonymous (guest) sessions.
create or replace function public.core_is_anonymous()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
$$;

-- True when the calling user has access to the given product.
-- Security definer so RLS policies, triggers and Storage policies can call it.
create or replace function public.core_has_product(p_product text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.core_product_access
    where user_id = auth.uid()
      and product = p_product
  );
$$;

revoke all on function public.core_is_anonymous() from public, anon, authenticated;
revoke all on function public.core_has_product(text) from public, anon, authenticated;
grant execute on function public.core_is_anonymous() to authenticated;
grant execute on function public.core_has_product(text) to authenticated;

-- ---------------------------------------------------------------------------
-- core_redeem_invite_code
-- ---------------------------------------------------------------------------
-- Returns jsonb { status, ... }. Expected outcomes are returned, not raised,
-- because a raised exception would roll back the failure counter.
--
--   status 'redeemed'           products granted. { products }
--   status 'already_has_access' caller already has every product. No use consumed.
--   status 'invalid'            unknown, revoked, expired or used-up code.
--                               { attemptsLeft }
--   status 'locked'             too many failures. { retryAfterSeconds }
--
-- Raises for callers that must never reach this logic: no session, or a
-- guest (anonymous) session.
create or replace function public.core_redeem_invite_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c_max_failures constant integer := 5;
  c_lock_interval constant interval := interval '15 minutes';

  v_uid uuid := auth.uid();
  v_code text := btrim(coalesce(p_code, ''));
  v_attempt public.core_redeem_attempt;
  v_products text[];
  v_claimed public.core_invite_code;
  v_failures integer;
  v_locked_until timestamptz;
begin
  if v_uid is null then
    raise exception 'Sign in required' using errcode = '28000';
  end if;

  if public.core_is_anonymous() then
    raise exception 'Guests cannot redeem invite codes' using errcode = '42501';
  end if;

  -- Serialize attempts per user so counters and the "already has access"
  -- check cannot race with themselves.
  perform pg_advisory_xact_lock(hashtextextended('core_redeem:' || v_uid::text, 0));

  select * into v_attempt
  from public.core_redeem_attempt
  where user_id = v_uid;

  if found and v_attempt.locked_until is not null then
    if v_attempt.locked_until > now() then
      return jsonb_build_object(
        'status', 'locked',
        'retryAfterSeconds',
        greatest(1, ceil(extract(epoch from (v_attempt.locked_until - now())))::integer)
      );
    end if;

    -- Lock expired: start counting again.
    update public.core_redeem_attempt
    set failure_count = 0, locked_until = null, updated_at = now()
    where user_id = v_uid;
    v_attempt.failure_count := 0;
  end if;

  -- A code that grants nothing new must not burn a use or count as a
  -- failure. This also covers a repeated submit of a single-use code the
  -- caller has just redeemed. It reveals nothing: the caller already has
  -- every product the code grants.
  select products into v_products
  from public.core_invite_code
  where code = v_code;

  if v_products is not null and not exists (
    select 1
    from unnest(v_products) as p(product)
    where not exists (
      select 1
      from public.core_product_access a
      where a.user_id = v_uid
        and a.product = p.product
    )
  ) then
    return jsonb_build_object('status', 'already_has_access');
  end if;

  -- Atomic claim: the conditional update decides who wins the last use.
  update public.core_invite_code
  set uses_count = uses_count + 1
  where code = v_code
    and revoked_at is null
    and (expires_at is null or expires_at > now())
    and uses_count < max_uses
  returning * into v_claimed;

  if v_claimed.id is null then
    v_failures := coalesce(v_attempt.failure_count, 0) + 1;
    v_locked_until := case
      when v_failures >= c_max_failures then now() + c_lock_interval
      else null
    end;

    insert into public.core_redeem_attempt (user_id, failure_count, locked_until, updated_at)
    values (v_uid, v_failures, v_locked_until, now())
    on conflict (user_id) do update
    set failure_count = excluded.failure_count,
        locked_until = excluded.locked_until,
        updated_at = now();

    if v_locked_until is not null then
      return jsonb_build_object(
        'status', 'locked',
        'retryAfterSeconds', ceil(extract(epoch from c_lock_interval))::integer
      );
    end if;

    return jsonb_build_object(
      'status', 'invalid',
      'attemptsLeft', c_max_failures - v_failures
    );
  end if;

  insert into public.core_product_access (user_id, product, invite_code_id)
  select v_uid, p.product, v_claimed.id
  from unnest(v_claimed.products) as p(product)
  on conflict (user_id, product) do nothing;

  delete from public.core_redeem_attempt where user_id = v_uid;

  return jsonb_build_object('status', 'redeemed', 'products', to_jsonb(v_claimed.products));
end;
$$;

revoke all on function public.core_redeem_invite_code(text) from public, anon, authenticated;
grant execute on function public.core_redeem_invite_code(text) to authenticated;

notify pgrst, 'reload schema';
