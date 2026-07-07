# 🧱 TECHNOS.md — Intervaneo

## 1. Objectif du choix technique

Ce document définit la stack technique d’Intervaneo afin de :
- garantir une architecture scalable SaaS
- faciliter le développement rapide (MVP)
- assurer la maintenabilité long terme
- permettre l’évolution vers une plateforme multi-entreprise robuste

---

## 2. Architecture globale

Intervaneo repose sur une architecture :

- Frontend Web (gestion entreprise)
- Application Mobile (techniciens terrain)
- Backend API centralisé (logique métier)
- Base de données relationnelle
- Services externes (Stripe, notifications, stockage)

---

# 💻 3. FRONTEND WEB

## ⚙️ Technologie : Next.js (React)

### Pourquoi ce choix :
- standard moderne pour SaaS B2B
- SSR + performance + SEO possible
- écosystème React très riche
- facile à maintenir
- parfait pour dashboard complexe

### Utilisation :
- interface entreprise
- planning interventions
- gestion clients / techniciens
- facturation
- dashboard analytics

---

### UI :
- TailwindCSS
- composants UI modernes (Shadcn/UI ou équivalent)

---

# 📱 4. APPLICATION MOBILE

## ⚙️ Technologie : Expo (React Native)

### Pourquoi ce choix :
- développement rapide
- pas besoin d’émulateur natif (important pour MVP)
- compatible iOS + Android
- hot reload rapide
- facile à maintenir

### Utilisation :
- techniciens terrain
- consultation interventions
- navigation GPS
- changement de statut
- photos / preuves
- signature client
- notifications push

---

### Services associés :
- Expo Notifications (push)
- Expo Location (GPS)
- Expo Camera (photos)

---

# 🧠 5. BACKEND API

## ⚙️ Technologie : NestJS (Node.js + TypeScript)

### Pourquoi ce choix :
- architecture propre et scalable
- structure modulaire idéale SaaS
- support natif TypeScript
- injection de dépendances
- parfait pour projets longs et complexes

---

### Utilisation :
- logique métier
- gestion interventions
- gestion utilisateurs
- auth
- multi-tenant
- notifications
- API mobile + web

---

# 🗄️ 6. BASE DE DONNÉES

## ⚙️ Technologie : PostgreSQL

### Pourquoi ce choix :
- robuste et fiable
- parfait pour données relationnelles SaaS
- support JSON si nécessaire
- standard en production SaaS

---

### Utilisation :
- utilisateurs
- entreprises (tenants)
- interventions
- planning
- facturation
- logs

---

## ORM : Prisma

### Pourquoi :
- simple à utiliser
- migrations propres
- typage TypeScript
- productivité élevée

---

# ⚡ 7. TEMPS RÉEL

## ⚙️ Technologie : WebSockets (Socket.io)

### Pourquoi :
- communication live simple
- compatible Node.js/NestJS
- idéal pour suivi intervention

---

### Utilisation :
- mise à jour statut intervention
- notification bureau ↔ mobile
- suivi en temps réel (option futur GPS live)

---

# 🔐 8. AUTHENTIFICATION

## ⚙️ Technologie : JWT + Refresh Tokens

### Pourquoi :
- standard SaaS
- scalable
- stateless côté API

---

### Fonctionnalités :
- login sécurisé
- gestion rôles (admin, technicien, client)
- isolation multi-tenant

---

# ☁️ 9. STOCKAGE FICHIERS

## ⚙️ Technologie : S3 compatible (AWS S3 / Cloudflare R2)

### Pourquoi :
- scalable
- fiable
- pas dépendant du serveur backend

---

### Utilisation :
- photos interventions
- signatures
- documents PDF
- factures

---

# 💳 10. PAIEMENT / SAAS

## ⚙️ Technologie : Stripe

### Pourquoi :
- leader du marché SaaS
- simple à intégrer
- gestion abonnements native
- webhooks puissants

---

### Utilisation :
- abonnements Intervaneo
- gestion plans
- facturation automatique
- suspension comptes si impayé

---

# 📩 11. NOTIFICATIONS

## Email :
- SendGrid (ou Resend)

## SMS :
- Twilio

## Push mobile :
- Firebase Cloud Messaging (FCM)

---

### Utilisation :
- intervention en route
- retard
- arrivée technicien
- fin intervention

---

# 🌍 12. INTERNATIONALISATION (i18n)

## ⚙️ Technologie : next-i18next (web) + expo-localization (mobile)

### Langues :
- Français
- Anglais
- Espagnol

---

### Règles :
- aucune string hardcodée
- système centralisé
- extensible facilement

---

# ♿ 13. ACCESSIBILITÉ

Obligatoire dans tout le projet :
- navigation clavier (web)
- screen readers
- contrastes respectés
- composants accessibles
- UX mobile inclusive

---

# 🔒 14. SÉCURITÉ

- JWT + refresh token
- validation des inputs (Zod / class-validator)
- rate limiting API
- isolation stricte des entreprises (multi-tenant)
- logs sécurisés

---

# 🏗️ 15. ARCHITECTURE MULTI-TENANT

Chaque entreprise :
- données isolées
- users séparés
- interventions séparées

Option technique :
- colonne `tenant_id` partout
OU
- schéma PostgreSQL par entreprise (plus avancé)

---

# 🚀 16. PHILOSOPHIE DE DÉVELOPPEMENT

- MVP d’abord
- simplicité > complexité
- scalabilité progressive
- éviter le sur-engineering
- construire vite mais propre

---

# 🎯 17. STACK FINALE RÉSUMÉE

| Couche | Technologie |
|--------|------------|
| Web | Next.js |
| Mobile | Expo (React Native) |
| Backend | NestJS |
| DB | PostgreSQL |
| ORM | Prisma |
| Temps réel | Socket.io |
| Auth | JWT |
| Paiement | Stripe |
| Stockage | S3 / R2 |
| Notifications | FCM / SendGrid / Twilio |

---

# 🧠 18. CONCLUSION

Cette stack est choisie pour :
- rapidité de développement MVP
- robustesse SaaS long terme
- facilité de maintenance
- compatibilité mobile + web