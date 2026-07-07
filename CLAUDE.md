# 🤖 CLAUDE.md — Intervaneo (SaaS Gestion d’Interventions)

## 1. Contexte du projet

Intervaneo est une plateforme SaaS de gestion d’interventions terrain destinée aux entreprises de services (maintenance, artisans, dépannage, BTP, etc.).

Le système repose sur :
- une application web (gestion bureau / entreprise)
- une application mobile (techniciens terrain)
- une API backend centralisée
- une interface administrateur SaaS (gestion globale du produit)

Objectif : optimiser la gestion des interventions, fluidifier la communication et automatiser les flux métier.

---

## 2. Objectifs principaux

Claude doit contribuer à concevoir et développer une solution :

- simple et rapide à utiliser sur le terrain
- orientée productivité
- automatisant les notifications et processus métier
- scalable en mode SaaS multi-entreprise
- conforme RGPD
- accessible et inclusive
- multilingue (FR / EN / ES)

---

## 3. Stack technique (à proposer et justifier)

Claude doit proposer une stack moderne et cohérente.

### Contraintes obligatoires :
- Mobile : **Expo (React Native)** obligatoire
  - objectif : développement rapide sans complexité native
- API centralisée obligatoire
- architecture SaaS multi-tenant

### Attendus :
- Frontend web (React / Next.js recommandé)
- Backend (Node.js / NestJS recommandé)
- Base de données (PostgreSQL recommandé)
- Temps réel (WebSocket / Socket.io ou équivalent)
- Stockage fichiers (S3 compatible)
- Auth (JWT / OAuth2)

---

## 4. Architecture globale

### 📱 Mobile (technicien)
- liste des interventions
- détails intervention
- bouton “Itinéraire”
- changement de statut
- photos / preuves
- signature client
- notifications push

---

### 💻 Web (entreprise)
- tableau de bord
- planning
- gestion interventions
- clients et techniciens
- facturation
- reporting

---

### 🧠 Backend API
- logique métier
- multi-tenant (isolation par entreprise)
- authentification
- gestion fichiers
- notifications
- temps réel

---

### 🛠 Admin SaaS (Intervaneo)
- gestion des entreprises clientes
- gestion abonnements
- intégration Stripe
- suivi paiements
- métriques (MRR, churn, croissance)
- gestion des plans

---

## 5. Fonctionnalités principales

### 5.1 Interventions
- création / modification / suppression
- assignation technicien
- statuts :
  - planned
  - on_route
  - in_progress
  - completed
  - cancelled

---

### 5.2 Navigation GPS
- bouton “Start route”
- ouverture Google Maps / Apple Plans
- itinéraire automatique
- option d’ETA

---

### 5.3 Notifications client
- email / SMS :
  - technicien en route
  - heure estimée d’arrivée
  - retard
  - fin d’intervention

---

### 5.4 Temps réel
- synchronisation web / mobile
- mise à jour statut live
- suivi intervention

---

### 5.5 Facturation
- génération PDF
- export
- paiement (Stripe côté SaaS + option client final)

---

## 6. SaaS & business model

### Multi-tenant obligatoire
Chaque entreprise possède :
- ses utilisateurs
- ses données
- ses interventions isolées

---

### Stripe (obligatoire)
- abonnements mensuels
- gestion des plans
- webhooks Stripe
- statut paiement
- suspension automatique en cas de non-paiement

---

### Plans :
- Starter
- Pro
- Enterprise

---

## 7. Internationalisation (i18n)

Langues obligatoires :
- Français (FR)
- Anglais (EN)
- Espagnol (ES)

### Règles :
- aucune string hardcodée
- système i18n centralisé
- architecture extensible (ajout de langues facile)

---

## 8. Accessibilité (A11Y)

Obligatoire :
- navigation clavier complète
- compatibilité screen readers
- contrastes respectés
- labels explicites
- UX mobile inclusive
- tailles adaptables

---

## 9. RGPD

Intervaneo doit être conforme RGPD :

- minimisation des données
- droit à suppression
- export des données utilisateur
- consentement explicite (web)
- chiffrement des données sensibles
- logs sécurisés

---

## 10. Sécurité

- JWT auth
- refresh tokens
- isolation multi-tenant stricte
- rate limiting API
- validation des inputs
- logs d’activité

---

## 11. UX / UI

- ultra simple
- orienté terrain
- actions rapides (1–2 clics max)
- mobile-first
- design SaaS moderne et professionnel

---

## 12. Notifications

- push mobile (Firebase Cloud Messaging)
- email (Sendgrid ou équivalent)
- SMS (Twilio ou équivalent)

---

## 13. Performance

- pagination API
- lazy loading frontend
- optimisation mobile
- architecture scalable

---

## 14. Règles de développement

Claude doit :
- privilégier un MVP fonctionnel avant complexité
- proposer des choix techniques justifiés
- éviter le sur-engineering inutile
- documenter les décisions
- penser évolutivité SaaS dès le départ

---

## 15. MVP (priorité)

### Phase 1
- auth
- création intervention
- assignation technicien
- app mobile Expo basique
- statut intervention
- GPS navigation

### Phase 2
- notifications client
- planning web
- photos + signature

### Phase 3
- Stripe SaaS complet
- admin panel Intervaneo
- multi-tenant avancé

---

## 16. Vision finale

Intervaneo est conçu pour devenir :

> Une plateforme SaaS de référence pour la gestion intelligente des interventions terrain, connectant en temps réel entreprises, techniciens et clients.

---

## 17. Consigne finale

Claude doit prioriser :
- simplicité
- efficacité terrain
- architecture scalable
- conformité RGPD
- accessibilité
- i18n dès le départ