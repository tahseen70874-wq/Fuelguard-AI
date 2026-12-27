-- FuelGuard AI — Complete Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Run this SQL in your Supabase project's SQL Editor before enabling live persistence.
-- After creating your own user account via Sign Up, promote ONLY your trusted admin user
-- directly inside the SQL Editor:
--   update public.profiles
--      set effective_role = 'super_admin', approval_status = 'active'
--    where email = 'your-admin@email.com';

-- 1. User Profiles & Role Approval Guardrails
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text default '',
  requested_role text not null check (requested_role in ('owner', 'manager', 'employee', 'customer')),
  effective_role text not null default 'customer' check (effective_role in ('super_admin', 'owner', 'manager', 'employee', 'customer')),
  approval_status text not null default 'active' check (approval_status in ('active', 'pending_approval')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Prevent non-super-admins from self-escalating roles or approving themselves
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and effective_role = 'super_admin'
      and approval_status = 'active'
  );
$$;

create or replace function public.is_approved_manager_or_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and effective_role in ('super_admin', 'owner', 'manager')
      and approval_status = 'active'
  );
$$;

create or replace function public.enforce_profile_role_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_super_admin() then
    new.effective_role := old.effective_role;
    new.approval_status := old.approval_status;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_enforce_profile_role_guard on public.profiles;
create trigger trg_enforce_profile_role_guard
  before update on public.profiles
  for each row execute function public.enforce_profile_role_guard();

-- Auto-create profile row safely on Auth signup (never grants elevated role directly)
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  req_role text := coalesce(new.raw_user_meta_data ->> 'requested_role', 'customer');
begin
  if req_role not in ('owner', 'manager', 'employee', 'customer') then
    req_role := 'customer';
  end if;

  insert into public.profiles (id, email, full_name, phone, requested_role, effective_role, approval_status)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    req_role,
    'customer',
    case when req_role = 'customer' then 'active' else 'pending_approval' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 2. Operational Module Tables (all 10 AI Solutions modules)
