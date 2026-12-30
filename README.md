# GIA Companion

Calculateur de génie des procédés alimentaires : valeur F, barème thermique et bilan massique. L'application est bilingue (français, anglais) et tourne entièrement dans le navigateur. Vos fichiers restent sur votre machine.

*Food process engineering calculator: F-value, thermal process target and recipe mass balance. Bilingual, runs in the browser.*

[Voir la démo](https://maroufkane.github.io/gia-companion/)

![Courbe de pénétration de chaleur et valeur F cumulée](docs/penetration-chaleur.png)

## Fonctions

**Pénétration de chaleur.** Importez un CSV temps/température. L'application trace la courbe et calcule la valeur F cumulée. La température de référence et la valeur z sont réglables.

**Formulation.** Saisissez vos ingrédients (masse, coût, Brix). Vous obtenez la masse totale, le Brix final, le coût total et le coût par kg. Un bouton met la recette à l'échelle.

**Calcul de barème.** Entrez la valeur D, la charge initiale N₀ et la charge finale Nf. L'application donne la valeur F requise.

![Formulation et bilan massique](docs/formulation.png)

## Formules

| Grandeur | Formule | Unité |
| --- | --- | --- |
| Taux létal | L = 10^((T − Tref) / z) | sans unité |
| Valeur F cumulée | F = Σ (Lᵢ + Lᵢ₋₁) / 2 × Δt (méthode des trapèzes) | min |
| Valeur F requise | F = D × log₁₀(N₀ / Nf) | min |
| Brix final | Σ (mᵢ × Brixᵢ) / Σ mᵢ | % |
| Coût par kg | Σ (mᵢ × cᵢ) / Σ mᵢ | €/kg |

Exemple : avec D = 0,21 min, N₀ = 10⁶ et Nf = 10⁻⁶, la valeur F requise est de 2,52 min (12 réductions décimales).

## Format du CSV

```csv
Temps (min);Température (°C)
0;98,5
5;102,3
10;108,7
```

- En-têtes en français ou en anglais, dans n'importe quel ordre.
- Séparateur : point-virgule, virgule ou tabulation.
- Virgule décimale acceptée avec le point-virgule ou la tabulation.

## Installation

Node.js 22.12 ou plus récent.

```sh
npm ci
npm start
```

Ouvrez ensuite http://localhost:4200.

```sh
npm test -- --watch=false   # tests unitaires
npm run lint
npm run build
```

## Structure

- `src/app/calculations.ts` : calculs et lecture du CSV, sans dépendance à l'interface
- `src/app/calculations.spec.ts` : tests des calculs
- `src/app/app.ts` : interface, traductions et graphique

Technologies : Angular 21, TypeScript, Tailwind CSS, Chart.js, Vitest.

## Limites

Cet outil est pédagogique. Il ne remplace pas la validation d'un barème de stérilisation industriel.

## Licence

[MIT](LICENSE)
