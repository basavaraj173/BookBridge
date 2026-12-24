-- ============================================================================
-- BookBridge – Digital Public Library & Book Exchange System
-- Supabase PostgreSQL Schema, Foreign Keys, Triggers, RPCs, and RLS Policies
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABLES & RELATIONSHIPS
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) >= 2),
  email text not null unique,
  phone text not null default '',
  role text not null default 'student' check (role in ('student', 'community', 'staff', 'admin')),
  institution text not null default '',
  bio text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Public-safe directory table (never exposes email or phone to other members)
create table if not exists public.public_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  name text not null,
  role text not null check (role in ('student', 'community', 'staff', 'admin')),
  institution text not null default '',
  is_active boolean not null default true
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text not null,
  isbn text not null,
  category text not null,
  description text not null,
  condition text not null default 'Good' check (condition in ('New', 'Like New', 'Good', 'Fair')),
  publisher text not null default 'Community Edition',
  publication_year text not null default '',
  cover_image text not null default '',
  total_copies integer not null default 1 check (total_copies >= 1 and total_copies <= 200),
  available_copies integer not null default 1 check (available_copies >= 0 and available_copies <= total_copies),
  shelf_location text not null default 'Main Reading Room',
  is_featured boolean not null default false,
  donated_by uuid references public.public_profiles(id) on delete set null,
  added_by uuid references public.public_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.public_profiles(id) on delete cascade,
  title text not null,
  author text not null,
  isbn text not null,
  category text not null,
  description text not null,
  condition text not null default 'Good' check (condition in ('New', 'Like New', 'Good', 'Fair')),
  cover_image text not null default '',
  copies integer not null default 1 check (copies >= 1 and copies <= 50),
  pickup_preference text not null default 'Drop off at Central Library Desk',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_notes text not null default '',
  reviewed_by uuid references public.public_profiles(id) on delete set null,
  reviewed_at timestamptz,
  approved_book_id uuid references public.books(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.borrow_requests (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  borrower_id uuid not null references public.public_profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'return_requested', 'returned')),
  request_notes text not null default '',
  staff_notes text not null default '',
  approved_by uuid references public.public_profiles(id) on delete set null,
  borrowed_at timestamptz,
  due_date timestamptz,
  returned_at timestamptz,
  due_reminder_sent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.return_requests (
  id uuid primary key default gen_random_uuid(),
  borrow_request_id uuid not null unique references public.borrow_requests(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  borrower_id uuid not null references public.public_profiles(id) on delete cascade,
  condition_on_return text not null default 'Good' check (condition_on_return in ('New', 'Like New', 'Good', 'Fair', 'Damaged')),
  notes text not null default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  staff_notes text not null default '',
  confirmed_by uuid references public.public_profiles(id) on delete set null,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exchange_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.public_profiles(id) on delete cascade,
  offered_book_title text not null,
  offered_author text not null,
  offered_isbn text not null default '',
  offered_category text not null,
  offered_condition text not null default 'Good' check (offered_condition in ('New', 'Like New', 'Good', 'Fair')),
  offered_description text not null,
  offered_cover_image text not null default '',
  wanted_book_title text not null default 'Open to any equivalent title',
  wanted_category text not null default 'Any Category',
  location text not null default 'Central Library Exchange Desk',
  status text not null default 'available' check (status in ('available', 'pending_swap', 'completed', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exchange_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.exchange_listings(id) on delete cascade,
  requester_id uuid not null references public.public_profiles(id) on delete cascade,
  owner_id uuid not null references public.public_profiles(id) on delete cascade,
  proposed_book_title text not null,
  proposed_author text not null,
  proposed_isbn text not null default '',
  proposed_condition text not null default 'Good' check (proposed_condition in ('New', 'Like New', 'Good', 'Fair')),
  proposed_notes text not null default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'completed')),
  responded_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.public_profiles(id) on delete cascade,
  type text not null check (type in ('donation', 'borrow', 'return', 'exchange', 'due_date', 'system')),
  title text not null,
  message text not null,
  link text not null default '',
  is_read boolean not null default false,
  related_id text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.public_profiles(id) on delete cascade,
  action text not null,
  entity_type text not null check (entity_type in ('user', 'book', 'donation', 'borrow', 'return', 'exchange', 'system')),
  entity_id text not null default '',
  summary text not null,
  created_at timestamptz not null default now()
);

-- Indexes for common queries
create index if not exists idx_books_category on public.books(category);
create index if not exists idx_books_isbn on public.books(isbn);
create index if not exists idx_donations_donor on public.donations(donor_id);
create index if not exists idx_donations_status on public.donations(status);
create index if not exists idx_borrows_borrower on public.borrow_requests(borrower_id);
create index if not exists idx_borrows_book_status on public.borrow_requests(book_id, status);
create index if not exists idx_returns_borrower on public.return_requests(borrower_id);
create index if not exists idx_ex_listings_status on public.exchange_listings(status);
create index if not exists idx_ex_requests_owner on public.exchange_requests(owner_id);
create index if not exists idx_ex_requests_requester on public.exchange_requests(requester_id);
create index if not exists idx_notifications_recipient on public.notifications(recipient_id, is_read, created_at desc);
create index if not exists idx_activity_actor on public.activity_logs(actor_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 2. HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_books_updated_at on public.books;
create trigger trg_books_updated_at before update on public.books
  for each row execute function public.set_updated_at();

drop trigger if exists trg_donations_updated_at on public.donations;
create trigger trg_donations_updated_at before update on public.donations
  for each row execute function public.set_updated_at();

drop trigger if exists trg_borrows_updated_at on public.borrow_requests;
create trigger trg_borrows_updated_at before update on public.borrow_requests
  for each row execute function public.set_updated_at();

drop trigger if exists trg_returns_updated_at on public.return_requests;
create trigger trg_returns_updated_at before update on public.return_requests
  for each row execute function public.set_updated_at();

drop trigger if exists trg_ex_listings_updated_at on public.exchange_listings;
create trigger trg_ex_listings_updated_at before update on public.exchange_listings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_ex_requests_updated_at on public.exchange_requests;
create trigger trg_ex_requests_updated_at before update on public.exchange_requests
  for each row execute function public.set_updated_at();

-- Keep public_profiles synchronized with profiles
create or replace function public.sync_public_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.public_profiles (id, name, role, institution, is_active)
  values (new.id, new.name, new.role, new.institution, new.is_active)
  on conflict (id) do update
    set name = excluded.name,
        role = excluded.role,
        institution = excluded.institution,
        is_active = excluded.is_active;
  return new;
end;
$$;

drop trigger if exists trg_sync_public_profile on public.profiles;
create trigger trg_sync_public_profile
  after insert or update on public.profiles
  for each row execute function public.sync_public_profile();

-- Current user role helpers (SECURITY DEFINER avoids recursive RLS checks)
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and is_active = true limit 1;
$$;

create or replace function public.is_staff_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active = true and role in ('staff', 'admin')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active = true and role = 'admin'
  );
$$;

create or replace function public.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active = true
  );
