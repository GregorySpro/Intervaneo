# Design API — Intervaneo Phase 1 MVP

Base URL : `https://api.intervaneo.com/v1`
Auth : Bearer JWT dans le header `Authorization`
Format : JSON
Conventions : REST, snake_case pour les champs, camelCase dans les DTOs TypeScript

---

## Authentification

### POST /auth/login
Connexion d'un utilisateur.

**Body :**
```json
{
  "email": "thomas@entreprise.fr",
  "password": "motdepasse123"
}
```

**Réponse 200 :**
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ...",
  "user": {
    "id": "uuid",
    "email": "thomas@entreprise.fr",
    "firstName": "Thomas",
    "lastName": "Dubois",
    "role": "technician",
    "tenantId": "uuid"
  }
}
```

**Erreurs :** `401` Credentials invalides

---

### POST /auth/refresh
Renouvelle l'access token.

**Body :**
```json
{ "refreshToken": "eyJ..." }
```

**Réponse 200 :**
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ..."
}
```

**Erreurs :** `401` Refresh token invalide ou expiré

---

### POST /auth/logout
Révoque le refresh token.

**Headers :** `Authorization: Bearer {accessToken}`

**Réponse 200 :**
```json
{ "message": "Déconnecté avec succès" }
```

---

## Utilisateurs

### GET /users/me
Profil de l'utilisateur connecté.

**Réponse 200 :**
```json
{
  "id": "uuid",
  "email": "marie@entreprise.fr",
  "firstName": "Marie",
  "lastName": "Martin",
  "role": "manager",
  "phone": "+33612345678",
  "isActive": true,
  "tenantId": "uuid"
}
```

---

### GET /users
Liste des utilisateurs du tenant (managers uniquement).

**Query params :**
- `role` : `manager` | `technician`
- `isActive` : `true` | `false`

**Réponse 200 :**
```json
{
  "data": [
    {
      "id": "uuid",
      "firstName": "Thomas",
      "lastName": "Dubois",
      "email": "thomas@entreprise.fr",
      "role": "technician",
      "isActive": true
    }
  ],
  "total": 5
}
```

**Accès :** Manager uniquement

---

### POST /users/invite
Invite un nouveau technicien par email.

**Body :**
```json
{
  "email": "nouveau@entreprise.fr",
  "firstName": "Prénom",
  "lastName": "Nom",
  "role": "technician",
  "phone": "+33612345678"
}
```

**Réponse 201 :**
```json
{
  "id": "uuid",
  "email": "nouveau@entreprise.fr",
  "message": "Invitation envoyée"
}
```

**Accès :** Manager uniquement
**Erreurs :** `409` Email déjà utilisé

---

### PATCH /users/:id
Mise à jour d'un utilisateur.

**Body (champs optionnels) :**
```json
{
  "firstName": "Thomas",
  "lastName": "Dubois",
  "phone": "+33612345678",
  "isActive": false
}
```

**Réponse 200 :** Utilisateur mis à jour

**Accès :** Manager (pour ses techniciens) | Utilisateur lui-même (ses propres infos)
**Erreurs :** `403` Tentative de modifier un utilisateur d'un autre tenant

---

## Clients

### GET /clients
Liste des clients du tenant.

**Query params :**
- `search` : recherche par nom ou email
- `page` : numéro de page (défaut: 1)
- `limit` : résultats par page (défaut: 20, max: 100)

**Réponse 200 :**
```json
{
  "data": [
    {
      "id": "uuid",
      "firstName": "Sophie",
      "lastName": "Bernard",
      "email": "sophie@email.fr",
      "phone": "+33612345678"
    }
  ],
  "total": 42,
  "page": 1,
  "limit": 20
}
```

---

### POST /clients
Création d'un client.

**Body :**
```json
{
  "firstName": "Sophie",
  "lastName": "Bernard",
  "email": "sophie@email.fr",
  "phone": "+33612345678",
  "address": {
    "label": "Domicile",
    "addressLine": "12 rue de la Paix",
    "city": "Paris",
    "postalCode": "75001",
    "country": "FR",
    "isDefault": true
  }
}
```

**Réponse 201 :** Client créé avec son adresse

---

### GET /clients/:id
Détail d'un client.

**Réponse 200 :**
```json
{
  "id": "uuid",
  "firstName": "Sophie",
  "lastName": "Bernard",
  "email": "sophie@email.fr",
  "phone": "+33612345678",
  "addresses": [
    {
      "id": "uuid",
      "label": "Domicile",
      "addressLine": "12 rue de la Paix",
      "city": "Paris",
      "postalCode": "75001",
      "isDefault": true
    }
  ]
}
```

---

## Interventions

### GET /interventions
Liste des interventions du tenant.

**Query params :**
- `status` : `planned` | `on_route` | `in_progress` | `completed` | `cancelled`
- `technicianId` : filtrer par technicien
- `clientId` : filtrer par client
- `dateFrom` / `dateTo` : plage de dates (ISO 8601)
- `page` / `limit` : pagination

