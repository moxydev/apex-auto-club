-- =====================================================================
-- APEX AUTO CLUB — initial database schema
-- Run in Supabase: SQL Editor → paste → Run   (or `supabase db push`)
-- All money is stored in pence (integer). All times are timestamptz (UTC).
-- Row Level Security is ON for every table: the database itself enforces
-- who can read and write what, not just the website.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- PROFILES & ROLES
-- roles: customer < support (read-only staff) < manager < owner
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  first_name text,
  last_name text,
  phone text,
  date_of_birth date,
  address_line1 text,
  address_line2 text,
  city text,
  postcode text,
  region text check (region in ('england','wales','scotland','northern_ireland','other')),
  marketing_consent boolean not null default false,
  marketing_consent_at timestamptz,
  role text not null default 'customer' check (role in ('customer','support','manager','owner')),
  referral_code text unique default upper(substr(encode(extensions.gen_random_bytes(6),'hex'),1,8)),
  referred_by text,
  is_blocked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.app_role() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'anon');
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select public.app_role() in ('support','manager','owner');
$$;

create or replace function public.can_manage() returns boolean
language sql stable security definer set search_path = public as $$
  select public.app_role() in ('manager','owner');
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select public.app_role() = 'owner';
$$;

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, first_name, last_name, date_of_birth, region,
                               marketing_consent, marketing_consent_at, referred_by)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'first_name',
    new.raw_user_meta_data->>'last_name',
    nullif(new.raw_user_meta_data->>'date_of_birth','')::date,
    nullif(new.raw_user_meta_data->>'region',''),
    coalesce((new.raw_user_meta_data->>'marketing_consent')::boolean, false),
    case when coalesce((new.raw_user_meta_data->>'marketing_consent')::boolean, false) then now() end,
    nullif(new.raw_user_meta_data->>'referred_by','')
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Customers may not change their own role or blocked status.
create or replace function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role) and not public.is_owner() and coalesce(auth.role(),'') <> 'service_role' and current_user not in ('postgres','supabase_admin') then
    raise exception 'Only an owner can change roles';
  end if;
  if (new.is_blocked is distinct from old.is_blocked) and not public.can_manage() and coalesce(auth.role(),'') <> 'service_role' and current_user not in ('postgres','supabase_admin') then
    raise exception 'Not permitted';
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------------------------------------------------------------------
-- SITE SETTINGS (single row) — legal & commercial switches
-- ---------------------------------------------------------------------
create table public.site_settings (
  id int primary key default 1 check (id = 1),
  -- 'paid_with_free_route' = prize draw with a free entry route
  -- 'skill_based'          = genuine skill/knowledge prize competition
  -- 'free_only'            = free entries only, no payment taken
  entry_model text not null default 'paid_with_free_route'
    check (entry_model in ('paid_with_free_route','skill_based','free_only')),
  paid_entries_enabled boolean not null default false,
  live_payments_approved boolean not null default false,
  legal_review_confirmed_at timestamptz,
  legal_review_reference text,
  wrong_answer_policy text not null default 'entry_ineligible'
    check (wrong_answer_policy in ('entry_ineligible','block_purchase')),
  allowed_regions text[] not null default array['england','wales'],
  min_age int not null default 18,
  company_name text default 'APEX AUTO CLUB LTD (demo — replace)',
  company_number text default '00000000 (demo — replace)',
  registered_address text default 'Registered address to be confirmed',
  contact_email text default 'hello@example.co.uk',
  contact_phone text,
  free_entry_postal_address text default 'Free entry postal address to be confirmed',
  promo_banner_enabled boolean not null default true,
  promo_banner_text text default 'DEMONSTRATION SITE — competitions shown are examples and are not open for entry.',
  promo_banner_link text default '/how-it-works',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
insert into public.site_settings (id) values (1);

-- ---------------------------------------------------------------------
-- COMPETITIONS
-- ---------------------------------------------------------------------
create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  make text not null,
  model text not null,
  year int not null check (year between 1900 and 2100),
  specs jsonb not null default '[]'::jsonb,           -- [{label, value}]
  description text not null default '',
  prize_value_pence int not null check (prize_value_pence >= 0),
  cash_alternative_pence int check (cash_alternative_pence >= 0),
  entry_price_pence int not null default 0 check (entry_price_pence >= 0),
  max_entries int not null check (max_entries > 0),
  max_entries_per_person int not null default 100 check (max_entries_per_person > 0),
  entries_sold int not null default 0 check (entries_sold >= 0),
  opens_at timestamptz not null default now(),
  closes_at timestamptz not null,
  status text not null default 'draft'
    check (status in ('draft','scheduled','live','sold_out','closed','drawn','cancelled')),
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  question text,
  answer_options text[],
  draw_method_summary text default 'Winner selection method to be confirmed and published before the competition closes.',
  accent text default '#C9A45C',
  body_style text not null default 'coupe' check (body_style in ('coupe','hatch','saloon','suv','supercar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint entries_within_max check (entries_sold <= max_entries)
);
create index competitions_status_idx on public.competitions(status, closes_at);

-- Correct answers are kept in a staff-only table so they never reach browsers.
create table public.competition_answers (
  competition_id uuid primary key references public.competitions(id) on delete cascade,
  correct_index int not null check (correct_index >= 0)
);

create table public.competition_images (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  url text not null,
  alt text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index competition_images_comp_idx on public.competition_images(competition_id, sort_order);

-- ---------------------------------------------------------------------
-- DISCOUNTS
-- ---------------------------------------------------------------------
create table public.discount_codes (
  code text primary key check (code = upper(code)),
  description text,
  percent_off int check (percent_off between 1 and 100),
  amount_off_pence int check (amount_off_pence > 0),
  max_redemptions int,
  redemptions int not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check ((percent_off is null) <> (amount_off_pence is null))
);

-- ---------------------------------------------------------------------
-- ORDERS, ENTRIES, REFUNDS
-- ---------------------------------------------------------------------
create sequence public.order_number_seq start 100001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('APX-' || nextval('public.order_number_seq')),
  user_id uuid not null references public.profiles(id),
  email text not null,
  billing jsonb not null default '{}'::jsonb,
  status text not null default 'pending'
    check (status in ('pending','paid','failed','cancelled','refunded','partially_refunded','needs_attention')),
  subtotal_pence int not null,
  discount_pence int not null default 0,
  total_pence int not null,
  discount_code text references public.discount_codes(code),
  referral_code text,
  terms_accepted_at timestamptz not null,
  stripe_session_id text unique,
  stripe_payment_intent text,
  is_test boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index orders_user_idx on public.orders(user_id, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  competition_id uuid not null references public.competitions(id),
  quantity int not null check (quantity > 0),
  unit_price_pence int not null,
  answer_index int,
  answer_correct boolean
);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id),
  order_id uuid references public.orders(id),
  user_id uuid references public.profiles(id),
  entry_number int not null,
  source text not null default 'paid' check (source in ('paid','free_postal','free_online')),
  is_eligible boolean not null default true,
  ineligible_reason text,
  created_at timestamptz not null default now(),
  unique (competition_id, entry_number)
);
create index entries_user_idx on public.entries(user_id);
create index entries_order_idx on public.entries(order_id);

create table public.free_entries (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id),
  user_id uuid references auth.users(id),
  full_name text not null,
  email text not null,
  postal_address text not null,
  received_at timestamptz not null default now(),
  answer_correct boolean,
  entry_id uuid references public.entries(id),
  recorded_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id),
  amount_pence int not null check (amount_pence > 0),
  reason text not null,
  stripe_refund_id text,
  void_entries boolean not null default true,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- WINNER SELECTION (manual, audited — no automatic selection)