$$;

-- Automatically create profile row on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_phone text;
  v_institution text;
  v_requested_role text;
  v_final_role text := 'student';
  v_has_admin boolean;
begin
  v_name := coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(coalesce(new.email, 'Reader'), '@', 1));
  if char_length(v_name) < 2 then
    v_name := 'Library Member';
  end if;
  v_phone := coalesce(trim(new.raw_user_meta_data->>'phone'), '');
  v_institution := coalesce(trim(new.raw_user_meta_data->>'institution'), '');
  v_requested_role := coalesce(trim(new.raw_user_meta_data->>'role'), 'student');

  select exists(select 1 from public.profiles where role = 'admin') into v_has_admin;

  if v_requested_role in ('student', 'community') then
    v_final_role := v_requested_role;
  elsif v_requested_role = 'admin' and not v_has_admin then
    v_final_role := 'admin';
  elsif v_requested_role = 'staff' and not v_has_admin then
    v_final_role := 'staff';
  else
    v_final_role := 'student';
  end if;

  insert into public.profiles (id, name, email, phone, role, institution, bio, is_active)
  values (
    new.id,
    v_name,
    lower(new.email),
    v_phone,
    v_final_role,
    v_institution,
    '',
    true
  )
  on conflict (id) do nothing;

  insert into public.notifications (recipient_id, type, title, message, link)
  values (
    new.id,
    'system',
    'Welcome to BookBridge',
    'Your library membership is active. Browse the catalogue, donate books, or list titles for community exchange.',
    '/catalogue'
  );

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary)
  values (
    new.id,
    'user_registered',
    'user',
    new.id::text,
    v_name || ' joined BookBridge as ' || v_final_role
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.public_profiles enable row level security;
alter table public.books enable row level security;
alter table public.donations enable row level security;
alter table public.borrow_requests enable row level security;
alter table public.return_requests enable row level security;
alter table public.exchange_listings enable row level security;
alter table public.exchange_requests enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

-- profiles: users see/update their own profile (cannot self-escalate role/is_active); staff/admin can read all; admin can update roles/status
drop policy if exists "profiles_select_own_or_staff" on public.profiles;
create policy "profiles_select_own_or_staff"
  on public.profiles for select
  using (auth.uid() = id or public.is_staff_or_admin());

drop policy if exists "profiles_update_own_safe" on public.profiles;
create policy "profiles_update_own_safe"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and is_active = (select p.is_active from public.profiles p where p.id = auth.uid())
  );

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- public_profiles: readable by anyone so books & exchange listings show donor/owner names safely
drop policy if exists "public_profiles_read" on public.public_profiles;
create policy "public_profiles_read"
  on public.public_profiles for select
  using (true);

-- books: public readable, staff/admin can insert/update, admin can delete
drop policy if exists "books_select_all" on public.books;
create policy "books_select_all"
  on public.books for select
  using (true);

drop policy if exists "books_insert_staff" on public.books;
create policy "books_insert_staff"
  on public.books for insert
  with check (public.is_staff_or_admin());

drop policy if exists "books_update_staff" on public.books;
create policy "books_update_staff"
  on public.books for update
  using (public.is_staff_or_admin())
  with check (public.is_staff_or_admin());

drop policy if exists "books_delete_admin" on public.books;
create policy "books_delete_admin"
  on public.books for delete
  using (public.is_admin());

-- donations: donors see own, staff/admin see all; active members insert own pending donations
drop policy if exists "donations_select" on public.donations;
create policy "donations_select"
  on public.donations for select
  using (donor_id = auth.uid() or public.is_staff_or_admin());

