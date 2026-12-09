# Méthodologie de scoring

Les pondérations font foi dans `config/scoring-model.v1.json`.

## Principes

- Score = somme pondérée de piliers ; pilier = moyenne pondérée de critères notés de 0 à 10.
- Critères chiffrés : rang percentile au sein de la catégorie (L1, L2, DeFi, infrastructure…), échelle log pour les montants.
- Critères qualitatifs (LLM) : grille écrite, preuves URL obligatoires, poids total ≤ 35 % d'un score.
- Critère sans donnée : exclu, poids restants renormalisés. Couverture < 60 % → score « provisoire ».
- Drapeaux rouges : plafonds (ex. piratage non remboursé < 12 mois → Fiabilité ≤ 4).

## Fiabilité /10

| Pilier                        | Poids |
| ----------------------------- | ----- |
| Traction réelle               | 30 %  |
| Sécurité                      | 25 %  |
| Décentralisation              | 20 %  |
| Tokenomics                    | 15 %  |
| Santé du développement actuel | 10 %  |

## Avenir Radieux /10

| Pilier                           | Poids |
| -------------------------------- | ----- |
| R&D et vélocité technique        | 30 %  |
| Adoption de l'écosystème         | 25 %  |
| Innovation et différenciation    | 20 %  |
| Positionnement marché à 3–5 ans  | 15 %  |
| Signal communautaire et narratif | 10 %  |
