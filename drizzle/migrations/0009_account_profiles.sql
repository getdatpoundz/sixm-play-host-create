create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_format check (
    display_name is null
    or (char_length(display_name) between 3 and 20 and (display_name collate "C") ~ '^[A-Za-z0-9_-]+$')
  ),
  constraint profiles_avatar_path_owner check (
    avatar_path is null
    or (char_length(avatar_path) <= 120 and left(avatar_path, 37) = user_id::text || '/')
  )
);

create unique index profiles_display_name_key on public.profiles (lower(display_name));

grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;

alter table public.profiles enable row level security;

create policy "Signed-in accounts read profiles"
  on public.profiles for select to authenticated
  using (true);

create policy "Accounts upload their own profile picture"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Signed-in accounts read profile pictures"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars');