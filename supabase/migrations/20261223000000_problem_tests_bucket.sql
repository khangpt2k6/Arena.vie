-- The test cases of every practice problem, one JSON file per version.
--
-- Public, so the site reads them by plain URL with no sign in, the same way
-- they shipped inside the build before. There is no policy on storage.objects
-- for this bucket, so nobody can list, add, change or delete a file through
-- the API. Only the project owner's CLI writes, with
-- scripts/problem_tests.py push.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('problem-tests', 'problem-tests', true, 5242880, array['application/json'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