drop policy if exists "donations_insert_member" on public.donations;
create policy "donations_insert_member"
  on public.donations for insert
  with check (
    public.is_active_member()
    and donor_id = auth.uid()
    and status = 'pending'
  );

-- borrow_requests: borrowers see own, staff/admin see all; active members insert own pending request
drop policy if exists "borrows_select" on public.borrow_requests;
create policy "borrows_select"
  on public.borrow_requests for select
  using (borrower_id = auth.uid() or public.is_staff_or_admin());

drop policy if exists "borrows_insert_member" on public.borrow_requests;
create policy "borrows_insert_member"
  on public.borrow_requests for insert
  with check (
    public.is_active_member()
    and borrower_id = auth.uid()
    and status = 'pending'
  );

-- return_requests: borrowers see own, staff/admin see all
drop policy if exists "returns_select" on public.return_requests;
create policy "returns_select"
  on public.return_requests for select
  using (borrower_id = auth.uid() or public.is_staff_or_admin());

-- exchange_listings: non-removed listings readable publicly; active members create/update own; staff/admin can moderate
drop policy if exists "ex_listings_select" on public.exchange_listings;
create policy "ex_listings_select"
  on public.exchange_listings for select
  using (status <> 'removed' or owner_id = auth.uid() or public.is_staff_or_admin());

drop policy if exists "ex_listings_insert_member" on public.exchange_listings;
create policy "ex_listings_insert_member"
  on public.exchange_listings for insert
  with check (
    public.is_active_member()
    and owner_id = auth.uid()
    and status = 'available'
  );

drop policy if exists "ex_listings_update_owner_or_staff" on public.exchange_listings;
create policy "ex_listings_update_owner_or_staff"
  on public.exchange_listings for update
  using (owner_id = auth.uid() or public.is_staff_or_admin())
  with check (owner_id = auth.uid() or public.is_staff_or_admin());

-- exchange_requests: participants & staff/admin can select; active members can insert if not owner
drop policy if exists "ex_requests_select" on public.exchange_requests;
create policy "ex_requests_select"
  on public.exchange_requests for select
  using (
    requester_id = auth.uid()
    or owner_id = auth.uid()
    or public.is_staff_or_admin()
  );

drop policy if exists "ex_requests_insert_member" on public.exchange_requests;
create policy "ex_requests_insert_member"
  on public.exchange_requests for insert
  with check (
    public.is_active_member()
    and requester_id = auth.uid()
    and owner_id <> auth.uid()
    and status = 'pending'
  );

-- notifications: recipient only
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  using (recipient_id = auth.uid());

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

-- activity_logs: actor sees own, staff/admin see all; active members can log their own actions
drop policy if exists "activity_select" on public.activity_logs;
create policy "activity_select"
  on public.activity_logs for select
  using (actor_id = auth.uid() or public.is_staff_or_admin());

drop policy if exists "activity_insert_own" on public.activity_logs;
create policy "activity_insert_own"
  on public.activity_logs for insert
  with check (public.is_active_member() and actor_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 4. TRANSACTIONAL WORKFLOW RPC FUNCTIONS
-- ----------------------------------------------------------------------------

-- Check whether any admin exists yet (safe for Auth first-run setup UI)
create or replace function public.has_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where role = 'admin');
$$;

-- Public aggregate metrics for landing page
create or replace function public.get_public_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'totalBooks', (select count(*) from public.books),
    'totalCopies', (select coalesce(sum(total_copies), 0) from public.books),
    'availableCopies', (select coalesce(sum(available_copies), 0) from public.books),
    'totalMembers', (select count(*) from public.profiles where is_active = true),
    'activeBorrows', (select count(*) from public.borrow_requests where status in ('approved', 'return_requested')),
    'completedExchanges', (select count(*) from public.exchange_requests where status = 'completed'),
    'approvedDonations', (select count(*) from public.donations where status = 'approved'),
    'availableExchangeListings', (select count(*) from public.exchange_listings where status = 'available')
  );
$$;

-- Submit donation + create notification & activity log
create or replace function public.submit_donation(
  p_title text,
  p_author text,
  p_isbn text,
  p_category text,
  p_description text,
  p_condition text,
  p_cover_image text,
  p_copies integer,
  p_pickup_preference text default 'Drop off at Central Library Desk'
)
returns public.donations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_donation public.donations;
begin
  if v_user_id is null or not public.is_active_member() then
    raise exception 'Authentication required for active members.';
  end if;

  insert into public.donations (
    donor_id, title, author, isbn, category, description, condition, cover_image, copies, pickup_preference, status
  ) values (
    v_user_id,
    trim(p_title),
    trim(p_author),
    trim(p_isbn),
    trim(p_category),
    trim(p_description),
    coalesce(nullif(trim(p_condition), ''), 'Good'),
    coalesce(trim(p_cover_image), ''),
    greatest(1, least(coalesce(p_copies, 1), 50)),
    coalesce(nullif(trim(p_pickup_preference), ''), 'Drop off at Central Library Desk'),
    'pending'
  ) returning * into v_donation;

  insert into public.notifications (recipient_id, type, title, message, link, related_id)
  values (
    v_user_id,
    'donation',
    'Donation Submitted',
    'Your donation of "' || v_donation.title || '" (' || v_donation.copies || case when v_donation.copies = 1 then ' copy' else ' copies' end || ') is awaiting library review.',
    '/donate',
    v_donation.id::text
  );

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary)
  values (
    v_user_id,
    'donation_submitted',
    'donation',
    v_donation.id::text,
    'Submitted donation for "' || v_donation.title || '" by ' || v_donation.author
  );

  return v_donation;
