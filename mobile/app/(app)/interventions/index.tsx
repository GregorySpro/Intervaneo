import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, TextInput, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { localized, getDeviceLocale } from '@/lib/localized';
import { t } from '@/lib/i18n';
import { useAuth } from '@/lib/auth-context';
import { StatusBadge, STATUS_BORDER_COLOR } from '@/components/StatusBadge';
import { Intervention, InterventionStatus } from '@/types';
import { useSocket } from '@/lib/socket';

const FILTERS: { labelKey: 'filterAll' | 'filterPlanned' | 'filterOnRoute' | 'filterInProgress' | 'filterCompleted'; value: InterventionStatus | '' }[] = [
  { labelKey: 'filterAll',         value: '' },
  { labelKey: 'filterPlanned',     value: 'PLANNED' },
  { labelKey: 'filterOnRoute',     value: 'ON_ROUTE' },
  { labelKey: 'filterInProgress',  value: 'IN_PROGRESS' },
  { labelKey: 'filterCompleted',   value: 'COMPLETED' },
];

export default function InterventionsListScreen() {
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<InterventionStatus | ''>('');
  const [search, setSearch] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const q = filter ? `?status=${filter}` : '';
      const { data } = await api.get<Intervention[]>(`/interventions${q}`);
      setInterventions(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useSocket((updated) => {
    setInterventions((prev) => {
      const exists = prev.some((i) => i.id === updated.id);
      if (!exists) return prev;
      if (filter && updated.status !== filter) return prev.filter((i) => i.id !== updated.id);
      return prev.map((i) => (i.id === updated.id ? { ...i, ...updated } : i));
    });
  });

  const onRefresh = () => { setRefreshing(true); fetchData(); };

  const locale = getDeviceLocale();
  const displayed = interventions.filter((i) => {
    if (!search) return true;
    return localized(i.titleI18n, i.title, locale).toLowerCase().includes(search.toLowerCase());
  });

  const today = new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{t('greeting')}, {user?.firstName} 👋</Text>
          <Text style={styles.date}>{today}</Text>
        </View>
        <View style={styles.headerActions}>
          {user?.role === 'MANAGER' && (
            <TouchableOpacity onPress={() => router.push('/billing' as Parameters<typeof router.push>[0])} style={styles.iconBtn}>
              <Text style={{ fontSize: 16 }}>💳</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={async () => { await logout(); router.replace('/login'); }} style={styles.avatar}>
            <Text style={styles.avatarTxt}>{user?.firstName?.[0]}{user?.lastName?.[0]}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder={t('searchPlaceholder')}
          placeholderTextColor="rgba(255,255,255,0.3)"
        />
      </View>

      {/* Filters */}
      <View style={styles.filtersWrap}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={FILTERS}
          keyExtractor={(f) => f.value}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.filterBtn, filter === item.value && styles.filterActive]}
              onPress={() => setFilter(item.value)}
            >
              <Text style={[styles.filterTxt, filter === item.value && styles.filterTxtActive]}>
                {t(item.labelKey)}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#FF5533" size="large" />
        </View>
      ) : (
        <FlatList
          data={displayed}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF5533" />}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyTxt}>{t('noInterventions')}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, { borderLeftColor: STATUS_BORDER_COLOR[item.status] }]}
              onPress={() => router.push(`/(app)/interventions/${item.id}`)}
              activeOpacity={0.85}
            >
              <View style={styles.cardTop}>
                <Text style={styles.cardTitle} numberOfLines={1}>{localized(item.titleI18n, item.title, locale)}</Text>
                <StatusBadge status={item.status} />
              </View>
              <View style={styles.cardMeta}>
                {item.client && <Text style={styles.metaTxt}>{item.client.name}</Text>}
                <Text style={styles.metaTxt}>
                  {new Date(item.scheduledAt).toLocaleDateString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
              {item.address && (
                <Text style={styles.addressTxt} numberOfLines={1}>
                  📍 {item.address.street}, {item.address.city}
                </Text>
              )}
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0D0F17' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.07)', justifyContent: 'center', alignItems: 'center' },
  greeting: { color: '#fff', fontSize: 20, fontWeight: '800' },
  date: { color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 2 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FF5533', justifyContent: 'center', alignItems: 'center' },
  avatarTxt: { color: '#fff', fontWeight: '800', fontSize: 13 },
  searchWrap: { paddingHorizontal: 16, marginBottom: 12 },
  searchInput: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 14,
  },
  filtersWrap: { marginBottom: 8 },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  filterActive: { backgroundColor: '#FF5533' },
  filterTxt: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '700' },
  filterTxtActive: { color: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 60 },
  emptyTxt: { color: 'rgba(255,255,255,0.3)', fontSize: 14 },
  card: {
    backgroundColor: '#1A1D2A',
    borderRadius: 16,
    padding: 16,
    borderLeftWidth: 4,
    gap: 6,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { color: '#fff', fontSize: 15, fontWeight: '700', flex: 1 },
  cardMeta: { flexDirection: 'row', gap: 12 },
  metaTxt: { color: 'rgba(255,255,255,0.45)', fontSize: 12 },
  addressTxt: { color: 'rgba(255,255,255,0.35)', fontSize: 11 },
});
