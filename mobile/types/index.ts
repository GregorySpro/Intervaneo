export type Role = 'MANAGER' | 'TECHNICIAN';
export type InterventionStatus = 'PLANNED' | 'ON_ROUTE' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  phone: string | null;
  isActive: boolean;
}

export interface Address {
  id: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
  lat: number | null;
  lng: number | null;
}

export interface Client {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
}

export interface StatusLog {
  id: string;
  fromStatus: InterventionStatus | null;
  toStatus: InterventionStatus;
  note: string | null;
  createdAt: string;
  changedBy: { id: string; firstName: string; lastName: string };
}

export type I18nRecord = Record<string, string>;

export interface InterventionPhoto {
  id: string;
  url: string;
  uploadedById: string;
  createdAt: string;
}

export interface Intervention {
  id: string;
  title: string;
  description: string | null;
  titleI18n: I18nRecord | null;
  descriptionI18n: I18nRecord | null;
  status: InterventionStatus;
  scheduledAt: string;
  estimatedHours: number | null;
  technicianId: string | null;
  clientId: string | null;
  signatureUrl: string | null;
  technician?: Pick<User, 'id' | 'firstName' | 'lastName' | 'phone'> | null;
  client?: Pick<Client, 'id' | 'name' | 'email' | 'phone' | 'company'> | null;
  address?: Address | null;
  statusLogs?: StatusLog[];
  photos?: InterventionPhoto[];
}