end;
$$;

-- Staff/Admin reviews donation & adds/increments catalogue book atomically
create or replace function public.review_donation(
  p_donation_id uuid,
  p_decision text,
  p_review_notes text default ''
)
returns public.donations
language plpgsql
security definer
set search_path = public
as $$
declare
  v_staff_id uuid := auth.uid();
  v_donation public.donations;
  v_book public.books;
begin
  if not public.is_staff_or_admin() then
    raise exception 'Staff or Admin permissions required.';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected.';
  end if;

  select * into v_donation from public.donations where id = p_donation_id for update;
  if not found then
    raise exception 'Donation record not found.';
  end if;
  if v_donation.status <> 'pending' then
    raise exception 'This donation has already been %.', v_donation.status;
  end if;

  if p_decision = 'approved' then
    select * into v_book from public.books where isbn = v_donation.isbn limit 1 for update;
    if found then
      update public.books
      set total_copies = total_copies + v_donation.copies,
          available_copies = available_copies + v_donation.copies,
          cover_image = case when cover_image = '' and v_donation.cover_image <> '' then v_donation.cover_image else cover_image end
      where id = v_book.id
      returning * into v_book;
    else
      insert into public.books (
        title, author, isbn, category, description, condition, cover_image,
        total_copies, available_copies, donated_by, added_by, shelf_location
      ) values (
        v_donation.title, v_donation.author, v_donation.isbn, v_donation.category,
        v_donation.description, v_donation.condition, v_donation.cover_image,
        v_donation.copies, v_donation.copies, v_donation.donor_id, v_staff_id, 'Community Donations Shelf'
      ) returning * into v_book;
    end if;
  end if;

  update public.donations
  set status = p_decision,
      review_notes = coalesce(trim(p_review_notes), ''),
      reviewed_by = v_staff_id,
      reviewed_at = now(),
      approved_book_id = case when p_decision = 'approved' then v_book.id else null end
  where id = p_donation_id
  returning * into v_donation;

  insert into public.notifications (recipient_id, type, title, message, link, related_id)
  values (
    v_donation.donor_id,
    'donation',
    case when p_decision = 'approved' then 'Book Donation Approved' else 'Book Donation Declined' end,
    case
      when p_decision = 'approved' then 'Your donation of "' || v_donation.title || '" has been approved and added to the BookBridge catalogue.'
      else 'Your donation of "' || v_donation.title || '" was declined.' || case when coalesce(trim(p_review_notes), '') <> '' then ' Note: ' || trim(p_review_notes) else '' end
    end,
    case when p_decision = 'approved' and v_donation.approved_book_id is not null then '/books/' || v_donation.approved_book_id::text else '/donate' end,
    v_donation.id::text
  );

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary)
  values (
    v_staff_id,
    'donation_' || p_decision,
    'donation',
    v_donation.id::text,
    case when p_decision = 'approved' then 'Approved' else 'Rejected' end || ' donation "' || v_donation.title || '"'
  );

  return v_donation;
end;
$$;

-- Member requests to borrow a book
create or replace function public.create_borrow_request(
  p_book_id uuid,
  p_request_notes text default ''
)
returns public.borrow_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_book public.books;
  v_existing public.borrow_requests;
  v_borrow public.borrow_requests;
begin
  if v_user_id is null or not public.is_active_member() then
    raise exception 'Authentication required for active members.';
  end if;

  select * into v_book from public.books where id = p_book_id;
  if not found then
    raise exception 'Book not found in catalogue.';
  end if;
  if v_book.available_copies < 1 then
    raise exception 'No copies of this book are currently available for borrowing.';
  end if;

  select * into v_existing from public.borrow_requests
  where book_id = p_book_id and borrower_id = v_user_id and status in ('pending', 'approved', 'return_requested')
  limit 1;
  if found then
    raise exception 'You already have an active borrow record (%) for this book.', replace(v_existing.status, '_', ' ');
  end if;

  insert into public.borrow_requests (book_id, borrower_id, request_notes, status)
  values (p_book_id, v_user_id, coalesce(trim(p_request_notes), ''), 'pending')
  returning * into v_borrow;

  insert into public.notifications (recipient_id, type, title, message, link, related_id)
  values (
    v_user_id,
    'borrow',
    'Borrow Request Submitted',
    'Your request to borrow "' || v_book.title || '" is pending staff approval.',
    '/borrowings',
    v_borrow.id::text
  );

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary)
  values (
    v_user_id,
    'borrow_requested',
    'borrow',
    v_borrow.id::text,
    'Requested to borrow "' || v_book.title || '"'
  );

  return v_borrow;
end;
$$;

-- Staff/Admin approves or rejects borrow request atomically
create or replace function public.review_borrow_request(
  p_borrow_id uuid,
  p_decision text,
  p_staff_notes text default '',
  p_loan_days integer default 14
)
returns public.borrow_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_staff_id uuid := auth.uid();
  v_borrow public.borrow_requests;
  v_book public.books;
  v_due timestamptz;
  v_days integer := greatest(1, least(coalesce(p_loan_days, 14), 60));
