-- Lumina Production Hardening Migration (Idempotent, Non-destructive)
-- Run this in the Supabase SQL Editor AFTER supabase/schema.sql.

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES HARDENING (role: 'user' | 'admin', anti-privilege-escalation)
-- ============================================================================

do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%role%'
  loop
    execute format('alter table public.profiles drop constraint if exists %I', c.conname);
  end loop;
end $$;

-- Migrate legacy 'author' role to 'user' without dropping any rows.
update public.profiles
set role = 'user'
where role = 'author' or role is null;

alter table public.profiles
  alter column role set default 'user';

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check check (role in ('user', 'admin'));

-- Helper to check admin status safely without RLS recursion.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- Update new-user trigger to assign 'user' role explicitly.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(new.email, 'Writer'), '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url',
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Trigger preventing non-admins from setting or changing profiles.role.
create or replace function public.enforce_profile_role_security()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_admin() then
    if tg_op = 'INSERT' then
      if new.role is distinct from 'user' then
        raise exception 'Users cannot assign privileged roles.'
          using errcode = '42501';
      end if;
    elsif tg_op = 'UPDATE' then
      if new.role is distinct from old.role then
        raise exception 'Only administrators can change user roles.'
          using errcode = '42501';
      end if;
      if new.id is distinct from old.id then
        raise exception 'Profile ID cannot be modified.'
          using errcode = '42501';
      end if;
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_role_security on public.profiles;
create trigger trg_profiles_role_security
  before insert or update on public.profiles
  for each row execute function public.enforce_profile_role_security();

-- Replace profiles RLS policies.
alter table public.profiles enable row level security;

drop policy if exists "Public profiles are viewable by everyone" on public.profiles;
drop policy if exists "Users can insert their own profile" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "Admins can update any profile" on public.profiles;

create policy "Public profiles are viewable by everyone"
  on public.profiles for select
  using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (
    auth.uid() = id
    and role = 'user'
  );

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- ============================================================================
-- 2. ARTICLES SCHEMA, SLUG CONSTRAINTS, INDEXES & SUBMISSION LOG
-- ============================================================================

alter table public.articles
  add column if not exists source text not null default 'human',
  add column if not exists admin_note text,
  add column if not exists moderated_by uuid references public.profiles (id) on delete set null,
  add column if not exists moderated_at timestamptz;

do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.articles'::regclass
      and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%status%'
        or pg_get_constraintdef(oid) ilike '%source%'
      )
  loop
    execute format('alter table public.articles drop constraint if exists %I', c.conname);
  end loop;
end $$;

alter table public.articles
  add constraint articles_status_check
    check (status in ('draft', 'pending', 'published', 'rejected'));

alter table public.articles
  add constraint articles_source_check
    check (source in ('human', 'ai'));

-- Normalize any legacy non-URL-safe slugs without dropping rows.
update public.articles
set slug = trim(both '-' from regexp_replace(lower(slug), '[^a-z0-9]+', '-', 'g')) || '-' || left(id::text, 6)
where slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
   or char_length(slug) < 3
   or char_length(slug) > 100;

alter table public.articles
  drop constraint if exists articles_slug_format_check;

alter table public.articles
  add constraint articles_slug_format_check
    check (
      slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
      and char_length(slug) between 3 and 100
    );

-- Indexes on status, published_at, author_id, slug.
create index if not exists articles_status_idx
  on public.articles (status);

create index if not exists articles_published_at_idx
  on public.articles (published_at desc);

create index if not exists articles_status_published_at_idx
  on public.articles (status, published_at desc);

create index if not exists articles_author_id_idx
  on public.articles (author_id);

create index if not exists articles_slug_idx
  on public.articles (slug);

-- Internal audit/rate-limit log table (no direct client access).
create table if not exists public.article_submission_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  article_id uuid,
  submitted_at timestamptz not null default now()
);

create index if not exists article_submission_events_user_date_idx
  on public.article_submission_events (user_id, submitted_at desc);

alter table public.article_submission_events enable row level security;

-- ============================================================================
-- 3. ARTICLES VALIDATION, IMMUTABILITY & RATE-LIMIT TRIGGER
-- ============================================================================

create or replace function public.enforce_article_hardening()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  is_client_actor boolean := coalesce(auth.role(), '') in ('anon', 'authenticated');
  actor_is_admin boolean := public.is_admin();
  today_start timestamptz := (date_trunc('day', now() at time zone 'UTC') at time zone 'UTC');
  daily_submissions integer;
