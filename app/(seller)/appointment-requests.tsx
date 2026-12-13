import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Link } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import {
  getAppointments,
  getPropertyTitles,
  updateAppointment,
  cancelAppointment,
  AppointmentRow,
} from '@/services/appointmentService';
import { useAuthStore } from '@/store/authStore';

const TABS = ['Pending', 'Confirmed', 'Cancelled'];

const TAB_STATUS: Record<string, AppointmentRow['status']> = {
  Pending: 'pending',
  Confirmed: 'confirmed',
  Cancelled: 'cancelled',
};

function formatDate(value: string) {
  const d = new Date(value);
  return isNaN(d.getTime()) ? value : d.toLocaleDateString();
}

function formatTime(value: string) {
  return value?.slice(0, 5) || '';
}

export default function AppointmentRequests() {
  const { user } = useAuthStore();
  const userId = user?.id;
  const [tab, setTab] = useState('Pending');
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    (async () => {
      try {
        const rows = await getAppointments(userId, 'seller');
        const ids = Array.from(new Set(rows.map((r) => r.property_id)));
        const titleMap = await getPropertyTitles(ids);
        if (!active) return;
        setAppointments(rows);
        setTitles(titleMap);
      } catch (e: any) {
        if (!active) return;
        setError(e?.message ?? 'Failed to load appointment requests.');
        setAppointments([]);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId]);

  async function refresh() {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      const rows = await getAppointments(userId, 'seller');
      const ids = Array.from(new Set(rows.map((r) => r.property_id)));
      const titleMap = await getPropertyTitles(ids);
      setAppointments(rows);
      setTitles(titleMap);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load appointment requests.');
      setAppointments([]);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleConfirm(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await updateAppointment(id, { status: 'confirmed' } as any);
      await refresh();
    } catch (e: any) {
      setError(e?.message ?? 'Failed to confirm appointment.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await cancelAppointment(id);
      await refresh();
    } catch (e: any) {
      setError(e?.message ?? 'Failed to cancel appointment.');
    } finally {
      setBusyId(null);
    }
  }

  const visible = appointments.filter((a) => a.status === TAB_STATUS[tab]);

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="px-5 pt-4">
          <View className="flex-row items-center gap-2">
            <Link href="/(seller)/dashboard" className="w-10 h-10 items-center justify-center">
              <MaterialIcons name="arrow-back" size={24} color="#03224d" />
            </Link>
            <View className="flex-1">
              <Text className="text-[22px] font-bold text-primary">Appointment Requests</Text>
              <Text className="text-on-surface-variant text-sm mt-0.5">Review and manage buyer visit requests.</Text>
            </View>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-5" contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
          {TABS.map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setTab(t)}
              className={`px-5 py-2.5 rounded-full ${tab === t ? 'bg-primary' : 'bg-white border border-surface-container'}`}
            >
              <Text className={`text-sm font-semibold ${tab === t ? 'text-on-primary' : 'text-on-surface-variant'}`}>{t}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {error ? (
          <View className="mx-5 mt-4 flex-row items-center gap-2 bg-error-container border border-error/40 rounded-[14px] px-4 py-3">
            <MaterialIcons name="error-outline" size={18} color="#ba1a1a" />
            <Text className="text-error text-sm flex-1">{error}</Text>
          </View>
        ) : null}

        {isLoading ? (
          <View className="items-center py-12">
            <ActivityIndicator size="large" color="#03224d" />
            <Text className="text-on-surface-variant text-sm mt-3">Loading requests…</Text>
          </View>
        ) : visible.length === 0 ? (
          <View className="mx-5 mt-5 bg-white rounded-[20px] shadow-sm border border-surface-container-low p-8 items-center">
            <MaterialIcons name="inbox" size={40} color="#747780" />
            <Text className="text-on-surface-variant text-sm mt-3">No requests</Text>
          </View>
        ) : (
          <View className="px-5 mt-5 gap-3">
            {visible.map((a) => {
              const status = a.status;
              const badge =
                status === 'confirmed'
                  ? 'bg-primary/10'
                  : status === 'cancelled'
                  ? 'bg-error/10'
                  : 'bg-secondary-container';
              const badgeText =
                status === 'confirmed'
                  ? 'text-primary'
                  : status === 'cancelled'
                  ? 'text-error'
                  : 'text-on-secondary-container';
              return (
                <View key={a.id} className="bg-white p-4 rounded-[20px] shadow-sm border border-surface-container-low">
                  <View className="flex-row justify-between items-start gap-3">
                    <View className="flex-1">
                      <Text className="text-[14px] font-bold text-primary">
                        {titles[a.property_id] || 'Property'}
                      </Text>
                      <Text className="text-on-surface-variant text-xs mt-1">
                        {formatDate(a.scheduled_date)} • {formatTime(a.scheduled_time)}
                      </Text>
                    </View>
                    <View className={`px-2.5 py-1 rounded-full ${badge}`}>
                      <Text className={`text-[10px] font-bold capitalize ${badgeText}`}>{status}</Text>
                    </View>
                  </View>

                  <Text className="text-on-surface-variant text-sm mt-3">
                    {a.notes || 'No notes'}
                  </Text>

                  {status === 'pending' ? (
                    <View className="flex-row gap-3 mt-4">
                      <TouchableOpacity
                        onPress={() => handleCancel(a.id)}
                        disabled={busyId === a.id}
                        className="flex-1 py-3 border-2 border-error/40 rounded-full items-center"
                      >
                        <Text className="text-error font-semibold">Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleConfirm(a.id)}
                        disabled={busyId === a.id}
                        className={`flex-1 py-3 rounded-full items-center ${busyId === a.id ? 'bg-primary/60' : 'bg-primary'}`}
                      >
                        {busyId === a.id ? (
                          <ActivityIndicator color="#fff" />
                        ) : (
                          <Text className="text-on-primary font-semibold">Confirm</Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
