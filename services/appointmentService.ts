import { supabase } from './supabase';
import { Appointment } from '@/types/appointment';
import { jsDayToDbDay } from '@/utils/dateTime';

export interface AppointmentRow {
  id: string;
  property_id: string;
  buyer_id: string;
  seller_id: string;
  scheduled_date: string;
  scheduled_time: string;
  notes: string | null;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  created_at: string;
}

export interface SellerAvailabilityRow {
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

const APPOINTMENT_COLUMNS =
  'id, property_id, buyer_id, seller_id, scheduled_date, scheduled_time, notes, status, created_at';

export async function getAppointments(userId: string, role: 'buyer' | 'seller'): Promise<AppointmentRow[]> {
  const column = role === 'buyer' ? 'buyer_id' : 'seller_id';
  const { data, error } = await supabase
    .from('appointments')
    .select(APPOINTMENT_COLUMNS)
    .eq(column, userId)
    .order('scheduled_date', { ascending: true })
    .order('scheduled_time', { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as AppointmentRow[];
}

export async function createAppointment(appointment: Partial<Appointment>): Promise<Appointment> {
  const { data, error } = await supabase
    .from('appointments')
    .insert(appointment)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as Appointment;
}

export async function updateAppointment(id: string, updates: Partial<Appointment>): Promise<Appointment> {
  const { data, error } = await supabase
    .from('appointments')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as Appointment;
}

export async function cancelAppointment(id: string): Promise<void> {
  const { error } = await supabase
    .from('appointments')
    .update({ status: 'cancelled' })
    .eq('id', id);
  if (error) {
    throw error;
  }
}

export async function saveSellerAvailability(
  sellerId: string,
  availableDays: number[]
): Promise<void> {
  // Replace existing availability for this seller
  const { error: delErr } = await supabase
    .from('seller_availability')
    .delete()
    .eq('seller_id', sellerId);
  if (delErr) throw delErr;

  if (availableDays.length === 0) return;

  const rows = availableDays.map((day) => ({
    seller_id: sellerId,
    day_of_week: jsDayToDbDay(day),
    start_time: '09:00',
    end_time: '17:00',
    is_available: true,
  }));

  const { error: insErr } = await supabase.from('seller_availability').insert(rows);
  if (insErr) throw insErr;
}

export async function getSellerAvailability(sellerId: string): Promise<SellerAvailabilityRow[]> {
  const { data, error } = await supabase
    .from('seller_availability')
    .select('day_of_week, start_time, end_time, is_available')
    .eq('seller_id', sellerId)
    .order('day_of_week', { ascending: true });

  if (error) throw error;
  return (data ?? []) as SellerAvailabilityRow[];
}

export async function getUpcomingAppointments(userId: string): Promise<AppointmentRow[]> {
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from('appointments')
    .select(APPOINTMENT_COLUMNS)
    .eq('buyer_id', userId)
    .gte('scheduled_date', today)
    .order('scheduled_date', { ascending: true })
    .order('scheduled_time', { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []) as AppointmentRow[];
}

export async function getBookedSlots(sellerId: string, date: string): Promise<string[]> {
  const { data, error } = await supabase.rpc('get_booked_slots', {
    p_seller_id: sellerId,
    p_date: date,
  });

  if (error) throw error;

  const rows = (data ?? []) as (string | { scheduled_time: string })[];
  return rows.map((row) =>
    String(typeof row === 'string' ? row : row.scheduled_time).slice(0, 5)
  );
}

export async function getPropertyTitles(propertyIds: string[]): Promise<Record<string, string>> {
  if (propertyIds.length === 0) return {};

  const { data, error } = await supabase
    .from('properties')
    .select('id, title')
    .in('id', propertyIds);

  if (error) throw error;

  const map: Record<string, string> = {};
  for (const row of (data ?? []) as { id: string; title: string }[]) {
    map[row.id] = row.title;
  }
  return map;
}