begin
  if not public.is_staff_or_admin() then
    raise exception 'Staff or Admin permissions required.';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected.';
  end if;

  select * into v_borrow from public.borrow_requests where id = p_borrow_id for update;
  if not found then
    raise exception 'Borrow request not found.';
  end if;
  if v_borrow.status <> 'pending' then
    raise exception 'Borrow request is already %.', v_borrow.status;
  end if;

  select * into v_book from public.books where id = v_borrow.book_id for update;
  if not found then
    raise exception 'Associated book not found.';
  end if;

  if p_decision = 'approved' then
    if v_book.available_copies < 1 then
      raise exception 'No available copies remain to approve this borrow request.';
    end if;

    update public.books set available_copies = available_copies - 1 where id = v_book.id;
    v_due := now() + make_interval(days => v_days);

    update public.borrow_requests
    set status = 'approved',
        borrowed_at = now(),
        due_date = v_due,
        staff_notes = coalesce(trim(p_staff_notes), ''),
        approved_by = v_staff_id
    where id = p_borrow_id
    returning * into v_borrow;
  else
    update public.borrow_requests
    set status = 'rejected',
        staff_notes = coalesce(trim(p_staff_notes), ''),
        approved_by = v_staff_id
    where id = p_borrow_id
    returning * into v_borrow;
  end if;

  insert into public.notifications (recipient_id, type, title, message, link, related_id)
  values (
    v_borrow.borrower_id,
    'borrow',
    case when p_decision = 'approved' then 'Borrow Request Approved' else 'Borrow Request Declined' end,
    case
      when p_decision = 'approved' then 'Your borrow request for "' || v_book.title || '" is approved. Due date: ' || to_char(v_borrow.due_date, 'Mon DD, YYYY') || '.'
      else 'Your borrow request for "' || v_book.title || '" was declined.' || case when coalesce(trim(p_staff_notes), '') <> '' then ' Note: ' || trim(p_staff_notes) else '' end
    end,
    '/borrowings',
    v_borrow.id::text
  );

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary)
  values (
    v_staff_id,
    'borrow_' || p_decision,
    'borrow',
    v_borrow.id::text,
    case when p_decision = 'approved' then 'Approved' else 'Rejected' end || ' borrow request for "' || v_book.title || '"'
  );

  return v_borrow;
end;
$$;

-- Member initiates return request
create or replace function public.request_book_return(
  p_borrow_id uuid,
  p_condition_on_return text default 'Good',
  p_notes text default ''
)
returns public.return_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_borrow public.borrow_requests;
  v_book public.books;
  v_ret public.return_requests;
begin
  if v_user_id is null or not public.is_active_member() then
    raise exception 'Authentication required for active members.';
  end if;

  select * into v_borrow from public.borrow_requests where id = p_borrow_id for update;
  if not found then
    raise exception 'Borrow record not found.';
  end if;
  if v_borrow.borrower_id <> v_user_id then
    raise exception 'You can only submit a return request for your own borrowed book.';
  end if;
  if v_borrow.status <> 'approved' then
    raise exception 'Cannot request return when borrow status is %.', v_borrow.status;
  end if;

  if exists (select 1 from public.return_requests where borrow_request_id = p_borrow_id) then
    raise exception 'A return request has already been submitted for this loan.';
  end if;

  select * into v_book from public.books where id = v_borrow.book_id;

  insert into public.return_requests (
    borrow_request_id, book_id, borrower_id, condition_on_return, notes, status
  ) values (
    p_borrow_id,
    v_borrow.book_id,
    v_user_id,
    case when p_condition_on_return in ('New', 'Like New', 'Good', 'Fair', 'Damaged') then p_condition_on_return else 'Good' end,
    coalesce(trim(p_notes), ''),
    'pending'
  ) returning * into v_ret;

  update public.borrow_requests set status = 'return_requested' where id = p_borrow_id;

  insert into public.notifications (recipient_id, type, title, message, link, related_id)
  values (
    v_user_id,
    'return',
    'Return Request Submitted',
    'Your return request for "' || coalesce(v_book.title, 'Book') || '" has been logged and awaits library desk confirmation.',
    '/borrowings',
    v_ret.id::text
  );

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary)
  values (
    v_user_id,
    'return_requested',
    'return',
    v_ret.id::text,
    'Initiated return for "' || coalesce(v_book.title, 'Book') || '"'
  );

  return v_ret;
end;
$$;

-- Staff/Admin confirms or rejects a return request
create or replace function public.confirm_book_return(
  p_return_id uuid,
  p_decision text default 'confirmed',
  p_staff_notes text default ''
)
returns public.return_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_staff_id uuid := auth.uid();
  v_ret public.return_requests;
  v_borrow public.borrow_requests;
  v_book public.books;
