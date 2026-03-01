-- 1. Create PROFILES table (Public User Data)
create table public.profiles (
  id uuid references auth.users not null primary key,
  email text,
  full_name text,
  role text check (role in ('ADMIN', 'MANAGER', 'VIEWER')) default 'VIEWER',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Enable RLS on profiles
alter table public.profiles enable row level security;

-- 3. Policy: Everyone can read profiles
create policy "Profiles are viewable by everyone" 
on public.profiles for select 
using ( true );

-- 4. Policy: Users can insert their own profile
create policy "Users can insert their own profile" 
on public.profiles for insert 
with check ( auth.uid() = id );

-- 5. Policy: Users can update own profile
create policy "Users can update own profile" 
on public.profiles for update 
using ( auth.uid() = id );

-- 6. Create TRANSACTIONS table
create table public.transactions (
  id uuid default gen_random_uuid() primary key,
  amount numeric not null,
  currency text not null check (currency in ('CUP', 'USD')),
  type text not null check (type in ('INCOME', 'EXPENSE')),
  note text,
  date timestamp with time zone not null,
  account_id text default 'cash',
  created_by uuid references public.profiles(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 7. Enable RLS on transactions
alter table public.transactions enable row level security;

-- 8. Policy: VIEWERS, MANAGERS and ADMINS can SEE all transactions
create policy "Enable read access for all users"
on public.transactions for select
using ( true );

-- 9. Policy: ADMINS and MANAGERS can INSERT/UPDATE/DELETE
create policy "Enable write access for ADMIN and MANAGER"
on public.transactions for all
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
    and profiles.role in ('ADMIN', 'MANAGER')
  )
);

-- 10. Auto-create profile trigger (Optional but very helpful)
-- This automatically makes a profile when a user signs up via Auth
create or replace function public.handle_new_user() 
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', 'VIEWER'); -- Default to VIEWER
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
