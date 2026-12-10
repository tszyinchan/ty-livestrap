-- livestrap_ baseline: Package + Layer data model, RLS, write RPCs and overlay reads.
--
-- Consolidates Jaxfr's 12 incremental CG SQL files into one schema, with the
-- tyapp_ prefix removed. Rules that still hold:
--   * One token space: /o/:token matches a Layer token first, then a Package token.
--   * Layers have no owner column. RLS and write RPCs follow the parent Package.
--   * Soft delete only (deleted_at). Clients have no DELETE grant.
--   * Overlay reads are anonymous and do not check owner.
--
-- Guest limits and Storage live in livestrap_guest_limits and livestrap_storage.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.livestrap_package (
  id uuid primary key default gen_random_uuid(),
  seq_no bigint generated always as identity,
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  name text not null,
  role text not null
    check (role in ('channel', 'source')),
  -- Secret OBS URL token (/o/:token). 32 hex chars from the client or the default.
  public_token text not null unique
    default replace(gen_random_uuid()::text, '-', '')
    check (char_length(public_token) >= 16),
  -- Appear: 0 = cut, 400 = default fade.
  duration_ms integer not null default 400
    check (duration_ms >= 0 and duration_ms <= 5000),
  look text not null default 'color'
    check (look in ('color', 'mono')),
  status smallint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.livestrap_layer (
  id uuid primary key default gen_random_uuid(),
  seq_no bigint generated always as identity,
  package_id uuid not null
    references public.livestrap_package (id) on delete cascade,
  element_type text not null
    check (element_type in (
      'logo', 'clock', 'title', 'subtitle',
      'breaking', 'ticker', 'weather', 'finance'
    )),
  name text not null default '',
  public_token text not null unique
    default replace(gen_random_uuid()::text, '-', '')
    check (char_length(public_token) >= 16),
  layout jsonb not null default '{}'::jsonb,
  payload jsonb not null default '{}'::jsonb,
  visible boolean not null default true,
  -- inherit = follow the Package Look.
  look text not null default 'inherit'
    check (look in ('inherit', 'color', 'mono')),
  sort_order integer not null default 0,
  status smallint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index livestrap_package_owner_id_idx
  on public.livestrap_package (owner_id)
  where deleted_at is null;

create index livestrap_layer_package_id_idx
  on public.livestrap_layer (package_id)
  where deleted_at is null;

-- Keep updated_at honest on every UPDATE, including the jsonb_set RPCs.
create or replace function public.livestrap_touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger livestrap_package_touch_updated_at
  before update on public.livestrap_package
  for each row execute function public.livestrap_touch_updated_at();

create trigger livestrap_layer_touch_updated_at
  before update on public.livestrap_layer
  for each row execute function public.livestrap_touch_updated_at();

-- ---------------------------------------------------------------------------
-- RLS and grants
-- ---------------------------------------------------------------------------

alter table public.livestrap_package enable row level security;
alter table public.livestrap_layer enable row level security;

-- Supabase grants new public tables to anon and authenticated by default.
-- Start from nothing and grant back only what is needed (no DELETE).
revoke all on table public.livestrap_package from anon, authenticated;
revoke all on table public.livestrap_layer from anon, authenticated;
grant select, insert, update on public.livestrap_package to authenticated;
grant select, insert, update on public.livestrap_layer to authenticated;

create policy livestrap_package_owner
  on public.livestrap_package
  for all
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy livestrap_layer_owner
  on public.livestrap_layer
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.livestrap_package p
      where p.id = livestrap_layer.package_id
        and p.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.livestrap_package p
      where p.id = livestrap_layer.package_id
        and p.owner_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- Write RPCs (security definer, owner checked)
-- ---------------------------------------------------------------------------

-- Internal. Callers are the write RPCs below.
create or replace function public.livestrap_assert_package_owner(p_package_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.livestrap_package
    where id = p_package_id
      and owner_id = auth.uid()
      and deleted_at is null
  ) then
    raise exception 'Package not found';
  end if;
end;
$$;

-- Internal. Resolves a Layer to its Package and asserts ownership.
create or replace function public.livestrap_assert_layer_owner(p_layer_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_package_id uuid;
begin
  select package_id into v_package_id
  from public.livestrap_layer
  where id = p_layer_id
    and deleted_at is null;

  if v_package_id is null then
    raise exception 'Package not found';
  end if;

  perform public.livestrap_assert_package_owner(v_package_id);
end;
$$;

create or replace function public.livestrap_package_soft_delete_single_record(record_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.livestrap_assert_package_owner(record_id);

  update public.livestrap_layer
  set deleted_at = now()
  where package_id = record_id
    and deleted_at is null;

  update public.livestrap_package
  set deleted_at = now()
  where id = record_id
    and deleted_at is null;
end;
$$;

create or replace function public.livestrap_layer_soft_delete_single_record(record_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.livestrap_assert_layer_owner(record_id);

  update public.livestrap_layer
  set deleted_at = now()
  where id = record_id
    and deleted_at is null;
end;
$$;

-- Subtitle cue. Writes payload.index / payload.cursor only.
-- p_index null = blank (off air); the key is kept with a JSON null.
create or replace function public.livestrap_layer_set_cue(
  p_layer_id uuid,
  p_index int,
  p_cursor int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.livestrap_assert_layer_owner(p_layer_id);

  update public.livestrap_layer
  set payload = jsonb_set(
    jsonb_set(
      coalesce(payload, '{}'::jsonb),
      '{index}',
      coalesce(to_jsonb(p_index), 'null'::jsonb),
      true
    ),
    '{cursor}',
    coalesce(to_jsonb(p_cursor), 'null'::jsonb),
    true
  )
  where id = p_layer_id
    and deleted_at is null;
end;
$$;

-- Title On/Off and Live bar. Writes payload.title.onAir / payload.title.live only.
-- Jaxfr's last version of this function dropped the owner check; it is kept here.
create or replace function public.livestrap_layer_set_title_air(
  p_layer_id uuid,
  p_on_air jsonb,
  p_live jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.livestrap_assert_layer_owner(p_layer_id);

  if jsonb_typeof(p_on_air) is distinct from 'array' then
    p_on_air := '[]'::jsonb;
  end if;
  if jsonb_typeof(p_live) is distinct from 'object' then
    p_live := '{}'::jsonb;
  end if;

  update public.livestrap_layer
  set payload = jsonb_set(
    jsonb_set(
      coalesce(payload, '{}'::jsonb),
      '{title,onAir}',
      p_on_air,
      true
    ),
    '{title,live}',
    p_live,
    true
  )
  where id = p_layer_id
    and deleted_at is null;
end;
$$;

-- ---------------------------------------------------------------------------
-- Overlay reads (anonymous)
-- ---------------------------------------------------------------------------

-- One Layer as the overlay needs it. Keys match normalizeLayer on the client.
-- (name / created_at / updated_at / deleted_at / seq_no are not rendered.)
create or replace function public.livestrap_layer_output_json(l public.livestrap_layer)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object(
    'id', l.id,
    'package_id', l.package_id,
    'element_type', l.element_type,
    'public_token', l.public_token,
    'layout', l.layout,
    'payload', l.payload,
    'visible', l.visible,
    'look', l.look,
    'sort_order', l.sort_order,
    'status', l.status
  );
$$;

-- Payload minus the parts that change without a content change: the subtitle
-- cue (index / cursor) and Title On/Off (title.onAir, title.live.on).
-- Live text (title.live.a / b / source) stays in `rev`.
create or replace function public.livestrap_payload_without_air(p_payload jsonb)
returns jsonb
language sql
immutable
as $$
  select case
    when jsonb_typeof(p_payload -> 'title') = 'object' then
      jsonb_set(
        jsonb_set(
          coalesce(p_payload, '{}'::jsonb) - 'index' - 'cursor',
          '{title,onAir}',
          'null'::jsonb,
          true
        ),
        '{title,live,on}',
        'null'::jsonb,
        true
      )
    else
      coalesce(p_payload, '{}'::jsonb) - 'index' - 'cursor'
  end;
$$;

-- Internal builder shared by both public RPCs. `rev` is computed from the same
-- `layers` value that is returned, in the same statement, so data and `rev`
-- can never disagree.
create or replace function public.livestrap_build_output(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_kind text;
  v_name text;
  v_role text;
  v_duration integer;
  v_look text;
  v_layers jsonb;
  v_rev text;
begin
  -- Layer token first (kind = layer, exactly one Layer, On/Off ignored).
  select
    'layer',
    p.name,
    p.role,
    p.duration_ms,
    p.look,
    jsonb_build_array(public.livestrap_layer_output_json(l))
  into v_kind, v_name, v_role, v_duration, v_look, v_layers
  from public.livestrap_layer l
  join public.livestrap_package p
    on p.id = l.package_id
  where l.public_token = p_token
    and l.deleted_at is null
    and p.deleted_at is null
    and l.status = 1
    and p.status = 1
  limit 1;

  if v_kind is null then
    -- Package token (kind = package, visible Layers in z-order).
    select
      'package',
      p.name,
      p.role,
      p.duration_ms,
      p.look,
      coalesce((
        select jsonb_agg(public.livestrap_layer_output_json(l) order by l.sort_order)
        from public.livestrap_layer l
        where l.package_id = p.id
          and l.deleted_at is null
          and l.status = 1
          and l.visible = true
      ), '[]'::jsonb)
    into v_kind, v_name, v_role, v_duration, v_look, v_layers
    from public.livestrap_package p
    where p.public_token = p_token
      and p.deleted_at is null
      and p.status = 1
    limit 1;
  end if;

  if v_kind is null then
    return null;
  end if;

  -- Content signature: everything the overlay renders except live cue and
  -- Title On/Off.
  v_rev := md5(
    jsonb_build_array(
      v_kind,
      v_duration,
      v_look,
      coalesce((
        select jsonb_agg(
          jsonb_build_array(
            e -> 'id',
            e -> 'element_type',
            e -> 'layout',
            public.livestrap_payload_without_air(e -> 'payload'),
            e -> 'look',
            e -> 'sort_order',
            e -> 'visible'
          )
          order by t.ord
        )
        from jsonb_array_elements(v_layers) with ordinality as t(e, ord)
      ), '[]'::jsonb)
    )::text
  );

  return jsonb_build_object(
    'kind', v_kind,
    'packageName', v_name,
    'packageRole', v_role,
    'durationMs', v_duration,
    'look', v_look,
    'layers', v_layers,
    'rev', v_rev
  );
end;
$$;

-- Public full output.
create or replace function public.livestrap_get_output_by_token(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return public.livestrap_build_output(p_token);
end;
$$;

-- Cheap safety-poll state: content `rev`, the stored cue of every Layer, and
-- the Title On/Off state of every Title Layer.
create or replace function public.livestrap_get_output_state_by_token(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_out jsonb;
begin
  v_out := public.livestrap_build_output(p_token);
  if v_out is null then
    return null;
  end if;

  return jsonb_build_object(
    'rev', v_out -> 'rev',
    'cues', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', e -> 'id',
          'index', e -> 'payload' -> 'index',
          'cursor', e -> 'payload' -> 'cursor'
        )
      )
      from jsonb_array_elements(v_out -> 'layers') as e
    ), '[]'::jsonb),
    'titles', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', e -> 'id',
          'onAir', coalesce(e -> 'payload' -> 'title' -> 'onAir', '[]'::jsonb),
          'liveOn', coalesce(e -> 'payload' -> 'title' -> 'live' -> 'on', 'false'::jsonb)
        )
      )
      from jsonb_array_elements(v_out -> 'layers') as e
      where jsonb_typeof(e -> 'payload' -> 'title') = 'object'
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Function privileges
-- ---------------------------------------------------------------------------
-- Supabase grants EXECUTE on new functions to anon and authenticated by
-- default. Revoke everything, then grant only the public surface.

revoke all on function public.livestrap_touch_updated_at() from public, anon, authenticated;
revoke all on function public.livestrap_assert_package_owner(uuid) from public, anon, authenticated;
revoke all on function public.livestrap_assert_layer_owner(uuid) from public, anon, authenticated;
revoke all on function public.livestrap_layer_output_json(public.livestrap_layer) from public, anon, authenticated;
revoke all on function public.livestrap_payload_without_air(jsonb) from public, anon, authenticated;
revoke all on function public.livestrap_build_output(text) from public, anon, authenticated;
revoke all on function public.livestrap_package_soft_delete_single_record(uuid) from public, anon, authenticated;
revoke all on function public.livestrap_layer_soft_delete_single_record(uuid) from public, anon, authenticated;
revoke all on function public.livestrap_layer_set_cue(uuid, int, int) from public, anon, authenticated;
revoke all on function public.livestrap_layer_set_title_air(uuid, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.livestrap_get_output_by_token(text) from public, anon, authenticated;
revoke all on function public.livestrap_get_output_state_by_token(text) from public, anon, authenticated;

grant execute on function public.livestrap_package_soft_delete_single_record(uuid) to authenticated;
grant execute on function public.livestrap_layer_soft_delete_single_record(uuid) to authenticated;
grant execute on function public.livestrap_layer_set_cue(uuid, int, int) to authenticated;
grant execute on function public.livestrap_layer_set_title_air(uuid, jsonb, jsonb) to authenticated;
grant execute on function public.livestrap_get_output_by_token(text) to anon, authenticated;
grant execute on function public.livestrap_get_output_state_by_token(text) to anon, authenticated;

notify pgrst, 'reload schema';