begin
  if not public.is_staff_or_admin() then
    raise exception 'Staff or Admin permissions required.';
  end if;

  if p_decision not in ('confirmed', 'rejected') then
    raise exception 'Decision must be confirmed or rejected.';
  end if;

  select * into v_ret from public.return_requests where id = p_return_id for update;
  if not found then
    raise exception 'Return request not found.';
  end if;
  if v_ret.status <> 'pending' then
    raise exception 'Return request is already %.', v_ret.status;
  end if;

  select * into v_borrow from public.borrow_requests where id = v_ret.borrow_request_id for update;
  select * into v_book from public.books where id = v_ret.book_id for update;

  if p_decision = 'confirmed' then
    update public.return_requests
    set status = 'confirmed',
        confirmed_at = now(),
        confirmed_by = v_staff_id,
        staff_notes = coalesce(trim(p_staff_notes), '')
    where id = p_return_id
    returning * into v_ret;

    update public.borrow_requests
    set status = 'returned',
        returned_at = now()
    where id = v_borrow.id;

    if found and v_book.id is not null then
      update public.books
      set available_copies = least(total_copies, available_copies + 1)
      where id = v_book.id;
    end if;
  else
    update public.return_requests
    set status = 'rejected',
        staff_notes = coalesce(trim(p_staff_notes), '')
    where id = p_return_id
    returning * into v_ret;

    update public.borrow_requests set status = 'approved' where id = v_borrow.id;
  end if;

  insert into public.notifications (recipient_id, type, title, message, link, related_id)
  values (
    v_ret.borrower_id,
    'return',
    case when p_decision = 'confirmed' then 'Book Return Confirmed' else 'Return Request Needs Attention' end,
    case
      when p_decision = 'confirmed' then 'Your return of "' || coalesce(v_book.title, 'Book') || '" has been confirmed. Thank you for keeping books in circulation!'
      else 'Your return request for "' || coalesce(v_book.title, 'Book') || '" could not be confirmed yet.' || case when coalesce(trim(p_staff_notes), '') <> '' then ' Note: ' || trim(p_staff_notes) else '' end
    end,
    '/borrowings',
    v_ret.id::text
  );

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary)
  values (
    v_staff_id,
    'return_' || p_decision,
    'return',
    v_ret.id::text,
    case when p_decision = 'confirmed' then 'Confirmed' else 'Rejected' end || ' return of "' || coalesce(v_book.title, 'Book') || '"'
  );

  return v_ret;
end;
$$;

-- Member proposes an exchange request
create or replace function public.create_exchange_request(
  p_listing_id uuid,
  p_proposed_book_title text,
  p_proposed_author text,
  p_proposed_isbn text default '',
  p_proposed_condition text default 'Good',
  p_proposed_notes text default ''
)
returns public.exchange_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_listing public.exchange_listings;
  v_req public.exchange_requests;
  v_sender_name text;
begin
  if v_user_id is null or not public.is_active_member() then
    raise exception 'Authentication required for active members.';
  end if;

  select name into v_sender_name from public.profiles where id = v_user_id;
  select * into v_listing from public.exchange_listings where id = p_listing_id;
  if not found or v_listing.status <> 'available' then
    raise exception 'This exchange listing is no longer available.';
  end if;
  if v_listing.owner_id = v_user_id then
    raise exception 'You cannot send an exchange request to your own listing.';
  end if;

  if exists (
    select 1 from public.exchange_requests
    where listing_id = p_listing_id and requester_id = v_user_id and status in ('pending', 'accepted')
  ) then
    raise exception 'You already have an active request on this exchange listing.';
  end if;

  insert into public.exchange_requests (
    listing_id, requester_id, owner_id, proposed_book_title, proposed_author,
    proposed_isbn, proposed_condition, proposed_notes, status
  ) values (
    p_listing_id,
    v_user_id,
    v_listing.owner_id,
    trim(p_proposed_book_title),
    trim(p_proposed_author),
    coalesce(trim(p_proposed_isbn), ''),
    case when p_proposed_condition in ('New', 'Like New', 'Good', 'Fair') then p_proposed_condition else 'Good' end,
    coalesce(trim(p_proposed_notes), ''),
    'pending'
  ) returning * into v_req;

  insert into public.notifications (recipient_id, type, title, message, link, related_id)
  values (
    v_listing.owner_id,
    'exchange',
    'New Book Exchange Offer',
    coalesce(v_sender_name, 'A member') || ' offered "' || v_req.proposed_book_title || '" in exchange for "' || v_listing.offered_book_title || '".',
    '/exchange',
    v_req.id::text
  );

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary)
  values (
    v_user_id,
    'exchange_requested',
    'exchange',
    v_req.id::text,
    'Proposed swapping "' || v_req.proposed_book_title || '" for "' || v_listing.offered_book_title || '"'
  );

  return v_req;
end;
$$;

-- Owner or participant responds to exchange request (accepted / rejected / completed)
create or replace function public.respond_exchange_request(
  p_request_id uuid,
  p_action text
)
returns public.exchange_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_req public.exchange_requests;
  v_listing public.exchange_listings;
  v_is_staff boolean := public.is_staff_or_admin();
