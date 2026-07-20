import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, ActivityIndicator, SectionList,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { localized, getDeviceLocale } from '@/lib/localized';
import { t } from '@/lib/i18n';
import { StatusBadge, STATUS_BORDER_COLOR } from '@/components/StatusBadge';
import { Intervention, InterventionStatus } from '@/types';
import { useSocket } from '@/lib/socket';

const STATUS_DOT: Record<InterventionStatus, string> = {
  PLANNED:     '#6366f1',
  ON_ROUTE:    '#f59e0b',
  IN_PROGRESS: '#3b82f6',
  COMPLETED:   '#22c55e',
  CANCELLED:   '#9ca3af',
};

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

export default function PlanningScreen() {
  const insets = useSafeAreaInsets();
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()));

  const locale = getDeviceLocale();
  const today = new Date();

  const fetchData = useCallback(async () => {
    try {
      const { data } = await api.get<Intervention[]>('/interventions');
      setInterventions(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  useSocket((updated) => {
    setInterventions((prev) => prev.map((i) => (i.id === updated.id ? { ...i, ...updated } : i)));
  });

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const sections = useMemo(() =>
    days.map((day) => ({
      day,
      data: interventions.filter((i) => isSameDay(new Date(i.scheduledAt), day)),
    })),
    [days, interventions],
  );

  const weekLabel = `${weekStart.toLocaleDateString(locale, { day: 'numeric', month: 'short' })} – ${addDays(weekStart, 6).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}`;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{t('planning')}</Text>
        <Text style={styles.weekLabel}>{weekLabel}</Text>
      </View>

      {/* Week nav */}
      <View style={styles.weekNav}>
        <TouchableOpacity style={styles.navBtn} onPress={() => setWeekStart((w) => addDays(w, -7))}>
          <Text style={styles.navBtnTxt}>←</Text>
        </TouchableOpacity>

        {/* Day pills */}
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={days}
          keyExtractor={(d) => d.toISOString()}
          contentContainerStyle={{ gap: 6, paddingHorizontal: 4 }}
          renderItem={({ item: day }) => {
            const isToday = isSameDay(day, today);
            const hasEvents = interventions.some((i) => isSameDay(new Date(i.scheduledAt), day));
            return (
              <View style={[styles.dayPill, isToday && styles.dayPillActive]}>
                <Text style={[styles.dayPillWeekday, isToday && styles.dayPillTxtActive]}>
                  {day.toLocaleDateString(locale, { weekday: 'narrow' })}
                </Text>
                <Text style={[styles.dayPillNum, isToday && styles.dayPillTxtActive]}>
                  {day.getDate()}
                </Text>
                {hasEvents && (
                  <View style={[styles.dayDot, isToday && styles.dayDotActive]} />
                )}
              </View>
            );
          }}
        />

        <TouchableOpacity style={styles.navBtn} onPress={() => setWeekStart((w) => addDays(w, 7))}>
          <Text style={styles.navBtnTxt}>→</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#FF5533" size="large" />
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 16 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor="#FF5533" />}
          renderSectionHeader={({ section: { day, data } }) => {
            const isToday = isSameDay(day, today);
            return (
              <View style={[styles.sectionHeader, isToday && styles.sectionHeaderToday]}>
                <Text style={[styles.sectionDay, isToday && styles.sectionDayToday]}>
                  {day.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}
                </Text>
                {data.length === 0 && (
                  <Text style={styles.emptyDay}>—</Text>
                )}
              </View>
            );
          }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, { borderLeftColor: STATUS_BORDER_COLOR[item.status] }]}
              onPress={() => router.push(`/(app)/interventions/${item.id}`)}
              activeOpacity={0.85}
            >
              <View style={styles.cardTop}>
                <View style={styles.cardLeft}>
                  <View style={[styles.dot, { backgroundColor: STATUS_DOT[item.status] }]} />
                  <Text style={styles.time}>
                    {new Date(item.scheduledAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
                <StatusBadge status={item.status} />
              </View>
              <Text style={styles.cardTitle} numberOfLines={1}>
                {localized(item.titleI18n, item.title, locale)}
              </Text>
              {item.technician && (
                <Text style={styles.techName}>
                  {item.technician.firstName} {item.technician.lastName}
                </Text>
              )}
              {item.client && (
                <Text style={styles.clientName}>{item.client.name}</Text>
              )}
            </TouchableOpacity>
          )}
          stickySectionHeadersEnabled
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0D0F17' },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { color: '#fff', fontSize: 26, fontWeight: '800' },
  weekLabel: { color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 2 },

  weekNav: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  navBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  navBtnTxt: { color: '#fff', fontSize: 18 },

  dayPill: { alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, gap: 2 },
  dayPillActive: { backgroundColor: '#FF5533' },
  dayPillWeekday: { color: 'rgba(255,255,255,0.4)', fontSize: 10, fontWeight: '700' },
  dayPillNum: { color: '#fff', fontSize: 16, fontWeight: '800' },
  dayPillTxtActive: { color: '#fff' },
  dayDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#FF5533' },
  dayDotActive: { backgroundColor: 'rgba(255,255,255,0.7)' },

  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  sectionHeader: {
    backgroundColor: '#0D0F17',
    paddingVertical: 10, paddingHorizontal: 4,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
    marginBottom: 8,
  },
  sectionHeaderToday: { borderBottomColor: '#FF5533' },
  sectionDay: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  sectionDayToday: { color: '#FF5533' },
  emptyDay: { color: 'rgba(255,255,255,0.2)', fontSize: 13, marginTop: 2 },

  card: {
    backgroundColor: '#1A1D2A',
    borderRadius: 14, padding: 14,
    borderLeftWidth: 4, marginBottom: 10, gap: 4,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  time: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '600' },
  cardTitle: { color: '#fff', fontSize: 14, fontWeight: '700' },
  techName: { color: 'rgba(255,255,255,0.4)', fontSize: 12 },
  clientName: { color: 'rgba(255,255,255,0.3)', fontSize: 11 },
});
