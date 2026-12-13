-- Storage policies for the property-photos bucket; folder [1] is the property id (compared as text).

-- INSERT: authenticated sellers may upload into their own property folders
drop policy if exists "property_photos_insert_own" on storage.objects;
create policy "property_photos_insert_own" on storage.objects
    for insert
    to authenticated
    with check (
        bucket_id = 'property-photos'
        and exists (
            select 1 from public.properties p
            where p.id::text = (storage.foldername(name))[1]
              and p.seller_id = auth.uid()
        )
    );

-- UPDATE: authenticated sellers may update files in their own property folders
drop policy if exists "property_photos_update_own" on storage.objects;
create policy "property_photos_update_own" on storage.objects
    for update
    to authenticated
    using (
        bucket_id = 'property-photos'
        and exists (
            select 1 from public.properties p
            where p.id::text = (storage.foldername(name))[1]
              and p.seller_id = auth.uid()
        )
    )
    with check (
        bucket_id = 'property-photos'
        and exists (
            select 1 from public.properties p
            where p.id::text = (storage.foldername(name))[1]
              and p.seller_id = auth.uid()
        )
    );

-- DELETE: authenticated sellers may delete files in their own property folders
drop policy if exists "property_photos_delete_own" on storage.objects;
create policy "property_photos_delete_own" on storage.objects
    for delete
    to authenticated
    using (
        bucket_id = 'property-photos'
        and exists (
            select 1 from public.properties p
            where p.id::text = (storage.foldername(name))[1]
              and p.seller_id = auth.uid()
        )
    );

-- DELETE: admins may delete any property photo
drop policy if exists "property_photos_delete_admin" on storage.objects;
create policy "property_photos_delete_admin" on storage.objects
    for delete
    to authenticated
    using (
        bucket_id = 'property-photos'
        and public.is_admin()
    );

-- SELECT: anyone may read photos of available properties
drop policy if exists "property_photos_select_available" on storage.objects;
create policy "property_photos_select_available" on storage.objects
    for select
    to anon, authenticated
    using (
        bucket_id = 'property-photos'
        and exists (
            select 1 from public.properties p
            where p.id::text = (storage.foldername(name))[1]
              and p.status = 'available'
        )
    );

-- SELECT: authenticated sellers may read their own property photos regardless of status
drop policy if exists "property_photos_select_own" on storage.objects;
create policy "property_photos_select_own" on storage.objects
    for select
    to authenticated
    using (
        bucket_id = 'property-photos'
        and exists (
            select 1 from public.properties p
            where p.id::text = (storage.foldername(name))[1]
              and p.seller_id = auth.uid()
        )
    );

-- SELECT: admins may read any property photo
drop policy if exists "property_photos_select_admin" on storage.objects;
create policy "property_photos_select_admin" on storage.objects
    for select
    to authenticated
    using (
        bucket_id = 'property-photos'
        and public.is_admin()
    );
