import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

type Plan = 'STARTER' | 'PRO' | 'ENTERPRISE';
type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'canceled' | 'suspended';

interface Subscription {
  plan: Plan;
  status: SubscriptionStatus;
  currentPeriodEnd: string | null;
  isActive: boolean;
}

const PLAN_PRICE: Record<Plan, string> = {
  STARTER: 'Gratuit',
  PRO: '79 € / mois',
  ENTERPRISE: '199 € / mois',
};

const PLAN_FEATURES: Record<Plan, string[]> = {
  STARTER: ['5 utilisateurs', '50 interventions / mois', 'Support email'],
  PRO: ['20 utilisateurs', 'Interventions illimitées', 'Notifications SMS/email', 'Support prioritaire', 'API access'],
  ENTERPRISE: ['Utilisateurs illimités', 'Tout PRO inclus', 'SLA garanti', 'Gestionnaire dédié', 'SSO / SAML'],
};

const STATUS_COLOR: Record<SubscriptionStatus, string> = {
  active: '#22c55e',
  trialing: '#6366f1',
  past_due: '#f59e0b',
  canceled: '#9ca3af',
  suspended: '#ef4444',
};

const STATUS_LABEL: Record<SubscriptionStatus, string> = {
  active: 'Actif',
  trialing: "Période d'essai",
  past_due: 'Paiement en retard',
  canceled: 'Annulé',
  suspended: 'Suspendu',
};

const PLAN_COLOR: Record<Plan, string> = {
  STARTER: '#6366f1',
  PRO: '#FF5533',
  ENTERPRISE: '#f59e0b',
};

