import { supabase } from './supabase';

export interface ProfileRow {
  id: string;
  full_name: string;
  role: 'buyer' | 'seller' | 'admin';
  phone: string | null;
  is_suspended: boolean;
  created_at: string;
}

export async function getProfiles(role?: 'buyer' | 'seller' | 'admin'): Promise<ProfileRow[]> {
  let query = supabase
    .from('profiles')
    .select('id, full_name, role, phone, is_suspended, created_at')
    .order('created_at', { ascending: false });

  if (role) {
    query = query.eq('role', role);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return (data ?? []) as ProfileRow[];
}

export async function setUserSuspended(id: string, suspended: boolean): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ is_suspended: suspended })
    .eq('id', id);

  if (error) {
    throw error;
  }
}
