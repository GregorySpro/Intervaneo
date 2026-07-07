# Schéma de Base de Données — Intervaneo Phase 1 MVP

Moteur : PostgreSQL (Supabase)
ORM : Prisma
Stratégie multi-tenant : `tenant_id` sur toutes les tables + Row Level Security (RLS) Supabase

---

## Diagramme ERD (notation textuelle)

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              tenants                                     │
├─────────────────────────────────────────────────────────────────────────┤
│ id              UUID        PK                                           │
│ name            VARCHAR     Nom de l'entreprise                         │
│ slug            VARCHAR     Identifiant unique URL-friendly              │
│ plan            ENUM        starter | pro | enterprise                  │
│ is_active       BOOLEAN     DEFAULT true                                │
│ created_at      TIMESTAMP                                               │
│ updated_at      TIMESTAMP                                               │
└─────────────────────────────────────────────────────────────────────────┘
         │ 1
         │
         │ N
┌─────────────────────────────────────────────────────────────────────────┐
│                               users                                      │
├─────────────────────────────────────────────────────────────────────────┤
│ id              UUID        PK                                           │
│ tenant_id       UUID        FK → tenants.id                             │
│ email           VARCHAR     UNIQUE                                      │
│ password_hash   VARCHAR                                                 │
│ first_name      VARCHAR                                                 │
│ last_name       VARCHAR                                                 │
│ phone           VARCHAR     nullable                                    │
│ role            ENUM        manager | technician                        │
│ is_active       BOOLEAN     DEFAULT true                                │
│ created_at      TIMESTAMP                                               │
│ updated_at      TIMESTAMP                                               │
└─────────────────────────────────────────────────────────────────────────┘
         │ 1 (manager)              │ 1 (technician)
         │                          │
         │ N                        │ N
┌──────────────────────────────┐   ┌──────────────────────────────────────┐
│           clients             │   │           interventions               │
├──────────────────────────────┤   ├──────────────────────────────────────┤
│ id           UUID    PK       │   │ id              UUID     PK          │
│ tenant_id    UUID    FK       │   │ tenant_id       UUID     FK          │
│ first_name   VARCHAR          │   │ client_id       UUID     FK → clients│
│ last_name    VARCHAR          │   │ technician_id   UUID     FK → users  │
│ email        VARCHAR nullable │   │ created_by      UUID     FK → users  │
│ phone        VARCHAR nullable │   │ title           VARCHAR              │
│ created_at   TIMESTAMP        │   │ description     TEXT                 │
│ updated_at   TIMESTAMP        │   │ status          ENUM                 │
└──────────────────────────────┘   │ scheduled_at    TIMESTAMP            │
         │ 1                        │ address_line    VARCHAR              │
         │                          │ city            VARCHAR              │
         │ N                        │ postal_code     VARCHAR              │
┌──────────────────────────────┐   │ country         VARCHAR  DEFAULT 'FR'│
│         addresses             │   │ latitude        DECIMAL  nullable    │
├──────────────────────────────┤   │ longitude       DECIMAL  nullable    │
│ id           UUID    PK       │   │ notes           TEXT     nullable    │
│ tenant_id    UUID    FK       │   │ created_at      TIMESTAMP            │
│ client_id    UUID    FK       │   │ updated_at      TIMESTAMP            │
│ label        VARCHAR          │   └──────────────────────────────────────┘
│ address_line VARCHAR          │            │ 1
│ city         VARCHAR          │            │
│ postal_code  VARCHAR          │            │ N
│ country      VARCHAR          │   ┌──────────────────────────────────────┐
│ is_default   BOOLEAN          │   │      intervention_status_logs         │
│ created_at   TIMESTAMP        │   ├──────────────────────────────────────┤
└──────────────────────────────┘   │ id              UUID     PK          │
                                    │ intervention_id UUID     FK          │
                                    │ changed_by      UUID     FK → users  │
                                    │ old_status      ENUM                 │
                                    │ new_status      ENUM                 │
                                    │ created_at      TIMESTAMP            │
                                    └──────────────────────────────────────┘
```

---

## Détail des types ENUM

### `intervention.status`
```sql
CREATE TYPE intervention_status AS ENUM (
  'planned',
  'on_route',
  'in_progress',
  'completed',
  'cancelled'
);
```

### `user.role`
```sql
CREATE TYPE user_role AS ENUM (
  'manager',
  'technician'
);
```

### `tenant.plan`
```sql
CREATE TYPE tenant_plan AS ENUM (
  'starter',
  'pro',
  'enterprise'
);
```

---

## Index recommandés

```sql
-- Interventions par tenant (requête la plus fréquente)
CREATE INDEX idx_interventions_tenant_id ON interventions(tenant_id);

