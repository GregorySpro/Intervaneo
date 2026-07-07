# Accessibilité (RGAA 4.1) — Intervaneo Phase 1 MVP

Référentiel : RGAA 4.1 (Référentiel Général d'Amélioration de l'Accessibilité)
Niveau cible : AA (WCAG 2.1)

---

## 1. Règles globales — Application web (Next.js)

### 1.1 Couleurs et contrastes

| Élément | Couleur texte | Fond | Ratio | Conformité |
|---------|--------------|------|-------|-----------|
| Texte principal | #111827 | #FFFFFF | 19.6:1 | ✅ AAA |
| Texte secondaire | #6B7280 | #FFFFFF | 4.6:1 | ✅ AA |
| Bouton primaire texte | #FFFFFF | #2563EB | 4.7:1 | ✅ AA |
| Lien | #2563EB | #FFFFFF | 4.7:1 | ✅ AA |
| Badge "En route" | #92400E | #FEF3C7 | 5.1:1 | ✅ AA |
| Badge "Terminée" | #166534 | #DCFCE7 | 6.2:1 | ✅ AA |
| Placeholder input | #9CA3AF | #FFFFFF | 2.9:1 | ⚠️ Acceptable (non-interactif) |

**Règle :** tout texte fonctionnel ≥ 4.5:1, grands textes ≥ 3:1.

---

### 1.2 Navigation clavier (Web)

Tous les éléments interactifs doivent être accessibles au clavier :

| Élément | Tab order | Focus visible | Raccourci |
|---------|-----------|---------------|-----------|
| Liens de navigation | ✅ | ✅ (ring bleu 3px) | — |
| Boutons d'action | ✅ | ✅ | — |
| Champs de formulaire | ✅ | ✅ | — |
| Modales | ✅ Focus trap | ✅ | Echap pour fermer |
| Tableaux | ✅ | ✅ | — |
| Filtres | ✅ | ✅ | — |

**Implémentation :**
```tsx
// Focus ring visible sur tous les éléments interactifs
className="focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"

// Focus trap dans les modales
import { FocusTrap } from '@headlessui/react'
```

---

### 1.3 Structure sémantique HTML

```html
<!-- Structure obligatoire par page -->
<main id="main-content" tabindex="-1">
  <h1>Titre de la page</h1>
  <!-- contenu -->
</main>

<!-- Lien d'évitement -->
<a href="#main-content" class="sr-only focus:not-sr-only focus:...">
  Aller au contenu principal
</a>

<!-- Navigation landmark -->
<nav aria-label="Navigation principale">...</nav>

<!-- Tableaux -->
<table>
  <caption>Liste des interventions</caption>
  <thead>
    <tr><th scope="col">Titre</th>...</tr>
  </thead>
</table>
```

---

### 1.4 Images et icônes

| Cas | Attribut requis |
|-----|----------------|
| Icône décorative | `aria-hidden="true"` |
| Icône avec sens (bouton seul) | `aria-label="Supprimer l'intervention"` |
| Image informative | `alt="Description"` |
| Image décorative | `alt=""` |

```tsx
// Bouton icône sans texte visible
<button aria-label="Créer une nouvelle intervention">
  <PlusIcon aria-hidden="true" />
</button>
```

---

### 1.5 Formulaires

```tsx
// Label obligatoire sur chaque champ
<label htmlFor="email">
  Adresse email <span aria-label="obligatoire">*</span>
</label>
<input
  id="email"
  type="email"
  required
  aria-required="true"
  aria-describedby="email-error"
/>
<span id="email-error" role="alert" aria-live="polite">
  {error}
</span>

// Champs de groupe (radio, checkbox)
<fieldset>
  <legend>Sélectionner un technicien</legend>
  <label><input type="radio" name="tech" /> Thomas Dubois</label>
</fieldset>
```

---

### 1.6 Messages dynamiques (Live regions)

