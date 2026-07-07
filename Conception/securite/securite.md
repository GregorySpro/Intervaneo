# Document Sécurité — Intervaneo Phase 1 MVP

---

## 1. Modèle de menaces (Threat Model)

### Acteurs malveillants identifiés
| Acteur | Vecteur | Impact potentiel |
|--------|---------|-----------------|
| Utilisateur malveillant (tenant A) | Accès données tenant B | Fuite de données clients |
| Technicien mal intentionné | Modification interventions d'autres techniciens | Fraude opérationnelle |
| Attaquant externe | Brute force login | Compromission de comptes |
| Attaquant externe | Injection SQL / API abuse | Corruption ou vol de données |
| MITM | Interception réseau | Vol de tokens |

---

## 2. Authentification

### JWT Strategy

```
Access Token  → durée : 15 minutes
Refresh Token → durée : 7 jours, stocké hashé en base
```

**Règles :**
- Access token signé avec `RS256` (asymétrique) — clé privée uniquement sur l'API
- Refresh token : rotation à chaque usage (Refresh Token Rotation)
- Si un refresh token révoqué est présenté → révocation de tous les tokens de la session (détection de réutilisation)
- Stockage côté client :
  - Web : cookie `httpOnly; Secure; SameSite=Strict` (protection XSS)
  - Mobile : `expo-secure-store` (keychain iOS / keystore Android)

### Password Policy
- Longueur minimum : 8 caractères
- Hash : `bcrypt` avec coût ≥ 12
- Pas de limite de complexité imposée (entropie suffisante)
- Tentatives échouées : rate limiting (voir section 4)

---

## 3. Contrôle d'accès (RBAC)

### Matrice des permissions

| Action | Manager | Technicien |
|--------|---------|-----------|
| Créer une intervention | ✅ | ❌ |
| Voir toutes les interventions du tenant | ✅ | ❌ (ses seules) |
| Modifier une intervention | ✅ | ❌ |
| Annuler une intervention | ✅ | ❌ |
| Changer le statut (ses interventions) | ❌ | ✅ |
| Inviter des utilisateurs | ✅ | ❌ |
| Désactiver des utilisateurs | ✅ | ❌ |
| Voir les clients | ✅ | ✅ (intervention associée) |
| Créer des clients | ✅ | ❌ |

**Implémentation NestJS :**
```typescript
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('manager')
@Post('interventions')
create(@CurrentUser() user: JwtPayload, @Body() dto: CreateInterventionDto) {
  return this.interventionsService.create(user.tenantId, user.userId, dto);
}
```

---

## 4. Rate Limiting

```typescript
// NestJS ThrottlerModule
{
  ttl: 60,        // fenêtre de 60 secondes
  limit: 30,      // 30 requêtes max par fenêtre (endpoints standard)
}

// Endpoints sensibles (login, invite)
{
  ttl: 300,       // 5 minutes
  limit: 5,       // 5 tentatives max
}
```

**Comportement :**
- Réponse `429 Too Many Requests` avec header `Retry-After`
- IP bloquée temporairement après dépassement répété
- Logs des tentatives bloquées

---

## 5. Validation des entrées

### Principe : valider tout à l'entrée de l'API, rejeter par défaut

```typescript
// class-validator sur tous les DTOs
export class CreateInterventionDto {
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  @Trim()
  title: string;

  @IsUUID()
  clientId: string;

  @IsUUID()
  @IsOptional()
  technicianId?: string;

  @IsDateString()
  scheduledAt: string;

  @IsString()
  @MaxLength(500)
  @Trim()
  addressLine: string;

  @IsPostalCode('FR')
  postalCode: string;
}
```

**Règles globales :**
- Aucune string n'est injectée directement en SQL (Prisma ORM — requêtes paramétrées uniquement)
- Toutes les IDs passées par le client sont validées `IsUUID()`
- Le `tenant_id` est **toujours** extrait du JWT, jamais du body
- Taille max des champs texte définie et enforced
- Pas d'interpolation de string dans les requêtes DB

