alter table public.tester_releases drop constraint tester_releases_signature_check;
alter table public.tester_releases add constraint tester_releases_signature_check
  check (pg_catalog.char_length(signature) = 512 and (signature collate "C") ~ '^[A-Za-z0-9+/]+$');