-- Run this in the Supabase SQL Editor after enabling Email/Password auth.
-- Create the first auth user in Supabase Auth, then replace the email at
-- the bottom of this file and run the final UPDATE to make that account a superuser.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('superuser', 'user');
  end if;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role public.user_role not null default 'user',
  created_at timestamptz not null default now()
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  amount numeric(12, 2) not null,
  is_delivery boolean not null default false,
  payment_method text not null,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

alter table public.sales
  add column if not exists is_delivery boolean not null default false;

alter table public.sales
  add column if not exists payment_method text;

alter table public.sales
  add column if not exists created_by uuid references auth.users(id) on delete set null default auth.uid();

alter table public.sales
  alter column payment_method set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'sales_amount_check'
  ) then
    alter table public.sales
      add constraint sales_amount_check check (amount > 0);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'sales_payment_method_check'
  ) then
    alter table public.sales
      add constraint sales_payment_method_check check (
        (
          is_delivery = false
          and payment_method in (
            'Efectivo',
            'Tarjeta Débito',
            'Tarjeta Crédito',
            'Transferencia'
          )
        )
        or
        (
          is_delivery = true
          and payment_method in (
            'Efectivo',
            'Transferencia',
            'Después con cierre de App'
          )
        )
      );
  end if;
end $$;

create index if not exists sales_created_at_idx
on public.sales (created_at);

create index if not exists sales_created_by_idx
on public.sales (created_by);

create or replace function public.is_superuser(user_id uuid default auth.uid())
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = user_id
      and role = 'superuser'
  );
$$;

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    new.email,
    coalesce((new.raw_app_meta_data ->> 'role')::public.user_role, 'user')
  )
  on conflict (id) do update
  set
    email = excluded.email,
    role = excluded.role;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;

create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function public.handle_new_user_profile();

alter table public.profiles enable row level security;
alter table public.sales enable row level security;

drop policy if exists "Allow sales inserts" on public.sales;
drop policy if exists "Allow sales reads" on public.sales;
drop policy if exists "Authenticated users can read sales" on public.sales;
drop policy if exists "Authenticated users can insert sales" on public.sales;
drop policy if exists "Users can read their own profile" on public.profiles;
drop policy if exists "Superusers can read all profiles" on public.profiles;

create policy "Authenticated users can read sales"
on public.sales
for select
to authenticated
using (auth.uid() is not null);

create policy "Authenticated users can insert sales"
on public.sales
for insert
to authenticated
with check (auth.uid() is not null and created_by = auth.uid());

create policy "Users can read their own profile"
on public.profiles
for select
to authenticated
using (id = auth.uid());

create policy "Superusers can read all profiles"
on public.profiles
for select
to authenticated
using (public.is_superuser());

-- After creating your first user in Authentication > Users, uncomment this
-- and replace the email to grant the admin role:
--
-- update public.profiles
-- set role = 'superuser'
-- where email = 'owner@example.com';
