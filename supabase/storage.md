# Supabase Storage — `proofs` Bucket Setup

## 1. Create the Bucket

In the Supabase Dashboard → **Storage** → **New Bucket**:

| Field | Value |
|---|---|
| Name | `proofs` |
| Public | ✅ Yes (allows public read of proof images) |

## 2. Storage Policies (Run in SQL Editor)

```sql
-- Allow authenticated users to upload their own proof files
create policy "proofs: authenticated upload"
  on storage.objects
  for insert
  with check (
    bucket_id = 'proofs'
    and auth.role() = 'authenticated'
  );

-- Allow public read of all proof files
create policy "proofs: public read"
  on storage.objects
  for select
  using (bucket_id = 'proofs');

-- Allow owner to delete their own proof files
create policy "proofs: owner delete"
  on storage.objects
  for delete
  using (
    bucket_id = 'proofs'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
```

## 3. File Path Convention

Upload files to the path: `{user_id}/{date}_{filename}`

Example: `abc123/2024-01-15_proof.jpg`

This ensures the owner-delete policy works by matching `auth.uid()` to the first folder segment.

## 4. Size Limit (Free Tier)

- Supabase free tier: **1 GB** total storage
- Enforce client-side image compression before upload (target < 500 KB per file)
- The `uploadProof` action enforces a 2 MB hard limit server-side