-- ---------------------------------------------------------------------
create table public.draws (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null unique references public.competitions(id),
  status text not null default 'pending'
    check (status in ('pending','closure_confirmed','eligibility_verified','method_recorded','winner_recorded','published')),
  closure_confirmed_at timestamptz,
  total_entries int,
  eligible_entries int,
  eligibility_notes text,
  eligibility_verified_at timestamptz,
  method text,
  method_details text,
  independent_observer text,
  draw_scheduled_at timestamptz,
  drawn_at timestamptz,
  winning_entry_number int,
  winning_entry_id uuid references public.entries(id),
  evidence_url text,
  live_stream_url text,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.draw_audit_log (
  id bigserial primary key,
  draw_id uuid not null references public.draws(id),
  competition_id uuid not null references public.competitions(id),
  action text not null,
  details jsonb not null default '{}'::jsonb,
  actor_id uuid references auth.users(id),
  actor_email text,
  created_at timestamptz not null default now()
);

-- The audit log is append-only: no-one, including staff, can edit or delete rows.
create or replace function public.prevent_audit_change() returns trigger
language plpgsql set search_path = public as $$ begin raise exception 'Audit log is append-only'; end $$;
create trigger draw_audit_no_update before update or delete on public.draw_audit_log
  for each row execute function public.prevent_audit_change();

create table public.winners (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid references public.competitions(id),
  draw_id uuid references public.draws(id),
  entry_id uuid references public.entries(id),
  user_id uuid references auth.users(id),
  first_name text not null,
  location text,
  prize_title text not null,
  draw_date date,
  consent_given boolean not null default false,
  consent_recorded_at timestamptz,
  photo_url text,
  video_url text,
  story text,
  is_demo boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  constraint publish_needs_consent check (not published or consent_given or is_demo)
);

-- Testimonials are only shown when verified as genuine AND consented.
create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text,
  quote text not null,
  rating int check (rating between 1 and 5),
  verified boolean not null default false,
  consent_given boolean not null default false,
  published boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  constraint testimonial_publish check (not published or (verified and consent_given) or is_demo)
);

