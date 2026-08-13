-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. Create PROFILES Table (Business Owner Settings)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  company_name text default 'Mi Negocio'::text,
  tax_id text default ''::text,
  logo_url text default ''::text,
  payment_details jsonb default '{}'::jsonb, -- Stores bank accounts, CBU, alias, crypto wallets
  is_admin boolean default false, -- Rol administrador
  email text -- Email de acceso registrado
);

-- Enable RLS for profiles
alter table public.profiles enable row level security;

create policy "Users and admins can view profiles." on public.profiles
  for select using (auth.uid() = id OR auth.jwt() ->> 'email' = 'mankerzwallet@gmail.com');

create policy "Users and admins can update profiles." on public.profiles
  for update using (auth.uid() = id OR auth.jwt() ->> 'email' = 'mankerzwallet@gmail.com');

create policy "Users and admins can insert profiles." on public.profiles
  for insert with check (auth.uid() = id OR auth.jwt() ->> 'email' = 'mankerzwallet@gmail.com');

-- 2. Create CLIENTS Table
create table if not exists public.clients (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  client_name text not null,
  project_name text not null,
  demo_url text,
  prod_url text,
  dev_price numeric default 0,
  abono_price numeric default 0,
  status text default 'active'::text check (status in ('active', 'warning', 'suspended', 'redirect')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for clients
alter table public.clients enable row level security;

create policy "Users and admins can perform actions on clients." on public.clients
  for all using (auth.uid() = user_id OR auth.jwt() ->> 'email' = 'mankerzwallet@gmail.com');

-- 3. Create INVOICES Table
create table if not exists public.invoices (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  client_id uuid references public.clients(id) on delete cascade,
  invoice_number text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  items jsonb default '[]'::jsonb not null, -- Stores concepts (description, price, quantity)
  total numeric default 0 not null,
  status text default 'draft'::text check (status in ('draft', 'sent', 'paid', 'cancelled')),
  details jsonb default '{}'::jsonb not null -- Stores financing, abono toggles, interest rates, etc.
);

-- Enable RLS for invoices
alter table public.invoices enable row level security;

create policy "Users and admins can perform actions on invoices." on public.invoices
  for all using (auth.uid() = user_id OR auth.jwt() ->> 'email' = 'mankerzwallet@gmail.com');

-- 4. Trigger to automatically create a profile when a new user signs up in Supabase Auth
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, company_name, tax_id, payment_details, is_admin, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'company_name', 'Mi Empresa'),
    '',
    '{"bankAccounts": [], "cryptoWallets": []}'::jsonb,
    (new.email = 'mankerzwallet@gmail.com'), -- Asigna admin automáticamente a este correo
    new.email
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger execution
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 5. Query manual para promover un usuario existente (si ya está registrado)
-- update public.profiles set is_admin = true where id in (select id from auth.users where email = 'mankerzwallet@gmail.com');

