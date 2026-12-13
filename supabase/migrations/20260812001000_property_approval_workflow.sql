-- Property approval workflow: allow 'rejected' status, store rejection_reason, and stop sellers approving their own listings

alter table public.properties
    drop constraint if exists properties_status_check;

alter table public.properties
    add constraint properties_status_check
    check (status in ('available', 'pending', 'sold', 'rejected'));

alter table public.properties
    add column if not exists rejection_reason text;

-- SECURITY DEFINER helper so the policy can read the current status without RLS recursion
create or replace function public.property_current_status(p_id uuid)
returns text
language sql
security definer
set search_path = public
stable
as $$
    select status from public.properties where id = p_id;
$$;

drop policy if exists "properties_update_own" on public.properties;
create policy "properties_update_own" on public.properties
    for update
    to authenticated
    using (auth.uid() = seller_id)
    with check (
        auth.uid() = seller_id
        and (
            status in ('pending', 'sold')
            or status = public.property_current_status(id)
        )
    );

drop policy if exists "properties_insert_own" on public.properties;
create policy "properties_insert_own" on public.properties
    for insert
    to authenticated
    with check (
        auth.uid() = seller_id
        and (select role from public.profiles where id = auth.uid()) = 'seller'
        and status = 'pending'
    );