create table if not exists public.fuel_loss_logs (
  id uuid primary key default gen_random_uuid(),
  log_date date not null,
  tank_name text not null,
  fuel_grade text not null check (fuel_grade in ('Petrol', 'Diesel')),
  opening_stock_l numeric not null check (opening_stock_l >= 0),
  deliveries_l numeric not null default 0 check (deliveries_l >= 0),
  sales_l numeric not null default 0 check (sales_l >= 0),
  actual_closing_l numeric not null check (actual_closing_l >= 0),
  notes text default '',
  created_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.inventory_readings (
  id uuid primary key default gen_random_uuid(),
  tank_id text not null,
  tank_name text default '',
  fuel_grade text not null check (fuel_grade in ('Petrol', 'Diesel')),
  current_liters numeric not null check (current_liters >= 0),
  capacity_liters numeric not null check (capacity_liters > 0),
  reorder_level_liters numeric not null check (reorder_level_liters >= 0),
  daily_avg_sales_liters numeric not null check (daily_avg_sales_liters >= 0),
  last_delivery_date date default current_date,
  created_by uuid default auth.uid() references auth.users(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.daily_sales_history (
  id uuid primary key default gen_random_uuid(),
  sale_date date not null unique,
  petrol_liters numeric not null default 0 check (petrol_liters >= 0),
  diesel_liters numeric not null default 0 check (diesel_liters >= 0),
  revenue_pkr numeric not null default 0 check (revenue_pkr >= 0),
  expenses_pkr numeric not null default 0 check (expenses_pkr >= 0),
  shift_count integer not null default 3 check (shift_count >= 0),
  created_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.shift_records (
  id uuid primary key default gen_random_uuid(),
  shift_date date not null,
  employee_name text not null,
  role_title text not null,
  shift_window text not null,
  attendance text not null check (attendance in ('Present', 'Late', 'Absent')),
  fuel_sales_l numeric not null default 0 check (fuel_sales_l >= 0),
  cash_collected_pkr numeric not null default 0 check (cash_collected_pkr >= 0),
  created_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.cash_reconciliations (
  id uuid primary key default gen_random_uuid(),
  record_date date not null,
  shift_label text not null,
  cashier_name text not null,
  recorded_sales_pkr numeric not null check (recorded_sales_pkr >= 0),
  card_fleet_pkr numeric not null default 0 check (card_fleet_pkr >= 0),
  cash_received_pkr numeric not null check (cash_received_pkr >= 0),
  notes text default '',
  created_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.queue_observations (
  id uuid primary key default gen_random_uuid(),
  observed_at timestamptz not null default now(),
  hour_label text not null,
  avg_wait_minutes numeric not null check (avg_wait_minutes > 0),
  vehicles_per_hour integer not null check (vehicles_per_hour >= 0),
  active_lanes integer not null check (active_lanes > 0),
  created_by uuid default auth.uid() references auth.users(id)
);

create table if not exists public.maintenance_records (
  id uuid primary key default gen_random_uuid(),
  equipment_name text not null,
  equipment_type text not null,
  last_service_date date not null,
  next_due_date date not null,
  technician text not null,
  service_notes text default '',
  created_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.fuel_quality_reports (
  id uuid primary key default gen_random_uuid(),
  test_date date not null,
  tank_name text not null,
  fuel_grade text not null check (fuel_grade in ('Petrol', 'Diesel')),
  lab_name text not null,
  density_kg_m3 numeric not null,
  water_ppm numeric not null default 0 check (water_ppm >= 0),
  rating_value numeric not null,
  flash_point_c numeric not null,
  clarity text not null check (clarity in ('Clear', 'Hazy', 'Sediment')),
  inspector_notes text default '',
  created_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.safety_inspections (
  id uuid primary key default gen_random_uuid(),
  inspection_date date not null,
  item_name text not null,
  category text not null,
  status text not null check (status in ('Pass', 'Attention', 'Fail')),
  inspector_name text not null,
  notes text default '',
  created_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.fire_extinguishers (
  id uuid primary key default gen_random_uuid(),
  unit_code text not null,
  location text not null,
  extinguisher_type text not null,
  last_checked_date date not null,
  expiry_date date not null,
  created_by uuid default auth.uid() references auth.users(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  phone_number text not null,
  note text default '',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 3. Enable Row Level Security (RLS) on every table
alter table public.profiles enable row level security;
alter table public.fuel_loss_logs enable row level security;
alter table public.inventory_readings enable row level security;
alter table public.daily_sales_history enable row level security;
alter table public.shift_records enable row level security;
alter table public.cash_reconciliations enable row level security;
alter table public.queue_observations enable row level security;
alter table public.maintenance_records enable row level security;
alter table public.fuel_quality_reports enable row level security;
alter table public.safety_inspections enable row level security;
alter table public.fire_extinguishers enable row level security;
alter table public.emergency_contacts enable row level security;

-- Profiles RLS: users read/update only their own row; super admins manage all
drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin on public.profiles
  for select using (id = auth.uid() or public.is_super_admin());

drop policy if exists profiles_update_own_or_admin on public.profiles;
create policy profiles_update_own_or_admin on public.profiles
  for update using (id = auth.uid() or public.is_super_admin())
  with check (id = auth.uid() or public.is_super_admin());

-- Operational Tables RLS: only approved Owner / Manager / Super Admin accounts
do $$
declare
  tbl text;
  ops_tables text[] := array[
    'fuel_loss_logs',
    'inventory_readings',
    'daily_sales_history',
    'shift_records',
    'cash_reconciliations',
    'queue_observations',
    'maintenance_records',
    'fuel_quality_reports',
    'safety_inspections',
    'fire_extinguishers',
    'emergency_contacts'
  ];
begin
  foreach tbl in array ops_tables loop
    execute format('drop policy if exists %I_select on public.%I', tbl, tbl);
    execute format('drop policy if exists %I_insert on public.%I', tbl, tbl);
    execute format('drop policy if exists %I_update on public.%I', tbl, tbl);
    execute format('drop policy if exists %I_delete on public.%I', tbl, tbl);

    execute format(
      'create policy %I_select on public.%I for select using (public.is_approved_manager_or_owner())',
      tbl, tbl
    );
    execute format(
      'create policy %I_insert on public.%I for insert with check (public.is_approved_manager_or_owner())',
      tbl, tbl
    );
    execute format(
      'create policy %I_update on public.%I for update using (public.is_approved_manager_or_owner()) with check (public.is_approved_manager_or_owner())',
      tbl, tbl
    );
    execute format(
      'create policy %I_delete on public.%I for delete using (public.is_super_admin())',
      tbl, tbl
    );
  end loop;
end
$$;