```tsx
// Confirmation de création d'intervention
<div role="status" aria-live="polite" aria-atomic="true">
  Intervention créée avec succès
</div>

// Erreurs critiques
<div role="alert" aria-live="assertive">
  {errorMessage}
</div>

// Mises à jour statut temps réel
<span aria-live="polite">
  Statut : {intervention.status}
</span>
```

---

### 1.7 Modales

```tsx
<dialog
  role="dialog"
  aria-modal="true"
  aria-labelledby="modal-title"
  aria-describedby="modal-desc"
>
  <h2 id="modal-title">Annuler l'intervention</h2>
  <p id="modal-desc">Cette action est irréversible.</p>
  <!-- Focus trap + fermeture Echap -->
</dialog>
```

---

## 2. Application Mobile (Expo / React Native)

### 2.1 Accessibilité React Native

```tsx
// Labels explicites sur tous les éléments
<TouchableOpacity
  accessible={true}
  accessibilityLabel="Voir les détails de l'intervention Réparation chaudière"
  accessibilityRole="button"
  accessibilityHint="Ouvre la page de détail"
>

// Groupement sémantique
<View accessibilityRole="header">
  <Text>Mes interventions</Text>
</View>

// Statuts dynamiques
<Text accessibilityLiveRegion="polite">
  Statut : {status}
</Text>
```

### 2.2 Tailles minimales

| Élément | Taille minimale recommandée | Apple HIG | Android |
|---------|----------------------------|-----------|---------|
| Bouton | 44×44 pt | 44pt | 48dp |
| Champ texte | 44pt hauteur | ✅ | ✅ |
| Éléments de liste | 44pt hauteur | ✅ | ✅ |

### 2.3 Compatibilité VoiceOver / TalkBack

- Ordre de lecture logique (top-left → bottom-right)
- Pas d'informations portées uniquement par la couleur
- Animations réductibles (respect de `reduceMotion`)

```tsx
import { AccessibilityInfo } from 'react-native';

const reduceMotion = await AccessibilityInfo.isReduceMotionEnabled();
if (!reduceMotion) {
  // jouer animation
}
```

---

## 3. Internationalisation et accessibilité

```tsx
// Langue déclarée sur le document (web)
<html lang="fr">

// Changement de langue
<html lang={currentLocale}>

// Dates et nombres : toujours formatés selon la locale
const formatted = new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(date);
```

---

## 4. Checklist de conformité Phase 1

### Web
- [ ] Lien d'évitement "Aller au contenu principal"
- [ ] `<h1>` unique par page
- [ ] Structure de titres logique (h1 → h2 → h3)
- [ ] Tous les images ont un `alt`
- [ ] Toutes les icônes fonctionnelles ont un `aria-label`
- [ ] Focus visible sur tous les éléments interactifs
- [ ] Formulaires avec labels associés (`for`/`id`)
- [ ] Erreurs de formulaire annoncées via `aria-live`
- [ ] Modales avec focus trap et fermeture Echap
- [ ] Navigation 100% clavier
- [ ] Contrastes ≥ 4.5:1 pour le texte courant
- [ ] Pas d'information portée uniquement par la couleur

### Mobile
- [ ] `accessibilityLabel` sur tous les éléments interactifs
- [ ] `accessibilityRole` correct sur chaque élément
- [ ] Zones tactiles ≥ 44×44 pt
- [ ] Compatible VoiceOver (iOS) et TalkBack (Android)
- [ ] Respect de `reduceMotion`
- [ ] Ordre de lecture logique

---

## 5. Outils de test recommandés

| Outil | Usage | Plateforme |
|-------|-------|-----------|
| axe DevTools | Audit automatisé | Web (extension Chrome) |
| Lighthouse | Score accessibilité | Web |
| VoiceOver | Lecteur d'écran natif | macOS / iOS |
| TalkBack | Lecteur d'écran natif | Android |
| NVDA | Lecteur d'écran | Windows |
| Colour Contrast Analyser | Vérification contraste | Desktop |
| React Native Accessibility Inspector | Debug mobile | Expo/RN |