begin
  -- Validate slug format & length
  if new.slug is null
     or new.slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
     or char_length(new.slug) < 3
     or char_length(new.slug) > 100 then
    raise exception 'Slug must be 3-100 lowercase URL-safe characters.'
      using errcode = '22023';
  end if;

  -- Enforce title, excerpt, body, and admin_note lengths
  if new.title is null or char_length(trim(new.title)) < 3 or char_length(trim(new.title)) > 160 then
    raise exception 'Title must be between 3 and 160 characters.'
      using errcode = '22023';
  end if;
  new.title := trim(new.title);

  if char_length(coalesce(new.excerpt, '')) > 320 then
    raise exception 'Excerpt cannot exceed 320 characters.'
      using errcode = '22023';
  end if;
  new.excerpt := trim(coalesce(new.excerpt, ''));

  if char_length(coalesce(new.content, '')) > 100000 then
    raise exception 'Article content cannot exceed 100,000 characters.'
      using errcode = '22023';
  end if;

  if new.status in ('pending', 'published') and char_length(trim(coalesce(new.content, ''))) < 20 then
    raise exception 'Submitted or published articles require at least 20 characters of content.'
      using errcode = '22023';
  end if;

  if char_length(coalesce(new.admin_note, '')) > 1000 then
    raise exception 'Admin note cannot exceed 1,000 characters.'
      using errcode = '22023';
  end if;

  -- Enforce non-admin security rules
  if is_client_actor and not actor_is_admin then
    if tg_op = 'INSERT' then
      if new.author_id is distinct from auth.uid() then
        raise exception 'Cannot create articles for another author.'
          using errcode = '42501';
      end if;
      if new.status not in ('draft', 'pending') then
        raise exception 'Authors can only create draft or pending articles.'
          using errcode = '42501';
      end if;
      if new.source is distinct from 'human' then
        raise exception 'Authors can only submit human-authored articles.'
          using errcode = '42501';
      end if;
      if new.featured is true
         or new.published_at is not null
         or new.admin_note is not null
         or new.moderated_by is not null
         or new.moderated_at is not null then
        raise exception 'Authors cannot set moderation or publication metadata.'
          using errcode = '42501';
      end if;
    elsif tg_op = 'UPDATE' then
      if old.author_id is distinct from auth.uid() then
        raise exception 'Cannot modify another user''s article.'
          using errcode = '42501';
      end if;
      if old.status not in ('draft', 'pending', 'rejected') then
        raise exception 'Published articles cannot be modified by authors.'
          using errcode = '42501';
      end if;
      if new.status not in ('draft', 'pending') then
        raise exception 'Authors cannot publish or reject articles.'
          using errcode = '42501';
      end if;
      if new.author_id is distinct from old.author_id
         or new.source is distinct from old.source
         or new.published_at is distinct from old.published_at
         or new.admin_note is distinct from old.admin_note
         or new.featured is distinct from old.featured
         or new.moderated_by is distinct from old.moderated_by
         or new.moderated_at is distinct from old.moderated_at then
        raise exception 'Authors cannot modify author_id, source, published_at, featured, or moderation fields.'
          using errcode = '42501';
      end if;
    end if;
  else
    -- Admin / privileged actor rules
    if new.status = 'rejected' and char_length(trim(coalesce(new.admin_note, ''))) = 0 then
      raise exception 'A rejection note is required when rejecting an article.'
        using errcode = '22023';
    end if;

    if tg_op = 'INSERT' then
      if new.status = 'published' then
        new.published_at := coalesce(new.published_at, now());
      end if;
      if new.status in ('published', 'rejected') then
        new.moderated_by := coalesce(new.moderated_by, auth.uid());
        new.moderated_at := coalesce(new.moderated_at, now());
      end if;
    elsif tg_op = 'UPDATE' then
      if new.status is distinct from old.status then
        if new.status = 'published' then
          new.published_at := coalesce(old.published_at, now());
          new.moderated_by := coalesce(auth.uid(), new.moderated_by);
          new.moderated_at := now();
        elsif new.status = 'rejected' then
          new.published_at := null;
          new.moderated_by := coalesce(auth.uid(), new.moderated_by);
          new.moderated_at := now();
        elsif new.status in ('draft', 'pending') and old.status = 'published' then
          new.published_at := null;
          new.moderated_by := coalesce(auth.uid(), new.moderated_by);
          new.moderated_at := now();
        end if;
      end if;
    end if;
  end if;

  -- Enforce max 5 submissions (status = 'pending') per user per UTC day
  if is_client_actor and not actor_is_admin then
    if (tg_op = 'INSERT' and new.status = 'pending')
       or (tg_op = 'UPDATE' and old.status is distinct from 'pending' and new.status = 'pending') then
      perform pg_advisory_xact_lock(hashtext(new.author_id::text));

      select count(*)
      into daily_submissions
      from public.article_submission_events
      where user_id = new.author_id
        and submitted_at >= today_start;

      if daily_submissions >= 5 then
        raise exception 'Daily submission limit reached (max 5 submissions per day).'
          using errcode = 'P0001';
      end if;

      insert into public.article_submission_events (user_id, article_id, submitted_at)
      values (new.author_id, new.id, now());
    end if;
  end if;

  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists trg_articles_hardening on public.articles;
create trigger trg_articles_hardening
  before insert or update on public.articles
  for each row execute function public.enforce_article_hardening();

-- ============================================================================
-- 4. ARTICLES RLS POLICIES
-- ============================================================================

alter table public.articles enable row level security;

drop policy if exists "Published articles are viewable by everyone" on public.articles;
drop policy if exists "Authenticated users can insert own articles" on public.articles;
drop policy if exists "Authors or admins can update articles" on public.articles;
drop policy if exists "Authors or admins can delete articles" on public.articles;

create policy "Published articles are viewable by everyone"
  on public.articles for select
  using (
    status = 'published'
    or auth.uid() = author_id
    or public.is_admin()
  );

create policy "Authenticated users can insert own articles"
  on public.articles for insert
  to authenticated
  with check (
    public.is_admin()
    or (
      auth.uid() = author_id
      and status in ('draft', 'pending')
      and source = 'human'
      and featured = false
      and published_at is null
      and admin_note is null
      and moderated_by is null
      and moderated_at is null
    )
  );

create policy "Authors or admins can update articles"
  on public.articles for update
  to authenticated
  using (
    public.is_admin()
    or (
      auth.uid() = author_id
      and status in ('draft', 'pending', 'rejected')
    )
  )
  with check (
    public.is_admin()
    or (
      auth.uid() = author_id
      and status in ('draft', 'pending')
    )
  );

create policy "Authors or admins can delete articles"
  on public.articles for delete
  to authenticated
  using (
    public.is_admin()
    or (
      auth.uid() = author_id
      and status in ('draft', 'pending', 'rejected')
    )
  );