**Réponse 200 :**
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Réparation chaudière",
      "status": "planned",
      "scheduledAt": "2026-07-07T09:00:00Z",
      "client": {
        "id": "uuid",
        "firstName": "Sophie",
        "lastName": "Bernard"
      },
      "technician": {
        "id": "uuid",
        "firstName": "Thomas",
        "lastName": "Dubois"
      },
      "addressLine": "12 rue de la Paix",
      "city": "Paris",
      "postalCode": "75001"
    }
  ],
  "total": 24,
  "page": 1,
  "limit": 20
}
```

**Note :** Pour un technicien, ne retourne que ses propres interventions.

---

### POST /interventions
Création d'une intervention.

**Body :**
```json
{
  "title": "Réparation chaudière",
  "description": "Chaudière en panne, plus de chauffage",
  "clientId": "uuid",
  "technicianId": "uuid",
  "scheduledAt": "2026-07-07T09:00:00Z",
  "addressLine": "12 rue de la Paix",
  "city": "Paris",
  "postalCode": "75001",
  "country": "FR",
  "notes": "Sonnette en panne, appeler avant d'arriver"
}
```

**Réponse 201 :** Intervention créée (statut: `planned`)

**Accès :** Manager uniquement
**Effets :** Socket.io broadcast + push notification au technicien

---

### GET /interventions/:id
Détail d'une intervention.

**Réponse 200 :**
```json
{
  "id": "uuid",
  "title": "Réparation chaudière",
  "description": "Chaudière en panne, plus de chauffage",
  "status": "planned",
  "scheduledAt": "2026-07-07T09:00:00Z",
  "client": { "id": "uuid", "firstName": "Sophie", "lastName": "Bernard", "phone": "+33612345678" },
  "technician": { "id": "uuid", "firstName": "Thomas", "lastName": "Dubois" },
  "addressLine": "12 rue de la Paix",
  "city": "Paris",
  "postalCode": "75001",
  "country": "FR",
  "latitude": 48.8698,
  "longitude": 2.3309,
  "notes": "Sonnette en panne, appeler avant d'arriver",
  "statusHistory": [
    {
      "oldStatus": null,
      "newStatus": "planned",
      "changedBy": { "firstName": "Marie", "lastName": "Martin" },
      "createdAt": "2026-07-06T14:00:00Z"
    }
  ],
  "createdAt": "2026-07-06T14:00:00Z",
  "updatedAt": "2026-07-06T14:00:00Z"
}
```

---

### PATCH /interventions/:id
Mise à jour d'une intervention (titre, description, date, technicien, adresse).

**Body (champs optionnels) :**
```json
{
  "title": "Réparation chaudière — urgent",
  "scheduledAt": "2026-07-07T08:00:00Z",
  "technicianId": "uuid",
  "notes": "Apporter pièce de rechange"
}
```

**Accès :** Manager uniquement
**Erreurs :** `400` Modification interdite sur une intervention `completed` ou `cancelled`

---

### PATCH /interventions/:id/status
Changement de statut d'une intervention.

**Body :**
```json
{ "status": "on_route" }
```

**Transitions autorisées :**
| Rôle | De | Vers |
|------|-----|------|
| Technician | `planned` | `on_route` |
| Technician | `on_route` | `in_progress` |
| Technician | `in_progress` | `completed` |
| Manager | Tout sauf `completed` | `cancelled` |

**Réponse 200 :** Intervention avec nouveau statut

**Effets :**
- Enregistrement dans `intervention_status_logs`
- Socket.io broadcast dans la room du tenant
- (Phase 2) Notification email/SMS au client si `on_route`

**Erreurs :**
- `400` Transition de statut invalide
- `403` Technicien tentant de modifier une intervention qui n'est pas la sienne

---

## Events Socket.io

| Event | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `intervention:created` | Serveur → Client | `{ intervention }` | Nouvelle intervention créée |
| `intervention:updated` | Serveur → Client | `{ id, ...changes }` | Intervention modifiée |
| `intervention:status_changed` | Serveur → Client | `{ id, oldStatus, newStatus }` | Statut mis à jour |
| `intervention:assigned` | Serveur → Technicien | `{ intervention }` | Intervention assignée au technicien |

Tous les événements sont émis dans la room `tenant:{tenantId}`.

---

## Codes d'erreur

| Code | Signification |
|------|--------------|
| `400` | Validation échouée (body invalide, transition interdite) |
| `401` | Token manquant ou expiré |
| `403` | Action non autorisée pour ce rôle ou ce tenant |
| `404` | Ressource introuvable |
| `409` | Conflit (ex: email déjà utilisé) |
| `429` | Rate limit dépassé |
| `500` | Erreur interne serveur |

**Format d'erreur standard :**
```json
{
  "statusCode": 403,
  "error": "Forbidden",
  "message": "Vous n'avez pas accès à cette ressource"
}
```
