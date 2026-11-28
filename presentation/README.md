# Présentation de soutenance : QAOA pour Max-Cut

Application React (Vite) de 21 diapositives interactives. Les simulations QAOA
tournent en direct dans le navigateur ; les résultats viennent des scripts
Python du projet (`results/*.json`).

## Lancer

```bash
cd presentation
npm install        # une seule fois
npm run dev        # puis ouvrir l'adresse affichée (http://localhost:5173)
```

Version finale, utilisable hors ligne le jour J :

```bash
npm run build      # crée presentation/dist/
npm run preview    # sert dist/ sur http://localhost:4173
```

## Pendant la présentation

| Touche | Action |
|---|---|
| → / Espace | étape suivante (ou diapositive suivante) |
| ← | reculer |
| **N** | panneau des **paroles** (notes orales) + chronomètre |
| O | vue d'ensemble de toutes les diapositives |
| F | plein écran |
| ? | aide |

Les diapositives interactives (Max-Cut, hamiltonien, circuit, QAOA en direct,
boucle hybride, optimiseurs, paysage) se manipulent à la souris.

## Mettre à jour les résultats

Après avoir relancé les expériences Python (depuis la racine du projet) :

```bash
python -m src.experiments
python -m src.compare_all
python -m src.export_web     # régénère presentation/src/data/results.json
```

## Vérifier

`npm run check` rend chaque diapositive à chacune de ses étapes et signale
toute erreur.

## À compléter

- Diapositive 1 : `[Nom Prénom]`, `[Encadrant]`, `[date de soutenance]`
  (fichier `src/slides/intro.jsx`).
- Les paroles sont dans `src/slides/index.jsx` (champ `notes`).
