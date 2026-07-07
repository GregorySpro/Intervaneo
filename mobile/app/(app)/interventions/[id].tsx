import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Linking, Alert, ActivityIndicator, Image, FlatList,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { api } from '@/lib/api';
import { localized, getDeviceLocale } from '@/lib/localized';
import { Intervention, InterventionStatus } from '@/types';
import { StatusBadge } from '@/components/StatusBadge';
import { useSocket } from '@/lib/socket';

const STATUS_LABELS: Record<InterventionStatus, string> = {
  PLANNED:     'Planned',
  ON_ROUTE:    'On route',
  IN_PROGRESS: 'In progress',
  COMPLETED:   'Completed',
  CANCELLED:   'Cancelled',
};

const STEPS: { status: InterventionStatus; label: string }[] = [
  { status: 'PLANNED',     label: 'Planif.' },
  { status: 'ON_ROUTE',    label: 'En route' },
  { status: 'IN_PROGRESS', label: 'En cours' },
  { status: 'COMPLETED',   label: 'Terminée' },
];

const NEXT_LABEL: Partial<Record<InterventionStatus, string>> = {
  PLANNED:     '🚗  Démarrer la route',
  ON_ROUTE:    '🔧  Commencer l\'intervention',
  IN_PROGRESS: '✅  Marquer terminée',
};

const NEXT_STATUS: Partial<Record<InterventionStatus, InterventionStatus>> = {
  PLANNED:     'ON_ROUTE',
  ON_ROUTE:    'IN_PROGRESS',
  IN_PROGRESS: 'COMPLETED',
};

