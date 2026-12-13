import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getComplaints, updateComplaintStatus, ComplaintRow } from '@/services/complaintService';

const TABS = ['Open', 'Resolved', 'Dismissed'];

const TAB_STATUS: Record<string, string> = {
  Open: 'open',
  Resolved: 'resolved',
  Dismissed: 'rejected',
};

const SUMMARY = [
  { key: 'open', icon: 'report-problem', label: 'Open', color: '#ba1a1a' },
  { key: 'resolved', icon: 'check-circle', label: 'Resolved', color: '#835400' },
  { key: 'dismissed', icon: 'block', label: 'Dismissed', color: '#44474f' },
];

function formatDate(value: string) {
  const d = new Date(value);
  return isNaN(d.getTime()) ? value : d.toLocaleDateString();
}

function statusStyles(status: string) {
  if (status === 'open') return { badge: 'bg-error/10', text: 'text-error' };
  if (status === 'resolved') return { badge: 'bg-primary/10', text: 'text-primary' };
  return { badge: 'bg-surface-container-high', text: 'text-on-surface-variant' };
}

export default function ComplaintManagement() {
  const [tab, setTab] = useState('Open');
  const [complaints, setComplaints] = useState<ComplaintRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const rows = await getComplaints();
        if (active) setComplaints(rows);
      } catch (e: any) {
        if (active) setError(e?.message ?? 'Failed to load complaints.');
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function refresh() {
    setIsLoading(true);
    setError(null);
    try {
      setComplaints(await getComplaints());
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load complaints.');
      setComplaints([]);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleStatus(id: string, status: 'resolved' | 'rejected') {
    setBusyId(id);
    setError(null);
    try {
      await updateComplaintStatus(id, status);
      await refresh();
    } catch (e: any) {
      setError(e?.message ?? 'Failed to update complaint.');
    } finally {
      setBusyId(null);
    }
  }

  const counts = {
    open: complaints.filter((c) => c.status === 'open').length,
    resolved: complaints.filter((c) => c.status === 'resolved').length,
    dismissed: complaints.filter((c) => c.status === 'rejected').length,
  };

  const visible = complaints.filter((c) => c.status === TAB_STATUS[tab]);
  const emptyLabel = tab === 'Open' ? 'No open complaints' : `No ${tab.toLowerCase()} complaints`;

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="px-5 pt-6">
          <View className="flex-row justify-between items-center">
            <View>
              <Text className="text-[26px] font-bold text-primary">Complaint Management</Text>
              <Text className="text-on-surface-variant text-sm mt-1">Resolving tenant and buyer concerns with AI priority.</Text>
            </View>
            <TouchableOpacity className="w-10 h-10 items-center justify-center rounded-full bg-surface-container-lowest shadow-sm">
              <MaterialIcons name="notifications" size={22} color="#03224d" />
            </TouchableOpacity>
          </View>
        </View>

        <View className="flex-row gap-3 px-5 mt-5">
          {SUMMARY.map((s) => (
            <View key={s.key} className="flex-1 bg-white rounded-[18px] shadow-sm border border-surface-container-low p-4 items-center">
              <MaterialIcons name={s.icon as any} size={20} color={s.color} />
              <Text className="text-primary font-bold text-xl mt-1">{counts[s.key as keyof typeof counts]}</Text>
              <Text className="text-on-surface-variant text-xs">{s.label}</Text>
            </View>
          ))}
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
            <Text className="text-on-surface-variant text-sm mt-3">Loading complaints…</Text>
          </View>
        ) : visible.length === 0 ? (
          <View className="mx-5 mt-5 bg-white rounded-[20px] shadow-sm border border-surface-container-low p-8 items-center">
            <MaterialIcons name="inbox" size={40} color="#747780" />
            <Text className="text-on-surface-variant text-sm mt-3">{emptyLabel}</Text>
          </View>
        ) : (
          visible.map((c) => {
            const styles = statusStyles(c.status);
            return (
              <View key={c.id} className="mx-5 mt-5 bg-white rounded-[20px] shadow-sm border border-surface-container-low p-5">
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-primary font-bold text-[15px]">{c.reason}</Text>
                    <Text className="text-on-surface-variant text-xs mt-1">
                      {c.property?.title ? `Property: ${c.property.title}` : 'Property: —'}
                    </Text>
                    <Text className="text-outline text-[10px] mt-1">Reported {formatDate(c.created_at)}</Text>
                  </View>
                  <View className={`px-2.5 py-1 rounded-full ${styles.badge}`}>
                    <Text className={`text-[10px] font-bold capitalize ${styles.text}`}>{c.status}</Text>
                  </View>
                </View>

                {c.description ? (
                  <Text className="text-on-surface-variant text-sm leading-5 mt-3">{c.description}</Text>
                ) : null}

                {c.status === 'open' ? (
                  <View className="flex-row gap-3 mt-5">
                    <TouchableOpacity
                      onPress={() => handleStatus(c.id, 'resolved')}
                      disabled={busyId === c.id}
                      className={`flex-1 py-3 rounded-full items-center ${busyId === c.id ? 'bg-primary/60' : 'bg-primary'}`}
                    >
                      {busyId === c.id ? (
                        <ActivityIndicator color="#fff" />
                      ) : (
                        <Text className="text-on-primary font-semibold text-sm">Resolve</Text>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleStatus(c.id, 'rejected')}
                      disabled={busyId === c.id}
                      className="flex-1 py-3 border border-surface-container-highest rounded-full items-center"
                    >
                      <Text className="text-on-surface-variant font-semibold text-sm">Dismiss</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
