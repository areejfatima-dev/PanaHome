import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Modal, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import {
  getPropertiesByStatus,
  approveProperty,
  rejectProperty,
  PropertyRow,
} from '@/services/propertyService';

const TABS = ['Pending', 'Approved', 'Rejected'];

const TAB_STATUS: Record<string, string> = {
  Pending: 'pending',
  Approved: 'available',
  Rejected: 'rejected',
};

function formatDate(value: string) {
  const d = new Date(value);
  return isNaN(d.getTime()) ? value : d.toLocaleDateString();
}

export default function PropertyApprovals() {
  const [tab, setTab] = useState('Pending');
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const rows = await getPropertiesByStatus('pending');
        if (!active) return;
        setProperties(rows);
        setSelectedId(rows[0]?.id ?? null);
      } catch (e: any) {
        if (!active) return;
        setError(e?.message ?? 'Failed to load pending listings.');
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function loadForStatus(status: string) {
    setIsLoading(true);
    setError(null);
    try {
      const rows = await getPropertiesByStatus(status);
      setProperties(rows);
      setSelectedId((prev) => (prev && rows.some((r) => r.id === prev) ? prev : rows[0]?.id ?? null));
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load listings.');
      setProperties([]);
    } finally {
      setIsLoading(false);
    }
  }

  function handleTab(next: string) {
    setTab(next);
    loadForStatus(TAB_STATUS[next]);
  }

  async function handleApprove(id: string) {
    setBusyId(id);
    setError(null);
    try {
      await approveProperty(id);
      await loadForStatus(TAB_STATUS[tab]);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to approve listing.');
    } finally {
      setBusyId(null);
    }
  }

  function openReject(id: string) {
    setRejectId(id);
    setReason('');
    setReasonError(null);
    setError(null);
  }

  function closeReject() {
    setRejectId(null);
    setReason('');
    setReasonError(null);
  }

  async function handleReject() {
    if (!rejectId) return;
    if (!reason.trim()) {
      setReasonError('Rejection reason is required.');
      return;
    }
    const id = rejectId;
    setBusyId(id);
    setError(null);
    try {
      await rejectProperty(id, reason.trim());
      closeReject();
      await loadForStatus(TAB_STATUS[tab]);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to reject listing.');
    } finally {
      setBusyId(null);
    }
  }

  const selected = properties.find((p) => p.id === selectedId) ?? null;
  const emptyLabel = tab === 'Pending' ? 'No pending listings' : `No ${tab.toLowerCase()} listings`;

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="px-5 pt-6">
          <View className="flex-row justify-between items-center">
            <View>
              <Text className="text-[26px] font-bold text-primary">Property Approvals</Text>
              <Text className="text-on-surface-variant text-sm mt-1">Manage and review new real estate listings.</Text>
            </View>
            <TouchableOpacity className="w-10 h-10 items-center justify-center rounded-full bg-surface-container-lowest shadow-sm">
              <MaterialIcons name="notifications" size={22} color="#03224d" />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-5" contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
          {TABS.map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => handleTab(t)}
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
            <Text className="text-on-surface-variant text-sm mt-3">Loading listings…</Text>
          </View>
        ) : properties.length === 0 ? (
          <View className="mx-5 mt-5 bg-white rounded-[20px] shadow-sm border border-surface-container-low p-8 items-center">
            <MaterialIcons name="inbox" size={40} color="#747780" />
            <Text className="text-on-surface-variant text-sm mt-3">{emptyLabel}</Text>
          </View>
        ) : (
          <View className="px-5 mt-5 gap-3">
            {properties.map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => setSelectedId(p.id)}
                className={`bg-white p-4 rounded-[20px] shadow-sm border ${
                  selectedId === p.id ? 'border-primary' : 'border-surface-container-low'
                }`}
              >
                <View className="flex-row items-center gap-3">
                  <View className="w-14 h-14 rounded-[12px] bg-surface-container-high items-center justify-center">
                    <MaterialIcons name="apartment" size={26} color="#747780" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[14px] font-bold text-primary">{p.title}</Text>
                    <Text className="text-on-surface-variant text-xs mt-0.5 capitalize">{p.property_type}</Text>
                    <Text className="text-on-surface-variant text-xs">Submitted: {formatDate(p.created_at)}</Text>
                  </View>
                  <Text className="text-secondary font-bold text-sm">${Number(p.price).toLocaleString()}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {selected && !isLoading ? (
          <View className="mx-5 mt-6 bg-white rounded-[20px] shadow-sm border border-surface-container-low overflow-hidden">
            <View className="h-40 bg-primary items-center justify-center">
              <MaterialIcons name="apartment" size={44} color="#ffffff80" />
            </View>
            <View className="p-5">
              <View className="flex-row justify-between items-start">
                <View className="flex-1">
                  <Text className="text-primary font-bold text-lg">{selected.title}</Text>
                  <Text className="text-outline text-xs mt-0.5">Property ID: {selected.id}</Text>
                </View>
                <View className="bg-primary/10 px-2.5 py-1 rounded-full">
                  <Text className="text-primary text-[10px] font-bold capitalize">{selected.status}</Text>
                </View>
              </View>

              <Text className="text-[16px] font-bold text-primary mt-4 mb-3">Property Specifications</Text>
              <View className="flex-row gap-8">
                <View>
                  <Text className="text-on-surface-variant text-xs">Price</Text>
                  <Text className="text-primary font-bold text-base">${Number(selected.price).toLocaleString()}</Text>
                </View>
                <View>
                  <Text className="text-on-surface-variant text-xs">Size</Text>
                  <Text className="text-primary font-bold text-base">{selected.area != null ? `${selected.area} sqft` : '—'}</Text>
                </View>
                <View>
                  <Text className="text-on-surface-variant text-xs">Type</Text>
                  <Text className="text-primary font-bold text-base capitalize">{selected.property_type}</Text>
                </View>
              </View>

              <View className="mt-4">
                <Text className="text-on-surface-variant text-xs">Location</Text>
                <Text className="text-primary font-semibold text-sm">
                  {selected.location}
                  {selected.city ? `, ${selected.city}` : ''}
                  {selected.state ? `, ${selected.state}` : ''}
                </Text>
              </View>

              <View className="mt-3">
                <Text className="text-on-surface-variant text-xs">Description</Text>
                <Text className="text-on-surface-variant text-sm leading-5 mt-0.5">
                  {selected.description || 'No description provided'}
                </Text>
              </View>

              {selected.status === 'pending' ? (
                <View className="flex-row gap-3 mt-6">
                  <TouchableOpacity
                    onPress={() => openReject(selected.id)}
                    disabled={busyId === selected.id}
                    className="flex-1 py-3.5 border-2 border-error/40 rounded-full items-center"
                  >
                    <Text className="text-error font-semibold">Reject</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleApprove(selected.id)}
                    disabled={busyId === selected.id}
                    className={`flex-1 py-3.5 rounded-full items-center ${busyId === selected.id ? 'bg-primary/60' : 'bg-primary'}`}
                  >
                    {busyId === selected.id ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text className="text-on-primary font-semibold">Approve</Text>
                    )}
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}
      </ScrollView>

      <Modal visible={!!rejectId} transparent animationType="fade" onRequestClose={closeReject}>
        <View className="flex-1 bg-black/40 items-center justify-center px-6">
          <View className="w-full bg-white rounded-[20px] p-5">
            <Text className="text-primary font-bold text-lg mb-1">Reject Listing</Text>
            <Text className="text-on-surface-variant text-xs mb-3">Provide a reason. This is required.</Text>
            <TextInput
              value={reason}
              onChangeText={(v) => {
                setReason(v);
                if (reasonError) setReasonError(null);
              }}
              placeholder="Reason for rejection"
              placeholderTextColor="#747780"
              multiline
              className="bg-surface-container-low rounded-[14px] px-4 py-3 text-on-surface min-h-[90px]"
            />
            {reasonError ? <Text className="text-error text-xs mt-1">{reasonError}</Text> : null}
            <View className="flex-row gap-3 mt-4">
              <TouchableOpacity onPress={closeReject} className="flex-1 py-3 border-2 border-primary rounded-full items-center">
                <Text className="text-primary font-semibold">Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleReject}
                disabled={!!busyId}
                className={`flex-1 py-3 rounded-full items-center ${busyId ? 'bg-primary/60' : 'bg-primary'}`}
              >
                {busyId ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-on-primary font-semibold">Reject</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
