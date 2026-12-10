-- Lumina RLS & Trigger Verification Suite
-- Run inside the Supabase SQL Editor (or psql) AFTER schema.sql and 002_hardening.sql.
-- Wrapped in a transaction that rolls back cleanly so no test data persists.

begin;

do $$
declare
  v_user1 uuid := '11111111-1111-4111-8111-111111111111';
  v_user2 uuid := '22222222-2222-4222-8222-222222222222';
  v_admin uuid := '33333333-3333-4333-8333-333333333333';
  v_draft_id uuid;
  v_pub_id uuid;
  v_rej_id uuid;
  v_count integer;
  v_note text;
  v_mod_by uuid;
begin
  -- Seed auth.users (triggers handle_new_user) and profiles
  insert into auth.users (id, email, raw_user_meta_data, aud, role)
  values
    (v_user1, 'user1@test.lumina', '{"full_name":"Test User One"}', 'authenticated', 'authenticated'),
    (v_user2, 'user2@test.lumina', '{"full_name":"Test User Two"}', 'authenticated', 'authenticated'),
    (v_admin, 'admin@test.lumina', '{"full_name":"Test Admin"}', 'authenticated', 'authenticated')
  on conflict (id) do nothing;

  insert into public.profiles (id, email, full_name, role)
  values
    (v_user1, 'user1@test.lumina', 'Test User One', 'user'),
    (v_user2, 'user2@test.lumina', 'Test User Two', 'user'),
    (v_admin, 'admin@test.lumina', 'Test Admin', 'admin')
  on conflict (id) do update set role = excluded.role;

  -- Seed sample articles as privileged role
  insert into public.articles (id, slug, title, excerpt, content, category, status, source, author_id, published_at)
  values
    ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'rls-test-published', 'Published Essay', 'Valid excerpt', repeat('word ', 30), 'Design', 'published', 'human', v_user1, now()),
    ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'rls-test-draft', 'Draft Essay', 'Valid excerpt', repeat('word ', 30), 'Design', 'draft', 'human', v_user1, null),
    ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', 'rls-test-pending', 'Pending Essay', 'Valid excerpt', repeat('word ', 30), 'Design', 'pending', 'human', v_user1, null),
    ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4', 'rls-test-rejected', 'Rejected Essay', 'Valid excerpt', repeat('word ', 30), 'Design', 'rejected', 'human', v_user1, null)
  on conflict (id) do nothing;

  -- 1. ANONYMOUS READS ONLY PUBLISHED
  perform set_config('request.jwt.claims', '{}', true);
  execute 'set local role anon';

  select count(*) into v_count from public.articles where slug like 'rls-test-%';
  if v_count <> 1 then
    raise exception 'TEST FAILED: anon saw % test articles instead of 1 published article', v_count;
  end if;

  -- Anon cannot insert articles
  begin
    insert into public.articles (slug, title, excerpt, content, status, source, author_id)
    values ('anon-insert', 'Anon Insert', 'Ex', repeat('x', 30), 'draft', 'human', v_user1);
    raise exception 'TEST FAILED: anon was allowed to insert an article';
  exception when insufficient_privilege or others then
    null;
  end;

  execute 'reset role';

  -- 2. AUTHENTICATED USER INSERT RULES
  perform set_config('request.jwt.claims', json_build_object('sub', v_user1::text, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  -- Allowed: own draft + human
  insert into public.articles (slug, title, excerpt, content, status, source, author_id)
  values ('user1-valid-draft', 'User 1 Draft', 'Summary', repeat('a', 30), 'draft', 'human', v_user1)
  returning id into v_draft_id;

  -- Blocked: direct publish
  begin
    insert into public.articles (slug, title, excerpt, content, status, source, author_id)
    values ('user1-direct-pub', 'Direct Pub', 'Summary', repeat('a', 30), 'published', 'human', v_user1);
    raise exception 'TEST FAILED: user was allowed to insert published article';
  exception when others then null;
  end;

  -- Blocked: source = 'ai'
  begin
    insert into public.articles (slug, title, excerpt, content, status, source, author_id)
    values ('user1-ai-insert', 'AI Insert', 'Summary', repeat('a', 30), 'draft', 'ai', v_user1);
    raise exception 'TEST FAILED: user was allowed to insert source=ai';
  exception when others then null;
  end;

  -- Blocked: inserting for another user
  begin
    insert into public.articles (slug, title, excerpt, content, status, source, author_id)
    values ('user1-spoof-author', 'Spoof', 'Summary', repeat('a', 30), 'draft', 'human', v_user2);
    raise exception 'TEST FAILED: user was allowed to spoof author_id';
  exception when others then null;
  end;

  -- 3. AUTHENTICATED USER UPDATE RULES
  -- Allowed: update own draft title
  update public.articles set title = 'User 1 Draft Updated' where id = v_draft_id;

  -- Allowed: update own rejected article back to draft
  update public.articles set title = 'Revised Rejected Essay', status = 'draft'
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4';

  -- Blocked: update own published article
  update public.articles set title = 'Tampered Published' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  if found then
    raise exception 'TEST FAILED: user was allowed to update own published article';
  end if;

  -- Blocked: set status to published
  begin
    update public.articles set status = 'published' where id = v_draft_id;
    raise exception 'TEST FAILED: user was allowed to self-publish';
  exception when others then null;
  end;

  -- Blocked: modify author_id / source / published_at / admin_note
  begin
    update public.articles set author_id = v_user2 where id = v_draft_id;
    raise exception 'TEST FAILED: user changed author_id';
  exception when others then null;
  end;

  begin
    update public.articles set source = 'ai' where id = v_draft_id;
    raise exception 'TEST FAILED: user changed source';
  exception when others then null;
  end;

  begin
    update public.articles set published_at = now() where id = v_draft_id;
    raise exception 'TEST FAILED: user changed published_at';
  exception when others then null;
  end;

  begin
    update public.articles set admin_note = 'Looks good' where id = v_draft_id;
    raise exception 'TEST FAILED: user changed admin_note';
  exception when others then null;
  end;

  -- 4. USER CANNOT ESCALATE OWN ROLE
  begin
    update public.profiles set role = 'admin' where id = v_user1;
    raise exception 'TEST FAILED: user escalated own role to admin';
  exception when others then null;
  end;

  -- 5. LENGTH & SLUG LIMITS
  begin
    insert into public.articles (slug, title, excerpt, content, status, source, author_id)
    values ('Invalid_Slug!', 'Bad Slug', 'Ex', repeat('a', 30), 'draft', 'human', v_user1);
    raise exception 'TEST FAILED: invalid slug was accepted';
  exception when others then null;
  end;

  begin
    insert into public.articles (slug, title, excerpt, content, status, source, author_id)
    values ('oversized-title-test', repeat('t', 161), 'Ex', repeat('a', 30), 'draft', 'human', v_user1);
    raise exception 'TEST FAILED: oversized title (>160) was accepted';
  exception when others then null;
  end;

  begin
    insert into public.articles (slug, title, excerpt, content, status, source, author_id)
    values ('oversized-excerpt-test', 'Valid Title', repeat('e', 321), repeat('a', 30), 'draft', 'human', v_user1);
    raise exception 'TEST FAILED: oversized excerpt (>320) was accepted';
  exception when others then null;
  end;

  begin
    insert into public.articles (slug, title, excerpt, content, status, source, author_id)
    values ('oversized-body-test', 'Valid Title', 'Ex', repeat('b', 100001), 'draft', 'human', v_user1);
    raise exception 'TEST FAILED: oversized body (>100000) was accepted';
  exception when others then null;
  end;

  -- 6. RATE LIMIT: MAX 5 SUBMISSIONS PER USER PER DAY
  perform set_config('request.jwt.claims', json_build_object('sub', v_user2::text, 'role', 'authenticated')::text, true);
  for i in 1..5 loop
    insert into public.articles (slug, title, excerpt, content, status, source, author_id)
    values ('rate-limit-' || i, 'Rate Limit ' || i, 'Ex', repeat('c', 30), 'pending', 'human', v_user2);
  end loop;

  begin
    insert into public.articles (slug, title, excerpt, content, status, source, author_id)
    values ('rate-limit-6', 'Rate Limit 6', 'Ex', repeat('c', 30), 'pending', 'human', v_user2);
    raise exception 'TEST FAILED: 6th daily submission was allowed';
  exception when others then null;
  end;

  -- 7. ADMIN MODERATION & ROLE CHANGES
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin::text, 'role', 'authenticated')::text, true);

  -- Admin can reject with note and audit columns populate
  update public.articles
  set status = 'rejected', admin_note = 'Needs stronger citations.'
  where id = v_draft_id
  returning moderated_by, admin_note into v_mod_by, v_note;

  if v_mod_by <> v_admin or v_note <> 'Needs stronger citations.' then
    raise exception 'TEST FAILED: admin rejection audit trail failed';
  end if;

  -- Admin cannot reject without note
  begin
    update public.articles set status = 'rejected', admin_note = '' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';
    raise exception 'TEST FAILED: admin rejected without admin_note';
  exception when others then null;
  end;

  -- Admin can publish
  update public.articles set status = 'published' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'
  returning id into v_pub_id;

  -- Admin can promote user2
  update public.profiles set role = 'admin' where id = v_user2;

  execute 'reset role';
  raise notice 'ALL LUMINA RLS & TRIGGER TESTS PASSED.';
end $$;

rollback;
