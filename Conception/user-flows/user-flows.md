# User Flows — Intervaneo Phase 1 MVP

---

## Flow 1 — Authentification (tous utilisateurs)

```
[Écran Login]
    │
    ├─ Email + Mot de passe ──► [API POST /auth/login]
    │                                   │
    │                          ┌────────┴────────┐
    │                     Succès               Échec
    │                          │                 │
    │               [JWT + Refresh Token]   [Erreur affichée]
    │                          │
    │              ┌───────────┴───────────┐
    │         role = manager          role = technician
    │              │                        │
    │        [Dashboard Web]         [Liste interventions
    │                                      Mobile]
    │
    └─ [Refresh Token expiré] ──► [Redirect Login]
```

---

## Flow 2 — Gestionnaire crée et assigne une intervention

```
[Dashboard / Liste interventions]
    │
    └─► [Clic "Nouvelle intervention"]
            │
            ▼
    [Formulaire création]
        ├─ Recherche / création client
        ├─ Adresse intervention
        ├─ Date et heure
        ├─ Description du problème
        └─ Sélection technicien
            │
            ▼
    [Clic "Créer"]
            │
            ▼
    [API POST /interventions]
            │
         Succès
            │
            ├─► [Intervention créée — statut: planned]
            │
            ├─► [Socket.io broadcast → client web mis à jour]
            │
            └─► [Notification push → technicien assigné]
                        │
                        ▼
              [Technicien voit la nouvelle
               intervention sur son mobile]
```

---

## Flow 3 — Technicien traite une intervention (Mobile)

```
[Ouverture app mobile]
    │
    ▼
[Liste interventions du jour]
    │
    └─► [Clic sur une intervention]
            │
            ▼
    [Détail intervention]
        ├─ Nom / adresse client
        ├─ Description
        └─ Statut actuel: planned
            │
            ▼
    [Clic "Y aller"]
            │
            ├─► [API PATCH /interventions/:id/status → on_route]
            │
            ├─► [Ouverture Google Maps / Apple Plans]
            │
            └─► [Socket.io → gestionnaire voit statut "En route"]
            │
            ▼
    [Arrivée sur site]
    [Clic "Démarrer l'intervention"]
            │
            ├─► [API PATCH /interventions/:id/status → in_progress]
            └─► [Socket.io → mise à jour gestionnaire]
            │
            ▼
    [Fin d'intervention]
    [Clic "Terminer"]
            │
            ├─► [API PATCH /interventions/:id/status → completed]
            └─► [Socket.io → mise à jour gestionnaire]
```

---

## Flow 4 — Gestionnaire gère ses techniciens

```
[Section "Techniciens"]
    │
    ├─► [Voir la liste des techniciens]
    │       └─ Nom, statut (actif/inactif), nb interventions
    │
    ├─► [Inviter un technicien]
    │       ├─ Saisie email
    │       ├─ API POST /users/invite
    │       └─ Email d'invitation envoyé → technicien crée son mot de passe
    │
    └─► [Désactiver un technicien]
            ├─ API PATCH /users/:id → active: false
            └─ Le technicien ne peut plus se connecter
```

---

## Workflow des statuts d'intervention

```
                    ┌─────────────┐
                    │   planned   │  ← Statut initial à la création
                    └──────┬──────┘
                           │ Technicien clique "Y aller"
                           ▼
                    ┌─────────────┐
                    │  on_route   │
                    └──────┬──────┘
                           │ Technicien clique "Démarrer"
                           ▼
                    ┌─────────────┐
                    │ in_progress │
                    └──────┬──────┘
                           │ Technicien clique "Terminer"
                           ▼
                    ┌─────────────┐
                    │  completed  │  ← État final positif
                    └─────────────┘

    À tout moment (sauf completed) :
                    ┌─────────────┐
                    │  cancelled  │  ← Gestionnaire uniquement
                    └─────────────┘
```

---

## Notes UX Phase 1

- Chaque changement de statut est irréversible (sauf annulation par le gestionnaire)
- Le technicien ne voit que les interventions qui lui sont assignées
- Le gestionnaire voit toutes les interventions de son entreprise
- La mise à jour de statut est propagée via Socket.io en < 2 secondes
