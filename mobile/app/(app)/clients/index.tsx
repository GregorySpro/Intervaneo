import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, TextInput, ActivityIndicator, Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { t, tClientCount } from '@/lib/i18n';
import { Client } from '@/types';

export default function ClientsScreen() {
  const insets = useSafeAreaInsets();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const fetchData = useCallback(async (q?: string) => {
    try {
      const qs = q ? `?search=${encodeURIComponent(q)}` : '';
      const { data } = await api.get<Client[]>(`/clients${qs}`);
      setClients(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    const timer = setTimeout(() => fetchData(search), 300);
    return () => clearTimeout(timer);
  }, [search, fetchData]);

  const onRefresh = () => { setRefreshing(true); fetchData(search); };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{t('clients')}</Text>
        <Text style={styles.subtitle}>{tClientCount(clients.length)}</Text>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder={t('searchClients')}
          placeholderTextColor="rgba(255,255,255,0.3)"
        />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#FF5533" size="large" />
        </View>
      ) : (
        <FlatList
          data={clients}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF5533" />}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.emptyTxt}>{t('noClients')}</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarTxt}>{item.name[0].toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  {item.company && <Text style={styles.company}>{item.company}</Text>}
                </View>
              </View>
              <View style={styles.contacts}>
                {item.email && (
                  <TouchableOpacity onPress={() => Linking.openURL(`mailto:${item.email}`)}>
                    <Text style={styles.contactLink}>✉ {item.email}</Text>
                  </TouchableOpacity>
                )}
                {item.phone && (
                  <TouchableOpacity onPress={() => Linking.openURL(`tel:${item.phone}`)}>
                    <Text style={styles.contactLink}>📞 {item.phone}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0D0F17' },
  header: { paddingHorizontal: 20, paddingVertical: 16 },
  title: { color: '#fff', fontSize: 26, fontWeight: '800' },
  subtitle: { color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 2 },
  searchWrap: { paddingHorizontal: 16, marginBottom: 8 },
  searchInput: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12,
    color: '#fff', fontSize: 14,
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 60 },
  emptyTxt: { color: 'rgba(255,255,255,0.3)', fontSize: 14 },
  card: { backgroundColor: '#1A1D2A', borderRadius: 16, padding: 16, gap: 12 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#FF5533', justifyContent: 'center', alignItems: 'center',
  },
  avatarTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
  name: { color: '#fff', fontSize: 15, fontWeight: '700' },
  company: { color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 2 },
  contacts: { gap: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
  contactLink: { color: 'rgba(255,255,255,0.55)', fontSize: 13 },
});