export default function InterventionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [intervention, setIntervention] = useState<Intervention | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingSignature, setUploadingSignature] = useState(false);

  const fetchData = async () => {
    try {
      const { data } = await api.get<Intervention>(`/interventions/${id}`);
      setIntervention(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [id]);

  useSocket((updated) => {
    if (updated.id === id) setIntervention((prev) => prev ? { ...prev, ...updated } : updated);
  });

  const advanceStatus = async () => {
    if (!intervention) return;
    const next = NEXT_STATUS[intervention.status];
    if (!next) return;
    setUpdating(true);
    try {
      const { data } = await api.patch(`/interventions/${id}/status`, { status: next });
      setIntervention(data);
    } catch {
      Alert.alert('Erreur', 'Impossible de changer le statut');
    } finally {
      setUpdating(false);
    }
  };

  const pickAndUploadPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', 'Autorisez l\'accès à la galerie pour ajouter des photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (result.canceled || !result.assets.length) return;
    setUploadingPhoto(true);
    try {
      const form = new FormData();
      result.assets.forEach((asset, i) => {
        form.append('photos', {
          uri: asset.uri,
          name: asset.fileName ?? `photo_${i}.jpg`,
          type: asset.mimeType ?? 'image/jpeg',
        } as unknown as Blob);
      });
      const { data } = await api.post(`/interventions/${id}/photos`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setIntervention(data);
    } catch {
      Alert.alert('Erreur', 'Impossible d\'ajouter les photos');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const pickAndUploadSignature = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission refusée', 'Autorisez l\'accès à la galerie.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
    if (result.canceled || !result.assets.length) return;
    const asset = result.assets[0];
    setUploadingSignature(true);
    try {
      const form = new FormData();
      form.append('signature', {
        uri: asset.uri,
        name: asset.fileName ?? 'signature.jpg',
        type: asset.mimeType ?? 'image/jpeg',
      } as unknown as Blob);
      const { data } = await api.post(`/interventions/${id}/signature`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setIntervention(data);
    } catch {
      Alert.alert('Erreur', 'Impossible d\'enregistrer la signature');
    } finally {
      setUploadingSignature(false);
    }
  };

  const openGPS = () => {
    if (!intervention?.address) return;
    const { street, city, postalCode } = intervention.address;
    const addr = encodeURIComponent(`${street}, ${postalCode} ${city}`);
    const url = Platform.OS === 'ios'
      ? `maps:?q=${addr}`
      : `geo:0,0?q=${addr}`;
    Linking.openURL(url).catch(() =>
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${addr}`)
    );
  };

  if (loading) {
    return (
      <View style={[styles.root, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color="#FF5533" size="large" />
      </View>
    );
  }

  if (!intervention) {
    return (
      <View style={[styles.root, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: 'rgba(255,255,255,0.5)' }}>Intervention introuvable</Text>
      </View>
    );
  }

  const locale = getDeviceLocale();
  const stepIdx = STEPS.findIndex((s) => s.status === intervention.status);
  const nextLabel = NEXT_LABEL[intervention.status];
  const canAdvance = !!nextLabel && intervention.status !== 'CANCELLED';

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backTxt}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{localized(intervention.titleI18n, intervention.title, locale)}</Text>
        <StatusBadge status={intervention.status} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 100 }}>
        {/* Stepper */}
        {intervention.status !== 'CANCELLED' && (
          <View style={styles.stepperCard}>
            <View style={styles.stepper}>
              {STEPS.map((step, idx) => {
                const done = idx < stepIdx || intervention.status === 'COMPLETED';
                const active = idx === stepIdx;
                return (
                  <View key={step.status} style={styles.stepWrap}>
                    <View style={[styles.stepDot,
                      done && { backgroundColor: '#22c55e' },
                      active && { backgroundColor: '#FF5533' },
                    ]}>
                      <Text style={styles.stepDotTxt}>{done ? '✓' : idx + 1}</Text>
                    </View>
                    <Text style={[styles.stepLabel, active && { color: '#FF5533' }]}>{step.label}</Text>
                    {idx < STEPS.length - 1 && (
                      <View style={[styles.stepLine, done && { backgroundColor: '#22c55e' }]} />
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Date & Adresse */}
        <View style={styles.infoCard}>
          <Text style={styles.cardLabel}>DÉTAILS</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>🗓</Text>
            <View>
              <Text style={styles.infoTitle}>Planifiée le</Text>
              <Text style={styles.infoValue}>
                {new Date(intervention.scheduledAt).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' })}
              </Text>
            </View>
          </View>
          {intervention.estimatedHours && (
            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>⏱</Text>
              <View>
                <Text style={styles.infoTitle}>Durée estimée</Text>
                <Text style={styles.infoValue}>{intervention.estimatedHours}h</Text>
              </View>
            </View>
          )}
          {intervention.address && (
            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>📍</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>Adresse</Text>
                <Text style={styles.infoValue}>
                  {intervention.address.street}{'\n'}{intervention.address.postalCode} {intervention.address.city}
                </Text>
              </View>
            </View>
          )}
          {intervention.description && (
            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>📋</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoTitle}>Notes</Text>
                <Text style={styles.infoValue}>{localized(intervention.descriptionI18n, intervention.description ?? '', locale)}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Client */}
        {intervention.client && (
          <View style={styles.infoCard}>
            <Text style={styles.cardLabel}>CLIENT</Text>
            <Text style={styles.personName}>{intervention.client.name}</Text>
            {intervention.client.company && (
              <Text style={styles.personSub}>{intervention.client.company}</Text>
            )}
            {intervention.client.phone && (
              <TouchableOpacity onPress={() => Linking.openURL(`tel:${intervention.client!.phone}`)}>
                <Text style={styles.phoneLink}>📞 {intervention.client.phone}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Historique */}
        {intervention.statusLogs && intervention.statusLogs.length > 0 && (
          <View style={styles.infoCard}>
            <Text style={styles.cardLabel}>HISTORIQUE</Text>
            {intervention.statusLogs.map((log) => (
              <View key={log.id} style={styles.logRow}>
                <View style={styles.logDot} />
                <View>
                  <Text style={styles.logStatus}>
                    {log.fromStatus ? `${STATUS_LABELS[log.fromStatus]} → ` : ''}{STATUS_LABELS[log.toStatus]}
                  </Text>
                  <Text style={styles.logMeta}>
                    {log.changedBy.firstName} • {new Date(log.createdAt).toLocaleString('fr-FR')}
                  </Text>
                  {log.note && <Text style={styles.logNote}>{log.note}</Text>}
                </View>
              </View>
            ))}
          </View>
        )}
        {/* Photos */}
        <View style={styles.infoCard}>
          <View style={styles.sectionRow}>
            <Text style={styles.cardLabel}>PHOTOS</Text>
            <TouchableOpacity
              onPress={pickAndUploadPhoto}
              disabled={uploadingPhoto}
              style={styles.smallBtn}
            >
              {uploadingPhoto
                ? <ActivityIndicator color="#FF5533" size="small" />
                : <Text style={styles.smallBtnTxt}>+ Ajouter</Text>
              }
            </TouchableOpacity>
          </View>
          {(!intervention.photos || intervention.photos.length === 0) ? (
            <Text style={styles.emptySection}>Aucune photo</Text>
          ) : (
            <FlatList
              horizontal
              data={intervention.photos}
              keyExtractor={(p) => p.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, marginTop: 8 }}
              renderItem={({ item }) => (
                <Image source={{ uri: item.url }} style={styles.photoThumb} />
              )}
            />
          )}
        </View>

        {/* Signature */}
        <View style={styles.infoCard}>
          <View style={styles.sectionRow}>
            <Text style={styles.cardLabel}>SIGNATURE CLIENT</Text>
            {!intervention.signatureUrl && (
              <TouchableOpacity
                onPress={pickAndUploadSignature}
                disabled={uploadingSignature}
                style={styles.smallBtn}
              >
                {uploadingSignature
                  ? <ActivityIndicator color="#FF5533" size="small" />
                  : <Text style={styles.smallBtnTxt}>+ Signer</Text>
                }
              </TouchableOpacity>
            )}
          </View>
          {intervention.signatureUrl ? (
            <View style={{ alignItems: 'center', marginTop: 8, gap: 6 }}>
              <Image source={{ uri: intervention.signatureUrl }} style={styles.signatureImg} resizeMode="contain" />
              <Text style={{ color: '#22c55e', fontSize: 12, fontWeight: '700' }}>✓ Signature obtenue</Text>
            </View>
          ) : (
            <Text style={styles.emptySection}>Aucune signature</Text>
          )}
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      {(canAdvance || intervention.address) && (
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
          {intervention.address && (
            <TouchableOpacity style={styles.gpsBtn} onPress={openGPS} activeOpacity={0.85}>
              <Text style={styles.gpsTxt}>🗺 Itinéraire</Text>
            </TouchableOpacity>
          )}
          {canAdvance && (
            <TouchableOpacity
              style={[styles.mainBtn, updating && { opacity: 0.6 }]}
              onPress={advanceStatus}
              disabled={updating}
              activeOpacity={0.85}
            >
              {updating
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.mainBtnTxt}>{nextLabel}</Text>
              }
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

import { Platform } from 'react-native';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0D0F17' },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  backTxt: { color: '#fff', fontSize: 22 },
  headerTitle: { flex: 1, color: '#fff', fontSize: 16, fontWeight: '800' },

  stepperCard: { backgroundColor: '#1A1D2A', borderRadius: 16, padding: 16 },
  stepper: { flexDirection: 'row', alignItems: 'flex-start' },
  stepWrap: { flex: 1, alignItems: 'center', position: 'relative' },
  stepDot: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center', alignItems: 'center', marginBottom: 4,
  },
  stepDotTxt: { color: '#fff', fontSize: 11, fontWeight: '700' },
  stepLabel: { color: 'rgba(255,255,255,0.4)', fontSize: 10, fontWeight: '600', textAlign: 'center' },
  stepLine: {
    position: 'absolute', top: 14, left: '50%', right: '-50%',
    height: 2, backgroundColor: 'rgba(255,255,255,0.1)', zIndex: -1,
  },

  infoCard: { backgroundColor: '#1A1D2A', borderRadius: 16, padding: 16, gap: 12 },
  cardLabel: { color: 'rgba(255,255,255,0.35)', fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
  infoRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  infoIcon: { fontSize: 18 },
  infoTitle: { color: 'rgba(255,255,255,0.4)', fontSize: 11, marginBottom: 2 },
  infoValue: { color: '#fff', fontSize: 14, fontWeight: '600', lineHeight: 20 },

  personName: { color: '#fff', fontSize: 16, fontWeight: '700' },
  personSub: { color: 'rgba(255,255,255,0.4)', fontSize: 13 },
  phoneLink: { color: '#FF5533', fontSize: 14, fontWeight: '600', marginTop: 4 },

  logRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  logDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF5533', marginTop: 4 },
  logStatus: { color: '#fff', fontSize: 13, fontWeight: '600' },
  logMeta: { color: 'rgba(255,255,255,0.35)', fontSize: 11, marginTop: 1 },
  logNote: { color: 'rgba(255,255,255,0.5)', fontSize: 11, fontStyle: 'italic', marginTop: 1 },

  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  smallBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: '#FF5533' },
  smallBtnTxt: { color: '#FF5533', fontSize: 12, fontWeight: '700' },
  emptySection: { color: 'rgba(255,255,255,0.25)', fontSize: 13, marginTop: 8, textAlign: 'center' },
  photoThumb: { width: 90, height: 90, borderRadius: 10 },
  signatureImg: { width: 240, height: 100, borderRadius: 10, backgroundColor: '#fff' },

  bottomBar: {
    flexDirection: 'row', gap: 10,
    paddingHorizontal: 16, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
    backgroundColor: '#0D0F17',
  },
  gpsBtn: {
    flex: 0, paddingHorizontal: 18, paddingVertical: 16,
    borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
  gpsTxt: { color: '#fff', fontWeight: '700', fontSize: 14 },
  mainBtn: {
    flex: 1, backgroundColor: '#FF5533', borderRadius: 16,
    paddingVertical: 16, justifyContent: 'center', alignItems: 'center',
  },
  mainBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
