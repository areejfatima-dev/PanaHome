-- Seller-scoped booked-slot RPC and a partial unique index that prevents double-booking.

create or replace function public.get_booked_slots(p_seller_id uuid, p_date date)
returns setof time
language sql
security definer
set search_path = public
as $$
    select a.scheduled_time
    from public.appointments a
    where a.seller_id = p_seller_id
      and a.scheduled_date = p_date
      and a.status in ('pending', 'confirmed');
$$;

grant execute on function public.get_booked_slots(uuid, date) to authenticated;

create unique index if not exists appointments_no_double_booking_idx
    on public.appointments (seller_id, scheduled_date, scheduled_time)
    where status in ('pending', 'confirmed');
