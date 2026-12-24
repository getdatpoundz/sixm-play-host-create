drop policy "Signed-in accounts read profiles" on public.profiles;
create policy "Accounts read their own profile"
  on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));

drop policy "Signed-in accounts read profile pictures" on storage.objects;
create policy "Accounts read their own profile pictures"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);