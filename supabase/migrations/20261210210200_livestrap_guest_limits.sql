-- livestrap_ guest limits, enforced in the database (never only in the UI).
--
-- A "guest" is any signed-in user without core_product_access for
-- 'livestrap'. That covers anonymous sessions and OAuth users who have not
-- redeemed an invite code. A "member" has that access and is not limited.
--
-- Guest rules:
--   * Element whitelist (default: logo, clock, subtitle, title).
--   * Max Packages per user, Layers per Package, text lines per Layer.
--   * No uploaded images: any imageUrl must be an app path such as
--     /icons/3d/apps.png (built-in assets only).
--
-- The numbers and the whitelist live in the table livestrap_guest_limit.
-- Edit them in the Supabase Table Editor; there is no other control panel.
-- If a row is missing, the function falls back to the strict default below,
-- so a deleted row can never turn a limit off.
--
-- Limits apply when rows are inserted or changed. Rows with deleted_at set,
-- and writes without a user (service role, migrations), are never blocked.
-- Errors start with 'LIVESTRAP_GUEST_LIMIT:' so the client can map them to
-- messages.

-- ---------------------------------------------------------------------------
-- Limit values
-- ---------------------------------------------------------------------------

create table public.livestrap_guest_limit (
  key text primary key
    check (key in (
      'max_packages',
      'max_layers_per_package',
      'max_text_lines',
      'element_types'
    )),
  value jsonb not null,
  note text,
  updated_at timestamptz not null default now(),
  -- Numbers must be whole and not negative. The whitelist must be a JSON array.
  check (
    (key = 'element_types' and jsonb_typeof(value) = 'array')
    or (
      key <> 'element_types'
      and jsonb_typeof(value) = 'number'
      and value::text ~ '^[0-9]+$'
    )
  )
);

create trigger livestrap_guest_limit_touch_updated_at
  before update on public.livestrap_guest_limit
  for each row execute function public.livestrap_touch_updated_at();

-- Only the dashboard (postgres) and security definer functions touch it.
alter table public.livestrap_guest_limit enable row level security;
revoke all on table public.livestrap_guest_limit from anon, authenticated;

insert into public.livestrap_guest_limit (key, value, note) values
  ('max_packages', '1', 'Packages a guest may have (not deleted)'),
  ('max_layers_per_package', '4', 'Layers a guest may have in one Package'),
  ('max_text_lines', '10', 'Text lines in one Layer: lines, items or title.items'),
  ('element_types', '["logo", "clock", "subtitle", "title"]', 'Element types a guest may use');

create or replace function public.livestrap_guest_max_packages()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select (value #>> '{}')::integer
     from public.livestrap_guest_limit
     where key = 'max_packages'),
    1
  );
$$;

create or replace function public.livestrap_guest_max_layers_per_package()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select (value #>> '{}')::integer
     from public.livestrap_guest_limit
     where key = 'max_layers_per_package'),
    4
  );
$$;

create or replace function public.livestrap_guest_max_text_lines()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select (value #>> '{}')::integer
     from public.livestrap_guest_limit
     where key = 'max_text_lines'),
    10
  );
$$;

create or replace function public.livestrap_guest_element_types()
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select array(select jsonb_array_elements_text(value))
     from public.livestrap_guest_limit
     where key = 'element_types'),
    array['logo', 'clock', 'subtitle', 'title']
  );
$$;

-- Public read of the current limits, so the UI can show friendly messages
-- without copying the numbers.
create or replace function public.livestrap_get_guest_limits()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'maxPackages', public.livestrap_guest_max_packages(),
    'maxLayersPerPackage', public.livestrap_guest_max_layers_per_package(),
    'maxTextLines', public.livestrap_guest_max_text_lines(),
    'elementTypes', to_jsonb(public.livestrap_guest_element_types())
  );
$$;

-- ---------------------------------------------------------------------------
-- Package trigger
-- ---------------------------------------------------------------------------

