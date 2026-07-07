# Personas — Intervaneo (Phase 1 MVP)

---

## Persona 1 — Thomas, Technicien terrain

| Attribut | Détail |
|----------|--------|
| **Âge** | 34 ans |
| **Métier** | Technicien en chauffage/plomberie |
| **Employeur** | PME de 8 techniciens |
| **Équipement** | Smartphone Android (Samsung) |
| **Niveau tech** | Moyen — utilise WhatsApp, Google Maps |

### Contexte
Thomas passe ses journées en déplacement. Il reçoit ses interventions le matin par message ou appel téléphonique. Il perd régulièrement du temps à chercher les adresses, à appeler le bureau pour avoir des détails sur les clients, et à noter ses comptes-rendus sur papier.

### Objectifs
- Connaître ses interventions du jour en un coup d'œil
- Naviguer vers le client sans effort
- Mettre à jour le statut rapidement (sans ressaisie)
- Prendre des photos de preuve

### Frustrations
- Trop d'appels téléphoniques avec le bureau
- Informations éparpillées (SMS, appels, papier)
- Perd du temps à cause d'adresses mal communiquées
- Ne sait pas toujours si le client est informé de son arrivée

### Besoins Phase 1
- Voir la liste de ses interventions du jour
- Accéder aux détails client (nom, adresse, problème)
- Lancer la navigation GPS en 1 clic
- Changer le statut de l'intervention (en route, en cours, terminée)

---

## Persona 2 — Marie, Gestionnaire de bureau

| Attribut | Détail |
|----------|--------|
| **Âge** | 44 ans |
| **Rôle** | Responsable opérationnelle |
| **Entreprise** | PME de maintenance industrielle (12 techniciens) |
| **Équipement** | PC Windows, 2 écrans |
| **Niveau tech** | Bon — utilise Excel, outils de gestion basiques |

### Contexte
Marie coordonne les interventions depuis le bureau. Elle gère les appels clients, planifie les techniciens et suit les interventions en temps réel. Elle passe trop de temps au téléphone pour relancer les techniciens ou informer les clients.

### Objectifs
- Créer et assigner des interventions rapidement
- Savoir en temps réel où en sont les techniciens
- Réduire le nombre d'appels entrants/sortants
- Avoir une vue globale sur la journée

### Frustrations
- Ne sait pas si le technicien est bien en route
- Les clients rappellent pour savoir où est le technicien
- Saisie en double (Excel + appels)
- Pas de trace écrite des échanges

### Besoins Phase 1
- Créer une intervention avec client + technicien assigné
- Voir le statut de chaque intervention en temps réel
- Avoir une vue liste claire des interventions du jour

---

## Persona 3 — Julien, Administrateur SaaS Intervaneo

| Attribut | Détail |
|----------|--------|
| **Âge** | 29 ans |
| **Rôle** | Co-fondateur / Ops Intervaneo |
| **Équipement** | Mac, accès back-office |
| **Niveau tech** | Expert |

### Contexte
Julien gère la plateforme Intervaneo. Il doit pouvoir surveiller les entreprises clientes, gérer les abonnements et intervenir en cas de problème.

### Objectifs (hors Phase 1 MVP)
- Gérer les tenants (activation, suspension)
- Suivre les paiements Stripe
- Accéder aux métriques (MRR, churn)

### Note Phase 1
Le panel admin n'est pas dans le scope Phase 1. Julien utilise directement Supabase + Stripe dashboard pendant cette phase.

---

## Persona 4 — Sophie, Cliente finale

| Attribut | Détail |
|----------|--------|
| **Âge** | 52 ans |
| **Situation** | Propriétaire, attend un technicien à domicile |
| **Niveau tech** | Faible — utilise son smartphone pour les SMS et emails |

### Contexte
Sophie a signé un contrat de maintenance avec une entreprise. Elle attend le passage du technicien et n'a aucune visibilité sur l'heure d'arrivée.

### Objectifs
- Être informée de l'heure d'arrivée du technicien
- Ne pas avoir à appeler pour savoir où il en est

### Note Phase 1
Sophie est un persona passif en Phase 1 — elle reçoit des notifications automatiques (email/SMS) mais n'a pas d'interface dédiée. Le portail client est prévu en Phase 2/3.
