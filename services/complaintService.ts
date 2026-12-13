import { supabase } from './supabase';
import { Complaint } from '@/types/appointment';

export interface ComplaintRow {
  id: string;
  reported_by: string;
  property_id: string | null;
  reported_user: string | null;
  reason: string;
  description: string | null;
  status: 'open' | 'in_progress' | 'resolved' | 'rejected';
  created_at: string;
  property: { title: string } | null;
}

export async function getComplaints(userId?: string): Promise<ComplaintRow[]> {
  let query = supabase
    .from('complaints')
    .select(
      'id, reported_by, property_id, reported_user, reason, description, status, created_at, property:properties(title)'
    )
    .order('created_at', { ascending: false });
  if (userId) {
    query = query.eq('reported_by', userId);
  }
  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return (data ?? []) as unknown as ComplaintRow[];
}

export async function createComplaint(complaint: Partial<Complaint>): Promise<Complaint> {
  const { data, error } = await supabase
    .from('complaints')
    .insert(complaint)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as Complaint;
}

export async function updateComplaintStatus(id: string, status: string): Promise<void> {
  const { error } = await supabase
    .from('complaints')
    .update({ status })
    .eq('id', id);
  if (error) {
    throw error;
  }
}