create or replace function public.livestrap_enforce_guest_package_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if auth.uid() is null or new.deleted_at is not null then
    return new;
  end if;

  if public.core_has_product('livestrap') then
    return new;
  end if;

  -- Only a new or restored Package can raise the count.
  if tg_op = 'INSERT' or old.deleted_at is not null then
    select count(*) into v_count
    from public.livestrap_package
    where owner_id = new.owner_id
      and deleted_at is null
      and id <> new.id;

    if v_count >= public.livestrap_guest_max_packages() then
      raise exception 'LIVESTRAP_GUEST_LIMIT: guests can have at most % package(s)',
        public.livestrap_guest_max_packages()
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create trigger livestrap_package_guest_limits
  before insert or update on public.livestrap_package
  for each row execute function public.livestrap_enforce_guest_package_limits();

-- ---------------------------------------------------------------------------
-- Layer trigger
-- ---------------------------------------------------------------------------

create or replace function public.livestrap_enforce_guest_layer_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
  v_lines integer;
  v_image text;
begin
  if auth.uid() is null or new.deleted_at is not null then
    return new;
  end if;

  if public.core_has_product('livestrap') then
    return new;
  end if;

  if not (new.element_type = any (public.livestrap_guest_element_types())) then
    raise exception 'LIVESTRAP_GUEST_LIMIT: element type "%" is for members only',
      new.element_type
      using errcode = '42501';
  end if;

  -- Only a new, moved or restored Layer can raise the count.
  if tg_op = 'INSERT'
    or old.package_id is distinct from new.package_id
    or old.deleted_at is not null then
    select count(*) into v_count
    from public.livestrap_layer
    where package_id = new.package_id
      and deleted_at is null
      and id <> new.id;

    if v_count >= public.livestrap_guest_max_layers_per_package() then
      raise exception 'LIVESTRAP_GUEST_LIMIT: guests can have at most % layers per package',
        public.livestrap_guest_max_layers_per_package()
        using errcode = '42501';
    end if;
  end if;

  -- Text lines: Subtitle `lines`, Breaking / Ticker `items`, Title `title.items`.
  select coalesce(max(jsonb_array_length(arr)), 0)
  into v_lines
  from (
    values
      (new.payload -> 'lines'),
      (new.payload -> 'items'),
      (new.payload -> 'title' -> 'items')
  ) as t(arr)
  where jsonb_typeof(arr) = 'array';

  if v_lines > public.livestrap_guest_max_text_lines() then
    raise exception 'LIVESTRAP_GUEST_LIMIT: guests can have at most % text lines per layer',
      public.livestrap_guest_max_text_lines()
      using errcode = '42501';
  end if;

  -- Built-in assets only: every imageUrl must be an app path ("/..."), not a
  -- full URL (an uploaded file) and not protocol-relative ("//...").
  select v #>> '{}'
  into v_image
  from jsonb_path_query(new.payload, 'lax $.**.imageUrl') as v
  where jsonb_typeof(v) = 'string'
    and (v #>> '{}') <> ''
    and (v #>> '{}') !~ '^/[^/]'
  limit 1;

  if v_image is not null then
    raise exception 'LIVESTRAP_GUEST_LIMIT: guests can only use built-in images'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger livestrap_layer_guest_limits
  before insert or update on public.livestrap_layer
  for each row execute function public.livestrap_enforce_guest_layer_limits();

-- ---------------------------------------------------------------------------
-- Function privileges
-- ---------------------------------------------------------------------------

revoke all on function public.livestrap_guest_max_packages() from public, anon, authenticated;
revoke all on function public.livestrap_guest_max_layers_per_package() from public, anon, authenticated;
revoke all on function public.livestrap_guest_max_text_lines() from public, anon, authenticated;
revoke all on function public.livestrap_guest_element_types() from public, anon, authenticated;
revoke all on function public.livestrap_enforce_guest_package_limits() from public, anon, authenticated;
revoke all on function public.livestrap_enforce_guest_layer_limits() from public, anon, authenticated;
revoke all on function public.livestrap_get_guest_limits() from public, anon, authenticated;

grant execute on function public.livestrap_get_guest_limits() to anon, authenticated;

notify pgrst, 'reload schema';