---

## 6. Isolation multi-tenant

### Double protection

**Couche 1 — Application (NestJS) :**
Chaque service filtre automatiquement par `tenantId` extrait du JWT.

**Couche 2 — Base de données (Supabase RLS) :**
RLS activé sur toutes les tables. Même si la couche application est compromise, la BDD refuse l'accès cross-tenant.

```sql
-- Test d'isolation : toujours exécuter ce type de test avant déploiement
SELECT * FROM interventions WHERE tenant_id != current_user_tenant(); -- doit retourner 0 lignes
```

---

## 7. Sécurité des headers HTTP

```typescript
// NestJS Helmet middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],  // Tailwind inline styles
      imgSrc: ["'self'", "data:", "https://*.supabase.co"],
      connectSrc: ["'self'", "wss://api.intervaneo.com"],
    },
  },
  hsts: { maxAge: 31536000, includeSubDomains: true },
}));
```

Headers obligatoires :
- `Strict-Transport-Security` (HSTS)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Content-Security-Policy`
- `Referrer-Policy: strict-origin-when-cross-origin`

---

## 8. Logs de sécurité

### Événements logués obligatoirement

| Événement | Niveau | Données loguées |
|-----------|--------|-----------------|
| Connexion réussie | INFO | userId, tenantId, IP, timestamp |
| Connexion échouée | WARN | email (masqué), IP, timestamp |
| Rate limit déclenché | WARN | IP, endpoint, timestamp |
| Accès refusé (403) | WARN | userId, resource, action, timestamp |
| Changement de statut intervention | INFO | userId, interventionId, old→new, timestamp |
| Invitation utilisateur | INFO | managerId, invitedEmail, timestamp |
| Désactivation compte | WARN | managerId, targetUserId, timestamp |

### Règles sur les logs
- **Jamais de mot de passe** dans les logs (même masqué)
- **Jamais de token JWT** dans les logs
- Emails masqués : `t***@e***.fr`
- Rétention : 90 jours
- Logs centralisés (service externe : Axiom, Better Stack, ou équivalent)

---

## 9. Sécurité des fichiers (Supabase Storage — Phase 2)

- URLs signées temporaires (max 1 heure) pour accéder aux fichiers
- Validation MIME type côté API avant upload
- Taille max par fichier : 10 MB
- Extension autorisées : `.jpg`, `.jpeg`, `.png`, `.pdf`
- Les fichiers sont stockés dans des buckets isolés par `tenantId`

---

## 10. Checklist sécurité — Phase 1

### API
- [ ] HTTPS obligatoire (redirection HTTP → HTTPS)
- [ ] JWT RS256 avec rotation des refresh tokens
- [ ] bcrypt coût 12+ pour les mots de passe
- [ ] Rate limiting sur tous les endpoints, strict sur /auth
- [ ] Validation class-validator sur tous les DTOs
- [ ] tenant_id toujours extrait du JWT
- [ ] Aucune requête SQL par interpolation (Prisma uniquement)
- [ ] Headers Helmet configurés
- [ ] CORS restreint aux domaines autorisés

### Base de données
- [ ] RLS activé sur toutes les tables
- [ ] Policies RLS testées unitairement
- [ ] Index sur tenant_id toutes tables
- [ ] Connexion via SSL uniquement

### Frontend
- [ ] Tokens en cookie httpOnly (pas localStorage)
- [ ] CSP configurée
- [ ] Pas de données sensibles dans les URL params
- [ ] Validation côté client (UX) + côté serveur (sécurité)

### Mobile
- [ ] Tokens dans expo-secure-store
- [ ] Pas de logs de tokens ou mots de passe
- [ ] Certificate pinning (Phase 2)

### Opérationnel
- [ ] Variables d'environnement en secrets (pas dans le code)
- [ ] Dépendances auditées (`npm audit`) avant déploiement
- [ ] Accès Supabase service key limité à l'API uniquement
- [ ] Alertes sur les erreurs 5xx et pics de 4xx
