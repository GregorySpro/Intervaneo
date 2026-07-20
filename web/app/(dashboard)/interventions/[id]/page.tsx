'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Intervention, InterventionStatus } from '@/types';
import { StatusBadge, STATUS_LABELS } from '@/components/status-badge';
import { toast } from 'sonner';
import { ArrowLeft, MapPin, User, Phone, Building2, Clock, ChevronRight, Camera, Trash2, PenLine } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useTranslations, useLocale } from 'next-intl';
import { localized } from '@/lib/localized';
import { useSocket } from '@/lib/socket';

const STEPS: { status: InterventionStatus }[] = [
  { status: 'PLANNED' },
  { status: 'ON_ROUTE' },
  { status: 'IN_PROGRESS' },
  { status: 'COMPLETED' },
];

const TRANSITIONS: Record<InterventionStatus, InterventionStatus | null> = {
  PLANNED:     'ON_ROUTE',
  ON_ROUTE:    'IN_PROGRESS',
  IN_PROGRESS: 'COMPLETED',
  COMPLETED:   null,
  CANCELLED:   null,
};

export default function InterventionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const t = useTranslations('interventions');
  const tCommon = useTranslations('common');
  const tStatus = useTranslations('status');
  const locale = useLocale();
  const [intervention, setIntervention] = useState<Intervention | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusLoading, setStatusLoading] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadingSignature, setUploadingSignature] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);

  const fetchData = () => {
    api.get<Intervention>(`/interventions/${id}`).then(({ data }) => {
      setIntervention(data);
      setLoading(false);
    });
  };

  useEffect(() => { fetchData(); }, [id]);

  useSocket((updated) => {
    if (updated.id === id) setIntervention((prev) => prev ? { ...prev, ...updated } : updated);
  });

  const advanceStatus = async () => {
    if (!intervention) return;
    const next = TRANSITIONS[intervention.status];
    if (!next) return;
    setStatusLoading(true);
    try {
      const { data } = await api.patch(`/interventions/${id}/status`, { status: next });
      setIntervention(data);
      toast.success(t('statusUpdated', { status: tStatus(next) }));
    } catch {
      toast.error(t('statusError'));
    } finally {
      setStatusLoading(false);
    }
  };

  const cancelIntervention = async () => {
    setConfirmCancelOpen(false);
    setStatusLoading(true);
    try {
      const { data } = await api.patch(`/interventions/${id}/status`, { status: 'CANCELLED' });
      setIntervention(data);
      toast.success(t('cancelSuccess'));
    } catch {
      toast.error(t('cancelError'));
    } finally {
      setStatusLoading(false);
    }
  };

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploadingPhotos(true);
    try {
      const form = new FormData();
      Array.from(files).forEach((f) => form.append('photos', f));
      const { data } = await api.post(`/interventions/${id}/photos`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setIntervention(data);
      toast.success(t('photosUploaded'));
    } catch {
      toast.error(t('photosError'));
    } finally {
      setUploadingPhotos(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    try {
      await api.delete(`/interventions/${id}/photos/${photoId}`);
      setIntervention((prev) => prev ? { ...prev, photos: prev.photos?.filter((p) => p.id !== photoId) } : prev);
      toast.success(t('photoDeleted'));
    } catch {
      toast.error(t('photosError'));
    }
  };

  const handleUploadSignature = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingSignature(true);
    try {
      const form = new FormData();
      form.append('signature', file);
      const { data } = await api.post(`/interventions/${id}/signature`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setIntervention(data);
      toast.success(t('signatureSaved'));
    } catch {
      toast.error(t('signatureError'));
    } finally {
      setUploadingSignature(false);
      if (signatureInputRef.current) signatureInputRef.current.value = '';
    }
  };

  if (loading) return <div className="p-8 text-sm" style={{ color: '#6B6864' }}>{tCommon('loading')}</div>;
  if (!intervention) return <div className="p-8 text-sm" style={{ color: '#6B6864' }}>{t('notFound')}</div>;

  const stepIndex = STEPS.findIndex((s) => s.status === intervention.status);
  const nextStatus = TRANSITIONS[intervention.status];
  const isManager = user?.role === 'MANAGER';

  return (
    <div className="p-8 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <Link href="/interventions" className="p-2 rounded-xl hover:bg-[#E8E4DC] transition-colors">
          <ArrowLeft size={20} style={{ color: '#6B6864' }} />
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-black tracking-tight" style={{ color: '#0D0F17' }}>{localized(intervention.titleI18n, intervention.title, locale)}</h1>
        </div>
        <StatusBadge status={intervention.status} />
      </div>
      <p className="text-xs ml-14 mb-8" style={{ color: '#6B6864' }}>
        {tCommon('createdOn')} {new Date(intervention.createdAt).toLocaleDateString(locale)}
      </p>

      {/* Stepper */}
      {intervention.status !== 'CANCELLED' && (
        <div className="bg-white rounded-2xl border border-[#E8E4DC] p-6 mb-4">
          <div className="flex items-center">
            {STEPS.map((step, idx) => {
              const done = idx < stepIndex || intervention.status === 'COMPLETED';
              const active = idx === stepIndex;
              return (
                <div key={step.status} className="flex items-center flex-1 last:flex-none">
                  <div className="flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                      done ? 'bg-green-500 text-white' :
                      active ? 'text-white' : 'border-2 border-[#E8E4DC] text-[#B0ACA4]'
                    }`} style={active ? { background: '#FF5533' } : {}}>
                      {done ? '✓' : idx + 1}
                    </div>
                    <span className={`text-xs mt-1 font-semibold ${active ? '' : 'text-[#B0ACA4]'}`}
                      style={active ? { color: '#FF5533' } : {}}>
                      {tStatus(step.status)}
                    </span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 mt-[-18px] ${done ? 'bg-green-400' : 'bg-[#E8E4DC]'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Actions */}
      {nextStatus && (
        <div className="flex gap-3 mb-6">
          <button
            onClick={advanceStatus}
            disabled={statusLoading}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl text-white font-bold text-sm hover:opacity-90 transition-opacity disabled:opacity-60"
            style={{ background: '#FF5533' }}
          >
            <ChevronRight size={18} />
            {t(`nextStatus.${intervention.status}` as Parameters<typeof t>[0])}
          </button>
          {isManager && (
            <button
              onClick={() => setConfirmCancelOpen(true)}
              disabled={statusLoading}
              className="px-5 py-3 rounded-2xl font-bold text-sm border border-red-200 text-red-600 hover:bg-red-50 transition-colors disabled:opacity-60"
            >
              {t('cancelBtn')}
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Détails */}
        <div className="bg-white rounded-2xl border border-[#E8E4DC] p-6">
          <h2 className="font-bold text-xs uppercase tracking-widest mb-4" style={{ color: '#6B6864' }}>{t('details')}</h2>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Clock size={16} className="mt-0.5 flex-shrink-0" style={{ color: '#FF5533' }} />
              <div>
                <p className="text-xs" style={{ color: '#6B6864' }}>{t('scheduledAt')}</p>
                <p className="text-sm font-semibold" style={{ color: '#0D0F17' }}>
                  {new Date(intervention.scheduledAt).toLocaleString(locale, { dateStyle: 'full', timeStyle: 'short' })}
                </p>
              </div>
            </div>
            {intervention.estimatedHours && (
              <div className="flex items-start gap-3">
                <Clock size={16} className="mt-0.5 flex-shrink-0" style={{ color: '#FF5533' }} />
                <div>
                  <p className="text-xs" style={{ color: '#6B6864' }}>{t('estimatedDuration')}</p>
                  <p className="text-sm font-semibold" style={{ color: '#0D0F17' }}>{intervention.estimatedHours}{tCommon('hours')}</p>
                </div>
              </div>
            )}
            {intervention.address && (
              <div className="flex items-start gap-3">
                <MapPin size={16} className="mt-0.5 flex-shrink-0" style={{ color: '#FF5533' }} />
                <div>
                  <p className="text-xs" style={{ color: '#6B6864' }}>{t('address')}</p>
                  <p className="text-sm font-semibold" style={{ color: '#0D0F17' }}>
                    {intervention.address.street}<br />{intervention.address.postalCode} {intervention.address.city}
                  </p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${intervention.address.street} ${intervention.address.city}`)}`}
                    target="_blank" rel="noreferrer"
                    className="text-xs font-bold mt-1 inline-block hover:opacity-70 transition-opacity" style={{ color: '#FF5533' }}
                  >
                    {tCommon('mapsLink')}
                  </a>
                </div>
              </div>
            )}
            {intervention.description && (
              <div className="pt-2 border-t border-[#E8E4DC]">
                <p className="text-xs" style={{ color: '#6B6864' }}>{t('notes')}</p>
                <p className="text-sm mt-1" style={{ color: '#0D0F17' }}>{localized(intervention.descriptionI18n, intervention.description, locale)}</p>
              </div>
            )}
          </div>
        </div>

        {/* Technicien + Client */}
        <div className="space-y-4">
          {intervention.technician && (
            <div className="bg-white rounded-2xl border border-[#E8E4DC] p-6">
              <h2 className="font-bold text-xs uppercase tracking-widest mb-3" style={{ color: '#6B6864' }}>{t('technicianSection')}</h2>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0" style={{ background: '#FF5533' }}>
                  {intervention.technician.firstName[0]}{intervention.technician.lastName[0]}
                </div>
                <div>
                  <p className="font-semibold text-sm" style={{ color: '#0D0F17' }}>
                    {intervention.technician.firstName} {intervention.technician.lastName}
                  </p>
                  {intervention.technician.phone && (
                    <a href={`tel:${intervention.technician.phone}`} className="text-xs flex items-center gap-1 mt-0.5 hover:opacity-70 transition-opacity" style={{ color: '#6B6864' }}>
                      <Phone size={11} /> {intervention.technician.phone}
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {intervention.client && (
            <div className="bg-white rounded-2xl border border-[#E8E4DC] p-6">
              <h2 className="font-bold text-xs uppercase tracking-widest mb-3" style={{ color: '#6B6864' }}>{t('clientSection')}</h2>
              <div className="space-y-2">
                <p className="font-semibold text-sm" style={{ color: '#0D0F17' }}>{intervention.client.name}</p>
                {intervention.client.company && (
                  <p className="text-xs flex items-center gap-1" style={{ color: '#6B6864' }}>
                    <Building2 size={12} /> {intervention.client.company}
                  </p>
                )}
                {intervention.client.phone && (
                  <a href={`tel:${intervention.client.phone}`} className="text-xs flex items-center gap-1 hover:opacity-70 transition-opacity" style={{ color: '#6B6864' }}>
                    <Phone size={12} /> {intervention.client.phone}
                  </a>
                )}
                {intervention.client.email && (
                  <a href={`mailto:${intervention.client.email}`} className="text-xs hover:opacity-70 transition-opacity" style={{ color: '#FF5533' }}>
                    {intervention.client.email}
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Historique */}
      {intervention.statusLogs && intervention.statusLogs.length > 0 && (
        <div className="mt-4 bg-white rounded-2xl border border-[#E8E4DC] p-6">
          <h2 className="font-bold text-xs uppercase tracking-widest mb-4" style={{ color: '#6B6864' }}>{t('historyTitle')}</h2>
          <div className="space-y-3">
            {intervention.statusLogs.map((log) => (
              <div key={log.id} className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: '#FF5533' }} />
                <div>
                  <p className="text-sm font-semibold" style={{ color: '#0D0F17' }}>
                    {log.fromStatus ? `${tStatus(log.fromStatus)} → ` : ''}{tStatus(log.toStatus)}
                  </p>
                  <p className="text-xs" style={{ color: '#6B6864' }}>
                    {log.changedBy.firstName} {log.changedBy.lastName} • {new Date(log.createdAt).toLocaleString(locale)}
                  </p>
                  {log.note && <p className="text-xs mt-0.5 italic" style={{ color: '#6B6864' }}>{log.note}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Photos */}
      <div className="mt-4 bg-white rounded-2xl border border-[#E8E4DC] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-xs uppercase tracking-widest" style={{ color: '#6B6864' }}>{t('photos')}</h2>
          <div>
            <input
              ref={photoInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={handleUploadPhotos}
            />
            <button
              onClick={() => photoInputRef.current?.click()}
              disabled={uploadingPhotos}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold text-white hover:opacity-90 transition-opacity disabled:opacity-60"
              style={{ background: '#FF5533' }}
            >
              <Camera size={14} />
              {uploadingPhotos ? t('uploading') : t('addPhoto')}
            </button>
          </div>
        </div>

        {(!intervention.photos || intervention.photos.length === 0) ? (
          <p className="text-sm text-center py-6" style={{ color: '#B0ACA4' }}>{t('noPhotos')}</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {intervention.photos.map((photo) => (
              <div key={photo.id} className="relative group aspect-square rounded-xl overflow-hidden border border-[#E8E4DC]">
                <img src={photo.url} alt="" className="w-full h-full object-cover" />
                <button
                  onClick={() => handleDeletePhoto(photo.id)}
                  className="absolute top-1 right-1 p-1 rounded-lg bg-red-500 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-label="Supprimer"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Signature */}
      <div className="mt-4 mb-8 bg-white rounded-2xl border border-[#E8E4DC] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-xs uppercase tracking-widest" style={{ color: '#6B6864' }}>{t('signature')}</h2>
          {!intervention.signatureUrl && (
            <div>
              <input
                ref={signatureInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUploadSignature}
              />
              <button
                onClick={() => signatureInputRef.current?.click()}
                disabled={uploadingSignature}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border hover:bg-[#F3EFE8] transition-colors disabled:opacity-60"
                style={{ borderColor: '#E8E4DC', color: '#0D0F17' }}
              >
                <PenLine size={14} />
                {uploadingSignature ? t('uploading') : t('addSignature')}
              </button>
            </div>
          )}
        </div>

        {intervention.signatureUrl ? (
          <div className="flex flex-col items-center gap-3">
            <img
              src={intervention.signatureUrl}
              alt={t('signature')}
              className="max-h-32 rounded-xl border border-[#E8E4DC] object-contain"
            />
            <p className="text-xs" style={{ color: '#22c55e' }}>✓ {t('signaturePresent')}</p>
          </div>
        ) : (
          <p className="text-sm text-center py-4" style={{ color: '#B0ACA4' }}>{t('noSignature')}</p>
        )}
      </div>

      {/* Cancel confirmation modal */}
      {confirmCancelOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setConfirmCancelOpen(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full mx-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold mb-2" style={{ color: '#0D0F17' }}>{t('confirmCancel')}</h3>
            <p className="text-sm mb-6" style={{ color: '#6B6864' }}>{t('confirmCancelBody')}</p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setConfirmCancelOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold border border-[#E8E4DC] hover:bg-[#F3EFE8] transition-colors"
                style={{ color: '#0D0F17' }}
              >
                {tCommon('cancel')}
              </button>
              <button
                onClick={cancelIntervention}
                className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-red-500 hover:bg-red-600 transition-colors"
              >
                {t('cancelBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
