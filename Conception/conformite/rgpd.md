# Document RGPD — Intervaneo Phase 1 MVP

Date : 06/07/2026
Version : 1.0

---

## 1. Responsable de traitement

**Intervaneo SAS**
Responsable : Gregory Sergent
Contact DPO : gregorysergentpro@gmail.com

---

## 2. Données collectées

### 2.1 Utilisateurs (managers et techniciens)

| Donnée | Finalité | Base légale | Durée de conservation |
|--------|----------|-------------|----------------------|
| Nom, prénom | Identification, affichage | Contrat | Durée du contrat + 3 ans |
| Email | Authentification, notifications | Contrat | Durée du contrat + 3 ans |
| Téléphone | Contact, notifications | Intérêt légitime | Durée du contrat + 3 ans |
| Mot de passe (hash bcrypt) | Authentification | Contrat | Durée du contrat |
| Rôle | Contrôle d'accès | Contrat | Durée du contrat |
| Date de création du compte | Gestion | Intérêt légitime | Durée du contrat + 3 ans |
| Logs de connexion (IP, timestamp) | Sécurité | Intérêt légitime | 90 jours |

### 2.2 Clients finaux des entreprises

| Donnée | Finalité | Base légale | Durée de conservation |
|--------|----------|-------------|----------------------|
| Nom, prénom | Identification intervention | Contrat (responsabilité du tenant) | Durée contrat tenant + 3 ans |
| Email | Notifications (Phase 2) | Consentement | Jusqu'à retrait |
| Téléphone | Contact technicien, notifications | Contrat | Durée contrat tenant + 3 ans |
| Adresse | Localisation intervention | Contrat | Durée contrat tenant + 3 ans |

### 2.3 Interventions

| Donnée | Finalité | Base légale | Durée |
|--------|----------|-------------|-------|
| Titre, description | Suivi opérationnel | Contrat | 5 ans (facturation) |
| Statuts + historique | Traçabilité | Intérêt légitime | 5 ans |
| Notes, commentaires | Qualité service | Intérêt légitime | 5 ans |
| Coordonnées GPS (adresse) | Navigation technicien | Contrat | 5 ans |

---

## 3. Sous-traitants (sous-traitants de données)

| Sous-traitant | Rôle | Pays | Garanties |
|---------------|------|------|-----------|
| Supabase | Base de données, stockage | USA / EU | DPA signé, clause contractuelles types |
| Render / Railway | Hébergement API | USA | DPA signé, clause contractuelles types |
| Vercel | Hébergement frontend | USA | DPA signé |
| SendGrid (Twilio) | Emails transactionnels | USA | DPA signé, Privacy Shield |
| Firebase (Google) | Notifications push | USA | DPA signé |

**Note :** Pour les transferts hors UE, des garanties appropriées sont en place (clauses contractuelles types, décision d'adéquation).

---

## 4. Droits des personnes

### 4.1 Droits applicables

- **Droit d'accès** (Art. 15 RGPD) — l'utilisateur peut demander toutes ses données
- **Droit de rectification** (Art. 16) — correction des données inexactes
- **Droit à l'effacement** (Art. 17) — suppression du compte et des données
- **Droit à la portabilité** (Art. 20) — export des données en JSON/CSV
- **Droit d'opposition** (Art. 21) — opposition au traitement (marketing)
- **Droit à la limitation** (Art. 18) — gel du traitement

### 4.2 Exercice des droits

- Via email : gregorysergentpro@gmail.com
- Délai de réponse : 1 mois maximum (Art. 12 RGPD)
- En Phase 1 : traitement manuel
- En Phase 3 : interface self-service dans le compte utilisateur

---

## 5. Mesures techniques de protection

### Chiffrement
- Mots de passe : hashés avec **bcrypt** (coût minimum 12)
- Communications : **HTTPS/TLS 1.3** obligatoire (web + mobile + API)
- Base de données : chiffrement au repos (Supabase — AES-256)
- Tokens JWT : signés avec clé secrète forte (HS256 minimum, RS256 recommandé)
- Refresh tokens : stockés hashés en base, rotés à chaque usage

### Isolation des données
- Multi-tenant : `tenant_id` sur toutes les tables + RLS Supabase
- Aucune donnée cross-tenant ne peut être accédée par un autre tenant
- Les techniciens ne voient que leurs propres interventions

### Minimisation
- Collecte limitée au strict nécessaire pour la Phase 1
- Pas de tracking comportemental
- Logs d'accès conservés 90 jours uniquement

---

## 6. Consentement

### Cas nécessitant un consentement explicite
- Envoi d'emails marketing (hors scope Phase 1)
- Notifications par SMS au client final (Phase 2)
- Cookies analytics (si intégrés ultérieurement)

### Phase 1
- Pas de cookies tiers
- Pas d'analytics externes
- Consentement implicite via acceptation des CGU à la création du compte

---

## 7. Violations de données (Art. 33-34 RGPD)

### Procédure
1. Détection de la violation
2. Évaluation du risque (< 24h)
3. Si risque élevé : notification CNIL sous 72h
4. Si risque pour les personnes : notification des personnes concernées
5. Documentation de l'incident

### Contact CNIL
- Déclaration en ligne : notifications.cnil.fr
- En cas de doute : notifier par précaution

---

## 8. Registre des activités de traitement (RAT)

Conformément à l'Art. 30 RGPD, un registre est tenu à jour et disponible sur demande de la CNIL.

| N° | Traitement | Finalité | Base légale | Responsable |
|----|-----------|----------|-------------|-------------|
| 1 | Gestion des comptes utilisateurs | Accès plateforme | Contrat | Intervaneo |
| 2 | Gestion des interventions | Service principal | Contrat | Tenant (délégué) |
| 3 | Logs de sécurité | Sécurité SI | Intérêt légitime | Intervaneo |
| 4 | Notifications email | Transactionnel | Contrat | Intervaneo |
| 5 | Facturation Stripe (Phase 3) | Obligation légale | Obligation légale | Intervaneo |

---

## 9. Privacy by Design — Checklist Phase 1

- [x] Pas de données collectées sans finalité définie
- [x] Isolation multi-tenant par défaut (RLS)
- [x] Mots de passe jamais stockés en clair
- [x] HTTPS obligatoire
- [x] Tokens avec expiration courte (15 min access token)
- [x] Logs d'accès avec durée limitée (90 jours)
- [x] Aucun cookie tiers en Phase 1
- [ ] Interface d'export des données (Phase 3)
- [ ] Interface de suppression de compte (Phase 3)
- [ ] Bannière de consentement cookies si analytics ajoutés
