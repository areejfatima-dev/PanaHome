import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getProfiles, setUserSuspended, ProfileRow } from '@/services/profileService';
import { useAuthStore } from '@/store/authStore';

const TABS = ['All', 'Buyers', 'Sellers'];

function formatDate(value: string) {
  const d = new Date(value);
  return isNaN(d.getTime()) ? value : d.toLocaleDateString();
}

export default function UserManagement() {
  const { user } = useAuthStore();
  const currentUserId = user?.id;
  const [tab, setTab] = useState('All');
  const [search, setSearch] = useState('');
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const rows = await getProfiles();
        if (active) setProfiles(rows);
      } catch (e: any) {
        if (active) setError(e?.message ?? 'Failed to load users.');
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
      setProfiles(await getProfiles());
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load users.');
      setProfiles([]);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleToggle(p: ProfileRow) {
    if (p.id === currentUserId) {
      setError('You cannot suspend your own account.');
      return;
    }
    setBusyId(p.id);
    setError(null);
    try {
      await setUserSuspended(p.id, !p.is_suspended);
      await refresh();
    } catch (e: any) {
      setError(e?.message ?? 'Failed to update user.');
    } finally {
      setBusyId(null);
    }
  }

  const query = search.trim().toLowerCase();
  const visible = profiles.filter((p) => {
    if (p.role === 'admin') return false;
    if (tab === 'Buyers' && p.role !== 'buyer') return false;
    if (tab === 'Sellers' && p.role !== 'seller') return false;
    if (query && !(p.full_name ?? '').toLowerCase().includes(query)) return false;
    return true;
  });

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="px-5 pt-6">
          <View className="flex-row justify-between items-center">
            <View>
              <Text className="text-[26px] font-bold text-primary">User Management</Text>
              <Text className="text-on-surface-variant text-sm mt-1">Manage and monitor platform participants</Text>
            </View>
            <View className="flex-row gap-2">
              <TouchableOpacity className="w-10 h-10 items-center justify-center rounded-full bg-surface-container-lowest shadow-sm">
                <MaterialIcons name="notifications" size={22} color="#03224d" />
              </TouchableOpacity>
              <TouchableOpacity className="w-10 h-10 items-center justify-center rounded-full bg-surface-container-lowest shadow-sm">
                <MaterialIcons name="dark-mode" size={22} color="#03224d" />
              </TouchableOpacity>
            </View>
          </View>
          <View className="flex-row items-center bg-white rounded-full border border-surface-container px-4 py-3 mt-4">
            <MaterialIcons name="search" size={20} color="#747780" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search users..."
              placeholderTextColor="#747780"
              className="flex-1 ml-2 text-sm text-on-surface"
            />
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
            <Text className="text-on-surface-variant text-sm mt-3">Loading users…</Text>
          </View>
        ) : visible.length === 0 ? (
          <View className="mx-5 mt-5 bg-white rounded-[20px] shadow-sm border border-surface-container-low p-8 items-center">
            <MaterialIcons name="group" size={40} color="#747780" />
            <Text className="text-on-surface-variant text-sm mt-3">No users found</Text>
          </View>
        ) : (
          <View className="px-5 mt-5 gap-3">
            {visible.map((p) => {
              const isSelf = p.id === currentUserId;
              const busy = busyId === p.id;
              return (
                <View key={p.id} className="bg-white p-4 rounded-[20px] shadow-sm border border-surface-container-low">
                  <View className="flex-row items-center gap-3">
                    <View className="w-12 h-12 rounded-full bg-surface-container-high items-center justify-center">
                      <MaterialIcons name="person" size={24} color="#03224d" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[14px] font-bold text-primary">
                        {p.full_name || 'Unnamed user'}{isSelf ? ' (You)' : ''}
                      </Text>
                      <Text className="text-on-surface-variant text-xs">{p.phone || 'No phone'}</Text>
                      <View className="flex-row items-center gap-2 mt-1.5">
                        <Text className="text-on-surface-variant text-[10px] capitalize">{p.role}</Text>
                        <Text className="text-outline text-[10px]">•</Text>
                        <View className={`px-2 py-0.5 rounded-full ${p.is_suspended ? 'bg-error/10' : 'bg-primary/10'}`}>
                          <Text className={`text-[9px] font-bold ${p.is_suspended ? 'text-error' : 'text-primary'}`}>
                            {p.is_suspended ? 'Suspended' : 'Active'}
                          </Text>
                        </View>
                        <Text className="text-outline text-[10px]">• {formatDate(p.created_at)}</Text>
                      </View>
                    </View>
                  </View>

                  <View className="flex-row justify-end mt-3">
                    {isSelf ? (
                      <Text className="text-outline text-xs italic">You cannot suspend your own account</Text>
                    ) : (
                      <TouchableOpacity
                        onPress={() => handleToggle(p)}
                        disabled={busy}
                        className={`px-4 py-2 rounded-full items-center ${busy ? 'opacity-60' : ''} ${p.is_suspended ? 'bg-primary' : 'bg-error'}`}
                      >
                        {busy ? (
                          <ActivityIndicator color="#fff" size="small" />
                        ) : (
                          <Text className={`text-xs font-semibold ${p.is_suspended ? 'text-on-primary' : 'text-white'}`}>
                            {p.is_suspended ? 'Reactivate' : 'Suspend'}
                          </Text>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
