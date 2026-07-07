# Architecture Système — Intervaneo Phase 1 MVP

---

## Vue d'ensemble

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                  CLIENTS                                         │
│                                                                                  │
│   ┌──────────────────┐              ┌──────────────────────────────────────┐    │
│   │  App Mobile       │              │         Application Web               │    │
│   │  Expo / RN        │              │         Next.js (Vercel)              │    │
│   │  iOS + Android    │              │         TailwindCSS + Shadcn/UI       │    │
│   └────────┬─────────┘              └──────────────────┬───────────────────┘    │
│            │                                            │                         │
└────────────┼────────────────────────────────────────────┼─────────────────────────┘
             │  HTTPS + JWT                               │  HTTPS + JWT
             │  WebSocket (Socket.io)                     │  WebSocket (Socket.io)
             │                                            │
┌────────────▼────────────────────────────────────────────▼─────────────────────────┐
│                             API — NestJS (TypeScript)                               │
│                           Render / Railway (Docker)                                 │
│                                                                                     │
│   ┌─────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│   │ Auth Module  │  │ Intervention │  │  User Module  │  │  Socket.io Gateway   │   │
│   │ JWT / Refresh│  │   Module     │  │  (RBAC)       │  │  (temps réel)        │   │
│   └─────────────┘  └──────────────┘  └──────────────┘  └──────────────────────┘   │
│                                                                                     │
│   ┌─────────────┐  ┌──────────────┐  ┌──────────────┐                             │
│   │ Client Module│  │ Tenant Module│  │ Notif Module  │                             │
│   └─────────────┘  └──────────────┘  └──────────────┘                             │
│                                                                                     │
└────────┬─────────────────────────────┬──────────────────┬──────────────────────────┘
         │                             │                    │
         │ Prisma ORM                  │ Supabase SDK       │ Services externes
         ▼                             ▼                    ▼
┌──────────────────┐     ┌──────────────────────┐    ┌─────────────────────────────┐
│   Supabase DB     │     │   Supabase Storage   │    │  FCM (Push notifications)   │
│   PostgreSQL      │     │   (S3-compatible)    │    │  SendGrid (Email)            │
│   + RLS           │     │   Photos, fichiers   │    │  Twilio (SMS) [Phase 2]     │
└──────────────────┘     └──────────────────────┘    └─────────────────────────────┘
```

---

## Composants détaillés

### 1. Application Web — Next.js (Vercel)

**Responsabilités :**
- Interface gestionnaire (dashboard, planning, interventions, clients, techniciens)
- Authentification via l'API NestJS (JWT stocké en cookie httpOnly)
- Connexion Socket.io pour les mises à jour temps réel
- Consommation de l'API REST NestJS

**Choix techniques :**
- Next.js App Router
- TailwindCSS + Shadcn/UI
- React Query (gestion du cache API)
- Socket.io Client
- next-i18next (FR/EN/ES)
- Hébergement : Vercel (gratuit → scalable)

---

### 2. Application Mobile — Expo (React Native)

**Responsabilités :**
- Interface technicien (liste interventions, détail, statut, GPS)
- Authentification JWT (stocké en SecureStore Expo)
- Notifications push (FCM via Expo Notifications)
- Navigation GPS (ouverture Maps natif)

**Choix techniques :**
- Expo SDK
- Expo Router (navigation)
- Expo SecureStore (stockage token sécurisé)
- Expo Notifications (push)
- React Query
- Socket.io Client
- expo-localization (i18n)

---

### 3. API Backend — NestJS (Render / Railway)

**Responsabilités :**
- Logique métier centralisée
- Authentification JWT + Refresh Tokens
- Contrôle d'accès basé sur les rôles (RBAC)
- Isolation multi-tenant (tenant_id sur toutes les requêtes)
- Gateway Socket.io pour le temps réel
- Envoi des notifications (FCM, SendGrid)
- Interaction avec Supabase (via Prisma + Supabase SDK)

**Choix techniques :**
- NestJS + TypeScript
- Prisma ORM (connexion à Supabase PostgreSQL)
- Passport.js + JWT Strategy
- Socket.io (intégré NestJS)
- class-validator + class-transformer (validation)
- Zod (validation schémas)
- Docker (déploiement)
- Hébergement : Render (Free tier → Pro) ou Railway

---

### 4. Base de données — Supabase (PostgreSQL)

**Responsabilités :**
- Stockage de toutes les données métier
- Row Level Security (RLS) pour l'isolation multi-tenant
- Supabase Storage pour les fichiers (photos, PDF)

**Note :** L'API NestJS se connecte à Supabase via Prisma (connexion directe PostgreSQL). Le SDK Supabase est utilisé uniquement pour les opérations de stockage. L'auth Supabase n'est PAS utilisée — l'auth est gérée par NestJS/JWT.

---

## Flux de données — Création d'intervention (exemple)

```
Gestionnaire (Web)
      │
      │  POST /interventions  (JWT dans header)
      ▼
NestJS API
      ├── Vérifie JWT → extrait userId + tenantId
      ├── Vérifie rôle = 'manager'
      ├── Valide le body (class-validator)
      ├── Vérifie que client + technicien appartiennent au même tenant
      ├── Prisma → INSERT INTO interventions (tenant_id = X, ...)
      ├── Prisma → INSERT INTO intervention_status_logs
      ├── Socket.io → emit('intervention:created', data) → room du tenant
      └── FCM → push notification au technicien assigné
      │
      ▼
Réponse 201 → Gestionnaire voit l'intervention créée
Technicien reçoit la notification push
```

---

## Environnements

| Environnement | Frontend | Backend | BDD |
|--------------|----------|---------|-----|
| Développement | localhost:3000 | localhost:3001 | Supabase (projet dev) |
| Production | Vercel | Render / Railway | Supabase (projet prod) |

---

## Variables d'environnement clés

### API (NestJS)
```env
DATABASE_URL=postgresql://...@supabase...
JWT_SECRET=...
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=...
JWT_REFRESH_EXPIRES_IN=7d
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_KEY=...
FCM_SERVER_KEY=...
SENDGRID_API_KEY=...
```

### Frontend (Next.js)
```env
NEXT_PUBLIC_API_URL=https://api.intervaneo.com
NEXT_PUBLIC_SOCKET_URL=https://api.intervaneo.com
```

### Mobile (Expo)
```env
EXPO_PUBLIC_API_URL=https://api.intervaneo.com
EXPO_PUBLIC_SOCKET_URL=https://api.intervaneo.com
```
