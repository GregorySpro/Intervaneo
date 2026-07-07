import { View, Text, StyleSheet } from 'react-native';
import { InterventionStatus } from '@/types';

const CONFIG: Record<InterventionStatus, { label: string; bg: string; color: string; border: string }> = {
  PLANNED:     { label: 'Planifiée',   bg: '#EEF2FF', color: '#4F46E5', border: '#6366f1' },
  ON_ROUTE:    { label: 'En route',    bg: '#FFFBEB', color: '#D97706', border: '#f59e0b' },
  IN_PROGRESS: { label: 'En cours',    bg: '#EFF6FF', color: '#2563EB', border: '#3b82f6' },
  COMPLETED:   { label: 'Terminée',    bg: '#F0FDF4', color: '#16A34A', border: '#22c55e' },
  CANCELLED:   { label: 'Annulée',     bg: '#FEF2F2', color: '#DC2626', border: '#ef4444' },
};

export function StatusBadge({ status }: { status: InterventionStatus }) {
  const { label, bg, color } = CONFIG[status];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

export const STATUS_BORDER_COLOR: Record<InterventionStatus, string> = {
  PLANNED:     '#6366f1',
  ON_ROUTE:    '#f59e0b',
  IN_PROGRESS: '#3b82f6',
  COMPLETED:   '#22c55e',
  CANCELLED:   '#ef4444',
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
  },
});
