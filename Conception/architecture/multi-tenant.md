# Stratégie Multi-Tenant — Intervaneo

---

## Approche retenue : tenant_id + Row Level Security (RLS)

### Pourquoi ce choix

| Critère | tenant_id + RLS | Schéma par tenant |
|---------|-----------------|-------------------|
| Simplicité | ✅ | ❌ Migrations complexes |
| Compatibilité Supabase | ✅ Natif | ⚠️ Complexe |
| Performance | ✅ Avec index | ✅ |
| Isolation sécurité | ✅ RLS enforced DB-level | ✅ |
| Scalabilité | ✅ | ⚠️ Limite connexions PG |
| Evolutivité | ✅ | ❌ Difficile à merger |

**Verdict :** `tenant_id` + RLS est le standard recommandé par Supabase pour un SaaS multi-tenant. C'est le choix le plus professionnel et maintenable pour notre scale cible.

---

## Implémentation

### 1. Colonne tenant_id sur toutes les tables

Toutes les tables métier ont une colonne `tenant_id UUID NOT NULL FK → tenants.id`.

Les index sur `tenant_id` garantissent des performances optimales même avec des millions de lignes.

### 2. Row Level Security côté Supabase

RLS est activé sur toutes les tables. Les politiques garantissent qu'un utilisateur authentifié ne peut accéder qu'aux données de son propre tenant.

```sql
-- Principe général appliqué à chaque table
ALTER TABLE [table] ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation" ON [table]
  FOR ALL TO authenticated
  USING (tenant_id = get_user_tenant_id());

-- Fonction utilitaire
CREATE OR REPLACE FUNCTION get_user_tenant_id()
RETURNS UUID AS $$
  SELECT tenant_id FROM users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;
```

### 3. Injection du tenant_id côté API (NestJS)

Le `tenant_id` est **toujours extrait du JWT**, jamais fourni par le client.

```typescript
// Décorateur NestJS — extrait automatiquement le tenantId du JWT
@Get()
async getInterventions(@CurrentUser() user: JwtPayload) {
  return this.interventionsService.findAll(user.tenantId);
}

// Service — tenant_id injecté automatiquement
async findAll(tenantId: string) {
  return this.prisma.intervention.findMany({
    where: { tenantId }, // ← jamais fourni par le body/params client
  });
}
```

### 4. Validation systématique

Avant toute opération cross-entités (ex: assigner un technicien à une intervention), l'API vérifie que **toutes les entités appartiennent au même tenant** :

```typescript
async assignTechnician(interventionId: string, technicianId: string, tenantId: string) {
  const [intervention, technician] = await Promise.all([
    this.prisma.intervention.findFirst({
      where: { id: interventionId, tenantId } // ← double vérification tenant
    }),
    this.prisma.user.findFirst({
      where: { id: technicianId, tenantId, role: 'technician' }
    })
  ]);

  if (!intervention || !technician) throw new ForbiddenException();
  // ...
}
```

---

## Isolation des WebSockets (Socket.io)

Chaque tenant a sa propre "room" Socket.io. Les événements ne sont jamais broadcastés entre tenants.

```typescript
// Connexion : le client rejoint automatiquement la room de son tenant
handleConnection(socket: Socket) {
  const user = this.jwtService.verify(socket.handshake.auth.token);
  socket.join(`tenant:${user.tenantId}`);
}

// Émission : toujours dans la room du tenant concerné
emitInterventionUpdate(tenantId: string, data: any) {
  this.server.to(`tenant:${tenantId}`).emit('intervention:updated', data);
}
```

---

## Limites par plan (à enforcer Phase 3)

| Limite | Starter | Pro | Enterprise |
|--------|---------|-----|------------|
| Techniciens | 3 | 15 | Illimité |
| Interventions/mois | 100 | 1000 | Illimité |
| Stockage fichiers | 1 Go | 10 Go | Illimité |
| Support | Email | Prioritaire | Dédié |

Ces limites seront vérifiées dans des guards NestJS en Phase 3 lors de l'intégration Stripe.
