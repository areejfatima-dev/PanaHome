import { supabase } from './supabase';

export interface AdminStats {
  properties: number;
  profiles: number;
  pendingProperties: number;
  openComplaints: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  const [properties, profiles, pendingProperties, openComplaints] = await Promise.all([
    supabase.from('properties').select('id', { count: 'exact', head: true }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('properties').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('complaints').select('id', { count: 'exact', head: true }).eq('status', 'open'),
  ]);

  const error = properties.error || profiles.error || pendingProperties.error || openComplaints.error;
  if (error) {
    throw error;
  }

  return {
    properties: properties.count ?? 0,
    profiles: profiles.count ?? 0,
    pendingProperties: pendingProperties.count ?? 0,
    openComplaints: openComplaints.count ?? 0,
  };
}
