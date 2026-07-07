# User Stories — Intervaneo Phase 1 MVP

Format : `En tant que [persona], je veux [action] afin de [bénéfice].`

Priorités : 🔴 Critique (MVP bloquant) | 🟡 Important | 🟢 Utile

---

## 1. Authentification

| ID | User Story | Persona | Priorité |
|----|-----------|---------|----------|
| AUTH-01 | En tant qu'utilisateur, je veux me connecter avec mon email et mon mot de passe afin d'accéder à mon espace. | Tous | 🔴 |
| AUTH-02 | En tant qu'utilisateur, je veux rester connecté entre les sessions (refresh token) afin de ne pas me reconnecter à chaque ouverture. | Thomas | 🔴 |
| AUTH-03 | En tant qu'utilisateur, je veux me déconnecter de manière sécurisée afin de protéger mes données. | Tous | 🔴 |
| AUTH-04 | En tant qu'utilisateur, je veux recevoir un message d'erreur clair si mes identifiants sont incorrects. | Tous | 🟡 |
| AUTH-05 | En tant que gestionnaire, je veux créer les comptes de mes techniciens afin qu'ils puissent accéder à l'application. | Marie | 🔴 |

---

## 2. Gestion des interventions (Gestionnaire)

| ID | User Story | Persona | Priorité |
|----|-----------|---------|----------|
| INT-01 | En tant que gestionnaire, je veux créer une nouvelle intervention avec un client, une adresse, une date et une description afin de planifier le travail. | Marie | 🔴 |
| INT-02 | En tant que gestionnaire, je veux assigner un technicien à une intervention afin qu'il soit notifié et puisse s'y rendre. | Marie | 🔴 |
| INT-03 | En tant que gestionnaire, je veux voir la liste de toutes les interventions avec leur statut afin d'avoir une vue d'ensemble. | Marie | 🔴 |
| INT-04 | En tant que gestionnaire, je veux filtrer les interventions par statut, technicien ou date afin de trouver rapidement ce que je cherche. | Marie | 🟡 |
| INT-05 | En tant que gestionnaire, je veux modifier une intervention existante afin de corriger une erreur ou mettre à jour les informations. | Marie | 🟡 |
| INT-06 | En tant que gestionnaire, je veux annuler une intervention afin de gérer les imprévus. | Marie | 🟡 |
| INT-07 | En tant que gestionnaire, je veux voir le statut d'une intervention se mettre à jour en temps réel afin de ne pas avoir à recharger la page. | Marie | 🔴 |

---

## 3. Interventions (Technicien — Mobile)

| ID | User Story | Persona | Priorité |
|----|-----------|---------|----------|
| TECH-01 | En tant que technicien, je veux voir la liste de mes interventions du jour afin de planifier ma journée. | Thomas | 🔴 |
| TECH-02 | En tant que technicien, je veux voir les détails d'une intervention (client, adresse, description) afin d'arriver préparé. | Thomas | 🔴 |
| TECH-03 | En tant que technicien, je veux lancer la navigation GPS vers l'adresse du client en 1 clic afin de ne pas perdre de temps. | Thomas | 🔴 |
| TECH-04 | En tant que technicien, je veux changer le statut d'une intervention (en route → en cours → terminée) afin d'informer le bureau en temps réel. | Thomas | 🔴 |
| TECH-05 | En tant que technicien, je veux voir uniquement mes propres interventions afin d'avoir une liste claire et non surchargée. | Thomas | 🔴 |
| TECH-06 | En tant que technicien, je veux être notifié lorsqu'une nouvelle intervention m'est assignée afin de ne pas la rater. | Thomas | 🟡 |

---

## 4. Gestion des clients

| ID | User Story | Persona | Priorité |
|----|-----------|---------|----------|
| CLI-01 | En tant que gestionnaire, je veux créer une fiche client (nom, téléphone, adresse) afin de l'associer à des interventions. | Marie | 🔴 |
| CLI-02 | En tant que gestionnaire, je veux rechercher un client existant lors de la création d'une intervention afin d'éviter les doublons. | Marie | 🔴 |
| CLI-03 | En tant que gestionnaire, je veux voir l'historique des interventions d'un client afin d'avoir du contexte. | Marie | 🟢 |

---

## 5. Gestion des techniciens

| ID | User Story | Persona | Priorité |
|----|-----------|---------|----------|
| TECH-M-01 | En tant que gestionnaire, je veux voir la liste de mes techniciens afin de savoir qui est disponible. | Marie | 🔴 |
| TECH-M-02 | En tant que gestionnaire, je veux inviter un nouveau technicien par email afin qu'il rejoigne l'équipe. | Marie | 🔴 |
| TECH-M-03 | En tant que gestionnaire, je veux désactiver un compte technicien afin de gérer les départs. | Marie | 🟡 |

---

## 6. Multi-tenant / Compte entreprise

| ID | User Story | Persona | Priorité |
|----|-----------|---------|----------|
| TENANT-01 | En tant que gestionnaire, je veux que mes données soient strictement isolées des autres entreprises afin de garantir la confidentialité. | Marie | 🔴 |
| TENANT-02 | En tant que gestionnaire, je veux pouvoir configurer le nom et les informations de mon entreprise afin de personnaliser mon espace. | Marie | 🟡 |

---

## Critères d'acceptation — Exemples clés

### AUTH-01 — Login
- [ ] Formulaire avec champs email + mot de passe
- [ ] Message d'erreur si credentials invalides
- [ ] Redirection vers dashboard web ou liste interventions mobile après connexion
- [ ] Token JWT stocké de manière sécurisée

### INT-01 — Création intervention
- [ ] Formulaire : sélection client (existant ou nouveau), adresse, date/heure, description, technicien assigné
- [ ] Statut initial automatique : `planned`
- [ ] L'intervention apparaît immédiatement dans la liste

### TECH-03 — Navigation GPS
- [ ] Bouton "Y aller" visible sur le détail intervention
- [ ] Ouverture de Google Maps (Android) ou Apple Plans (iOS) avec l'adresse pré-remplie
- [ ] Le statut passe automatiquement à `on_route` au clic (ou confirmation)

### TECH-04 — Changement de statut
- [ ] Statuts disponibles selon le statut courant (workflow)
- [ ] Confirmation simple avant changement
- [ ] Mise à jour visible côté gestionnaire en temps réel (< 2 secondes)