begin
  if v_user_id is null or not public.is_active_member() then
    raise exception 'Authentication required.';
  end if;

  if p_action not in ('accepted', 'rejected', 'completed') then
    raise exception 'Action must be accepted, rejected, or completed.';
  end if;

  select * into v_req from public.exchange_requests where id = p_request_id for update;
  if not found then
    raise exception 'Exchange request not found.';
  end if;

  select * into v_listing from public.exchange_listings where id = v_req.listing_id for update;
  if not found then
    raise exception 'Associated exchange listing not found.';
  end if;

  if p_action in ('accepted', 'rejected') then
    if v_req.owner_id <> v_user_id and not v_is_staff then
      raise exception 'Only the listing owner can accept or reject this offer.';
    end if;
    if v_req.status <> 'pending' then
      raise exception 'Exchange request is already %.', v_req.status;
    end if;
    if p_action = 'accepted' and v_listing.status <> 'available' then
      raise exception 'This listing is no longer available for acceptance.';
    end if;

    update public.exchange_requests
    set status = p_action, responded_at = now()
    where id = p_request_id
    returning * into v_req;

    if p_action = 'accepted' then
      update public.exchange_listings set status = 'pending_swap' where id = v_listing.id;
      update public.exchange_requests
      set status = 'rejected', responded_at = now()
      where listing_id = v_listing.id and id <> v_req.id and status = 'pending';
    end if;

    insert into public.notifications (recipient_id, type, title, message, link, related_id)
    values (
      v_req.requester_id,
      'exchange',
      case when p_action = 'accepted' then 'Exchange Offer Accepted' else 'Exchange Offer Declined' end,
      case
        when p_action = 'accepted' then 'Your offer of "' || v_req.proposed_book_title || '" for "' || v_listing.offered_book_title || '" was accepted! Coordinate handover at ' || v_listing.location || '.'
        else 'Your offer of "' || v_req.proposed_book_title || '" for "' || v_listing.offered_book_title || '" was declined.'
      end,
      '/exchange',
      v_req.id::text
    );

    insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary)
    values (
      v_user_id,
      'exchange_' || p_action,
      'exchange',
      v_req.id::text,
      case when p_action = 'accepted' then 'Accepted' else 'Rejected' end || ' swap offer for "' || v_listing.offered_book_title || '"'
    );

    return v_req;
  end if;

  -- Complete exchange
  if v_req.owner_id <> v_user_id and v_req.requester_id <> v_user_id and not v_is_staff then
    raise exception 'You are not a participant in this exchange.';
  end if;
  if v_req.status <> 'accepted' then
    raise exception 'Only accepted exchange offers can be marked as completed.';
  end if;

  update public.exchange_requests
  set status = 'completed', completed_at = now()
  where id = p_request_id
  returning * into v_req;

  update public.exchange_listings set status = 'completed' where id = v_listing.id;

  insert into public.notifications (recipient_id, type, title, message, link, related_id)
  values
    (v_req.owner_id, 'exchange', 'Book Exchange Completed', 'The exchange of "' || v_listing.offered_book_title || '" for "' || v_req.proposed_book_title || '" has been marked completed.', '/exchange', v_req.id::text),
    (v_req.requester_id, 'exchange', 'Book Exchange Completed', 'Your swap for "' || v_listing.offered_book_title || '" is now completed. Happy reading!', '/exchange', v_req.id::text);

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, summary)
  values (
    v_user_id,
    'exchange_completed',
    'exchange',
    v_req.id::text,
    'Completed exchange: "' || v_listing.offered_book_title || '" <-> "' || v_req.proposed_book_title || '"'
  );

  return v_req;
end;
$$;

-- Sync due-date reminder notifications for authenticated user
create or replace function public.sync_due_date_notifications()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_rec record;
  v_is_overdue boolean;
  v_due_str text;
begin
  if v_user_id is null then
    return;
  end if;

  for v_rec in
    select br.id, br.due_date, b.title as book_title
    from public.borrow_requests br
    join public.books b on b.id = br.book_id
    where br.borrower_id = v_user_id
      and br.status = 'approved'
      and br.due_reminder_sent = false
      and br.due_date <= now() + interval '48 hours'
  loop
    v_is_overdue := v_rec.due_date < now();
    v_due_str := to_char(v_rec.due_date, 'Mon DD, YYYY');

    insert into public.notifications (recipient_id, type, title, message, link, related_id)
    values (
      v_user_id,
      'due_date',
      case when v_is_overdue then 'Book Return Overdue' else 'Upcoming Book Due Date' end,
      case
        when v_is_overdue then '"' || v_rec.book_title || '" was due on ' || v_due_str || '. Please submit a return request promptly.'
        else '"' || v_rec.book_title || '" is due for return on ' || v_due_str || '.'
      end,
      '/borrowings',
      v_rec.id::text
    );

    update public.borrow_requests set due_reminder_sent = true where id = v_rec.id;
  end loop;
end;
$$;

-- Populate 5 curated starter books (Staff/Admin only)
create or replace function public.populate_starter_books()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_staff_id uuid := auth.uid();
  v_inserted integer := 0;
  v_rowcount integer := 0;