export default function BillingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const [sub, setSub] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Subscription>('/billing/subscription')
      .then(({ data }) => setSub(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const isManager = user?.role === 'MANAGER';

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Abonnement</Text>
          <Text style={styles.subtitle}>Plan et facturation</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#FF5533" size="large" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Current plan card */}
          {sub && (
            <View style={styles.currentCard}>
              <View style={styles.currentTop}>
                <View style={[styles.planBadge, { backgroundColor: `${PLAN_COLOR[sub.plan]}22` }]}>
                  <Text style={[styles.planBadgeText, { color: PLAN_COLOR[sub.plan] }]}>{sub.plan}</Text>
                </View>
                <View style={styles.statusRow}>
                  <View style={[styles.statusDot, { backgroundColor: STATUS_COLOR[sub.status] }]} />
                  <Text style={[styles.statusText, { color: STATUS_COLOR[sub.status] }]}>
                    {STATUS_LABEL[sub.status]}
                  </Text>
                </View>
              </View>

              <Text style={styles.planPrice}>{PLAN_PRICE[sub.plan]}</Text>

              {sub.currentPeriodEnd && (
                <Text style={styles.periodEnd}>
                  Renouvellement le {new Date(sub.currentPeriodEnd).toLocaleDateString('fr-FR')}
                </Text>
              )}

              {sub.status === 'past_due' && (
                <View style={styles.warningBanner}>
                  <Text style={styles.warningIcon}>⚠️</Text>
                  <Text style={styles.warningText}>Paiement en retard — mettez à jour votre moyen de paiement</Text>
                </View>
              )}

              {!sub.isActive && (
                <View style={styles.suspendedBanner}>
                  <Text style={styles.warningIcon}>🚫</Text>
                  <Text style={styles.suspendedText}>Compte suspendu — contactez le support ou régularisez votre abonnement</Text>
                </View>
              )}
            </View>
          )}

          {/* Features of current plan */}
          {sub && (
            <View style={styles.featuresCard}>
              <Text style={styles.sectionLabel}>Fonctionnalités incluses</Text>
              {PLAN_FEATURES[sub.plan].map((f) => (
                <View key={f} style={styles.featureRow}>
                  <Text style={styles.checkMark}>✓</Text>
                  <Text style={styles.featureText}>{f}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Plans overview */}
          <Text style={styles.sectionLabel}>Plans disponibles</Text>
          {(['STARTER', 'PRO', 'ENTERPRISE'] as Plan[]).map((plan) => {
            const isCurrent = sub?.plan === plan;
            return (
              <View key={plan} style={[styles.planCard, isCurrent && styles.planCardCurrent]}>
                <View style={styles.planCardHeader}>
                  <View style={[styles.planDot, { backgroundColor: PLAN_COLOR[plan] }]} />
                  <Text style={styles.planCardName}>{plan}</Text>
                  <Text style={[styles.planCardPrice, { color: PLAN_COLOR[plan] }]}>{PLAN_PRICE[plan]}</Text>
                  {isCurrent && (
                    <View style={styles.currentBadge}>
                      <Text style={styles.currentBadgeText}>Actuel</Text>
                    </View>
                  )}
                </View>
                {PLAN_FEATURES[plan].slice(0, 2).map((f) => (
                  <Text key={f} style={styles.planFeatureText}>· {f}</Text>
                ))}
              </View>
            );
          })}

          {/* Manager actions */}
          {isManager && (
            <View style={styles.managerSection}>
              <Text style={styles.sectionLabel}>Gérer l'abonnement</Text>
              <Text style={styles.managerNote}>
                Les changements de plan s'effectuent depuis l'interface web.
              </Text>
              <TouchableOpacity
                style={styles.webBtn}
                onPress={() => Linking.openURL('https://app.intervaneo.fr/billing')}
                activeOpacity={0.8}
              >
                <Text style={styles.webBtnText}>🔗  Ouvrir la page facturation</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={{ height: insets.bottom + 24 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0D0F17' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  backBtn: { padding: 4 },
  backArrow: { color: 'rgba(255,255,255,0.7)', fontSize: 22, fontWeight: '600' },
  title: { color: '#fff', fontSize: 20, fontWeight: '800' },
  subtitle: { color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { padding: 20, gap: 12 },

  currentCard: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,85,51,0.3)',
    gap: 8,
    marginBottom: 4,
  },
  currentTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  planBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  planBadgeText: { fontWeight: '800', fontSize: 13 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, fontWeight: '600' },
  planPrice: { color: '#fff', fontSize: 22, fontWeight: '900' },
  periodEnd: { color: 'rgba(255,255,255,0.4)', fontSize: 12 },

  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(245,158,11,0.12)',
    padding: 12,
    borderRadius: 10,
  },
  warningIcon: { fontSize: 16 },
  warningText: { color: '#f59e0b', fontSize: 12, fontWeight: '600', flex: 1 },

  suspendedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239,68,68,0.12)',
    padding: 12,
    borderRadius: 10,
  },
  suspendedText: { color: '#ef4444', fontSize: 12, fontWeight: '600', flex: 1 },

  featuresCard: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 16,
    padding: 16,
    gap: 8,
    marginBottom: 8,
  },
  sectionLabel: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkMark: { color: '#22c55e', fontSize: 14, fontWeight: '700' },
  featureText: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },

  planCard: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 4,
  },
  planCardCurrent: { borderColor: 'rgba(255,85,51,0.4)' },
  planCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  planDot: { width: 10, height: 10, borderRadius: 5 },
  planCardName: { color: '#fff', fontWeight: '800', fontSize: 14, flex: 1 },
  planCardPrice: { fontSize: 12, fontWeight: '600' },
  currentBadge: {
    backgroundColor: 'rgba(255,85,51,0.18)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  currentBadgeText: { color: '#FF5533', fontSize: 11, fontWeight: '700' },
  planFeatureText: { color: 'rgba(255,255,255,0.4)', fontSize: 12, paddingLeft: 18 },

  managerSection: { gap: 8, marginTop: 8 },
  managerNote: { color: 'rgba(255,255,255,0.45)', fontSize: 13 },
  webBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FF5533',
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 4,
  },
  webBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