-- ---------------------------------------------------------------------
-- MARKETING & CONTACT
-- ---------------------------------------------------------------------
create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  consent_text text not null,
  source text,
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);

create table public.saved_baskets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  reminder_sent_at timestamptz
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.admin_audit_log (
  id bigserial primary key,
  actor_id uuid references auth.users(id),
  action text not null,
  entity text,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ENTRY ALLOCATION — called by the Stripe webhook (service role) after
-- server-side payment verification. Idempotent and race-safe.
-- ---------------------------------------------------------------------
create or replace function public.allocate_entries(p_order_id uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_comp public.competitions%rowtype;
  v_policy text;
  v_start int;
  v_count int := 0;
  v_existing int;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;

  select count(*) into v_existing from public.entries where order_id = p_order_id;
  if v_existing > 0 then return v_existing; end if;  -- already allocated

  select wrong_answer_policy into v_policy from public.site_settings where id = 1;

  for v_item in select * from public.order_items where order_id = p_order_id loop
    select * into v_comp from public.competitions where id = v_item.competition_id for update;
    if v_comp.entries_sold + v_item.quantity > v_comp.max_entries then
      raise exception 'Competition % does not have enough entries remaining', v_comp.slug;
    end if;
    v_start := v_comp.entries_sold + 1;
    insert into public.entries (competition_id, order_id, user_id, entry_number, source, is_eligible, ineligible_reason)
    select v_comp.id, p_order_id, v_order.user_id, g, 'paid',
           coalesce(v_item.answer_correct, true),
           case when v_item.answer_correct = false then 'Incorrect answer to qualifying question' end
    from generate_series(v_start, v_start + v_item.quantity - 1) g;

    update public.competitions
      set entries_sold = entries_sold + v_item.quantity,
          status = case when entries_sold + v_item.quantity >= max_entries then 'sold_out' else status end,
          updated_at = now()
      where id = v_comp.id;
    v_count := v_count + v_item.quantity;
  end loop;

  if v_order.discount_code is not null then
    update public.discount_codes set redemptions = redemptions + 1 where code = v_order.discount_code;
  end if;
  return v_count;
end $$;
revoke execute on function public.allocate_entries(uuid) from public, anon, authenticated;
grant execute on function public.allocate_entries(uuid) to service_role;

-- Free (postal / online free route) entries — staff only.
create or replace function public.record_free_entry(
  p_competition_id uuid, p_full_name text, p_email text, p_postal_address text,
  p_answer_correct boolean, p_user_id uuid default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_comp public.competitions%rowtype; v_entry uuid; v_free uuid;
begin
  if not public.can_manage() then raise exception 'Not permitted'; end if;
  select * into v_comp from public.competitions where id = p_competition_id for update;
  -- One free postal entry per person per competition (matched by email, or by linked account).
  if exists (
    select 1 from public.free_entries f
    where f.competition_id = p_competition_id
      and (lower(f.email) = lower(trim(p_email)) or (p_user_id is not null and f.user_id = p_user_id))
  ) then
    raise exception 'This person has already used their 1 free postal entry for this competition';
  end if;
  if v_comp.entries_sold + 1 > v_comp.max_entries then raise exception 'Competition full'; end if;
  insert into public.entries (competition_id, user_id, entry_number, source, is_eligible, ineligible_reason)
  values (v_comp.id, p_user_id, v_comp.entries_sold + 1, 'free_postal',
          coalesce(p_answer_correct, true),
          case when p_answer_correct = false then 'Incorrect answer to qualifying question' end)
  returning id into v_entry;
  update public.competitions set entries_sold = entries_sold + 1,
    status = case when entries_sold + 1 >= max_entries then 'sold_out' else status end
    where id = v_comp.id;
  insert into public.free_entries (competition_id, user_id, full_name, email, postal_address, answer_correct, entry_id, recorded_by)
  values (v_comp.id, p_user_id, p_full_name, lower(trim(p_email)), p_postal_address, p_answer_correct, v_entry, auth.uid())
  returning id into v_free;
  return v_entry;
end $$;

-- Void entries when an order is refunded (keeps numbers, marks ineligible).
create or replace function public.void_order_entries(p_order_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.can_manage() and auth.role() <> 'service_role' then raise exception 'Not permitted'; end if;
  update public.entries set is_eligible = false, ineligible_reason = p_reason where order_id = p_order_id;
end $$;

-- Per-person entry count (used to enforce max entries per person).
create or replace function public.my_entry_count(p_competition_id uuid)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from public.entries where competition_id = p_competition_id and user_id = auth.uid();
$$;

-- ---------------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.competitions enable row level security;
alter table public.competition_answers enable row level security;
alter table public.competition_images enable row level security;
alter table public.discount_codes enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.entries enable row level security;
alter table public.free_entries enable row level security;
alter table public.refunds enable row level security;
alter table public.draws enable row level security;
alter table public.draw_audit_log enable row level security;
alter table public.winners enable row level security;
alter table public.testimonials enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.saved_baskets enable row level security;
alter table public.contact_messages enable row level security;
alter table public.admin_audit_log enable row level security;

-- profiles
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy "own profile update" on public.profiles for update using (id = auth.uid() or public.can_manage());

-- settings
create policy "settings public read" on public.site_settings for select using (true);
create policy "settings owner write" on public.site_settings for update using (public.is_owner());

-- competitions
create policy "competitions public read" on public.competitions for select
  using (status <> 'draft' or public.is_staff());
create policy "competitions manage insert" on public.competitions for insert with check (public.can_manage());
create policy "competitions manage update" on public.competitions for update using (public.can_manage());
create policy "competitions manage delete" on public.competitions for delete using (public.is_owner());

create policy "answers staff" on public.competition_answers for all using (public.can_manage()) with check (public.can_manage());

create policy "images public read" on public.competition_images for select using (true);
create policy "images manage" on public.competition_images for all using (public.can_manage()) with check (public.can_manage());

-- discounts (validated server-side via service role)
create policy "discounts staff" on public.discount_codes for all using (public.can_manage()) with check (public.can_manage());

-- orders & items & entries
create policy "orders own read" on public.orders for select using (user_id = auth.uid() or public.is_staff());
create policy "orders manage update" on public.orders for update using (public.can_manage());
create policy "items own read" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff())));
create policy "entries own read" on public.entries for select using (user_id = auth.uid() or public.is_staff());
create policy "free entries staff" on public.free_entries for select using (public.is_staff());
create policy "refunds staff read" on public.refunds for select using (public.is_staff());
create policy "refunds manage insert" on public.refunds for insert with check (public.can_manage());

-- draws: published draws and their audit trail are public for transparency
create policy "draws public read" on public.draws for select using (status = 'published' or public.is_staff());
create policy "draws manage insert" on public.draws for insert with check (public.can_manage());
create policy "draws manage update" on public.draws for update using (public.can_manage());
create policy "audit staff read" on public.draw_audit_log for select using (public.is_staff());

-- Public view of the audit trail for published draws: step names and times only
-- (no staff emails or internal details).
create or replace function public.public_draw_log()
returns table (draw_id uuid, action text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select l.draw_id, l.action, l.created_at
  from public.draw_audit_log l join public.draws d on d.id = l.draw_id
  where d.status = 'published' and l.action <> 'note_added'
  order by l.created_at;
$$;
grant execute on function public.public_draw_log() to anon, authenticated;
create policy "audit manage insert" on public.draw_audit_log for insert with check (public.can_manage());

-- winners & testimonials
create policy "winners public read" on public.winners for select using (published or public.is_staff());
create policy "winners manage" on public.winners for all using (public.can_manage()) with check (public.can_manage());
create policy "testimonials public read" on public.testimonials for select using (published or public.is_staff());
create policy "testimonials manage" on public.testimonials for all using (public.can_manage()) with check (public.can_manage());

-- marketing / contact (inserts go through validated API routes using the service role)
create policy "newsletter staff read" on public.newsletter_subscribers for select using (public.is_staff());
create policy "basket own" on public.saved_baskets for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "contact staff read" on public.contact_messages for select using (public.is_staff());
create policy "contact staff update" on public.contact_messages for update using (public.is_staff());
create policy "admin audit staff read" on public.admin_audit_log for select using (public.is_staff());
create policy "admin audit staff insert" on public.admin_audit_log for insert with check (public.is_staff());

-- ---------------------------------------------------------------------
-- STORAGE — public bucket for vehicle & winner photos (staff upload only).
-- Public buckets serve files by URL without a SELECT policy, so listing is not exposed.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('media', 'media', true)
  on conflict (id) do nothing;
create policy "media staff write" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.can_manage());
create policy "media staff delete" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.can_manage());

-- ---------------------------------------------------------------------
-- FUNCTION GRANTS
-- ---------------------------------------------------------------------
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protect_profile_fields() from public, anon, authenticated;
revoke execute on function public.my_entry_count(uuid) from public, anon;
revoke execute on function public.record_free_entry(uuid,text,text,text,boolean,uuid) from public, anon;
revoke execute on function public.void_order_entries(uuid,text) from public, anon;
-- app_role/is_staff/can_manage/is_owner stay executable because RLS policies call them;
-- they only reveal the caller's own role. public_draw_log is intentionally public.

create index if not exists order_items_order_idx on public.order_items(order_id);
create index if not exists order_items_comp_idx on public.order_items(competition_id);
create index if not exists refunds_order_idx on public.refunds(order_id);
create index if not exists draw_audit_draw_idx on public.draw_audit_log(draw_id);

create index if not exists free_entries_comp_email_idx on public.free_entries (competition_id, lower(email));
