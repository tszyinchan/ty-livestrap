-- LOCAL DEVELOPMENT ONLY.
--
-- This file runs on `supabase db reset` against the local Docker stack and
-- never against the hosted project (`supabase db push` does not run seeds).
-- The hosted project has the Email provider disabled, so these password
-- logins cannot exist there.
--
-- Dev users (password for both: local-dev-only-123):
--   dev-member@livestrap.test  has access to the livestrap product
--   dev-guest@livestrap.test   signed in, but no product access (a guest)
-- Also seeds one reusable invite code for testing the redeem flow:
--   LOCAL-DEV-INVITE-0001

do $$
declare
  v_user record;
begin
  for v_user in
    select *
    from (values
      ('00000000-0000-0000-0000-0000000000d1'::uuid, 'dev-member@livestrap.test', 'Dev Member'),
      ('00000000-0000-0000-0000-0000000000d2'::uuid, 'dev-guest@livestrap.test', 'Dev Guest')
    ) as t(id, email, name)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', v_user.id, 'authenticated', 'authenticated',
      v_user.email, extensions.crypt('local-dev-only-123', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('name', v_user.name),
      now(), now(), '', '', '', ''
    );

    insert into auth.identities (
      id, user_id, provider_id, identity_data, provider,
      last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(), v_user.id, v_user.id::text,
      jsonb_build_object('sub', v_user.id::text, 'email', v_user.email, 'email_verified', true),
      'email', now(), now(), now()
    );
  end loop;
end $$;

insert into public.core_product_access (user_id, product)
values ('00000000-0000-0000-0000-0000000000d1', 'livestrap');

insert into public.core_invite_code (code, products, max_uses, note)
values ('LOCAL-DEV-INVITE-0001', array['livestrap'], 1000, 'Local development only');