-- Interventions par technicien (vue mobile)
CREATE INDEX idx_interventions_technician_id ON interventions(technician_id);

-- Interventions par statut + tenant
CREATE INDEX idx_interventions_status_tenant ON interventions(tenant_id, status);

-- Interventions planifiées par date
CREATE INDEX idx_interventions_scheduled_at ON interventions(scheduled_at);

-- Users par tenant
CREATE INDEX idx_users_tenant_id ON users(tenant_id);

-- Clients par tenant
CREATE INDEX idx_clients_tenant_id ON clients(tenant_id);
```

---

## Stratégie Row Level Security (RLS) — Supabase

Chaque table possède un `tenant_id`. Les policies RLS garantissent qu'un utilisateur ne peut lire/écrire que les données de son tenant.

```sql
-- Exemple : politique RLS sur interventions
ALTER TABLE interventions ENABLE ROW LEVEL SECURITY;

-- Managers : accès à toutes les interventions de leur tenant
CREATE POLICY "managers_own_tenant" ON interventions
  FOR ALL
  TO authenticated
  USING (
    tenant_id = (SELECT tenant_id FROM users WHERE id = auth.uid())
    AND (SELECT role FROM users WHERE id = auth.uid()) = 'manager'
  );

-- Techniciens : accès uniquement à leurs interventions
CREATE POLICY "technicians_own_interventions" ON interventions
  FOR SELECT
  TO authenticated
  USING (
    tenant_id = (SELECT tenant_id FROM users WHERE id = auth.uid())
    AND technician_id = auth.uid()
    AND (SELECT role FROM users WHERE id = auth.uid()) = 'technician'
  );

-- Techniciens : mise à jour du statut uniquement sur leurs interventions
CREATE POLICY "technicians_update_status" ON interventions
  FOR UPDATE
  TO authenticated
  USING (
    technician_id = auth.uid()
  )
  WITH CHECK (
    technician_id = auth.uid()
  );
```

La même logique est appliquée à toutes les tables (`users`, `clients`, `addresses`, `intervention_status_logs`).

---

## Modèle Prisma (extrait)

```prisma
model Tenant {
  id          String   @id @default(uuid())
  name        String
  slug        String   @unique
  plan        Plan     @default(starter)
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  users         User[]
  clients       Client[]
  interventions Intervention[]
}

model User {
  id           String   @id @default(uuid())
  tenantId     String
  email        String   @unique
  passwordHash String
  firstName    String
  lastName     String
  phone        String?
  role         Role
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  tenant                 Tenant               @relation(fields: [tenantId], references: [id])
  assignedInterventions  Intervention[]       @relation("TechnicianInterventions")
  createdInterventions   Intervention[]       @relation("ManagerInterventions")
  statusLogs             InterventionStatusLog[]
}

model Client {
  id        String   @id @default(uuid())
  tenantId  String
  firstName String
  lastName  String
  email     String?
  phone     String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  tenant        Tenant         @relation(fields: [tenantId], references: [id])
  interventions Intervention[]
  addresses     Address[]
}

model Intervention {
  id            String              @id @default(uuid())
  tenantId      String
  clientId      String
  technicianId  String?
  createdBy     String
  title         String
  description   String
  status        InterventionStatus  @default(planned)
  scheduledAt   DateTime
  addressLine   String
  city          String
  postalCode    String
  country       String              @default("FR")
  latitude      Decimal?
  longitude     Decimal?
  notes         String?
  createdAt     DateTime            @default(now())
  updatedAt     DateTime            @updatedAt

  tenant      Tenant                  @relation(fields: [tenantId], references: [id])
  client      Client                  @relation(fields: [clientId], references: [id])
  technician  User?                   @relation("TechnicianInterventions", fields: [technicianId], references: [id])
  creator     User                    @relation("ManagerInterventions", fields: [createdBy], references: [id])
  statusLogs  InterventionStatusLog[]
}

model InterventionStatusLog {
  id             String             @id @default(uuid())
  interventionId String
  changedBy      String
  oldStatus      InterventionStatus
  newStatus      InterventionStatus
  createdAt      DateTime           @default(now())

  intervention Intervention @relation(fields: [interventionId], references: [id])
  user         User         @relation(fields: [changedBy], references: [id])
}

model Address {
  id          String   @id @default(uuid())
  tenantId    String
  clientId    String
  label       String
  addressLine String
  city        String
  postalCode  String
  country     String
  isDefault   Boolean  @default(false)
  createdAt   DateTime @default(now())

  client Client @relation(fields: [clientId], references: [id])
}

enum InterventionStatus {
  planned
  on_route
  in_progress
  completed
  cancelled
}

enum Role {
  manager
  technician
}

enum Plan {
  starter
  pro
  enterprise
}
```