begin
  if not public.is_staff_or_admin() then
    raise exception 'Staff or Admin permissions required.';
  end if;

  insert into public.books (title, author, isbn, category, description, condition, publisher, publication_year, cover_image, total_copies, available_copies, shelf_location, is_featured, added_by)
  select 'Orbital Harmonies: The Physics of the Celestial Spheres', 'Elias J. Thorne', '978-0-19-884210-4', 'Science & Astronomy',
         'An accessible yet rigorous exploration of planetary motion, gravitational resonance, and modern observational astrophysics tailored for university students and curious community readers.',
         'Like New', 'Oxford Science Press', '2021', '/assets/stitch/stitch_img_2.png', 3, 3, 'Science Wing · Rack A2', true, v_staff_id
  where not exists (select 1 from public.books where isbn = '978-0-19-884210-4');
  get diagnostics v_rowcount = row_count;
  v_inserted := v_inserted + v_rowcount;

  insert into public.books (title, author, isbn, category, description, condition, publisher, publication_year, cover_image, total_copies, available_copies, shelf_location, is_featured, added_by)
  select 'Botanica Naturalis: An Illustrated Guide to Global Flora', 'A. J. Harrison', '978-0-500-29541-0', 'Natural History & Ecology',
         'Comprehensive botanical field manual documenting regional ecosystems, vascular plant taxonomy, and urban conservation practices with archival plates.',
         'Good', 'Thames & Hudson', '2019', '/src/assets/images/cover_botanical_ecology_1797997135890.jpg', 2, 2, 'Ecology Alcove · Rack B4', true, v_staff_id
  where not exists (select 1 from public.books where isbn = '978-0-500-29541-0');
  get diagnostics v_rowcount = row_count;
  v_inserted := v_inserted + v_rowcount;

  insert into public.books (title, author, isbn, category, description, condition, publisher, publication_year, cover_image, total_copies, available_copies, shelf_location, is_featured, added_by)
  select 'The Design of Everyday Things', 'Don Norman', '978-0-465-05065-9', 'Architecture & Design',
         'A foundational guide to human-centered design, affordances, and intuitive everyday objects for students, designers, and engineers.',
         'Like New', 'Basic Books', '2013', '/assets/stitch/stitch_img_3.png', 2, 2, 'Design Studio · Rack C1', true, v_staff_id
  where not exists (select 1 from public.books where isbn = '978-0-465-05065-9');
  get diagnostics v_rowcount = row_count;
  v_inserted := v_inserted + v_rowcount;

  insert into public.books (title, author, isbn, category, description, condition, publisher, publication_year, cover_image, total_copies, available_copies, shelf_location, is_featured, added_by)
  select 'The River Beyond', 'Maelis Vance', '978-0-37-460281-9', 'Literature & Fiction',
         'Set in a riverside town linked by an old stone footbridge, this literary novel follows three generations of teachers, archivists, and readers preserving a local lending library.',
         'Like New', 'Farrar Straus', '2022', '/src/assets/images/cover_world_literature_1797997136195.jpg', 4, 4, 'Fiction Hall · Rack D3', true, v_staff_id
  where not exists (select 1 from public.books where isbn = '978-0-37-460281-9');
  get diagnostics v_rowcount = row_count;
  v_inserted := v_inserted + v_rowcount;

  insert into public.books (title, author, isbn, category, description, condition, publisher, publication_year, cover_image, total_copies, available_copies, shelf_location, is_featured, added_by)
  select 'Algorithms & Networks: Principles and Practices', 'Alexander J. Wong, Sarah L. Chen & Benjamin K. Davis', '978-0-26-204630-5', 'Computer Science',
         'Second edition textbook covering graph traversal, distributed consensus, complexity analysis, and practical data structures with worked engineering exercises.',
         'Good', 'MIT Press', '2023', '/src/assets/images/cover_computer_algorithms_1797997135584.jpg', 5, 5, 'STEM Study · Rack E1', true, v_staff_id
  where not exists (select 1 from public.books where isbn = '978-0-26-204630-5');
  get diagnostics v_rowcount = row_count;
  v_inserted := v_inserted + v_rowcount;

  if v_inserted > 0 then
    insert into public.activity_logs (actor_id, action, entity_type, summary)
    values (v_staff_id, 'starter_catalogue_populated', 'system', 'Populated ' || v_inserted || ' curated books into the library catalogue');
  end if;

  return v_inserted;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. SCHEMA, TABLE & RPC GRANTS (Required alongside RLS on newer Supabase DBs)
-- ----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

-- Anonymous (public browsing): catalogue, safe public profiles, open exchange board
grant select on public.books to anon;
grant select on public.public_profiles to anon;
grant select on public.exchange_listings to anon;

-- Authenticated members (row- and role-level access enforced by RLS policies above)
grant select, update on public.profiles to authenticated;
grant select on public.public_profiles to authenticated;
grant select, insert, update, delete on public.books to authenticated;
grant select, insert on public.donations to authenticated;
grant select, insert on public.borrow_requests to authenticated;
grant select on public.return_requests to authenticated;
grant select, insert, update on public.exchange_listings to authenticated;
grant select, insert on public.exchange_requests to authenticated;
grant select, update on public.notifications to authenticated;
grant select, insert on public.activity_logs to authenticated;

-- RPC execution permissions
grant execute on function public.has_admin_user() to anon, authenticated;
grant execute on function public.get_public_stats() to anon, authenticated;
grant execute on function public.submit_donation(text, text, text, text, text, text, text, integer, text) to authenticated;
grant execute on function public.review_donation(uuid, text, text) to authenticated;
grant execute on function public.create_borrow_request(uuid, text) to authenticated;
grant execute on function public.review_borrow_request(uuid, text, text, integer) to authenticated;
grant execute on function public.request_book_return(uuid, text, text) to authenticated;
grant execute on function public.confirm_book_return(uuid, text, text) to authenticated;
grant execute on function public.create_exchange_request(uuid, text, text, text, text, text) to authenticated;
grant execute on function public.respond_exchange_request(uuid, text) to authenticated;
grant execute on function public.sync_due_date_notifications() to authenticated;
grant execute on function public.populate_starter_books() to authenticated;

notify pgrst, 'reload schema';

