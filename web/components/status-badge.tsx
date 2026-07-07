import { InterventionStatus } from '@/types';

export const STATUS_LABELS: Record<InterventionStatus, string> = {
  PLANNED:     'Planifiée',
  ON_ROUTE:    'En route',
  IN_PROGRESS: 'En cours',
  COMPLETED:   'Terminée',
  CANCELLED:   'Annulée',
};

const CONFIG: Record<InterventionStatus, { label: string; classes: string }> = {
  PLANNED:     { label: 'Planifiée',   classes: 'bg-indigo-100 text-indigo-700' },
  ON_ROUTE:    { label: 'En route',    classes: 'bg-amber-100 text-amber-700' },
  IN_PROGRESS: { label: 'En cours',    classes: 'bg-blue-100 text-blue-700' },
  COMPLETED:   { label: 'Terminée',    classes: 'bg-green-100 text-green-700' },
  CANCELLED:   { label: 'Annulée',     classes: 'bg-red-100 text-red-700' },
};

export function StatusBadge({ status }: { status: InterventionStatus }) {
  const { label, classes } = CONFIG[status];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-700 ${classes}`}>
      {label}
    </span>
  );
}

export const STATUS_BORDER: Record<InterventionStatus, string> = {
  PLANNED:     'border-l-indigo-500',
  ON_ROUTE:    'border-l-amber-500',
  IN_PROGRESS: 'border-l-blue-500',
  COMPLETED:   'border-l-green-500',
  CANCELLED:   'border-l-red-400',
};
